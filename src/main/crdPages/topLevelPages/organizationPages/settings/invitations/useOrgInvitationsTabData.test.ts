import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { useOrgInvitationsTabData } from './useOrgInvitationsTabData';

const mocks = vi.hoisted(() => ({ accept: vi.fn(), decline: vi.fn(), rows: vi.fn() }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2PendingMembershipsQuery: () => ({ loading: false }),
}));
vi.mock('../../publicProfile/useOrgInvitationResponse', () => ({
  useOrgInvitationResponse: () => ({ onAccept: mocks.accept, onDecline: mocks.decline }),
}));
vi.mock('./orgInvitationsMapper', () => ({ mapOrgInvitations: mocks.rows }));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.rows.mockReturnValue([{ id: 'invite-1', spaceDisplayName: 'Space One', canAccept: true, canDecline: true }]);
});

test.each(['accept', 'decline'] as const)('requires confirmation before %s', async action => {
  const { result } = renderHook(() => useOrgInvitationsTabData('org-1'));
  const request = action === 'accept' ? result.current.onRequestAccept : result.current.onRequestDecline;
  act(() => request('invite-1'));
  expect(mocks[action]).not.toHaveBeenCalled();
  const confirmation = action === 'accept' ? result.current.acceptConfirm : result.current.declineConfirm;
  expect(confirmation.pendingSpaceName).toBe('Space One');
  await act(async () => confirmation.onConfirm());
  expect(mocks[action]).toHaveBeenCalledExactlyOnceWith('invite-1');
});

test('never opens a confirmation when the server does not offer the action', () => {
  mocks.rows.mockReturnValue([{ id: 'invite-1', canAccept: false, canDecline: false }]);
  const { result } = renderHook(() => useOrgInvitationsTabData('org-1'));
  act(() => result.current.onRequestAccept('invite-1'));
  expect(result.current.acceptConfirm.pendingId).toBeNull();
  expect(mocks.accept).not.toHaveBeenCalled();
});
