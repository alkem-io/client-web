/**
 * @vitest-environment jsdom
 */
import { ApolloClient, ApolloLink, ApolloProvider, gql, Observable, useQuery } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { V2MembershipSnapshotDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { useRefreshOnMembershipChange } from './useRefreshOnMembershipChange';
import { createV2Cache } from './v2/createV2ApolloClient';

const harness = vi.hoisted(() => ({ isAuthenticated: true }));

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: harness.isAuthenticated }),
}));

// Stands in for any query on screen, e.g. one carrying comment privileges.
const ProbeDocument = gql`
  query ActiveProbe {
    platform {
      id
    }
  }
`;

const CacheOnlyProbe = gql`
  query CacheOnlyProbe {
    platform { id }
  }
`;

let visibility: DocumentVisibilityState = 'hidden';

const fireVisibilityChange = (state: DocumentVisibilityState) => {
  visibility = state;
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
};

const setup = ({ cached = true, failChecks = false } = {}) => {
  const server = { membershipIds: ['membership-1'], roles: ['member'], invitations: 0, failChecks, failProbe: false };
  const operations: string[] = [];
  const snapshot = () => ({
    viewer: {
      __typename: 'Viewer',
      id: 'viewer',
      actor: {
        __typename: 'User',
        id: 'user-1',
        memberships: server.membershipIds.map(id => ({
          __typename: 'SpaceMembership',
          roles: server.roles,
          space: { __typename: 'Space', id },
        })),
      },
      pendingInvitations: Array.from({ length: server.invitations }, (_, i) => ({
        __typename: 'MembershipRequest',
        id: `invitation-${i + 1}`,
      })),
    },
  });
  const link = new ApolloLink(
    operation =>
      new Observable(observer => {
        operations.push(operation.operationName);
        if (operation.operationName === 'ActiveProbe' ? server.failProbe : server.failChecks) {
          observer.error(new Error('network down'));
          return;
        }
        observer.next({
          data:
            operation.operationName === 'V2MembershipSnapshot'
              ? snapshot()
              : { platform: { __typename: 'Platform', id: 'platform-1' } },
        });
        observer.complete();
      })
  );
  const client = new ApolloClient({ link, cache: createV2Cache() });
  if (cached) client.writeQuery({ query: V2MembershipSnapshotDocument, data: snapshot() });
  const wrapper = ({ children }: { children: ReactNode }) => createElement(ApolloProvider, { client, children });
  const { result } = renderHook(
    () => {
      useRefreshOnMembershipChange();
      useQuery(CacheOnlyProbe, { fetchPolicy: 'cache-only' });
      return useQuery(ProbeDocument);
    },
    { wrapper }
  );
  const fetches = (name: string) => operations.filter(operation => operation === name).length;
  return { server, client, result, fetches };
};

beforeEach(() => {
  harness.isAuthenticated = true;
  visibility = 'hidden';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useRefreshOnMembershipChange', () => {
  it('refetches what is on screen when a membership was added while away', async () => {
    const { server, result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());

    server.membershipIds = ['membership-1', 'membership-2'];
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));
    expect(fetches('CacheOnlyProbe')).toBe(0);
    expect(result.current.data).toBeDefined();
  });

  it('notices a second membership change after its own refresh dropped the cache', async () => {
    const { server, result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());
    vi.useFakeTimers({ toFake: ['Date'] });

    server.membershipIds = ['membership-1', 'membership-2'];
    fireVisibilityChange('visible');
    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));

    fireVisibilityChange('hidden');
    vi.advanceTimersByTime(5_000);
    server.membershipIds = ['membership-1', 'membership-2', 'membership-3'];
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(3));
  });

  it('notices a membership change after an accept dropped the cache', async () => {
    const { server, client, result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());

    // What accepting an invitation does (useInvitationActions).
    await act(() =>
      client.refetchQueries({
        updateCache: cache => {
          cache.evict({ id: 'ROOT_QUERY' });
        },
      })
    );
    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));

    server.membershipIds = ['membership-1', 'membership-2'];
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(3));
  });

  it('skips the initial membership read and refreshes on the first foreground when it has no cached snapshot', async () => {
    const { result, fetches } = setup({ cached: false });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fetches('V2MembershipSnapshot')).toBe(0);

    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));
    expect(fetches('V2MembershipSnapshot')).toBe(1);
  });

  it('refreshes on the first successful check after a failed foreground check without a cached snapshot', async () => {
    const { server, result, fetches } = setup({ cached: false, failChecks: true });
    await waitFor(() => expect(result.current.data).toBeDefined());
    vi.useFakeTimers({ toFake: ['Date'] });
    fireVisibilityChange('visible');
    await waitFor(() => expect(fetches('V2MembershipSnapshot')).toBe(1));
    expect(fetches('ActiveProbe')).toBe(1);

    server.failChecks = false;
    fireVisibilityChange('hidden');
    vi.advanceTimersByTime(5_000);
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));
  });

  it('retries a refresh that failed, even when nothing changed since', async () => {
    const { server, result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());
    vi.useFakeTimers({ toFake: ['Date'] });

    server.membershipIds = ['membership-1', 'membership-2'];
    server.failProbe = true;
    fireVisibilityChange('visible');
    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));

    server.failProbe = false;
    fireVisibilityChange('hidden');
    vi.advanceTimersByTime(5_000);
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(3));
  });

  it('refetches what is on screen when a role on an existing membership changed while away', async () => {
    const { server, result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());

    server.roles = ['member', 'lead'];
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));
  });

  it('refetches what is on screen when an invitation arrived while away', async () => {
    const { server, result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());

    server.invitations = 1;
    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('ActiveProbe')).toBe(2));
  });

  it('checks but leaves the screen alone when nothing changed', async () => {
    const { result, fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    await waitFor(() => expect(result.current.data).toBeDefined());

    fireVisibilityChange('visible');

    await waitFor(() => expect(fetches('V2MembershipSnapshot')).toBe(1));
    expect(fetches('ActiveProbe')).toBe(1);
  });

  it('checks at most once per 5 s', async () => {
    const { fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);
    vi.useFakeTimers({ toFake: ['Date'] });

    fireVisibilityChange('visible');
    fireVisibilityChange('hidden');
    vi.advanceTimersByTime(4_000);
    fireVisibilityChange('visible');
    await waitFor(() => expect(fetches('V2MembershipSnapshot')).toBe(1));

    fireVisibilityChange('hidden');
    vi.advanceTimersByTime(1_000);
    fireVisibilityChange('visible');
    await waitFor(() => expect(fetches('V2MembershipSnapshot')).toBe(2));
  });

  it('does nothing while the page is hidden', async () => {
    const { fetches } = setup();
    expect(fetches('V2MembershipSnapshot')).toBe(0);

    fireVisibilityChange('hidden');
    await new Promise(resolve => setTimeout(resolve, 20));

    expect(fetches('V2MembershipSnapshot')).toBe(0);
  });

  it('does nothing for anonymous users', async () => {
    harness.isAuthenticated = false;
    const { fetches } = setup();

    fireVisibilityChange('visible');
    await new Promise(resolve => setTimeout(resolve, 20));

    expect(fetches('V2MembershipSnapshot')).toBe(0);
  });
});
