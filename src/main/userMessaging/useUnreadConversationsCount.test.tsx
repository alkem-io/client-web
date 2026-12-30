import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  unread: {} as Record<string, number>,
  selectedRoomId: undefined as string | undefined,
  isOpen: true,
}));

// The conversations are the joined native rooms the chat session knows: `!<room id>:<homeserver>`.
const { client, rooms, a, b } = vi.hoisted(() => {
  const [a, b, c] = ['a', 'b', 'c'].map(n => `00000000-0000-4000-8000-00000000000${n}`);
  const rooms = [a, b, c].map(id => {
    const unreadListeners = new Set<() => void>();
    return {
      roomId: `!${id}:hs`,
      getMyMembership: () => 'join',
      getUnreadNotificationCount: () => harness.unread[id] ?? 0,
      getLiveTimeline: () => ({ getEvents: () => [] }),
      currentState: { getStateEvents: () => [] },
      tags: {},
      on: (event: string, listener: () => void) => {
        if (event === 'Room.UnreadNotifications') unreadListeners.add(listener);
      },
      off: (event: string, listener: () => void) => {
        if (event === 'Room.UnreadNotifications') unreadListeners.delete(listener);
      },
      setUnreadCount: (count: number) => {
        harness.unread[id] = count;
        for (const listener of unreadListeners) listener();
      },
    };
  });
  const client = {
    getUserId: () => '@me:hs',
    getRooms: () => rooms,
    getRoom: (id: string) => rooms.find(room => room.roomId === id),
    getAccountData: () => undefined,
    createMessagesRequest: vi.fn(async () => ({ chunk: [], start: 'recent' })),
    on: () => {},
    off: () => {},
  };
  return { client, rooms, a, b };
});
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('./UserMessagingContext', () => ({
  useUserMessagingContext: () => ({ isEnabled: true, isOpen: harness.isOpen, selectedRoomId: harness.selectedRoomId }),
}));

import { setIncomingCallRooms } from './calls/incomingCallStore';
import { useUnreadConversationsCount } from './useUnreadConversationsCount';

describe('useUnreadConversationsCount', () => {
  afterEach(() => {
    act(() => setIncomingCallRooms(new Map()));
    harness.unread = {};
    harness.selectedRoomId = undefined;
    harness.isOpen = true;
    client.createMessagesRequest.mockClear();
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
    expect(client.createMessagesRequest).not.toHaveBeenCalled();
    expect(header.result.current).toBe(2);
    expect(homeRow.result.current).toBe(2);

    const later = renderHook(() => useUnreadConversationsCount());
    expect(later.result.current).toBe(2);
  });

  it('updates from the SDK unread event with an empty timeline and suppresses the viewed room', () => {
    harness.selectedRoomId = a;
    const { result } = renderHook(() => useUnreadConversationsCount());
    act(() => rooms[0].setUnreadCount(2));
    expect(result.current).toBe(0);
    act(() => rooms[1].setUnreadCount(4));
    expect(result.current).toBe(1);
    act(() => rooms[1].setUnreadCount(0));
    expect(result.current).toBe(0);
    expect(client.createMessagesRequest).not.toHaveBeenCalled();
  });

  it('leaves the excluded conversation out, its call included, and follows the others as they change', () => {
    harness.unread = { [a]: 2 };
    const { result } = renderHook(() => useUnreadConversationsCount(a));
    act(() => setIncomingCallRooms(new Map([[a, null]])));
    expect(result.current).toBe(0);

    act(() => rooms[1].setUnreadCount(4));
    expect(result.current).toBe(1);
    act(() => rooms[1].setUnreadCount(0));
    expect(result.current).toBe(0);

    act(() =>
      setIncomingCallRooms(
        new Map([
          [a, null],
          [b, null],
        ])
      )
    );
    expect(result.current).toBe(1);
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
