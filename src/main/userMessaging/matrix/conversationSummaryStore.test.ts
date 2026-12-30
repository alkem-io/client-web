import { createClient, type MatrixClient, MatrixEvent, NotificationCountType, Room } from 'matrix-js-sdk';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { ConversationSummaryStore } from './conversationSummaryStore';

const HS = 'hs.test';
const ME = `@me:${HS}`;
const roomAId = '019435a6-8be3-7d28-a5f2-b05f03f76455';
const roomBId = '019435a6-8be3-7d28-a5f2-b05f03f76456';
const matrixRoom = (id: string) => `!${id}:${HS}`;

type FakeEvent = {
  eventId: string;
  type: string;
  sender: string;
  ts: number;
  content: Record<string, unknown>;
  /** Set on an event of ours the SDK is still sending, or failed to send. */
  status?: string;
};

type FakeRoom = {
  roomId: string;
  events: FakeEvent[];
  /** Older history the server has but memory does not. */
  older?: FakeEvent[];
  notifications: number;
  tags?: Record<string, object>;
  /** The user's override push rule mutes the room. */
  muted?: boolean;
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
  const addPushRule = vi.fn(async () => ({}));
  const deletePushRule = vi.fn(async () => ({}));
  const client = {
    getUserId: () => ME,
    get pushRules() {
      return {
        global: {
          override: rooms
            .filter(room => room.muted)
            .map(room => ({ rule_id: room.roomId, default: false, enabled: true, actions: [] })),
        },
      };
    },
    on: (name: string, handler: (...args: unknown[]) => void) => {
      handlers.set(name, [...(handlers.get(name) ?? []), handler]);
    },
    getRoom: (roomId: string) => {
      const room = rooms.find(candidate => candidate.roomId === roomId);
      return room
        ? {
            roomId,
            on: () => {},
            getLiveTimeline: () => ({
              getEvents: () =>
                room.events.map(event => ({
                  getId: () => event.eventId,
                  getType: () => event.type,
                  getSender: () => event.sender,
                  getTs: () => event.ts,
                  getTxnId: (): string | undefined => undefined,
                  status: event.status,
                  getOriginalContent: () => event.content,
                })),
            }),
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
    addPushRule,
    deletePushRule,
  };
  const emit = (name: string, ...args: unknown[]) => {
    for (const handler of handlers.get(name) ?? []) handler(...args);
  };
  return {
    client: client as unknown as MatrixClient,
    emit,
    createMessagesRequest,
    setRoomTag,
    deleteRoomTag,
    addPushRule,
    deletePushRule,
  };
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
      muted: false,
    });
  });

  it('previews a message of ours from the moment it is sent, and not one that failed', async () => {
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'hello')], notifications: 0 };
    const { client, emit } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('hello'));

    const mine = { ...text(`~${room.roomId}:txn`, 'on its way', ME, 2), status: 'sending' };
    room.events.push(mine);
    emit('Room.timeline', {}, { roomId: room.roomId });
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('on its way'));
    // The unread count is the server's: our own message never adds to it.
    expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(0);

    mine.status = 'not_sent';
    emit('Room.localEchoUpdated', {}, { roomId: room.roomId });
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('hello'));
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

  it('an edit of the last message changes the preview text but not its time', async () => {
    const original = text('$1', 'helo', `@other:${HS}`, 1_000);
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [original], notifications: 0 };
    const { client, emit } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('helo'));

    room.events.push({
      eventId: '$edit',
      type: 'm.room.message',
      sender: `@other:${HS}`,
      ts: 5_000,
      content: {
        msgtype: 'm.text',
        body: '* hello',
        'm.new_content': { msgtype: 'm.text', body: 'hello' },
        'm.relates_to': { rel_type: 'm.replace', event_id: '$1' },
      },
    });
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);

    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('hello'));
    expect(store.getSnapshot().get(roomAId)?.lastMessage).toMatchObject({ eventId: '$1', timestamp: 1_000 });
  });

  it('finds the latest message after an empty history page with a continuation', async () => {
    const room: FakeRoom = {
      roomId: matrixRoom(roomAId),
      events: [],
      older: [text('$1', 'older message')],
      notifications: 0,
    };
    const { client, createMessagesRequest } = makeClient([room]);
    vi.mocked(client.createMessagesRequest).mockResolvedValueOnce({ chunk: [], start: 'recent', end: 'older' });
    const store = new ConversationSummaryStore(client);

    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('older message'));
    expect(createMessagesRequest).toHaveBeenLastCalledWith(room.roomId, 'older', 10, 'b');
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
    const room: FakeRoom = {
      roomId: matrixRoom(roomAId),
      events: [],
      older: [text('$1', 'first')],
      notifications: 1,
    };
    // Both previews come from history. An older response must not overwrite the newer one.
    const { client, emit, createMessagesRequest } = makeClient([room], [60, 1]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    // Let the first preview request start and remain pending.
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(createMessagesRequest).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().get(roomAId)).toBeUndefined();

    // Arrives while the first walk is still in flight.
    room.older?.push(text('$2', 'second'));
    room.notifications = 2;
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);

    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('second'));
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(store.getSnapshot().get(roomAId)).toEqual({
      lastMessage: expect.objectContaining({ body: 'second' }),
      unreadCount: 2,
      pinned: false,
      muted: false,
    });
    expect(createMessagesRequest).toHaveBeenCalledTimes(2);
  });

  it('uses the SDK room count for badge-only sync changes without fetching history', async () => {
    const client = createClient({ baseUrl: 'https://hs.test', userId: ME, accessToken: 'token' });
    const room = new Room(matrixRoom(roomAId), client, ME);
    client.store.storeRoom(room);
    const history = vi.spyOn(client, 'createMessagesRequest').mockResolvedValue({ chunk: [], start: '' });
    vi.spyOn(room.getLiveTimeline(), 'getEvents').mockReturnValue([
      new MatrixEvent({
        event_id: '$last',
        sender: `@other:${HS}`,
        type: 'm.room.message',
        content: { body: 'latest' },
      }),
    ]);
    room.setUnreadNotificationCount(NotificationCountType.Total, 210);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(210));

    room.setUnreadNotificationCount(NotificationCountType.Total, 0);
    expect(store.getSnapshot().get(roomAId)).toMatchObject({ lastMessage: { body: 'latest' }, unreadCount: 0 });
    expect(history).not.toHaveBeenCalled();
  });

  it('ignores timeline changes in rooms nobody watches', async () => {
    const room: FakeRoom = {
      roomId: matrixRoom(roomAId),
      events: [text('$1', 'x'), text('$2', 'y')],
      notifications: 1,
    };
    const { client, emit } = makeClient([room]);
    const store = new ConversationSummaryStore(client);
    const unwatch = store.watch([roomAId]);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.unreadCount).toBe(1));

    unwatch();
    const snapshot = store.getSnapshot();
    room.events.push(text('$3', 'z'));
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);
    await settle();
    expect(store.getSnapshot()).toBe(snapshot);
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

  const pinnedRoom = async (tags: Record<string, object> = {}, muted = false) => {
    const room: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'x')], notifications: 0, tags, muted };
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

  const muted = (store: ConversationSummaryStore) => store.getSnapshot().get(roomAId)?.muted;
  // The user's push rules as sync delivers them, after the SDK has taken them in.
  const pushRulesSync = (emit: (name: string, ...args: unknown[]) => void) =>
    emit('accountData', { getType: () => 'm.push_rules' });
  const muteRule = {
    actions: [],
    conditions: [{ kind: 'event_match', key: 'room_id', pattern: matrixRoom(roomAId) }],
  };
  const held = () => {
    let settle: { resolve: () => void; reject: (error: Error) => void } = { resolve: () => {}, reject: () => {} };
    const promise = new Promise<object>((resolve, reject) => {
      settle = { resolve: () => resolve({}), reject };
    });
    return { promise, ...settle };
  };

  it("toggleMute mutes at once and writes the room's override push rule, as Element does; unmute deletes it", async () => {
    const { store, addPushRule, deletePushRule, setRoomTag } = await pinnedRoom();

    const write = store.toggleMute(roomAId);
    expect(muted(store)).toBe(true);
    await write;
    expect(addPushRule).toHaveBeenCalledWith('global', 'override', matrixRoom(roomAId), muteRule);

    await store.toggleMute(roomAId);
    expect(muted(store)).toBe(false);
    expect(deletePushRule).toHaveBeenCalledWith('global', 'override', matrixRoom(roomAId));
    expect(setRoomTag).not.toHaveBeenCalled();
  });

  it('toggleMute takes the mute back and rejects when the homeserver refuses the write', async () => {
    const { store, addPushRule } = await pinnedRoom();
    addPushRule.mockRejectedValueOnce(new Error('M_FORBIDDEN'));

    await expect(store.toggleMute(roomAId)).rejects.toThrow('M_FORBIDDEN');

    expect(muted(store)).toBe(false);
    expect(store.getSnapshot().get(roomAId)?.mutePending).toBe(false);
  });

  it('toggleMute ignores a second toggle while a mute write is in flight', async () => {
    const { store, addPushRule, deletePushRule } = await pinnedRoom();
    const write = held();
    addPushRule.mockReturnValueOnce(write.promise);

    const first = store.toggleMute(roomAId);
    await store.toggleMute(roomAId);

    expect(store.getSnapshot().get(roomAId)).toMatchObject({ muted: true, mutePending: true });
    expect(addPushRule).toHaveBeenCalledOnce();
    expect(deletePushRule).not.toHaveBeenCalled();
    write.resolve();
    await first;
    expect(store.getSnapshot().get(roomAId)).toMatchObject({ muted: true, mutePending: false });
  });

  it('a refused unmute keeps the accepted mute when a push rules sync changes only another room', async () => {
    const roomA: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'a')], notifications: 0, tags: {} };
    const roomB: FakeRoom = { roomId: matrixRoom(roomBId), events: [text('$2', 'b')], notifications: 0, tags: {} };
    const { client, emit, deletePushRule } = makeClient([roomA, roomB]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId, roomBId]);
    await vi.waitFor(() => expect(store.getSnapshot().size).toBe(2));
    await store.toggleMute(roomAId); // accepted; this client's push rules have not synced it yet
    const unmute = held();
    deletePushRule.mockReturnValueOnce(unmute.promise);

    const write = store.toggleMute(roomAId);
    roomB.muted = true;
    pushRulesSync(emit);
    unmute.reject(new Error('M_FORBIDDEN'));

    await expect(write).rejects.toThrow('M_FORBIDDEN');
    expect(store.getSnapshot().get(roomAId)?.muted).toBe(true);
    expect(store.getSnapshot().get(roomBId)?.muted).toBe(true);
  });

  it('a mute changed on another device while the write is in flight wins once the write is accepted', async () => {
    const { room, store, emit, addPushRule } = await pinnedRoom();
    const mute = held();
    addPushRule.mockReturnValueOnce(mute.promise);

    const write = store.toggleMute(roomAId);
    room.muted = true; // this write reached the homeserver
    pushRulesSync(emit);
    room.muted = false; // then another device unmuted the room
    pushRulesSync(emit);
    mute.resolve();
    await write;

    expect(muted(store)).toBe(false);
  });

  it('a room shows the mute the next push rules sync gives it, though that sync changes no mute', async () => {
    const { store, emit, addPushRule } = await pinnedRoom();
    const mute = held();
    addPushRule.mockReturnValueOnce(mute.promise);

    const write = store.toggleMute(roomAId);
    pushRulesSync(emit); // this write reached the homeserver, then another device unmuted the room, both in one sync
    mute.resolve();
    await write;
    expect(muted(store)).toBe(true);

    pushRulesSync(emit);
    expect(muted(store)).toBe(false);
  });

  it('an accepted mute stays when a push rules sync changes only another room while it is written', async () => {
    const roomA: FakeRoom = { roomId: matrixRoom(roomAId), events: [text('$1', 'a')], notifications: 0, tags: {} };
    const roomB: FakeRoom = { roomId: matrixRoom(roomBId), events: [text('$2', 'b')], notifications: 0, tags: {} };
    const { client, emit, addPushRule } = makeClient([roomA, roomB]);
    const store = new ConversationSummaryStore(client);
    store.watch([roomAId, roomBId]);
    await vi.waitFor(() => expect(store.getSnapshot().size).toBe(2));
    const mute = held();
    addPushRule.mockReturnValueOnce(mute.promise);

    const write = store.toggleMute(roomAId);
    roomB.muted = true;
    pushRulesSync(emit); // read before this write reached the homeserver
    mute.resolve();
    await write;

    expect(store.getSnapshot().get(roomAId)?.muted).toBe(true);
  });

  it('a push rules change on sync sets the mute and leaves the pin; a tags change sets the pin and leaves the mute', async () => {
    const { room, store, emit } = await pinnedRoom();

    room.muted = true;
    pushRulesSync(emit);
    expect(store.getSnapshot().get(roomAId)).toMatchObject({ muted: true, pinned: false });

    const other = await pinnedRoom({}, true);
    other.room.tags = { 'm.favourite': {} };
    other.emit('Room.tags', {}, other.room);
    expect(other.store.getSnapshot().get(roomAId)).toMatchObject({ pinned: true, muted: true });
  });

  it('a room tag is not a mute: only the push rule is', async () => {
    const { room, store, emit } = await pinnedRoom();

    room.tags = { 'io.alkemio.muted': {} };
    emit('Room.tags', {}, room);
    expect(muted(store)).toBe(false);
  });

  it('a room whose override rule already mutes it when first watched is muted (a reload)', async () => {
    const { store } = await pinnedRoom({}, true);

    expect(muted(store)).toBe(true);
    expect(pinned(store)).toBe(false);
  });

  it('a mute is written while a pin write is in flight', async () => {
    const { store, setRoomTag, addPushRule } = await pinnedRoom();
    const pinWrite = held();
    setRoomTag.mockReturnValueOnce(pinWrite.promise);

    const pin = store.togglePin(roomAId);
    await store.toggleMute(roomAId);

    expect(addPushRule).toHaveBeenCalledWith('global', 'override', matrixRoom(roomAId), muteRule);
    expect(store.getSnapshot().get(roomAId)).toMatchObject({ pinned: true, muted: true });
    pinWrite.resolve();
    await pin;
  });

  it('a mute echo during a pin write sets the mute and keeps the pending pin', async () => {
    const { room, store, emit, setRoomTag } = await pinnedRoom();
    const pinWrite = held();
    setRoomTag.mockReturnValueOnce(pinWrite.promise);

    const pin = store.togglePin(roomAId);
    room.muted = true;
    pushRulesSync(emit);

    expect(store.getSnapshot().get(roomAId)).toMatchObject({ pinned: true, muted: true });
    pinWrite.resolve();
    await pin;
  });

  it('a pin echo during a mute write sets the pin and keeps the pending mute', async () => {
    const { room, store, emit, addPushRule } = await pinnedRoom();
    const muteWrite = held();
    addPushRule.mockReturnValueOnce(muteWrite.promise);

    const mute = store.toggleMute(roomAId);
    room.tags = { 'm.favourite': {} };
    emit('Room.tags', {}, room);

    expect(store.getSnapshot().get(roomAId)).toMatchObject({ pinned: true, muted: true });
    muteWrite.resolve();
    await mute;
  });

  it('a failed mute write leaves the mute as push rules that changed meanwhile give it', async () => {
    const { room, store, emit, addPushRule } = await pinnedRoom();
    const muteWrite = held();
    addPushRule.mockReturnValueOnce(muteWrite.promise);

    const mute = store.toggleMute(roomAId);
    room.muted = true;
    pushRulesSync(emit);
    muteWrite.reject(new Error('timeout'));
    await expect(mute).rejects.toThrow();

    expect(muted(store)).toBe(true);
  });

  it('a mute survives a recompute before its push rule syncs back, and so does an unmute', async () => {
    const { room, store, emit, addPushRule, deletePushRule } = await pinnedRoom();
    const muteWrite = held();
    addPushRule.mockReturnValueOnce(muteWrite.promise);

    const mute = store.toggleMute(roomAId);
    room.events = [...room.events, text('$2', 'y', undefined, 2)];
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('y'));
    expect(muted(store)).toBe(true);
    muteWrite.resolve();
    await mute;

    room.muted = true;
    const unmuteWrite = held();
    deletePushRule.mockReturnValueOnce(unmuteWrite.promise);
    const unmute = store.toggleMute(roomAId);
    room.events = [...room.events, text('$3', 'z', undefined, 3)];
    emit('Room.timeline', {}, { roomId: matrixRoom(roomAId) }, false);
    await vi.waitFor(() => expect(store.getSnapshot().get(roomAId)?.lastMessage?.body).toBe('z'));
    expect(muted(store)).toBe(false);
    unmuteWrite.resolve();
    await unmute;
  });

  it('shows a missed call in the preview without incrementing the sync badge', async () => {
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
