import { ApolloClient, ApolloLink, ApolloProvider, from, InMemoryCache, Observable } from '@apollo/client';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { useErrorHandlerLink } from '@/core/apollo/graphqlLinks/useErrorHandlerLink';
import { createCapturingClient } from '@/main/crdPages/dashboard/nativeTestClient';
import { revealSentinels } from '@/test/sentinels';
import CrdAdminLicensingPage from '../CrdAdminLicensingPage';
import { LicensingSpacesList } from '../LicensingSpacesList';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));

const spacesQueryMock = vi.fn();
const accountsQueryMock = vi.fn();
const authorityMock = vi.fn();
const plansQueryMock = vi.fn();
const updateVisibilityMock = vi.fn(() => Promise.resolve());
const assignAccountPlanMock = vi.fn(() => Promise.resolve());
const revokeAccountPlanMock = vi.fn(() => Promise.resolve());
const updatePromoteMock = vi.fn((_options: unknown) => Promise.resolve());
const usePromoteMutationMock = vi.fn();
const notify = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useSetPromotionMutation: () => usePromoteMutationMock(),
  useLicensingAdminSpacesQuery: (options: unknown) => spacesQueryMock(options),
  useNativeLicensingAccountsQuery: (options: unknown) => accountsQueryMock(options),
  useNativeAdminPlansQuery: () => plansQueryMock(),
  useNativeAdminAssignAccountPlanMutation: () => [assignAccountPlanMock, { loading: false }],
  useNativeAdminRevokeAccountPlanMutation: () => [revokeAccountPlanMock, { loading: false }],
  useV2SetSpaceStatusMutation: () => [updateVisibilityMock, { loading: false }],
}));
vi.mock('@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans', () => ({
  useLicensePlanAuthority: () => authorityMock(),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('../../spaces/SpaceLicensePlansDialog', () => ({
  SpaceLicensePlansDialog: ({ open, title }: { open: boolean; title: string }) =>
    open ? <div role="dialog">space plans: {title}</div> : null,
}));
vi.mock('@/crd/components/admin/licensePlans/AccountLicensePlansDialog', () => ({
  AccountLicensePlansDialog: ({
    open,
    title,
    activePlanIds,
    onAssign,
    onRevoke,
  }: {
    open: boolean;
    title: string;
    activePlanIds: string[];
    onAssign: (id: string) => void;
    onRevoke: (id: string) => void;
  }) =>
    open ? (
      <div role="dialog">
        account plans: {title} [{activePlanIds.join(',')}]
        <button type="button" onClick={() => onAssign('plan-account-plus')}>
          assign
        </button>
        <button type="button" onClick={() => onRevoke('plan-account-plus')}>
          revoke
        </button>
      </div>
    ) : null,
}));
// The Radix select cannot be driven in jsdom; the page is tested through the
// same contract the real control fulfils (value + onValueChange).
vi.mock('../LicensingVisibilitySelect', () => ({
  LicensingVisibilitySelect: ({
    value,
    onValueChange,
    ariaLabel,
  }: {
    value: string;
    onValueChange: (v: string) => void;
    ariaLabel: string;
  }) => (
    <select aria-label={ariaLabel} value={value} onChange={e => onValueChange(e.target.value)}>
      <option value="ACTIVE">ACTIVE</option>
      <option value="ARCHIVED">ARCHIVED</option>
      <option value="DEMO">DEMO</option>
      <option value="INACTIVE">INACTIVE</option>
    </select>
  ),
}));

const plans = [
  {
    id: 'plan-space-plus',
    name: 'Space Plus',
    scope: 'SPACE' as const,
    tier: 'plus',
    sortOrder: 1,
  },
  {
    id: 'plan-space-wb',
    name: 'Whiteboards',
    scope: 'SPACE' as const,
    tier: 'feature',
    sortOrder: 2,
  },
  {
    id: 'plan-account-plus',
    name: 'Account Plus',
    scope: 'ACCOUNT' as const,
    tier: 'plus',
    sortOrder: 3,
  },
];

const assigned = (id: string) => ({ __typename: 'PlanAssignment', id: `pa-${id}`, plan: { __typename: 'Plan', id } });
const spaces = [
  {
    __typename: 'Space',
    id: 's1',
    promote: true,
    url: '/space/climate',
    status: 'ACTIVE',
    about: { __typename: 'About', displayName: 'Climate Lab' },
    host: { __typename: 'Organization', id: 'o1', about: { __typename: 'About', displayName: 'Deltares' } },
    planAssignments: [assigned('plan-space-wb'), assigned('plan-space-plus')],
  },
  {
    __typename: 'Space',
    id: 's2',
    promote: false,
    url: '/space/demo',
    status: 'DEMO',
    about: { __typename: 'About', displayName: 'Demo Space' },
    host: null,
    planAssignments: [],
  },
];
const served = (nodes: unknown[], endCursor: string | null = null) => ({
  spaces: {
    __typename: 'SpaceConnection',
    edges: nodes.map(node => ({ __typename: 'SpaceEdge', node })),
    pageInfo: { __typename: 'PageInfo', hasNextPage: endCursor !== null, endCursor },
  },
});
const organization = {
  __typename: 'Organization',
  id: 'o1',
  account: { __typename: 'AccountSummary', id: 'acc-o1', planAssignments: [assigned('plan-account-plus')] },
  url: '/org/deltares',
  about: { __typename: 'About', displayName: 'Deltares' },
};
const user = {
  __typename: 'User',
  id: 'u1',
  account: { __typename: 'AccountSummary', id: 'acc-u1', planAssignments: [] },
  url: '/user/anna',
  about: { __typename: 'About', displayName: 'Anna Kowalski' },
};
const accountsPage = (nodes: unknown[], endCursor: string | null = null) => ({
  actors: {
    __typename: 'ActorConnection',
    edges: nodes.map(node => ({ __typename: 'ActorEdge', cursor: endCursor ?? 'last', node })),
    totalCount: nodes.length,
    pageInfo: { __typename: 'PageInfo', hasNextPage: endCursor !== null, endCursor },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  usePromoteMutationMock.mockReturnValue([updatePromoteMock, { loading: false }]);
  authorityMock.mockReturnValue({ allowed: true, unavailable: false });
  plansQueryMock.mockReturnValue({ data: { plans } });
  spacesQueryMock.mockReturnValue({ data: served(spaces), loading: false, fetchMore: vi.fn() });
  accountsQueryMock.mockImplementation(({ variables }: { variables: { type: string } }) => ({
    data: accountsPage([variables.type === 'organization' ? organization : user]),
    loading: false,
    fetchMore: vi.fn(),
  }));
});

describe('CrdAdminLicensingPage', () => {
  test('renders the three sub-tabs and opens on Spaces', () => {
    render(<CrdAdminLicensingPage />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map(tab => tab.textContent)).toEqual([
      'licensing.tabs.spaces',
      'licensing.tabs.organizations',
      'licensing.tabs.users',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('link', { name: 'Climate Lab' })).toBeInTheDocument();
  });

  test('Spaces rows show owner, active plans as badges, and an inline visibility control', () => {
    render(<CrdAdminLicensingPage />);
    const row = screen.getByRole('link', { name: 'Climate Lab' }).closest('tr') as HTMLElement;
    expect(within(row).getByText('Deltares')).toBeInTheDocument();
    expect(within(row).getByText('Space Plus')).toBeInTheDocument();
    expect(within(row).getByText('Whiteboards')).toBeInTheDocument();
    expect(within(row).getByLabelText('licensing.visibilityOf:{"name":"Climate Lab"}')).toHaveValue('ACTIVE');
    // A space with no plans says so instead of rendering an empty cell.
    const demo = screen.getByRole('link', { name: 'Demo Space' }).closest('tr') as HTMLElement;
    expect(within(demo).getByText('licensing.noPlans')).toBeInTheDocument();
  });

  test('changing visibility fires A14 with visibility only — never the alias', async () => {
    render(<CrdAdminLicensingPage />);
    const select = screen.getByLabelText('licensing.visibilityOf:{"name":"Climate Lab"}');
    await userEvent.selectOptions(select, 'ARCHIVED');
    expect(updateVisibilityMock).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: 's1', event: 'archive' } })
    );
  });

  test('the manage button on a space opens the space plans dialog', async () => {
    render(<CrdAdminLicensingPage />);
    const row = screen.getByRole('link', { name: 'Climate Lab' }).closest('tr') as HTMLElement;
    await userEvent.click(within(row).getByRole('button', { name: 'licensePlans.manage' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('space plans: Climate Lab');
  });

  test('Organizations tab lists account plans and opens the account dialog with the active ids', async () => {
    render(<CrdAdminLicensingPage />);
    await userEvent.click(screen.getByRole('tab', { name: 'licensing.tabs.organizations' }));
    const row = screen.getByRole('link', { name: 'Deltares' }).closest('tr') as HTMLElement;
    expect(within(row).getByText('Account Plus')).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'licensePlans.manage' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('account plans: Deltares [plan-account-plus]');
    await userEvent.click(screen.getByRole('button', { name: 'revoke' }));
    expect(revokeAccountPlanMock).toHaveBeenCalledWith({ variables: { id: 'pa-plan-account-plus' } });
  });

  test('Users tab shows display names only — never an email — and assigns against the account', async () => {
    render(<CrdAdminLicensingPage />);
    await userEvent.click(screen.getByRole('tab', { name: 'licensing.tabs.users' }));
    const row = screen.getByRole('link', { name: 'Anna Kowalski' }).closest('tr') as HTMLElement;
    expect(row.textContent).not.toMatch(/@/);
    await userEvent.click(within(row).getByRole('button', { name: 'licensePlans.manage' }));
    await userEvent.click(screen.getByRole('button', { name: 'assign' }));
    expect(assignAccountPlanMock).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { target: 'acc-u1', plan: 'plan-account-plus' },
      })
    );
  });

  test('keeps masked accounts visibly unavailable and denies their plan action', async () => {
    accountsQueryMock.mockReturnValueOnce({ data: accountsPage([{ ...organization, account: null }]), loading: false });
    render(<CrdAdminLicensingPage />);
    await userEvent.click(screen.getByRole('tab', { name: 'licensing.tabs.organizations' }));
    const row = screen.getByRole('link', { name: 'Deltares' }).closest('tr') as HTMLElement;
    expect(within(row).getByText('apollo.errors.userMessages.operations.notAvailableYet')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'licensePlans.manage' })).toBeDisabled();
  });

  test('reads licensing users by name through native GraphQL without selecting email', async () => {
    const native = await vi.importActual<typeof import('@/core/apollo/generated-v2/apollo-hooks')>(
      '@/core/apollo/generated-v2/apollo-hooks'
    );
    accountsQueryMock.mockImplementation(native.useNativeLicensingAccountsQuery);
    const nextUser = {
      ...user,
      id: 'u2',
      url: '/user/fixture-two',
      about: { ...user.about, displayName: 'Fixture Two' },
    };
    const { client, requests } = createCapturingClient({
      NativeLicensingAccounts: ({ after }) => accountsPage(after ? [nextUser] : [user], after ? null : 'users-cursor'),
    });
    render(
      <ApolloProvider client={client}>
        <CrdAdminLicensingPage />
      </ApolloProvider>
    );
    await userEvent.click(screen.getByRole('tab', { name: 'licensing.tabs.users' }));
    await screen.findByRole('link', { name: 'Anna Kowalski' });
    await revealSentinels();
    await screen.findByRole('link', { name: 'Fixture Two' });
    expect(screen.getAllByRole('link').map(link => link.textContent)).toEqual(['Anna Kowalski', 'Fixture Two']);
    expect(requests[0].variables).toMatchObject({ type: 'user', first: 10 });
    expect(requests[1].variables).toMatchObject({ type: 'user', first: 10, after: 'users-cursor' });
    expect(requests[0].query).toContain('terms: $search');
    expect(requests[0].query).not.toMatch(/\b(email|nameOrEmail)\b/);
  });

  test('offers no delete and no settings action', () => {
    render(<CrdAdminLicensingPage />);
    expect(screen.queryByRole('button', { name: 'table.delete' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'spaces.editSettings' })).not.toBeInTheDocument();
  });

  describe('Spaces Promote column', () => {
    const promoteLabel = (name: string) => `columns.promoteOf:${JSON.stringify({ name })}`;

    test('shows the stored flag for each space', () => {
      render(<CrdAdminLicensingPage />);
      const headers = screen.getAllByRole('columnheader').map(header => header.textContent);
      expect(headers.slice(-3)).toEqual(['licensing.columns.plans', 'columns.promoteHeader', 'table.actions']);
      expect(screen.getByRole('checkbox', { name: promoteLabel('Climate Lab') })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: promoteLabel('Demo Space') })).not.toBeChecked();
      expect(screen.queryByText('apollo.errors.userMessages.operations.notAvailableYet')).not.toBeInTheDocument();
    });

    test('toggling a box sends the promote mutation for that space', async () => {
      render(<CrdAdminLicensingPage />);
      await userEvent.click(screen.getByRole('checkbox', { name: promoteLabel('Climate Lab') }));
      expect(updatePromoteMock).toHaveBeenCalledWith({ variables: { id: 's1', promote: false } });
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
          <LicensingSpacesList plans={plans} />
        </WithErrorLink>
      );
      await userEvent.click(screen.getByRole('checkbox', { name: promoteLabel('Demo Space') }));
      await waitFor(() => expect(notify).toHaveBeenCalledWith(expect.any(String), 'error', undefined));
    });
  });

  test('Spaces read the native spaces of every status newest first and follow every page', async () => {
    const native = await vi.importActual<typeof import('@/core/apollo/generated-v2/apollo-hooks')>(
      '@/core/apollo/generated-v2/apollo-hooks'
    );
    spacesQueryMock.mockImplementation(native.useLicensingAdminSpacesQuery);
    const { client, requests } = createCapturingClient({
      licensingAdminSpaces: ({ after }) => served(after ? [spaces[1]] : [spaces[0]], after ? null : 'c1'),
    });
    render(
      <ApolloProvider client={client}>
        <LicensingSpacesList plans={plans} />
      </ApolloProvider>
    );
    expect(await screen.findByRole('link', { name: 'Demo Space' })).toBeInTheDocument();
    expect(screen.getAllByRole('link').map(link => link.textContent)).toEqual(['Climate Lab', 'Demo Space']);
    expect(requests.map(request => request.variables.after)).toEqual([undefined, 'c1']);
    expect(requests[0].query).toContain('order: NEWEST');
    expect(requests[0].query).toContain('status: [ACTIVE, DEMO, INACTIVE, ARCHIVED]');
  });
});
