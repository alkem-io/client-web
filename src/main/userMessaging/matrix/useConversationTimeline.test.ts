import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { appendMatrixSyncRooms } from '@/core/matrix/matrixSyncRooms';

const harness = vi.hoisted(() => ({ client: null as unknown, establishing: false, callsShown: false }));

vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => harness.client,
  useMatrixSessionEstablishing: () => harness.establishing,
}));

vi.mock('../calls/useCallEligibility', () => ({ useCallsShown: () => harness.callsShown }));

import { useConversationTimeline } from './useConversationTimeline';

const HS = 'hs.test';
const roomId = '019435a6-8be3-7d28-a5f2-b05f03f76455';
const matrixRoomId = `!${roomId}:${HS}`;

// A room holding `total` text events, of which the newest `live` are loaded;
// scrollback loads older ones.
const makeClient = (total: number, live: number) => {
  const all = Array.from({ length: total }, (_, index) => ({
    getId: () => `$${index}`,
    getType: (): string => 'm.room.message',
    getSender: (): string => `@a:${HS}`,
    getTs: () => index,
    getOriginalContent: (): Record<string, unknown> => ({ msgtype: 'm.text', body: `m${index}` }),
  }));
  let loadedFrom = total - live;
  const room = { roomId: matrixRoomId, getLiveTimeline: () => ({ getEvents: () => all.slice(loadedFrom) }) };
  const scrollback = vi.fn(async (_room: unknown, limit: number) => {
    loadedFrom = Math.max(0, loadedFrom - limit);
  });
  const client = {
    getUserId: () => `@me:${HS}`,
    getRoom: vi.fn((_id: string): typeof room | null => room),
    scrollback,
    on: vi.fn(),
    removeListener: vi.fn(),
  };
  return { client, room, scrollback };
};

describe('useConversationTimeline', () => {
  it('resolves one unloaded quote through room context, applies its edit and removes it on live redaction', async () => {
    const { client, room } = makeClient(0, 0);
    const makeEvent = (id: string, type: string, content: Record<string, unknown>) => ({
      getId: () => id,
      getType: () => type,
      getSender: () => `@a:${HS}`,
      getTs: () => 1,
      getOriginalContent: () => content,
    });
    const reply = (id: string, target: string) =>
      makeEvent(id, 'm.room.message', { body: 'reply', 'm.relates_to': { 'm.in_reply_to': { event_id: target } } });
    const events = [
      makeEvent('$loaded', 'm.room.message', { body: 'loaded' }),
      reply('$localReply', '$loaded'),
      makeEvent('$olderEdit', 'm.room.message', {
        'm.new_content': { body: 'superseded' },
        'm.relates_to': { rel_type: 'm.replace', event_id: '$old' },
      }),
      reply('$first', '$old'),
      reply('$second', '$old'),
    ];
    room.getLiveTimeline = () => ({ getEvents: () => events });
    const old = {
      room_id: matrixRoomId,
      event_id: '$old',
      type: 'm.room.message',
      sender: `@a:${HS}`,
      origin_server_ts: 0,
      content: { body: 'original' },
    };
    const authedRequest = vi.fn().mockResolvedValue({
      event: {
        ...old,
        unsigned: {
          'm.relations': {
            'm.replace': {
              ...old,
              event_id: '$edit',
              origin_server_ts: 2,
              content: {
                'm.new_content': { body: 'edited' },
                'm.relates_to': { rel_type: 'm.replace', event_id: '$old' },
              },
            },
          },
        },
      },
    });
    harness.client = { ...client, http: { authedRequest } };
    const { result } = renderHook(() => useConversationTimeline(roomId));

    await waitFor(() => expect(result.current.replyPreviews?.get('$old')).toBe('edited'));
    expect(authedRequest).toHaveBeenCalledExactlyOnceWith(
      'GET',
      `/rooms/${encodeURIComponent(matrixRoomId)}/context/%24old`,
      { limit: '0' },
      undefined,
      { abortSignal: expect.any(AbortSignal) }
    );
    expect(result.current.messages.map(message => message.eventId)).toEqual([
      '$loaded',
      '$localReply',
      '$first',
      '$second',
    ]);
    expect(result.current.readUpToEventId).toBe('$second');

    const onRedaction = client.on.mock.calls.find(([event]) => event === 'Room.redaction')?.[1];
    const redact = makeEvent('$redaction', 'm.room.redaction', { redacts: '$old' });
    act(() => {
      events.push(redact);
      onRedaction?.(redact, room);
    });
    expect(result.current.replyPreviews?.has('$old')).toBe(false);
    expect(authedRequest).toHaveBeenCalledOnce();
  });

  it.each(['foreign room', 'redacted', 'denied'])('omits a quote when context is %s', async reason => {
    const { client, room } = makeClient(1, 1);
    room.getLiveTimeline().getEvents()[0].getOriginalContent = () => ({
      msgtype: 'm.text',
      body: 'reply',
      'm.relates_to': { 'm.in_reply_to': { event_id: '$old' } },
    });
    const authedRequest =
      reason === 'denied'
        ? vi.fn().mockRejectedValue(new Error('refused'))
        : vi.fn().mockResolvedValue({
            event: {
              room_id: reason === 'foreign room' ? '!foreign:hs.test' : matrixRoomId,
              event_id: '$old',
              type: 'm.room.message',
              sender: `@a:${HS}`,
              origin_server_ts: 0,
              content: { body: 'hidden' },
              unsigned: reason === 'redacted' ? { redacted_because: {} } : {},
            },
          });
    harness.client = { ...client, http: { authedRequest } };
    const { result } = renderHook(() => useConversationTimeline(roomId));
    await waitFor(() => expect(authedRequest).toHaveBeenCalledOnce());
    expect(result.current.replyPreviews?.size).toBe(0);
  });

  it('shows an acknowledged send before sync and replaces it with one canonical event', async () => {
    const consoleError = vi.spyOn(console, 'error');
    const { client } = makeClient(0, 0);
    client.getRoom.mockReturnValue(null);
    const read = vi.fn().mockResolvedValueOnce({
      chunk: [
        {
          event_id: '$older',
          type: 'm.room.message',
          sender: `@a:${HS}`,
          origin_server_ts: 2,
          content: { body: 'Older' },
        },
      ],
    });
    harness.client = { ...client, createMessagesRequest: read };
    const { result, unmount } = renderHook(() => useConversationTimeline(roomId, false, true));
    try {
      const params = new URLSearchParams();
      appendMatrixSyncRooms(params);
      expect(params.getAll('io.alkemio.rooms')).toEqual([matrixRoomId]);
      await waitFor(() => expect(result.current.messages.map(message => message.eventId)).toEqual(['$older']));
      expect(result.current.truncated).toBe(false);
      expect(read).toHaveBeenCalledWith(matrixRoomId, null, 100, 'b');
      act(() =>
        result.current.acceptSentEvent?.({
          eventId: '$new',
          type: 'm.room.message',
          sender: `@a:${HS}`,
          timestamp: 4,
          content: { body: 'New' },
        })
      );
      expect(result.current.messages).toHaveLength(2);
      expect(result.current.messages[1]).toMatchObject({ eventId: '$new', body: 'New', timestamp: 4 });
      expect(result.current.readUpToEventId).toBe('$older');
      const onRoom = client.on.mock.calls.find(([event]) => event === 'Room')?.[1];
      const live = {
        roomId: matrixRoomId,
        getLiveTimeline: () => ({
          getEvents: () => [
            {
              getId: () => '$new',
              getType: () => 'm.room.message',
              getSender: () => `@a:${HS}`,
              getTs: () => 3,
              getOriginalContent: () => ({ body: 'New' }),
            },
          ],
        }),
      };
      act(() => onRoom?.(live));
      expect(result.current.messages.map(message => message.eventId)).toEqual(['$older', '$new']);
      expect(result.current.messages[1]?.timestamp).toBe(3);
      expect(result.current.readUpToEventId).toBe('$new');
      expect(read).toHaveBeenCalledOnce();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      unmount();
      consoleError.mockRestore();
    }
    const after = new URLSearchParams();
    appendMatrixSyncRooms(after);
    expect(after.has('io.alkemio.rooms')).toBe(false);
  });

  it('tells an on-demand reader when the history stops at the depth instead of the start of the room', async () => {
    const { client } = makeClient(0, 0);
    client.getRoom.mockReturnValue(null);
    let page = 0;
    const read = vi.fn(async (_room: string, _from: string | null, limit: number) => ({
      chunk: Array.from({ length: limit }, (_, index) => ({
        event_id: `$${page}-${index}`,
        type: 'm.room.message',
        sender: `@a:${HS}`,
        origin_server_ts: 1,
        content: { body: 'Comment' },
      })),
      end: `page-${++page}`,
    }));
    harness.client = { ...client, createMessagesRequest: read };
    const { result, unmount } = renderHook(() => useConversationTimeline(roomId, false, true));
    try {
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(read).toHaveBeenCalledTimes(10);
      expect(result.current.messages).toHaveLength(1000);
      expect(result.current.truncated).toBe(true);
    } finally {
      unmount();
    }
  });

  it('pages the opened conversation back to 1,000 events and stops there', async () => {
    const { client, scrollback } = makeClient(5000, 20);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toHaveLength(1000);
    expect(scrollback.mock.calls.reduce((sum, call) => sum + call[1], 0)).toBe(980);
  });

  it('stops at the start of a shorter room', async () => {
    const { client } = makeClient(130, 20);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toHaveLength(130);
  });

  it('keeps the history already loaded when a backfill page fails', async () => {
    const { client, scrollback } = makeClient(5000, 20);
    scrollback.mockRejectedValueOnce(new Error('M_LIMIT_EXCEEDED'));
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toHaveLength(20);
  });

  it('renders nothing for a room that has no Matrix room behind it', async () => {
    const { client, scrollback } = makeClient(10, 10);
    client.getRoom.mockReturnValue(null);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toEqual([]);
    expect(scrollback).not.toHaveBeenCalled();
  });

  it('loads the room when it first appears in sync', async () => {
    const { client, room } = makeClient(30, 30);
    client.getRoom.mockReturnValueOnce(null);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toEqual([]);

    const onRoom = client.on.mock.calls.find(([name]) => name === 'Room')?.[1] as (entered: typeof room) => void;
    act(() => onRoom(room));

    await waitFor(() => expect(result.current.messages).toHaveLength(30));
    expect(client.getRoom).toHaveBeenCalledWith(matrixRoomId);
  });

  it('puts the read marker past a newest message that is not rendered, so it counts as read', async () => {
    const event = (id: string, type: string, content: Record<string, unknown>) => ({
      getId: () => id,
      getType: () => type,
      getSender: () => `@a:${HS}`,
      getTs: () => 0,
      getOriginalContent: () => content,
    });
    const events = [
      event('$text', 'm.room.message', { msgtype: 'm.text', body: 'hello' }),
      // Redacted, or sent blank by a member writing to Synapse directly.
      event('$blank', 'm.room.message', {}),
      event('$reaction', 'm.reaction', { 'm.relates_to': { rel_type: 'm.annotation', event_id: '$text', key: '👍' } }),
    ];
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({ roomId: matrixRoomId, getLiveTimeline: () => ({ getEvents: () => events }) }),
    };

    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.messages.map(message => message.eventId)).toEqual(['$text']);
    expect(result.current.readUpToEventId).toBe('$blank');
  });

  it('makes a ring an entry in a 1:1 conversation only, never in a group where any member could send one', async () => {
    const ring = {
      getId: () => '$ring',
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => `@a:${HS}`,
      getTs: () => 0,
      getOriginalContent: () => ({ notification_type: 'ring', lifetime: 1 }),
    };
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({ roomId: matrixRoomId, getLiveTimeline: () => ({ getEvents: () => [ring] }) }),
    };
    harness.callsShown = true;

    const direct = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(direct.result.current.isLoading).toBe(false));
    expect(direct.result.current.messages.map(message => message.eventId)).toEqual(['$ring']);

    const group = renderHook(() => useConversationTimeline(roomId, true));
    await waitFor(() => expect(group.result.current.isLoading).toBe(false));
    expect(group.result.current.messages).toEqual([]);
    expect(group.result.current.readUpToEventId).toBeNull();
    harness.callsShown = false;
  });

  it('shows a ring once it stops ringing, though no further event arrives', async () => {
    // A controlled clock: the ring cannot stop ringing while the thread is still loading.
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const rungAt = Date.now();
    const ring = {
      getId: () => '$ring',
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => `@a:${HS}`,
      getTs: () => rungAt,
      getOriginalContent: () => ({ notification_type: 'ring', lifetime: 60_000 }),
    };
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({ roomId: matrixRoomId, getLiveTimeline: () => ({ getEvents: () => [ring] }) }),
    };
    harness.callsShown = true;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.messages).toEqual([]);
    expect(result.current.readUpToEventId).toBeNull();

    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(result.current.messages.map(message => message.call?.outcome)).toEqual(['unanswered']);
    expect(result.current.readUpToEventId).toBe('$ring');
    harness.callsShown = false;
  });

  it('shows or hides ring entries in place when calls start or stop showing, without loading again', async () => {
    const ring = {
      getId: () => '$ring',
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => `@a:${HS}`,
      getTs: () => 0,
      getOriginalContent: () => ({ notification_type: 'ring', lifetime: 1 }),
    };
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({ roomId: matrixRoomId, getLiveTimeline: () => ({ getEvents: () => [ring] }) }),
    };

    const { result, rerender } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toEqual([]);
    const subscriptions = client.on.mock.calls.length;

    harness.callsShown = true;
    rerender();
    expect(result.current.messages.map(message => message.eventId)).toEqual(['$ring']);
    expect(result.current.isLoading).toBe(false);
    expect(client.on.mock.calls.length).toBe(subscriptions);
    harness.callsShown = false;
  });

  it('does nothing without an opened conversation or without a Matrix session', () => {
    const { client, scrollback } = makeClient(10, 10);
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(null, false));
    expect(result.current).toEqual({ messages: [], readUpToEventId: null, isLoading: false });
    expect(client.getRoom).not.toHaveBeenCalled();

    harness.client = null;
    harness.establishing = false;
    const { result: noSession } = renderHook(() => useConversationTimeline(roomId, false));
    expect(noSession.current).toEqual({ messages: [], readUpToEventId: null, isLoading: false });
    expect(scrollback).not.toHaveBeenCalled();
  });

  it('shows loading while the Matrix session is being established, and the empty state once it is not', () => {
    harness.client = null;
    harness.establishing = true;
    const { result, rerender } = renderHook(() => useConversationTimeline(roomId, false));
    expect(result.current).toEqual({ messages: [], readUpToEventId: null, isLoading: true });

    harness.establishing = false;
    rerender();
    expect(result.current).toEqual({ messages: [], readUpToEventId: null, isLoading: false });
  });

  it('shows no loading without an opened conversation even while establishing', () => {
    harness.client = null;
    harness.establishing = true;
    const { result } = renderHook(() => useConversationTimeline(null, false));
    expect(result.current).toEqual({ messages: [], readUpToEventId: null, isLoading: false });
    harness.establishing = false;
  });
});
