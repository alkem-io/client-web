import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { print } from 'graphql';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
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

function setup(planAssignments: ReturnType<typeof assignment>[], url = 'https://alkem.io/space-1') {
  const requests: Array<{ variables: Record<string, unknown>; query: string }> = [];
  const reply = {
    node: {
      __typename: 'Space',
      id: 'space-1',
      entityType: 'space',
      url,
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
            observer.next({ data: reply });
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
  it('displays and copies a Space path as an absolute URL', async () => {
    const path = '/spaces/space-1';
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', Object.create(window.navigator, { clipboard: { value: { writeText } } }));
    try {
      const fixture = setup([], path);
      const url = window.location.origin + path;
      await waitFor(() => expect(fixture.result.current.url).toBe(url));
      expect(await fixture.result.current.onCopyUrl()).toBe(true);
      expect(writeText).toHaveBeenCalledWith(url);
    } finally {
      vi.unstubAllGlobals();
    }
  });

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

it('opens and closes the account confirmation without another space read', async () => {
  const fixture = setup([]);
  await waitFor(() => expect(fixture.result.current.canDeleteSpace).toBe(true));
  act(() => fixture.result.current.onDeleteSpace());
  expect(fixture.result.current.pendingDeleteSpace).toBe(true);
  act(() => fixture.result.current.cancelDeleteSpace());
  expect(fixture.result.current.pendingDeleteSpace).toBe(false);
  expect(fixture.requests).toHaveLength(1);
});
