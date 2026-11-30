import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const runEvent = vi.fn();
const notify = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { role?: string }) => (options?.role ? `${key}:${options.role}` : key),
  }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  NativeOrganizationProfileDocument: 'NativeOrganizationProfileDocument',
  V2PendingMembershipsDocument: 'V2PendingMembershipsDocument',
  useV2RespondToRequestMutation: () => [runEvent, { loading: false }],
}));

import { useOrgInvitationResponse } from './useOrgInvitationResponse';

const accepted = (roles: string[] = []) => ({
  data: { respondToRequest: { request: { id: 'x', withheldRoles: roles.map(role => ({ role })) } } },
});

beforeEach(() => {
  vi.clearAllMocks();
  runEvent.mockResolvedValue(accepted());
});

describe('useOrgInvitationResponse — the withheld notice belongs to one answer', () => {
  it('never carries the previous invitation’s warning into the next answer', async () => {
    const onSettled = vi.fn();
    const { result } = renderHook(() => useOrgInvitationResponse(onSettled));

    runEvent.mockResolvedValueOnce(accepted(['admin']));
    await act(async () => {
      await result.current.onAccept('inv-a');
    });
    expect(result.current.withheldNotice).toBe(
      'orgProfile.invitationDialog.withheld:orgProfile.invitationDialog.roleName.admin'
    );
    // The toast outlives the prop-driven close, so the downgrade is never silent.
    expect(notify).toHaveBeenCalledWith(result.current.withheldNotice, 'warning');
    expect(onSettled).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.onAccept('inv-b');
    });
    expect(result.current.withheldNotice).toBeUndefined();
    expect(onSettled).toHaveBeenCalledTimes(2);
  });

  it('hides a notice while a different invitation is on screen', async () => {
    let currentId: string | undefined = 'inv-a';
    const { result, rerender } = renderHook(() => useOrgInvitationResponse(vi.fn(), currentId));

    runEvent.mockResolvedValueOnce(accepted(['owner']));
    await act(async () => {
      await result.current.onAccept('inv-a');
    });
    expect(result.current.withheldNotice).toBeDefined();

    currentId = 'inv-b';
    rerender();
    expect(result.current.withheldNotice).toBeUndefined();
  });

  it('clears explicitly from the dialog close as before', async () => {
    const { result } = renderHook(() => useOrgInvitationResponse(vi.fn()));

    runEvent.mockResolvedValueOnce(accepted(['admin']));
    await act(async () => {
      await result.current.onAccept('inv-a');
    });
    act(() => result.current.clearWithheldNotice());

    expect(result.current.withheldNotice).toBeUndefined();
  });
});

describe('useOrgInvitationResponse — exactly one message per failure', () => {
  // The native client has no global error link: the hook itself reports a failed answer, once.
  it('reports a failed answer exactly once', async () => {
    runEvent.mockRejectedValueOnce(new Error('nope'));
    const onSettled = vi.fn();
    const { result } = renderHook(() => useOrgInvitationResponse(onSettled));

    await act(async () => {
      await result.current.onDecline('inv-a');
    });

    expect(runEvent).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'inv-a', event: 'REJECT' } }));
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('orgProfile.invitationDialog.declineError', 'error');
    expect(onSettled).not.toHaveBeenCalled();
  });
});

describe('useOrgInvitationResponse — every surface showing the invitation is refreshed', () => {
  it('refetches NativeOrganizationProfile, so the profile does not keep a stale "Respond to invitation"', async () => {
    const { result } = renderHook(() => useOrgInvitationResponse(vi.fn()));

    await act(async () => {
      await result.current.onAccept('inv-a');
    });

    expect(runEvent).toHaveBeenCalledWith(
      expect.objectContaining({ refetchQueries: expect.arrayContaining(['NativeOrganizationProfileDocument']) })
    );
  });

  it('refetches the pending membership list after accepting', async () => {
    const { result } = renderHook(() => useOrgInvitationResponse(vi.fn()));

    await act(async () => {
      await result.current.onAccept('inv-a');
    });

    expect(runEvent).toHaveBeenCalledWith(
      expect.objectContaining({ refetchQueries: expect.arrayContaining(['V2PendingMembershipsDocument']) })
    );
  });
});
