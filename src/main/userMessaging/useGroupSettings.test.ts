import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useGroupSettings } from '@/main/crdPages/unifiedChat/useGroupSettings';

const room = '11111111-1111-4111-8111-111111111111';
const member = '22222222-2222-4222-8222-222222222222';
const mxid = `!${room}:hs.example`;
const mxc = 'mxc://hs.example/avatar';
const initial = { displayName: 'Group', avatarUrl: '' };
const levels = { users: { '@44444444-4444-4444-8444-444444444444:hs.example': 100 } };
const client = {
  on: vi.fn(),
  off: vi.fn(),
  getRoom: () => ({ currentState: { getStateEvents: () => ({ getContent: () => levels }) } }),
  getUserId: () => '@44444444-4444-4444-8444-444444444444:hs.example',
  invite: vi.fn().mockResolvedValue({}),
  kick: vi.fn().mockResolvedValue({}),
  setRoomName: vi.fn().mockResolvedValue({ event_id: '$name' }),
  sendStateEvent: vi.fn().mockResolvedValue({ event_id: '$avatar' }),
};
const upload = vi.fn().mockResolvedValue(mxc);
const revoke = vi.fn();

vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('@/core/apollo/hooks/useReportedQueryError', () => ({ useReportedQueryError: () => {} }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({ useCurrentUserContext: () => ({}) }));
vi.mock('@/domain/common/visual/v2/useVisualConstraints', () => ({
  useVisualConstraints: () => ({ constraintsFor: () => undefined }),
}));
vi.mock('@/main/userMessaging/matrix/nativeRoomMedia', () => ({
  uploadNativeRoomMedia: (...args: unknown[]) => upload(...args),
}));
vi.mock('@/main/crdPages/unifiedChat/useChatRecipientDirectory', () => ({
  useChatRecipientDirectory: () => ({ searchResults: [], loading: false }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = () => 'blob:avatar';
      static revokeObjectURL = revoke;
    }
  );
});
afterEach(() => vi.unstubAllGlobals());

test('adds and removes group participants through the room Matrix routes', async () => {
  const { result } = renderHook(() => useGroupSettings(room, [], initial));
  act(() => result.current.openDialog());
  await act(async () => {
    await result.current.onAddMember?.(member);
    await result.current.onRemoveMember?.(member);
  });
  expect(client.invite).toHaveBeenCalledExactlyOnceWith(mxid, `@${member}:hs.example`);
  expect(client.kick).toHaveBeenCalledExactlyOnceWith(mxid, `@${member}:hs.example`);
});

test('a late removal refusal cannot surface after settings is closed and reopened', async () => {
  const request = Promise.withResolvers<unknown>();
  client.kick.mockReturnValueOnce(request.promise);
  const { result } = renderHook(() => useGroupSettings(room, [], initial));
  act(() => result.current.openDialog());
  const removal = result.current.onRemoveMember?.(member);

  act(() => result.current.onOpenChange(false));
  act(() => result.current.openDialog());
  await act(async () => {
    request.reject(new Error('Removal refused'));
    await removal;
  });

  expect(result.current.open).toBe(true);
  expect(result.current.updateError).toBeUndefined();
});

test('changing rooms releases a pending save without closing the new settings', async () => {
  const request = Promise.withResolvers<{ event_id: string }>();
  client.setRoomName.mockReturnValueOnce(request.promise);
  const { result, rerender } = renderHook(({ id }) => useGroupSettings(id, [], initial), {
    initialProps: { id: room },
  });
  act(() => result.current.openDialog());
  act(() => {
    void result.current.onSave?.('New name');
  });
  expect(result.current.saving).toBe(true);

  rerender({ id: '33333333-3333-4333-8333-333333333333' });
  expect(result.current.saving).toBe(false);
  await act(async () => request.resolve({ event_id: '$name' }));
  expect(result.current.open).toBe(true);
});

test('stages the cropped avatar and applies native name and avatar only on Save', async () => {
  const { result } = renderHook(() => useGroupSettings(room, [], initial));
  const file = new File(['image'], 'avatar.png', { type: 'image/png' });
  act(() => result.current.openDialog());
  await act(async () => result.current.onCropSave(file));
  expect(upload).toHaveBeenCalledExactlyOnceWith(client, file, expect.any(AbortSignal));
  expect(result.current.avatarUrl).toBe('blob:avatar');
  expect(client.sendStateEvent).not.toHaveBeenCalled();
  await act(async () => result.current.onSave?.(' New name '));
  expect(client.setRoomName).toHaveBeenCalledExactlyOnceWith(mxid, 'New name');
  expect(client.sendStateEvent).toHaveBeenCalledExactlyOnceWith(mxid, 'm.room.avatar', { url: mxc });
  expect(result.current.open).toBe(false);
  expect(revoke).toHaveBeenCalledWith('blob:avatar');
});

test('clearing the group name sends an empty name', async () => {
  const { result } = renderHook(() => useGroupSettings(room, [], initial));
  act(() => result.current.openDialog());
  await act(async () => result.current.onSave?.('  '));
  expect(client.setRoomName).toHaveBeenCalledExactlyOnceWith(mxid, '');
  expect(client.sendStateEvent).not.toHaveBeenCalled();
});

test('saving an unnamed group with its name still empty sends no name', async () => {
  const { result } = renderHook(() => useGroupSettings(room, [], { displayName: '', avatarUrl: '' }));
  act(() => result.current.openDialog());
  await act(async () => result.current.onSave?.(''));
  expect(client.setRoomName).not.toHaveBeenCalled();
  expect(result.current.open).toBe(false);
});
