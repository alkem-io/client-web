import type { MatrixClient } from 'matrix-js-sdk';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { ConversationSummaryStore } from './conversationSummaryStore';

const HS = 'hs.test';
const ME = `@me:${HS}`;
const roomAId = '019435a6-8be3-7d28-a5f2-b05f03f76455';
const roomBId = '019435a6-8be3-7d28-a5f2-b05f03f76456';
const matrixRoom = (id: string) => `!${id}:${HS}`;

type FakeEvent = { eventId: string; type: string; sender: string; ts: number; content: Record<string, unknown> };

type FakeRoom = {
  roomId: string;
  events: FakeEvent[];
  /** Older history the server has but memory does not. */
  older?: FakeEvent[];
  marker?: string;
  notifications: number;
  tags?: Record<string, object>;
};

// Each /messages call answers with the room as it was when the call was made,
// after that call's delay (the next delay in `delaysMs`, else 0).
const makeClient = (rooms: FakeRoom[], delaysMs: number[] = []) => {
  const handlers = new Map<string, ((...args: unknown[]) => void)[]>();
  let call = 0;
  const createMessagesRequest = vi.fn(async (roomId: string) => {
    const room = rooms.find(candidate => candidate.roomId === roomId) as FakeRoom;
    const chunk = [...(room.older ?? []), ...room.events].reverse().map(event => ({
      event_id: event.eventId,
      type: event.type,
      sender: event.sender,
      origin_server_ts: event.ts,
      content: event.content,
    }));
    await new Promise(resolve => setTimeout(resolve, delaysMs[call++] ?? 0));
    return { chunk };
  });
  const setRoomTag = vi.fn(async () => ({}));
  const deleteRoomTag = vi.fn(async () => ({}));
  const client = {
    getUserId: () => ME,
    on: (name: string, handler: (...args: unknown[]) => void) => {
      handlers.set(name, [...(handlers.get(name) ?? []), handler]);
    },
    getRoom: (roomId: string) => {
      const room = rooms.find(candidate => candidate.roomId === roomId);
      return room
        ? {
            roomId,
            getLiveTimeline: () => ({
              getEvents: () =>
                room.events.map(event => ({
                  getId: () => event.eventId,
                  getType: () => event.type,
                  getSender: () => event.sender,
                  getTs: () => event.ts,
                  getOriginalContent: () => event.content,
                })),
            }),
            getAccountData: () => (room.marker ? { getContent: () => ({ event_id: room.marker }) } : undefined),
            getUnreadNotificationCount: () => room.notifications,
            get tags() {
              return room.tags ?? {};
            },
          }
        : null;
    },
    createMessagesRequest,
    setRoomTag,
    deleteRoomTag,
  };
  const emit = (name: string, ...args: unknown[]) => {
    for (const handler of handlers.get(name) ?? []) handler(...args);
  };
  return { client: client as unknown as MatrixClient, emit, createMessagesRequest, setRoomTag, deleteRoomTag };
};

const text = (eventId: string, body: string, sender = `@other:${HS}`, ts = 1) => ({
  eventId,
  type: 'm.room.message',
  sender,
  ts,
  content: { msgtype: 'm.text', body },
});

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

describe('ConversationSummaryStore', () => {
  it('summarizes each watched native room', async () => {
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'hello')], notifications: 3 };
    const { client } = makeClient([room]);
    const store = new ConversationSummaryStore(client);

    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)).toBeDefined());

    expect(store.getSnapshot().get(roomAId)).toEqual({
      lastMessage: expect.objectContaining({ body: 'hello' }),
      unreadCount: 3,
      pinned: false,
    });
    expect(store.alkemioRoomIdFor(matrixRoom(roomAId))).toBe(roomAId);
  });

  it('summarizes a watched room when sync first delivers it', async () => {
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'hello')], notifications: 0 };
    const rooms: FakeRoom[] = [];
    const { client, emit } = makeClient(rooms);
    const store = new ConversationSummaryStore(client);

    store.watch([roomAId]);
    await settle();
    expect(store.getSnapshot().get(roomAId)).toBeUndefined();

    rooms.push(room);
    emit('Room', { roomId: room.roomId });
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('hello'));
  });

  it('recomputes only the room whose timeline changed', async () => {
    const roomA: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$a1', 'a')], notifications: 0 };
    const roomB: FakeRoom = { roomId: matrixRoom(roomBId), events: [text('$b1', 'b')], notifications: 0 };
    const { client, emit } = makeClient([roomA, roomB]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId, roomBId]);
    await vi.waitFor(() => expect(store.getSnapshot().size).toBe(2));
    const before = store.getSnapshot().get(roomBId);

    roomA.events.push(text('$a2', 'newer'));
    roomA.notifications = 1;
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('newer'));

    expect(store.getSnapshot().get(roomBId)).toBe(before);
  });

  it('a change during a slow computation is recomputed afterwards, so the newest state wins', async () => {
    // Nothing in memory, so every computation fetches the latest message.
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [], older: [text('$1', 'first')], notifications: 1 };
    // The first fetch is slow, the second fast: unguarded, the stale first result would land last.
    const { client, emit, createMessagesRequest } = makeClient([room], [60, 1]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    // Let the first fetch start, but not finish (vi.waitFor polls too slowly for this).
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(createMessagesRequest).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().get(roomAId)).toBeUndefined();

    // Arrives while the first fetch is still in flight.
    room.older?.push(text('$2', 'second'));
    room.notifications = 2;
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);

    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(2));
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(store.getSnapshot().get(roomAId)).toEqual({
      lastMessage: expect.objectContaining({ body: 'second' }),
      unreadCount: 2,
      pinned: false,
    });
    expect(createMessagesRequest).toHaveBeenCalledTimes(2);
  });

  it('shows the homeserver count, never a count walked back to the read marker', async () => {
    // 210 unread messages: more than one /messages page, which the old walk-back undercounted.
    const events = Array.from({ length: 210 }, (_, i) => text(`$${i}`, `m${i}`));
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events, marker: '$none', notifications: 210 };
    const { client, createMessagesRequest } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(210));
    expect(createMessagesRequest).not.toHaveBeenCalled();
  });

  it('ignores rooms nobody watches, and a new homeserver count recomputes the badge', async () => {
    const room: FakeRoom = {
      roomId: matrixRoom(roomAId),
      events: [text('$1', 'x'), text('$2', 'y')],
      notifications: 1,
    };
    const { client, emit } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    const unwatch = store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(1));

    room.notifications = 0;
    emit('Room.UnreadNotifications', {}, { roomId: matrixRoom(roomAId) });
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(0));

    unwatch();
    const snapshot = store.getSnapshot();
    room.events.push(text('$3', 'z'));
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);
    await settle();
    expect(store.getSnapshot()).toBe(snapshot);
    expect(store.alkemioRoomIdFor(matrixRoom(roomAId))).toBeUndefined();
  });

  it('back-paginated events (toward the start) do not trigger a recompute', async () => {
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'x')], notifications: 0 };
    const { client, emit } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)).toBeDefined());
    const snapshot = store.getSnapshot();

    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, true);
    await settle();

    expect(store.getSnapshot()).toBe(snapshot);
  });

  it('re-watching after a list change recomputes only rooms that are new or changed meanwhile', async () => {
    const roomA: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$a1', 'a')], notifications: 0 };
    const roomB: FakeRoom = { roomId: matrixRoom(roomBId), events: [text('$b1', 'b')], notifications: 0 };
    const { client, emit } = makeClient([roomA, roomB]);
    const store = new ConversationSummaryStore(client);
    const unwatch = store.watch([roomAId, roomBId]);
    await vi.waitFor(() => expect(store.getSnapshot().size).toBe(2));
    const before = store.getSnapshot();

    unwatch();
    roomB.events.push(text('$b2', 'b while unwatched'));
    emit('Room.timeline', {}, { roomId: matrixRoom(roomBId) }, false);
    store.watch([roomAId, roomBId]);

    await vi.waitFor(() => expect(store.getSnapshot().get(roomBId)?.lastMessage?.body).toBe('b while unwatched'));
    expect(store.getSnapshot().get(roomAId)).toBe(before.get(roomAId));
  });

  const pinnedRoom = async (tags: Record<string, object> = {}) => {
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'x')], notifications: 0, tags };
    const fake = makeClient([room]);
    const store = new ConversationSummaryStore(fake.client);
    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)).toBeDefined());
    return { room, store, ...fake };
  };
  const pinned = (store: ConversationSummaryStore) => store.getSnapshot().get(roomAId)?.pinned;

  it("a tags change on sync updates the room's pin at once, without recomputing the room", async () => {
    const { room, store, emit, createMessagesRequest } = await pinnedRoom({ 'm.favourite': {} });
    expect(pinned(store)).toBe(true);
    const requests = createMessagesRequest.mock.calls.length;

    emit('Room.tags', {}, { roomId: matrixRoom(roomAId), tags: {} });
    room.tags = {};

    expect(pinned(store)).toBe(false);
    await settle();
    expect(createMessagesRequest).toHaveBeenCalledTimes(requests);
  });

  it('a later timeline change keeps the pin the tags gave', async () => {
    const { room, store, emit } = await pinnedRoom();
    emit('Room.tags', {}, { roomId: matrixRoom(roomAId), tags: { 'm.favourite': {} } });

    room.events = [...room.events, text('$2', 'y', undefined, 2)];
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);

    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('y'));
    expect(pinned(store)).toBe(true);
  });

  it('togglePin pins at once and writes the favourite tag; unpin deletes it', async () => {
    const { store, setRoomTag, deleteRoomTag } = await pinnedRoom();

    const write = store.togglePin(roomAId);
    expect(pinned(store)).toBe(true);
    await write;
    expect(setRoomTag).toHaveBeenCalledWith(matrixRoom(roomAId), 'm.favourite');

    await store.togglePin(roomAId);
    expect(pinned(store)).toBe(false);
    expect(deleteRoomTag).toHaveBeenCalledWith(matrixRoom(roomAId), 'm.favourite');
  });

  it('togglePin takes the pin back and rejects when the homeserver refuses the write', async () => {
    const { store, setRoomTag } = await pinnedRoom();
    setRoomTag.mockRejectedValueOnce(new Error('M_FORBIDDEN'));

    await expect(store.togglePin(roomAId)).rejects.toThrow('M_FORBIDDEN');

    expect(pinned(store)).toBe(false);
  });

  it('a failed unpin right after a pin, before sync echoes the tag, keeps the pin', async () => {
    const { store, deleteRoomTag } = await pinnedRoom();
    await store.togglePin(roomAId);
    deleteRoomTag.mockRejectedValueOnce(new Error('M_LIMIT_EXCEEDED'));

    await expect(store.togglePin(roomAId)).rejects.toThrow();

    expect(pinned(store)).toBe(true);
  });

  it('a failed write leaves the pin as tags that changed meanwhile give it', async () => {
    const { room, store, emit, setRoomTag } = await pinnedRoom();
    let fail: () => void = () => {};
    setRoomTag.mockReturnValueOnce(new Promise((_, reject) => (fail = () => reject(new Error('timeout')))));

    const write = store.togglePin(roomAId);
    room.tags = { 'm.favourite': {} };
    emit('Room.tags', {}, { roomId: matrixRoom(roomAId), tags: room.tags });
    fail();
    await expect(write).rejects.toThrow();

    expect(pinned(store)).toBe(true);
  });

  it('togglePin ignores a second toggle while a write is in flight', async () => {
    const { store, setRoomTag, deleteRoomTag } = await pinnedRoom();
    let finish: () => void = () => {};
    setRoomTag.mockReturnValueOnce(new Promise(resolve => (finish = () => resolve({}))));

    const first = store.togglePin(roomAId);
    await store.togglePin(roomAId);

    expect(pinned(store)).toBe(true);
    expect(deleteRoomTag).not.toHaveBeenCalled();
    finish();
    await first;
  });

  it('togglePin rejects without writing for a room the client does not have', async () => {
    const { client, setRoomTag } = makeClient([]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    await settle();

    await expect(store.togglePin(roomAId)).rejects.toThrow();

    expect(setRoomTag).not.toHaveBeenCalled();
  });

  it('makes a missed call the preview only in a room where a ring is an entry', async () => {
    const ring = {
      eventId: '$ring',
      type: 'org.matrix.msc4075.rtc.notification',
      sender: `@other:${HS}`,
      ts: 2,
      content: { notification_type: 'ring', lifetime: 30_000 },
    };
    const room: FakeRoom = {
      roomId: matrixRoom(roomBId),
      events: [text('$1', 'hello'), ring],
      marker: '$1',
      notifications: 0,
    };
    const { client } = makeClient([room]);
    const store = new ConversationSummaryStore(client);

    store.watch([roomBId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomBId)).toBeDefined());
    expect(store.getSnapshot().get(roomBId)).toMatchObject({ lastMessage: { body: 'hello' }, unreadCount: 0 });

    store.setRingRooms(new Set([roomBId]));
    await vi.waitFor(() =>
      expect(store.getSnapshot().get(roomBId)).toMatchObject({
        lastMessage: { eventId: '$ring', call: { outcome: 'unanswered' } },
        unreadCount: 0,
      })
    );
  });

  it('makes a group call the preview with its length, never an unread or a ring', async () => {
    const started = {
      eventId: '$call',
      type: 'org.matrix.msc4075.rtc.notification',
      sender: `@other:${HS}`,
      ts: 1_000,
      content: { notification_type: 'notification' },
    };
    const left = {
      eventId: '$left',
      type: 'org.matrix.msc3401.call.member',
      sender: `@other:${HS}`,
      ts: 121_000,
      content: {},
    };
    const room: FakeRoom = {
      roomId: matrixRoom(roomBId),
      events: [text('$1', 'hello'), started, left],
      marker: '$1',
      notifications: 0,
    };
    const { client } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    store.setRingRooms(new Set(), new Set([roomBId]));

    store.watch([roomBId]);
    await vi.waitFor(() =>
      expect(store.getSnapshot().get(roomBId)).toMatchObject({
        lastMessage: { eventId: '$call', call: { outcome: 'answered', durationMs: 120_000 } },
        unreadCount: 0,
      })
    );
    expect(store.getSnapshot().get(roomBId)?.ringing).toBeUndefined();
  });

  it('makes a ring the preview and a missed call only once it stops ringing, though no further event arrives', async () => {
    // A controlled clock: the ring cannot stop ringing while the first summary is still being computed.
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const ring = {
      eventId: '$ring',
      type: 'org.matrix.msc4075.rtc.notification',
      sender: `@other:${HS}`,
      ts: Date.now(),
      content: { notification_type: 'ring', lifetime: 60_000 },
    };
    const room: FakeRoom = {
      roomId: matrixRoom(roomBId),
      events: [text('$1', 'hello'), ring],
      marker: '$1',
      notifications: 0,
    };
    const { client } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    store.setRingRooms(new Set([roomBId]));

    store.watch([roomBId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomBId)).toBeDefined());
    expect(store.getSnapshot().get(roomBId)).toMatchObject({
      lastMessage: { body: 'hello' },
      unreadCount: 0,
      ringing: { eventId: '$ring', media: 'video' },
    });

    await vi.advanceTimersByTimeAsync(60_000);
    await vi.waitFor(() =>
      expect(store.getSnapshot().get(roomBId)).toMatchObject({
        lastMessage: { eventId: '$ring', call: { outcome: 'unanswered' } },
        unreadCount: 0,
      })
    );
    expect(store.getSnapshot().get(roomBId)?.ringing).toBeUndefined();
  });
});
