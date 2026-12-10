import { ApolloClient, ApolloLink, ApolloProvider, from, InMemoryCache, Observable } from '@apollo/client';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { useErrorHandlerLink } from '@/core/apollo/graphqlLinks/useErrorHandlerLink';
import { createCapturingClient } from '@/main/crdPages/dashboard/nativeTestClient';
import CrdAdminSpacesPage from '../CrdAdminSpacesPage';
import { spaceStatusEvent } from '../spaceListMapper';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));

const useSpacesListMock = vi.fn();
const deleteSpaceMock = vi.fn();
const updateSpaceVisibilityMock = vi.fn(() => Promise.resolve());
const updateSpaceNameIdMock = vi.fn(() => Promise.resolve());
const updateSpacePromoteMock = vi.fn((_options: unknown) => Promise.resolve());
const usePromoteMutationMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useSetPromotionMutation: () => usePromoteMutationMock(),
  usePlatformAdminSpacesListQuery: (options: unknown) => useSpacesListMock(options),
  useV2DeleteHostedSpaceMutation: () => [deleteSpaceMock, { loading: false }],
  useSpaceDeletePreflightQuery: () => ({ data: { deletePreflight: { allowed: true, blockers: [] } } }),
  useNativeAdminUpdateSpaceHandleMutation: () => [updateSpaceNameIdMock, { loading: false }],
  useV2SetSpaceStatusMutation: () => [updateSpaceVisibilityMock, { loading: false }],
}));
const notify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('../SpaceLicensePlansDialog', () => ({
  SpaceLicensePlansDialog: ({ open }: { open: boolean }) => (open ? <div role="dialog">license dialog</div> : null),
}));
const canManageLicensePlansMock = vi.fn();
vi.mock('@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans', () => ({
  default: () => canManageLicensePlansMock(),
}));

const can = { __typename: 'SpaceCan', delete: true, privileges: ['ACCOUNT_LICENSE_MANAGE'] };
const spaces = [
  {
    __typename: 'Space',
    id: 's1',
    promote: true,
    handle: 's1',
    url: '/space/alpha',
    status: 'ACTIVE',
    about: { __typename: 'About', displayName: 'Alpha' },
    host: { __typename: 'Organization', id: 'o1', about: { __typename: 'About', displayName: 'Org A' } },
    can,
  },
  {
    __typename: 'Space',
    id: 's2',
    promote: false,
    handle: 's2',
    url: '/space/beta',
    status: 'ARCHIVED',
    about: { __typename: 'About', displayName: 'Beta' },
    host: null,
    can,
  },
];
const served = (nodes: unknown[], endCursor: string | null = null) => ({
  spaces: {
    __typename: 'SpaceConnection',
    edges: nodes.map(node => ({ __typename: 'SpaceEdge', node })),
    pageInfo: { __typename: 'PageInfo', hasNextPage: endCursor !== null, endCursor },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  useSpacesListMock.mockReturnValue({ data: served(spaces), loading: false, fetchMore: vi.fn() });
  updateSpaceVisibilityMock.mockResolvedValue(undefined);
  updateSpaceNameIdMock.mockResolvedValue(undefined);
  usePromoteMutationMock.mockReturnValue([updateSpacePromoteMock, { loading: false }]);
  canManageLicensePlansMock.mockReturnValue(true);
});

describe('CrdAdminSpacesPage', () => {
  test('renders spaces with archived suffix and account-owner column', () => {
    render(<CrdAdminSpacesPage />);
    expect(screen.getByRole('link', { name: 'Alpha' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Beta [ARCHIVED]' })).toBeInTheDocument();
    expect(screen.getByText('Org A')).toBeInTheDocument();
  });

  test('a space whose provider field was dropped (auth error → null) still renders, with N/A owner', () => {
    // Mirrors the partial-data the server returns when one space has a corrupt
    // authorization policy on `about.provider`: that field comes back null while
    // every other space resolves. The row must survive, not blank the list.
    render(<CrdAdminSpacesPage />);
    expect(screen.getByRole('link', { name: 'Beta [ARCHIVED]' })).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  test('search filters the list client-side', async () => {
    render(<CrdAdminSpacesPage />);
    await userEvent.type(screen.getByRole('searchbox'), 'alpha');
    expect(screen.getByRole('link', { name: 'Alpha' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Beta [ARCHIVED]' })).toBeNull();
  });

  test('delete requires confirmation then calls deleteSpace with the space id', async () => {
    render(<CrdAdminSpacesPage />);
    const deleteButtons = screen.getAllByRole('button', { name: 'table.delete' });
    await userEvent.click(deleteButtons[0]);
    expect(deleteSpaceMock).not.toHaveBeenCalled();
    const dialog = screen.getByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'table.delete' }));
    expect(deleteSpaceMock).toHaveBeenCalledWith({ variables: { id: 's1' }, update: expect.any(Function) });
  });

  test('license-plans action opens the space license dialog', async () => {
    render(<CrdAdminSpacesPage />);
    const manageButtons = screen.getAllByRole('button', { name: 'licensePlans.manage' });
    await userEvent.click(manageButtons[0]);
    expect(screen.getByRole('dialog')).toHaveTextContent('license dialog');
  });

  // 027-platform-role-redesign (T013, FR-020): alias and visibility are two
  // mutations owned by different roles, each sent ONLY when its value changed
  // (client-8's "an unchanged alias is never sent" is the nothing-changed case).
  test('edit-settings opens the alias/visibility dialog; saving with nothing changed sends nothing', async () => {
    render(<CrdAdminSpacesPage />);
    await userEvent.click(screen.getAllByRole('button', { name: 'spaces.editSettings' })[0]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByDisplayValue('s1')).toBeInTheDocument(); // alias prefilled
    await userEvent.click(within(dialog).getByRole('button', { name: 'spaces.save' }));
    expect(updateSpaceVisibilityMock).not.toHaveBeenCalled();
    expect(updateSpaceNameIdMock).not.toHaveBeenCalled();
  });

  test('changing only the alias sends the trimmed protected nameID update and not the visibility one', async () => {
    render(<CrdAdminSpacesPage />);
    await userEvent.click(screen.getAllByRole('button', { name: 'spaces.editSettings' })[0]);
    const dialog = screen.getByRole('dialog');
    const alias = within(dialog).getByDisplayValue('s1');
    await userEvent.clear(alias);
    await userEvent.type(alias, ' s1-renamed ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'spaces.save' }));
    expect(updateSpaceNameIdMock).toHaveBeenCalledWith({
      variables: { id: 's1', handle: 's1-renamed' },
    });
    expect(updateSpaceVisibilityMock).not.toHaveBeenCalled();
  });

  // client-8: a refused save leaves the dialog open so the admin can see the failure, which the
  // global error link reports; the page adds no message of its own.
  test('a FORBIDDEN_POLICY rejection keeps the dialog open without a message of its own', async () => {
    updateSpaceNameIdMock.mockRejectedValueOnce({
      graphQLErrors: [{ message: 'nope', extensions: { code: 'FORBIDDEN_POLICY' } }],
    });
    render(<CrdAdminSpacesPage />);
    await userEvent.click(screen.getAllByRole('button', { name: 'spaces.editSettings' })[0]);
    const dialog = screen.getByRole('dialog');
    const alias = within(dialog).getByDisplayValue('s1');
    await userEvent.clear(alias);
    await userEvent.type(alias, 's1-renamed');
    await userEvent.click(within(dialog).getByRole('button', { name: 'spaces.save' }));

    await waitFor(() => expect(updateSpaceNameIdMock).toHaveBeenCalled());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(notify).not.toHaveBeenCalled();
  });

  test('license-plans action is absent without the manage-license-plans capability', () => {
    canManageLicensePlansMock.mockReturnValue(false);
    render(<CrdAdminSpacesPage />);
    expect(screen.queryByRole('button', { name: 'licensePlans.manage' })).toBeNull();
  });

  test('edit-settings action is absent without canEditPlatformSettings', () => {
    useSpacesListMock.mockReturnValue({
      data: served([{ ...spaces[0], can: { ...can, privileges: ['READ'] } }]),
      loading: false,
      fetchMore: vi.fn(),
    });
    render(<CrdAdminSpacesPage />);
    expect(screen.queryByRole('button', { name: 'spaces.editSettings' })).toBeNull();
  });

  describe('Promote column', () => {
    const promoteLabel = (name: string) => `columns.promoteOf:${JSON.stringify({ name })}`;

    test('shows the stored flag before Actions', () => {
      render(<CrdAdminSpacesPage />);
      const headers = screen.getAllByRole('columnheader').map(header => header.textContent);
      expect(headers.slice(-2)).toEqual(['columns.promoteHeader', 'table.actions']);
      expect(screen.getByRole('checkbox', { name: promoteLabel('Alpha') })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: promoteLabel('Beta [ARCHIVED]') })).not.toBeChecked();
      expect(screen.queryByText('apollo.errors.userMessages.operations.notAvailableYet')).not.toBeInTheDocument();
    });

    test('toggling a box sends the promote mutation for that space', async () => {
      render(<CrdAdminSpacesPage />);
      await userEvent.click(screen.getByRole('checkbox', { name: promoteLabel('Beta [ARCHIVED]') }));
      expect(updateSpacePromoteMock).toHaveBeenCalledWith({ variables: { id: 's2', promote: true } });
    });

    test("the server's refusal of the promote mutation is shown", async () => {
      const native = await vi.importActual<typeof import('@/core/apollo/generated-v2/apollo-hooks')>(
        '@/core/apollo/generated-v2/apollo-hooks'
      );
      usePromoteMutationMock.mockImplementation(native.useSetPromotionMutation);
      const refusing = new ApolloLink(
        () =>
          new Observable(observer => {
            observer.next({
              errors: [{ message: 'forbidden', extensions: { code: 'FORBIDDEN' } }],
            });
            observer.complete();
          })
      );
      const WithErrorLink = ({ children }: { children: ReactNode }) => {
        const errorLink = useErrorHandlerLink();
        const [client] = useState(
          () => new ApolloClient({ cache: new InMemoryCache(), link: from([errorLink, refusing]) })
        );
        return <ApolloProvider client={client}>{children}</ApolloProvider>;
      };
      render(
        <WithErrorLink>
          <CrdAdminSpacesPage />
        </WithErrorLink>
      );
      await userEvent.click(screen.getByRole('checkbox', { name: promoteLabel('Alpha') }));
      await waitFor(() => expect(notify).toHaveBeenCalledWith(expect.any(String), 'error', undefined));
    });
  });

  test('reads the native spaces newest first and follows every page', async () => {
    const native = await vi.importActual<typeof import('@/core/apollo/generated-v2/apollo-hooks')>(
      '@/core/apollo/generated-v2/apollo-hooks'
    );
    useSpacesListMock.mockImplementation(native.usePlatformAdminSpacesListQuery);
    const { client, requests } = createCapturingClient({
      platformAdminSpacesList: ({ after }) => served(after ? [spaces[1]] : [spaces[0]], after ? null : 'c1'),
    });
    render(
      <ApolloProvider client={client}>
        <CrdAdminSpacesPage />
      </ApolloProvider>
    );
    expect(await screen.findByRole('link', { name: 'Beta [ARCHIVED]' })).toBeInTheDocument();
    expect(screen.getAllByRole('link').map(link => link.textContent)).toEqual(['Alpha', 'Beta [ARCHIVED]']);
    expect(requests.map(request => request.variables.after)).toEqual([undefined, 'c1']);
    expect(requests[0].query).toContain('order: NEWEST');
  });
});

// schema.sql lifecycle_transition kind 'space': every declared edge, by (from, to).
describe('spaceStatusEvent', () => {
  test('names the declared event of every status change', () => {
    const { Active, Archived, Demo, Inactive } = SpaceStatus;
    const edges = [
      [Active, Archived, 'archive'],
      [Active, Demo, 'demo'],
      [Active, Inactive, 'deactivate'],
      [Archived, Active, 'restore'],
      [Archived, Demo, 'demo'],
      [Archived, Inactive, 'deactivate'],
      [Demo, Active, 'activate'],
      [Demo, Archived, 'archive'],
      [Demo, Inactive, 'deactivate'],
      [Inactive, Active, 'activate'],
      [Inactive, Archived, 'archive'],
      [Inactive, Demo, 'demo'],
    ] as const;
    for (const [from, to, event] of edges) expect(spaceStatusEvent(from, to)).toBe(event);
  });
});
