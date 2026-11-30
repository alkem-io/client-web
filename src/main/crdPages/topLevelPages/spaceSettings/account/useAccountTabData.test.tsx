import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { print } from 'graphql';
import type { MouseEvent, PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { ROUTE_HOME } from '@/domain/platform/routes/constants';
import { useAccountTabData } from './useAccountTabData';

const DAY = 24 * 60 * 60 * 1000;

const assignment = (
  id: string,
  name: string,
  scope: 'SPACE' | 'ACCOUNT',
  sortOrder: number,
  expiresAt: string | null
) => ({
  __typename: 'PlanAssignment',
  id,
  expiresAt,
  plan: { __typename: 'Plan', id: `plan-${id}`, name, scope, sortOrder },
});

type DeleteOutcome = 'deleted' | 'refused';

function setup(planAssignments: ReturnType<typeof assignment>[], deleteOutcome: DeleteOutcome = 'deleted') {
  const requests: Array<{ variables: Record<string, unknown>; query: string }> = [];
  const reply = {
    node: {
      __typename: 'Space',
      id: 'space-1',
      entityType: 'space',
      url: 'https://alkem.io/space-1',
      status: 'ACTIVE',
      host: {
        __typename: 'Organization',
        id: 'org-1',
        actorType: 'organization',
        about: {
          ...aboutFacetFixture([
            { __typename: 'AboutFacet', namespace: 'profile', name: 'avatar', value: { file_id: 'avatar' } },
          ]),
          __typename: 'About',
          displayName: 'Host Org',
        },
      },
      planAssignments,
      can: { __typename: 'SpaceCan', delete: true },
    },
  };
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push({ variables: operation.variables, query: print(operation.query) });
          const timer = setTimeout(() => {
            if (operation.operationName !== 'SpaceSettingsDeleteSpace') observer.next({ data: reply });
            else if (deleteOutcome === 'deleted')
              observer.next({ data: { deleteSpace: { __typename: 'DeleteResult', deletedId: 'space-1' } } });
            else observer.next({ errors: [{ message: 'not available yet', extensions: { code: 'UNAVAILABLE' } }] });
            observer.complete();
          }, 0);
          return () => clearTimeout(timer);
        })
    ),
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <ApolloProvider client={client}>
      <GlobalStateProvider>{children}</GlobalStateProvider>
    </ApolloProvider>
  );
  return { ...renderHook(() => useAccountTabData('space-1'), { wrapper }), requests };
}

describe('useAccountTabData — native Space read', () => {
  it('maps status, host and delete verdict from one space read', async () => {
    const fixture = setup([]);
    await waitFor(() => expect(fixture.result.current.url).toBe('https://alkem.io/space-1'));
    expect(fixture.requests).toHaveLength(1);
    expect(fixture.requests[0].variables).toEqual({ id: 'space-1' });
    expect(fixture.requests[0].query).not.toMatch(/lookup|licensingFramework|activeSubscription/);
    expect(fixture.result.current).toMatchObject({
      visibility: 'active',
      host: { displayName: 'Host Org', avatarUrl: '/api/files/avatar', type: 'organization' },
      canDeleteSpace: true,
      plan: null,
    });
  });

  it('shows the unexpired SPACE plan with the highest sort order and its days left', async () => {
    const inTenDays = new Date(Date.now() + 10 * DAY - 1000).toISOString();
    const fixture = setup([
      assignment('a', 'Free', 'SPACE', 1, null),
      assignment('b', 'Premium', 'SPACE', 3, inTenDays),
      assignment('c', 'Lapsed', 'SPACE', 9, new Date(Date.now() - DAY).toISOString()),
      assignment('d', 'Account plan', 'ACCOUNT', 99, null),
    ]);
    await waitFor(() => expect(fixture.result.current.plan).not.toBeNull());
    expect(fixture.result.current.plan).toEqual({ name: 'Premium', features: [], daysLeft: 10 });
  });
});

describe('useAccountTabData — delete outcome (spec 045 FR-024a)', () => {
  const replace = vi.fn();
  const confirmEvent = () => ({ preventDefault: vi.fn() }) as unknown as MouseEvent<HTMLButtonElement>;

  afterEach(() => {
    vi.unstubAllGlobals();
    replace.mockReset();
  });

  const deleteRequests = (requests: Array<{ query: string }>) =>
    requests.filter(request => request.query.includes('SpaceSettingsDeleteSpace'));

  it('deletes only after confirmation, sends it once while in flight and hard-navigates to Home', async () => {
    vi.stubGlobal('location', { ...window.location, replace });
    const fixture = setup([]);
    await waitFor(() => expect(fixture.result.current.canDeleteSpace).toBe(true));

    act(() => fixture.result.current.onDeleteSpace());
    expect(fixture.result.current.pendingDeleteSpace).toBe(true);
    expect(deleteRequests(fixture.requests)).toHaveLength(0);

    const event = confirmEvent();
    act(() => fixture.result.current.confirmDeleteSpace(event));
    expect(event.preventDefault).toHaveBeenCalled();
    act(() => fixture.result.current.confirmDeleteSpace(confirmEvent()));
    act(() => fixture.result.current.cancelDeleteSpace());
    expect(fixture.result.current.pendingDeleteSpace).toBe(true);

    await waitFor(() => expect(replace).toHaveBeenCalledWith(ROUTE_HOME));
    expect(deleteRequests(fixture.requests)).toHaveLength(1);
  });

  it('closes the dialog and stays on the tab when the delete is refused', async () => {
    vi.stubGlobal('location', { ...window.location, replace });
    const fixture = setup([], 'refused');
    await waitFor(() => expect(fixture.result.current.canDeleteSpace).toBe(true));

    act(() => fixture.result.current.onDeleteSpace());
    act(() => fixture.result.current.confirmDeleteSpace(confirmEvent()));

    await waitFor(() => expect(fixture.result.current.pendingDeleteSpace).toBe(false));
    expect(replace).not.toHaveBeenCalled();
  });
});
