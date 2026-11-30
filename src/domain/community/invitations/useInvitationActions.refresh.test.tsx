import { ApolloProvider, gql, useQuery } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCapturingClient, type NativeReplies } from '@/main/crdPages/dashboard/nativeTestClient';
import useInvitationActions from './useInvitationActions';

// Upstream useInvitationActions.test.ts (#10611), ported to the native client: membership changes verdicts across
// many reads, so an accept drops the cache (dropCachedQueries) and refetches every read on screen.

const notifyMock = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notifyMock,
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));

// An on-screen read the hand-picked accept refetch list does not cover.
const ProbeDocument = gql`
  query ActiveProbe {
    viewer {
      id
    }
  }
`;

const respondReply = (variables: Record<string, unknown>) => ({
  respondToRequest: {
    __typename: 'MembershipResult',
    request: {
      __typename: 'MembershipRequest',
      id: variables.id,
      state: variables.event === 'ACCEPT' ? 'ACCEPTING' : 'REJECTED',
      availableEvents: [],
      withheldRoles: [],
    },
  },
});

const setup = ({
  failProbeRefetch = false,
  spaceId,
  extraReplies = {},
}: {
  failProbeRefetch?: boolean;
  spaceId?: string;
  extraReplies?: NativeReplies;
} = {}) => {
  let probeCalls = 0;
  const replies: NativeReplies = {
    ...extraReplies,
    V2RespondToRequest: respondReply,
    V2PendingMemberships: () => ({
      viewer: { __typename: 'Viewer', id: 'user-1', pendingInvitations: [], pendingApplications: [] },
    }),
    V2DashboardMembershipProbe: () => ({ spaces: { __typename: 'SpaceConnection', edges: [] } }),
    V2DashboardFeedSpaces: () => ({ spaces: { __typename: 'SpaceConnection', edges: [] } }),
    ActiveProbe: () => {
      probeCalls += 1;
      if (failProbeRefetch && probeCalls > 1) throw new Error('refetch failed');
      return { viewer: { __typename: 'Viewer', id: 'user-1' } };
    },
  };
  const native = createCapturingClient(replies);
  const wrapper = ({ children }: PropsWithChildren) => (
    <ApolloProvider client={native.client}>{children}</ApolloProvider>
  );
  const onAccept = vi.fn();
  const { result } = renderHook(
    () => ({ probe: useQuery(ProbeDocument), actions: useInvitationActions({ onAccept, spaceId }) }),
    { wrapper }
  );
  const probeFetches = () => native.requests.filter(request => request.operationName === 'ActiveProbe').length;
  return { result, onAccept, probeFetches, requests: native.requests, client: native.client };
};

afterEach(() => vi.clearAllMocks());

describe('useInvitationActions refresh after an answer (upstream #10611, native)', () => {
  it('refetches every active query after a successful accept', async () => {
    const { result, onAccept, probeFetches } = setup();
    await waitFor(() => expect(result.current.probe.data).toBeDefined());
    expect(probeFetches()).toBe(1);

    await act(() => result.current.actions.acceptInvitation('invitation-1', '/space-1'));

    expect(onAccept).toHaveBeenCalledWith('/space-1', expect.objectContaining({ id: 'invitation-1' }));
    await waitFor(() => expect(probeFetches()).toBe(2));
  });

  it('does not refetch unrelated active queries after a reject', async () => {
    const { result, requests, probeFetches } = setup();
    await waitFor(() => expect(result.current.probe.data).toBeDefined());

    await act(() => result.current.actions.rejectInvitation('invitation-1'));

    await waitFor(() => expect(requests.map(request => request.operationName)).toContain('V2PendingMemberships'));
    expect(probeFetches()).toBe(1);
  });

  it('keeps a successful accept successful when the refetch fails', async () => {
    const { result, onAccept, probeFetches } = setup({ failProbeRefetch: true });
    await waitFor(() => expect(result.current.probe.data).toBeDefined());

    await act(() => result.current.actions.acceptInvitation('invitation-1', '/space-1'));

    expect(onAccept).toHaveBeenCalledWith('/space-1', expect.objectContaining({ id: 'invitation-1' }));
    await waitFor(() => expect(probeFetches()).toBe(2));
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it('keeps a successful accept successful when the answering space page’s refetch fails', async () => {
    const { result, onAccept, probeFetches } = setup({ failProbeRefetch: true, spaceId: 'space-1' });
    await waitFor(() => expect(result.current.probe.data).toBeDefined());

    await act(() => result.current.actions.acceptInvitation('invitation-1', '/space-1'));

    expect(probeFetches()).toBe(2);
    expect(onAccept).toHaveBeenCalledWith('/space-1', expect.objectContaining({ id: 'invitation-1' }));
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it('stops serving queries cached before the accept that are not on screen', async () => {
    const OffScreenDocument = gql`
      query OffScreenProbe {
        viewer {
          id
        }
      }
    `;
    const { client, result, requests } = setup({
      extraReplies: { OffScreenProbe: () => ({ viewer: { __typename: 'Viewer', id: 'user-1' } }) },
    });
    await client.query({ query: OffScreenDocument });
    const offScreenFetches = () => requests.filter(request => request.operationName === 'OffScreenProbe').length;
    expect(offScreenFetches()).toBe(1);

    await act(() => result.current.actions.acceptInvitation('invitation-1', '/space-1'));
    await client.query({ query: OffScreenDocument });

    expect(offScreenFetches()).toBe(2);
  });

  it('does not serve privileges cached before the accept through an entity a refetch re-linked', async () => {
    const ShellDocument = gql`
      query SpaceShell {
        space {
          id
        }
      }
    `;
    const PrivilegesDocument = gql`
      query SpacePrivilegesProbe {
        space {
          id
          myPrivileges
        }
      }
    `;
    let privileges = ['READ'];
    const native = createCapturingClient({
      V2RespondToRequest: respondReply,
      V2PendingMemberships: () => ({
        viewer: { __typename: 'Viewer', id: 'user-1', pendingInvitations: [], pendingApplications: [] },
      }),
      V2DashboardMembershipProbe: () => ({ spaces: { __typename: 'SpaceConnection', edges: [] } }),
      V2DashboardFeedSpaces: () => ({ spaces: { __typename: 'SpaceConnection', edges: [] } }),
      SpaceShell: () => ({ space: { __typename: 'Space', id: 'space-1' } }),
      SpacePrivilegesProbe: () => ({ space: { __typename: 'Space', id: 'space-1', myPrivileges: privileges } }),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <ApolloProvider client={native.client}>{children}</ApolloProvider>
    );
    await native.client.query({ query: PrivilegesDocument });
    const { result } = renderHook(() => ({ shell: useQuery(ShellDocument), actions: useInvitationActions({}) }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.shell.data).toBeDefined());

    privileges = ['READ', 'CREATE_DISCUSSION'];
    await act(() => result.current.actions.acceptInvitation('invitation-1', '/space-1'));
    // The on-screen query that selects no privileges has been refetched and has re-linked the space.
    await waitFor(() => expect(native.client.readQuery({ query: ShellDocument })).not.toBeNull());
    const { data } = await native.client.query({ query: PrivilegesDocument });

    expect(data.space.myPrivileges).toEqual(['READ', 'CREATE_DISCUSSION']);
  });
});
