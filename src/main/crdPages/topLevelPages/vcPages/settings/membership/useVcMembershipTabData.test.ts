import { act, renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useVcMembershipTabData } from './useVcMembershipTabData';

const { notify, respond, read } = vi.hoisted(() => ({
  notify: vi.fn(),
  respond: vi.fn(),
  read: {
    pending: [] as {
      id: string;
      actor: { id: string; actorType: string };
      resource: { id: string };
      availableEvents: string[];
    }[],
  },
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcMembershipsQuery: () => ({ data: { viewer: { pendingInvitations: read.pending } }, refetch: vi.fn() }),
  useRemoveVcCommunityMembershipMutation: () => [vi.fn()],
  useV2RespondToRequestMutation: () => [respond],
}));

test('a removed invitation closes the open confirmation without accepting it', async () => {
  read.pending = [
    {
      id: 'invitation',
      actor: { id: 'vc', actorType: 'virtual_contributor' },
      resource: { id: 'space' },
      availableEvents: ['accept'],
    },
  ];
  const { result, rerender } = renderHook(() => useVcMembershipTabData('vc'));
  act(() => result.current.onRequestAccept('invitation'));
  expect(result.current.acceptConfirm.pendingId).toBe('invitation');

  read.pending = [];
  rerender();
  await act(() => result.current.acceptConfirm.onConfirm());

  expect(result.current.acceptConfirm.pendingId).toBeNull();
  expect(notify).toHaveBeenCalledExactlyOnceWith('vc.membership.invitationNoLongerAvailable', 'warning');
  expect(respond).not.toHaveBeenCalled();
});

test('confirms acceptance from VC settings only after the write succeeds', async () => {
  notify.mockClear();
  respond.mockReset();
  read.pending = [
    {
      id: 'invitation',
      actor: { id: 'vc', actorType: 'virtual_contributor' },
      resource: { id: 'space' },
      availableEvents: ['accept'],
    },
  ];
  const { result } = renderHook(() => useVcMembershipTabData('vc'));
  act(() => result.current.onRequestAccept('invitation'));
  await act(() => result.current.acceptConfirm.onConfirm());
  expect(respond).toHaveBeenCalledWith({ variables: { event: 'ACCEPT', id: 'invitation' } });
  expect(notify).toHaveBeenCalledWith('vc.membership.accepted', 'success');
  notify.mockClear();
  respond.mockRejectedValueOnce(new Error('Refused'));
  act(() => result.current.onRequestAccept('invitation'));
  await act(() => result.current.acceptConfirm.onConfirm());
  expect(notify).not.toHaveBeenCalled();
});
