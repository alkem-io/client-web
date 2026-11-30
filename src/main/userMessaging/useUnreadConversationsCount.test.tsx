import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  unread: {} as Record<string, number>,
  selectedRoomId: undefined as string | undefined,
  isOpen: true,
}));

// The conversations are the joined native rooms the chat session knows: `!<room id>:<homeserver>`.
const { client, a, b } = vi.hoisted(() => {
  const [a, b, c] = ['a', 'b', 'c'].map(n => `00000000-0000-4000-8000-00000000000${n}`);
  const rooms = [a, b, c].map(id => ({ roomId: `!${id}:hs`, getMyMembership: () => 'join' }));
  const client = {
    getUserId: () => '@me:hs',
    getRooms: () => rooms,
    getAccountData: () => undefined,
    on: () => {},
    off: () => {},
  };
  return { client, a, b };
});
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('./UserMessagingContext', () => ({
  useUserMessagingContext: () => ({ isEnabled: true, isOpen: harness.isOpen, selectedRoomId: harness.selectedRoomId }),
}));
vi.mock('./matrix/conversationSummaryStore', () => ({
  useConversationSummaries: () => null,
  displayedUnreadCount: (_summaries: unknown, roomId: string, selectedRoomId?: string) =>
    roomId === selectedRoomId ? 0 : (harness.unread[roomId] ?? 0),
}));

import { setIncomingCallRooms } from './calls/incomingCallStore';
import { useUnreadConversationsCount } from './useUnreadConversationsCount';

describe('useUnreadConversationsCount', () => {
  afterEach(() => {
    act(() => setIncomingCallRooms(new Map()));
    harness.unread = {};
    harness.selectedRoomId = undefined;
    harness.isOpen = true;
    vi.useRealTimers();
  });

  // First in the file: the startup delay is module state, and this test is the one that spends it.
  it('shares one startup delay: overlapping mounts become ready together, later mounts at once', () => {
    vi.useFakeTimers();
    harness.isOpen = false;
    harness.unread = { [a]: 1, [b]: 3 };

    const header = renderHook(() => useUnreadConversationsCount());
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const homeRow = renderHook(() => useUnreadConversationsCount());
    expect(header.result.current).toBe(0);
    expect(homeRow.result.current).toBe(0);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(header.result.current).toBe(2);
    expect(homeRow.result.current).toBe(2);

    const later = renderHook(() => useUnreadConversationsCount());
    expect(later.result.current).toBe(2);
  });

  it('counts a conversation with a call the user is not in, once even when it also has unread messages', () => {
    harness.unread = { [a]: 2 };
    const { result } = renderHook(() => useUnreadConversationsCount());
    expect(result.current).toBe(1);

    act(() =>
      setIncomingCallRooms(
        new Map([
          [a, null],
          [b, null],
        ])
      )
    );
    expect(result.current).toBe(2);
  });
});
