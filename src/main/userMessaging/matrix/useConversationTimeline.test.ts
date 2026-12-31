import { act, renderHook, waitFor } from '@testing-library/react';
import { createClient, EventStatus, EventType, MatrixEvent, MsgType, Room, RoomEvent } from 'matrix-js-sdk';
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

const noReceipts = {
  loadMembersIfNeeded: () => Promise.resolve(true),
  getJoinedMembers: (): { userId: string }[] => [],
  getEventReadUpTo: (_userId: string): string | null => null,
};

// A room holding `total` text events, of which the newest `live` are loaded;
// scrollback loads older ones and, like Synapse, drops the token at the start of the room.
const makeClient = (total: number, live: number) => {
  const all = Array.from({ length: total }, (_, index) => ({
    getId: () => `$${index}`,
    getType: (): string => 'm.room.message',
    getSender: (): string => `@a:${HS}`,
    getTs: () => index,
    getTxnId: (): string | undefined => undefined,
    getOriginalContent: (): Record<string, unknown> => ({ msgtype: 'm.text', body: `m${index}` }),
  }));
  let loadedFrom = total - live;
  let timeline = { getEvents: () => all.slice(loadedFrom) };
  const room = {
    roomId: matrixRoomId,
    oldState: { paginationToken: loadedFrom > 0 ? 'older' : (null as string | null) },
    getLiveTimeline: () => timeline,
    ...noReceipts,
  };
  const scrollback = vi.fn(async (_room: unknown, limit: number) => {
    loadedFrom = Math.max(0, loadedFrom - limit);
    room.oldState.paginationToken = loadedFrom > 0 ? 'older' : null;
  });
  const client = {
    getUserId: () => `@me:${HS}`,
    getRoom: vi.fn((_id: string): typeof room | null => room),
    scrollback,
    on: vi.fn(),
    removeListener: vi.fn(),
  };
  // A gap in sync: the SDK replaces the live timeline with the newest `newLive` events.
  const resetLive = (newLive: number) => {
    timeline = { getEvents: () => all.slice(loadedFrom) };
    loadedFrom = total - newLive;
    room.oldState.paginationToken = loadedFrom > 0 ? 'older' : null;
  };
  return { client, room, scrollback, resetLive };
};

describe('useConversationTimeline', () => {
  it('resolves one unloaded quote through room context, applies its edit and quotes it as deleted on live redaction', async () => {
    const { client, room } = makeClient(0, 0);
    const makeEvent = (id: string, type: string, content: Record<string, unknown>) => ({
      getId: () => id,
      getType: () => type,
      getSender: () => `@a:${HS}`,
      getTs: () => 1,
      getTxnId: (): string | undefined => undefined,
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

    await waitFor(() =>
      expect(result.current.replyPreviews?.get('$old')).toEqual({ excerpt: 'edited', isVoice: false })
    );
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
    expect(result.current.replyPreviews?.get('$old')).toEqual({ deleted: true });
    expect(authedRequest).toHaveBeenCalledOnce();
  });

  it.each(['foreign room', 'denied'])('omits a quote when context is %s', async reason => {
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
            },
          });
    harness.client = { ...client, http: { authedRequest } };
    const { result } = renderHook(() => useConversationTimeline(roomId));
    // Until the lookup answers the quote is pending, not unavailable.
    await waitFor(() => expect(result.current.replyPreviews?.get('$old')).toBeNull());
    await waitFor(() => expect(authedRequest).toHaveBeenCalledOnce());
    await waitFor(() => expect(result.current.replyPreviews?.size).toBe(0));
  });

  it('quotes a parent the server stripped as deleted, without its text', async () => {
    const { client, room } = makeClient(1, 1);
    room.getLiveTimeline().getEvents()[0].getOriginalContent = () => ({
      msgtype: 'm.text',
      body: 'reply',
      'm.relates_to': { 'm.in_reply_to': { event_id: '$old' } },
    });
    const authedRequest = vi.fn().mockResolvedValue({
      event: {
        room_id: matrixRoomId,
        event_id: '$old',
        type: 'm.room.message',
        sender: `@a:${HS}`,
        origin_server_ts: 0,
        content: {},
        unsigned: { redacted_because: { type: 'm.room.redaction', content: {} } },
      },
    });
    harness.client = { ...client, http: { authedRequest } };
    const { result } = renderHook(() => useConversationTimeline(roomId));
    await waitFor(() => expect(result.current.replyPreviews?.get('$old')).toEqual({ deleted: true }));
    expect(result.current.messages.map(({ eventId, body }) => [eventId, body])).toEqual([['$0', 'reply']]);
  });

  it('quotes a stripped parent as deleted though its sender later deleted another message', async () => {
    const { client, room } = makeClient(2, 2);
    const [reply, redaction] = room.getLiveTimeline().getEvents();
    reply.getOriginalContent = () => ({
      msgtype: 'm.text',
      body: 'reply',
      'm.relates_to': { 'm.in_reply_to': { event_id: '$old' } },
    });
    redaction.getType = () => 'm.room.redaction';
    redaction.getOriginalContent = () => ({ redacts: '$unloaded' });
    const authedRequest = vi.fn().mockResolvedValue({
      event: {
        room_id: matrixRoomId,
        event_id: '$old',
        type: 'm.room.message',
        sender: `@a:${HS}`,
        origin_server_ts: 0,
        content: {},
        unsigned: { redacted_because: { type: 'm.room.redaction', content: {} } },
      },
    });
    harness.client = { ...client, http: { authedRequest } };
    const { result } = renderHook(() => useConversationTimeline(roomId));
    await waitFor(() => expect(authedRequest).toHaveBeenCalledOnce());
    await waitFor(() => expect(result.current.replyPreviews?.get('$old')).toEqual({ deleted: true }));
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
              getTxnId: (): string | undefined => undefined,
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
      expect(result.current.loadOlder).toBeUndefined();
      expect(result.current.hasOlder).toBeUndefined();
    } finally {
      unmount();
    }
  });

  it('pages the opened conversation back one page only, and loads older pages on demand', async () => {
    const { client, scrollback } = makeClient(5000, 20);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(scrollback).toHaveBeenCalledExactlyOnceWith(expect.anything(), 100);
    expect(result.current.messages).toHaveLength(120);
    expect(result.current).toMatchObject({ hasOlder: true, isLoadingOlder: false });

    let remains: boolean | undefined;
    await act(async () => {
      remains = await result.current.loadOlder?.();
    });
    expect(remains).toBe(true);
    expect(scrollback).toHaveBeenCalledTimes(2);
    expect(result.current.messages).toHaveLength(220);
    expect(result.current.messages[0].eventId).toBe('$4780');
    expect(result.current.isLoadingOlder).toBe(false);
  });

  it('does not page back on open when the live timeline already holds a page', async () => {
    const { client, scrollback } = makeClient(5000, 150);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(scrollback).not.toHaveBeenCalled();
    expect(result.current.messages).toHaveLength(150);
    expect(result.current.hasOlder).toBe(true);
  });

  it('makes concurrent requests for an older page one request, and shows it loading meanwhile', async () => {
    const { client, scrollback } = makeClient(5000, 150);
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let finish: () => void = () => undefined;
    scrollback.mockImplementationOnce(() => new Promise(resolve => (finish = () => resolve(undefined))));
    let first: Promise<boolean> | undefined;
    let second: Promise<boolean> | undefined;
    act(() => {
      first = result.current.loadOlder?.();
      second = result.current.loadOlder?.();
    });
    expect(second).toBe(first);
    expect(result.current.isLoadingOlder).toBe(true);
    expect(scrollback).toHaveBeenCalledOnce();

    await act(async () => {
      finish();
      await first;
    });
    expect(result.current.isLoadingOlder).toBe(false);
  });

  it('stops at the start of a shorter room and requests nothing more', async () => {
    const { client, scrollback } = makeClient(130, 20);
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toHaveLength(120);
    await act(async () => {
      await expect(result.current.loadOlder?.()).resolves.toBe(false);
    });
    expect(result.current.messages).toHaveLength(130);
    expect(result.current).toMatchObject({ hasOlder: false, isLoadingOlder: false });

    await act(async () => {
      await expect(result.current.loadOlder?.()).resolves.toBe(false);
    });
    expect(scrollback).toHaveBeenCalledTimes(2);
  });

  it('has no older history once a page adds no event, though the token remains', async () => {
    const { client, scrollback } = makeClient(5000, 150);
    scrollback.mockResolvedValueOnce(undefined);
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await expect(result.current.loadOlder?.()).resolves.toBe(false);
    });
    expect(result.current.hasOlder).toBe(false);
  });

  it('keeps the history already loaded when a page fails, and requests no more until the timeline loads again', async () => {
    const { client, scrollback, resetLive } = makeClient(5000, 20);
    scrollback.mockRejectedValueOnce(new Error('M_LIMIT_EXCEEDED'));
    harness.client = client;

    const { result } = renderHook(() => useConversationTimeline(roomId, false));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toHaveLength(20);

    scrollback.mockRejectedValueOnce(new Error('M_LIMIT_EXCEEDED'));
    await act(async () => {
      await expect(result.current.loadOlder?.()).resolves.toBe(false);
    });
    expect(result.current.messages).toHaveLength(20);
    expect(result.current).toMatchObject({ hasOlder: false, isLoadingOlder: false });

    await act(async () => {
      await expect(result.current.loadOlder?.()).resolves.toBe(false);
    });
    expect(scrollback).toHaveBeenCalledTimes(2);

    const onReset = client.on.mock.calls.find(([name]) => name === 'Room.timelineReset')?.[1] as (
      reset: unknown
    ) => void;
    resetLive(10);
    await act(async () => onReset({ roomId: matrixRoomId }));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(scrollback).toHaveBeenCalledTimes(3);
    expect(result.current).toMatchObject({ hasOlder: true, isLoadingOlder: false });
  });

  it('does not take a page that outlived its timeline for the start of the room', async () => {
    const { client, scrollback, resetLive } = makeClient(5000, 150);
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let finish: () => void = () => undefined;
    scrollback.mockImplementationOnce(() => new Promise(resolve => (finish = () => resolve(undefined))));
    let page: Promise<boolean> | undefined;
    act(() => {
      page = result.current.loadOlder?.();
    });
    // A gap in sync replaces the live timeline with one as long as the old one was.
    const onReset = client.on.mock.calls.find(([name]) => name === 'Room.timelineReset')?.[1] as (
      reset: unknown
    ) => void;
    resetLive(150);
    await act(async () => onReset({ roomId: matrixRoomId }));
    await act(async () => {
      finish();
      await page;
    });
    expect(result.current.hasOlder).toBe(true);
  });

  it('does not end paging on a new timeline when a page asked for the old one fails', async () => {
    const { client, scrollback, resetLive } = makeClient(5000, 150);
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let fail: () => void = () => undefined;
    scrollback.mockImplementationOnce(() => new Promise((_, reject) => (fail = () => reject(new Error('refused')))));
    let page: Promise<boolean> | undefined;
    act(() => {
      page = result.current.loadOlder?.();
    });
    const onReset = client.on.mock.calls.find(([name]) => name === 'Room.timelineReset')?.[1] as (
      reset: unknown
    ) => void;
    resetLive(150);
    await act(async () => onReset({ roomId: matrixRoomId }));
    await act(async () => {
      fail();
      await page;
    });
    expect(result.current.hasOlder).toBe(true);
  });

  it('lets a jump to an unloaded quote seek back only while the live timeline holds fewer than HISTORY_DEPTH events', async () => {
    const { client, room } = makeClient(5000, 999);
    // Events that render no message still count towards the bound.
    for (const event of room.getLiveTimeline().getEvents().slice(0, -10)) event.getType = () => 'm.reaction';
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canSeekOlder).toBe(true);

    await act(async () => {
      await result.current.loadOlder?.();
    });
    expect(result.current.messages.length).toBeLessThan(1000);
    expect(result.current.canSeekOlder).toBe(false);
  });

  it('reloads one page, not the full depth, after a gap in sync', async () => {
    const { client, scrollback, resetLive } = makeClient(5000, 20);
    harness.client = client;
    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.loadOlder?.();
    });
    expect(result.current.messages).toHaveLength(220);

    const onReset = client.on.mock.calls.find(([name]) => name === 'Room.timelineReset')?.[1] as (
      reset: unknown
    ) => void;
    resetLive(10);
    await act(async () => onReset({ roomId: matrixRoomId }));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(scrollback).toHaveBeenCalledTimes(3);
    expect(result.current.messages).toHaveLength(110);
    expect(result.current.hasOlder).toBe(true);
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
      getTxnId: (): string | undefined => undefined,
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
      getRoom: () => ({
        ...noReceipts,
        roomId: matrixRoomId,
        oldState: { paginationToken: null },
        getLiveTimeline: () => ({ getEvents: () => events }),
      }),
    };

    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.messages.map(message => message.eventId)).toEqual(['$text']);
    expect(result.current.readUpToEventId).toBe('$blank');
  });

  it('keeps the read marker where it is when the reader sends a message, and moves it for a newer one from someone else', async () => {
    const message = (id: string, sender: string) => ({
      getId: () => id,
      getTxnId: (): string | undefined => undefined,
      getType: () => 'm.room.message',
      getSender: () => sender,
      getTs: () => 0,
      getOriginalContent: () => ({ msgtype: 'm.text', body: id }),
    });
    const events = [message('$hello', `@a:${HS}`)];
    const room = {
      ...noReceipts,
      roomId: matrixRoomId,
      oldState: { paginationToken: null },
      getLiveTimeline: () => ({ getEvents: () => events }),
    };
    const { client } = makeClient(0, 0);
    harness.client = { ...client, getRoom: () => room };

    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.readUpToEventId).toBe('$hello');

    const onTimeline = client.on.mock.calls.find(([name]) => name === 'Room.timeline')?.[1];
    events.push(message('$mine', `@me:${HS}`));
    act(() => onTimeline?.({}, room));
    expect(result.current.messages.map(entry => entry.eventId)).toEqual(['$hello', '$mine']);
    expect(result.current.readUpToEventId).toBe('$hello');

    events.push(message('$reply', `@a:${HS}`));
    act(() => onTimeline?.({}, room));
    expect(result.current.readUpToEventId).toBe('$reply');
  });

  it('marks the reader’s own newest message when the loaded page holds only theirs and older history is not loaded', async () => {
    const message = (id: string) => ({
      getId: () => id,
      getTxnId: (): string | undefined => undefined,
      getType: () => 'm.room.message',
      getSender: () => `@me:${HS}`,
      getTs: () => 0,
      getOriginalContent: () => ({ msgtype: 'm.text', body: id }),
    });
    const events = [message('$mine'), message('$again')];
    const room = {
      ...noReceipts,
      roomId: matrixRoomId,
      oldState: { paginationToken: 'older' as string | null },
      getLiveTimeline: () => ({ getEvents: () => events }),
    };
    const { client } = makeClient(0, 0);
    // The page back loads one more of the reader's messages; the room has more before it.
    const scrollback = vi.fn(async () => {
      events.unshift(message('$first'));
    });
    harness.client = { ...client, getRoom: () => room, scrollback };

    const { result } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(scrollback).toHaveBeenCalled();
    expect(result.current.readUpToEventId).toBe('$again');
  });

  it('makes a ring an entry in a 1:1 conversation only, never in a group where any member could send one', async () => {
    const ring = {
      getId: () => '$ring',
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => `@a:${HS}`,
      getTs: () => 0,
      getTxnId: (): string | undefined => undefined,
      getOriginalContent: () => ({ notification_type: 'ring', lifetime: 1 }),
    };
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({
        ...noReceipts,
        roomId: matrixRoomId,
        oldState: { paginationToken: null },
        getLiveTimeline: () => ({ getEvents: () => [ring] }),
      }),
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
      getTxnId: (): string | undefined => undefined,
      getOriginalContent: () => ({ notification_type: 'ring', lifetime: 60_000 }),
    };
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({
        ...noReceipts,
        roomId: matrixRoomId,
        oldState: { paginationToken: null },
        getLiveTimeline: () => ({ getEvents: () => [ring] }),
      }),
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
      getTxnId: (): string | undefined => undefined,
      getOriginalContent: () => ({ notification_type: 'ring', lifetime: 1 }),
    };
    const { client } = makeClient(0, 0);
    harness.client = {
      ...client,
      getRoom: () => ({
        ...noReceipts,
        roomId: matrixRoomId,
        oldState: { paginationToken: null },
        getLiveTimeline: () => ({ getEvents: () => [ring] }),
      }),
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

  it('follows the receipts of the open room only, and stops when the conversation closes', async () => {
    const { client, room } = makeClient(2, 2);
    for (const event of room.getLiveTimeline().getEvents()) event.getSender = () => `@me:${HS}`;
    let readUpTo: string | null = null;
    room.getJoinedMembers = () => [{ userId: `@me:${HS}` }, { userId: `@a:${HS}` }];
    room.getEventReadUpTo = userId => (userId === `@a:${HS}` ? readUpTo : '$1');
    harness.client = client;
    const { result, unmount } = renderHook(() => useConversationTimeline(roomId, false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.seenBy).toBeUndefined();

    const onReceipt = client.on.mock.calls.find(([name]) => name === 'Room.receipt')?.[1];
    readUpTo = '$0';
    // The client appends the room to every room event it passes on.
    const otherRoom = { roomId: '!other:hs.test' };
    act(() => onReceipt({}, otherRoom, otherRoom));
    expect(result.current.seenBy).toBeUndefined();
    act(() => onReceipt({}, room, room));
    expect(result.current.seenBy).toEqual({ messageId: '$0', readerIds: [`@a:${HS}`] });

    unmount();
    expect(client.removeListener).toHaveBeenCalledWith('Room.receipt', onReceipt);
  });

  it('counts a reader sync did not name once the members have loaded, and goes on without them when that fails', async () => {
    const { client, room } = makeClient(1, 1);
    room.getLiveTimeline().getEvents()[0].getSender = () => `@me:${HS}`;
    room.getEventReadUpTo = userId => (userId === `@a:${HS}` ? '$0' : null);
    let loadMembers = () => {};
    room.loadMembersIfNeeded = () =>
      new Promise(resolve => {
        loadMembers = () => {
          room.getJoinedMembers = () => [{ userId: `@a:${HS}` }];
          resolve(true);
        };
      });
    harness.client = client;
    const { result, unmount } = renderHook(() => useConversationTimeline(roomId, true));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.seenBy).toBeUndefined();
    await act(async () => loadMembers());
    expect(result.current.seenBy).toEqual({ messageId: '$0', readerIds: [`@a:${HS}`] });
    unmount();

    room.loadMembersIfNeeded = () => Promise.reject(new Error('offline'));
    const failed = renderHook(() => useConversationTimeline(roomId, true));
    await waitFor(() => expect(failed.result.current.isLoading).toBe(false));
    expect(failed.result.current.messages).toHaveLength(1);
    expect(failed.result.current.error).toBeUndefined();
  });

  it('does not follow receipts on demand', async () => {
    const { client } = makeClient(1, 1);
    harness.client = { ...client, createMessagesRequest: vi.fn().mockResolvedValue({ chunk: [] }) };
    const { result, unmount } = renderHook(() => useConversationTimeline(roomId, false, true));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.seenBy).toBeUndefined();
    expect(client.on.mock.calls.map(([name]) => name)).not.toContain('Room.receipt');
    unmount();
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

// A real matrix-js-sdk client and Room (default chronological pending-event ordering, as the session client
// uses), with a fake HTTP layer that answers when the test says so.
describe('useConversationTimeline — a message of ours while it is sent', () => {
  const ME = `@me:${HS}`;
  let respond: (status: number, body: object) => void = () => {};

  const realClient = () => {
    const client = createClient({
      baseUrl: 'http://synapse.test',
      userId: ME,
      accessToken: 'token',
      fetchFn: (() =>
        new Promise<Response>(resolve => {
          respond = (status, body) =>
            resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
        })) as typeof fetch,
    });
    const room = new Room(matrixRoomId, client, ME);
    client.store.storeRoom(room);
    // Sync announces a room's events on the client, where the hook listens.
    client.reEmitter.reEmit(room, [RoomEvent.Timeline, RoomEvent.LocalEchoUpdated, RoomEvent.Redaction]);
    harness.client = client;
    return { client, room };
  };
  const send = (client: ReturnType<typeof createClient>, body: string, txnId: string) =>
    client.sendEvent(matrixRoomId, EventType.RoomMessage, { msgtype: MsgType.Text, body }, txnId);
  const rows = (messages: { eventId: string; txnId?: string; body: string; pending?: boolean }[]) =>
    messages.map(({ eventId, txnId, body, pending }) => ({ eventId, txnId, body, pending: Boolean(pending) }));

  it('shows it at once and keeps it as one row until sync has delivered it back', async () => {
    const { client, room } = realClient();
    const { result } = renderHook(() => useConversationTimeline(roomId));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.messages).toEqual([]);

    // Sent: the request has not been answered.
    let sent: Promise<unknown> = Promise.resolve();
    await act(async () => {
      sent = send(client, 'hello', 'txn-a');
    });
    await waitFor(() => expect(result.current.messages).toHaveLength(1));
    const [echo] = room.getLiveTimeline().getEvents();
    expect(echo.status).toBe(EventStatus.SENDING);
    const temporaryId = echo.getId() as string;
    expect(temporaryId.startsWith('~')).toBe(true);
    expect(rows(result.current.messages)).toEqual([
      { eventId: temporaryId, txnId: 'txn-a', body: 'hello', pending: true },
    ]);
    // Nothing is aimed at the temporary id.
    expect(result.current.readUpToEventId).toBeNull();

    // The server answers with the event's id; sync has not delivered it yet.
    await act(async () => {
      respond(200, { event_id: '$server' });
      await sent;
    });
    expect(echo.status).toBe(EventStatus.SENT);
    expect(rows(result.current.messages)).toEqual([
      { eventId: '$server', txnId: 'txn-a', body: 'hello', pending: false },
    ]);
    // The reader's own message is never the read marker: the unread count never includes it.
    expect(result.current.readUpToEventId).toBeNull();

    // Sync delivers it back.
    await act(async () => {
      await room.addLiveEvents(
        [
          new MatrixEvent({
            event_id: '$server',
            type: 'm.room.message',
            sender: ME,
            room_id: matrixRoomId,
            origin_server_ts: 5,
            content: { msgtype: 'm.text', body: 'hello' },
            unsigned: { transaction_id: 'txn-a' },
          }),
        ],
        { addToState: false }
      );
    });
    expect(echo.status).toBeNull();
    expect(rows(result.current.messages)).toEqual([
      { eventId: '$server', txnId: 'txn-a', body: 'hello', pending: false },
    ]);
    expect(result.current.readUpToEventId).toBeNull();
  });

  it('takes it out again when the server refuses it, and never puts the read marker on it', async () => {
    const { client, room } = realClient();
    const { result } = renderHook(() => useConversationTimeline(roomId));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let sent: Promise<unknown> = Promise.resolve();
    await act(async () => {
      sent = send(client, 'refused', 'txn-b');
    });
    await waitFor(() => expect(rows(result.current.messages)).toMatchObject([{ body: 'refused', pending: true }]));
    expect(result.current.readUpToEventId).toBeNull();

    await act(async () => {
      respond(403, { errcode: 'M_FORBIDDEN', error: 'no' });
      await sent.catch(() => {});
    });

    // The SDK keeps the failed event in the timeline, for a retry.
    expect(
      room
        .getLiveTimeline()
        .getEvents()
        .map(event => event.status)
    ).toEqual([EventStatus.NOT_SENT]);
    expect(result.current.messages).toEqual([]);
    expect(result.current.readUpToEventId).toBeNull();
  });

  it('leaves the on-demand path to its own acknowledged writes', async () => {
    const { client } = realClient();
    client.createMessagesRequest = vi.fn().mockResolvedValue({ chunk: [] });
    const { result } = renderHook(() => useConversationTimeline(roomId, false, true));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let sent: Promise<unknown> = Promise.resolve();
    await act(async () => {
      sent = send(client, 'a comment', 'txn-c');
    });
    await act(async () => {
      respond(200, { event_id: '$comment' });
      await sent;
    });

    expect(result.current.messages).toEqual([]);
  });
});
