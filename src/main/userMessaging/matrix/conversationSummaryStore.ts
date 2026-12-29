import type { MatrixClient, MatrixEvent, Room } from 'matrix-js-sdk';
import { useEffect, useSyncExternalStore } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import {
  lastMessageOf,
  newestRingAt,
  type ParsedMessage,
  type RawEvent,
  type RingingRing,
  ringingRingOf,
  ringingUntil,
} from './matrixEvents';
import {
  CLIENT_ACCOUNT_DATA,
  CLIENT_ROOM,
  CLIENT_SYNC,
  FAVOURITE_TAG,
  fetchBackward,
  homeserverOf,
  isFavourite,
  isMuted,
  liveEvents,
  nativeEntityId,
  nativeMatrixId,
  notificationCount,
  ownUserId,
  PUSH_RULES,
  ROOM_LOCAL_ECHO_UPDATED,
  ROOM_REDACTION,
  ROOM_TAGS,
  ROOM_TIMELINE,
  ROOM_TIMELINE_RESET,
  ROOM_UNREAD_NOTIFICATIONS,
  writeMute,
} from './matrixRooms';

type RoomSummary = {
  readonly lastMessage?: ParsedMessage;
  readonly unreadCount: number;
  /** The user has pinned the conversation (its room carries their favourite tag). */
  readonly pinned: boolean;
  /** The user muted the conversation (their override push rule for its room). */
  readonly muted: boolean;
  readonly mutePending?: boolean;
  /** The ring from someone else still ringing there; only where a ring is an entry. */
  readonly ringing?: RingingRing;
  /** When the newest ring from someone else was sent, ringing or not; only where a ring is an entry. */
  readonly ringAt?: number;
};

type Summaries = ReadonlyMap<string, RoomSummary>;

const MAX_CONCURRENT_ROOMS = 10;
// Progressive lookback for a preview, with at most 100 events in each request.
const BATCH_SIZES = [5, 10, 20, 50, 100, 100];

/**
 * Per-conversation latest message, unread count, pin and mute, computed from sync
 * for the rooms some hook currently watches. A room is computed once when
 * first watched (or once its Matrix room appears), then again only when its
 * own timeline changes. The badge follows sync's count; the pin follows room tags, the mute the push rules.
 */
class ConversationSummaryStore {
  private readonly watchers = new Map<string, number>();
  private summaries: Summaries = new Map();
  private readonly listeners = new Set<() => void>();
  private readonly queue: string[] = [];
  private readonly queued = new Set<string>();
  private readonly inFlight = new Set<string>();
  private readonly dirty = new Set<string>();
  // Rooms that changed while nobody watched them.
  private readonly stale = new Set<string>();
  // Pin and mute writes in flight, by `${alkemioRoomId} ${field}`, and whether the setting changed on sync meanwhile.
  private readonly tagWrites = new Map<string, boolean>();
  // Each room's mute as the push rules last synced showed it: a write in flight learns only of a room a sync changed.
  private readonly syncedMutes = new Map<string, boolean>();
  private readonly unreadListeners = new WeakSet<Room>();
  // The rooms where a ring counts as a timeline entry.
  private ringRooms: ReadonlySet<string> = new Set();
  private groupCallRooms: ReadonlySet<string> = new Set();
  // Rooms with a ring still ringing, computed again once it stops.
  private readonly ringEnds = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly client: MatrixClient) {
    client.on(
      ROOM_TIMELINE as never,
      ((_event: MatrixEvent, room: Room | undefined, toStartOfTimeline: boolean) => {
        if (room && !toStartOfTimeline) {
          this.touchMatrixRoom(room.roomId);
        }
      }) as never
    );
    client.on(
      ROOM_TIMELINE_RESET as never,
      ((room: Room | undefined) => {
        if (room) this.touchMatrixRoom(room.roomId);
      }) as never
    );
    client.on(
      ROOM_REDACTION as never,
      ((_event: MatrixEvent, room: Room) => {
        this.touchMatrixRoom(room.roomId);
      }) as never
    );
    client.on(
      ROOM_LOCAL_ECHO_UPDATED as never,
      ((_event: MatrixEvent, room: Room) => {
        this.touchMatrixRoom(room.roomId);
      }) as never
    );
    // A pin made on any of the user's devices arrives as a tags change on sync, a mute as a push rules change.
    // While the user's own write of a setting is in flight, that write owns its field.
    client.on(
      ROOM_TAGS as never,
      ((_event: MatrixEvent, room: Room) => {
        const alkemioRoomId = nativeEntityId(room.roomId, '!', this.client);
        if (alkemioRoomId) {
          this.synced(alkemioRoomId, 'pinned', FAVOURITE_TAG in room.tags);
        }
      }) as never
    );
    client.on(
      CLIENT_ACCOUNT_DATA as never,
      ((event: MatrixEvent) => {
        if (event.getType() !== PUSH_RULES) {
          return;
        }
        // Otherwise a room shows the mute sync gives it.
        for (const [alkemioRoomId, summary] of this.summaries) {
          const matrixRoomId = nativeMatrixId(alkemioRoomId, '!', this.client);
          if (!matrixRoomId) {
            continue;
          }
          const muted = isMuted(this.client, matrixRoomId);
          const changed = this.syncedMutes.get(alkemioRoomId) !== muted;
          this.syncedMutes.set(alkemioRoomId, muted);
          if (changed || (muted !== summary.muted && !this.tagWrites.has(`${alkemioRoomId} muted`))) {
            this.synced(alkemioRoomId, 'muted', muted);
          }
        }
      }) as never
    );
    // A watched room can first appear after the watch starts.
    client.on(
      CLIENT_ROOM as never,
      ((room: Room) => {
        this.touchMatrixRoom(room.roomId);
      }) as never
    );
    client.on(
      CLIENT_SYNC as never,
      ((state: string) => {
        if (state === 'PREPARED') {
          for (const alkemioRoomId of this.watchers.keys()) {
            this.schedule(alkemioRoomId);
          }
        }
      }) as never
    );
  }

  /**
   * Sets the conversations where a call counts as an entry while calls show: the user's 1:1
   * conversations, where the entry is a ring, and their groups, where it is a call that took place.
   * None otherwise. Every summary computed the other way is computed again.
   */
  setRingRooms(ringRooms: ReadonlySet<string>, groupCallRooms: ReadonlySet<string> = new Set()): void {
    const previous = new Set([...this.ringRooms, ...this.groupCallRooms]);
    this.ringRooms = ringRooms;
    this.groupCallRooms = groupCallRooms;
    // Also a room whose first summary is still being computed: it read the previous set.
    for (const alkemioRoomId of new Set([...this.summaries.keys(), ...this.inFlight])) {
      if (previous.has(alkemioRoomId) !== (ringRooms.has(alkemioRoomId) || groupCallRooms.has(alkemioRoomId))) {
        this.invalidate(alkemioRoomId);
      }
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): Summaries => this.summaries;

  watch(alkemioRoomIds: readonly string[]): () => void {
    for (const alkemioRoomId of alkemioRoomIds) {
      const count = this.watchers.get(alkemioRoomId) ?? 0;
      this.watchers.set(alkemioRoomId, count + 1);
      if (count > 0) {
        continue;
      }
      // Watchers re-subscribe whenever the conversation list changes; a room
      // is computed again only if it is new or changed while unwatched.
      if (!this.summaries.has(alkemioRoomId) || this.stale.has(alkemioRoomId)) {
        this.schedule(alkemioRoomId);
      }
    }
    return () => {
      for (const alkemioRoomId of alkemioRoomIds) {
        const count = (this.watchers.get(alkemioRoomId) ?? 1) - 1;
        if (count <= 0) {
          this.watchers.delete(alkemioRoomId);
        } else {
          this.watchers.set(alkemioRoomId, count);
        }
      }
    };
  }

  /** Pins or unpins at once, then writes the user's favourite tag; see `toggle`. */
  togglePin(alkemioRoomId: string): Promise<void> {
    return this.toggle(alkemioRoomId, 'pinned', (matrixRoomId, value) =>
      value
        ? this.client.setRoomTag(matrixRoomId, FAVOURITE_TAG)
        : this.client.deleteRoomTag(matrixRoomId, FAVOURITE_TAG)
    );
  }

  /** Mutes or unmutes at once, then writes or deletes the user's override push rule for the room; see `toggle`. */
  toggleMute(alkemioRoomId: string): Promise<void> {
    return this.toggle(alkemioRoomId, 'muted', (matrixRoomId, value) => writeMute(this.client, matrixRoomId, value));
  }

  /**
   * Flips the field at once, then writes it. Rejects, with the field back as
   * it was, when the room is not known yet or the write fails. A toggle during
   * a write of the same field is ignored, so two writes of it can never reach
   * the homeserver out of order.
   */
  private async toggle(
    alkemioRoomId: string,
    field: 'pinned' | 'muted',
    write: (matrixRoomId: string, value: boolean) => Promise<unknown>
  ): Promise<void> {
    const matrixRoomId = nativeMatrixId(alkemioRoomId, '!', this.client);
    const room = matrixRoomId ? this.client.getRoom(matrixRoomId) : null;
    const summary = this.summaries.get(alkemioRoomId);
    if (!matrixRoomId || !room || !summary) {
      throw new Error(`No Matrix room for conversation room ${alkemioRoomId}`);
    }
    const key = `${alkemioRoomId} ${field}`;
    if (this.tagWrites.has(key)) {
      return;
    }
    const value = !summary[field];
    this.tagWrites.set(key, false);
    this.setTagged(alkemioRoomId, field, value, field === 'muted' ? true : undefined);
    let settled = value;
    try {
      await write(matrixRoomId, value);
    } catch (error) {
      // Back to the value before this toggle: sync may not have caught up with an earlier write yet.
      settled = summary[field];
      throw error;
    } finally {
      // A setting that changed on sync meanwhile wins, whether the write was accepted or refused.
      if (this.tagWrites.get(key)) {
        settled = field === 'pinned' ? FAVOURITE_TAG in room.tags : isMuted(this.client, matrixRoomId);
      }
      this.tagWrites.delete(key);
      this.setTagged(alkemioRoomId, field, settled, field === 'muted' ? false : undefined);
    }
  }

  // A setting arriving on sync: applied, unless the user's own write of it is in flight, which then knows it changed.
  private synced(alkemioRoomId: string, field: 'pinned' | 'muted', value: boolean): void {
    const key = `${alkemioRoomId} ${field}`;
    if (this.tagWrites.has(key)) {
      this.tagWrites.set(key, true);
    } else {
      this.setTagged(alkemioRoomId, field, value);
    }
  }

  private setTagged(alkemioRoomId: string, field: 'pinned' | 'muted', value: boolean, mutePending?: boolean): void {
    const summary = this.summaries.get(alkemioRoomId);
    if (!summary) {
      return;
    }
    const pending = mutePending ?? summary.mutePending;
    if (summary[field] !== value || summary.mutePending !== pending) {
      this.publish(alkemioRoomId, { ...summary, [field]: value, mutePending: pending });
    }
  }

  private publish(alkemioRoomId: string, summary: RoomSummary): void {
    const next = new Map(this.summaries);
    next.set(alkemioRoomId, summary);
    this.summaries = next;
    for (const listener of this.listeners) {
      listener();
    }
  }

  private touchMatrixRoom(matrixRoomId: string): void {
    const alkemioRoomId = nativeEntityId(matrixRoomId, '!', this.client);
    if (alkemioRoomId) {
      this.invalidate(alkemioRoomId);
    }
  }

  private invalidate(alkemioRoomId: string): void {
    if (this.watchers.has(alkemioRoomId)) {
      this.schedule(alkemioRoomId);
    } else if (this.summaries.has(alkemioRoomId)) {
      this.stale.add(alkemioRoomId);
    }
  }

  private schedule(alkemioRoomId: string): void {
    // One computation per room at a time: a change during a run re-runs it
    // afterwards, so an older result can never land after a newer one.
    if (this.inFlight.has(alkemioRoomId)) {
      this.dirty.add(alkemioRoomId);
      return;
    }
    if (!this.queued.has(alkemioRoomId)) {
      this.queued.add(alkemioRoomId);
      this.queue.push(alkemioRoomId);
    }
    this.drain();
  }

  private drain(): void {
    while (this.inFlight.size < MAX_CONCURRENT_ROOMS && this.queue.length > 0) {
      const alkemioRoomId = this.queue.shift() as string;
      this.queued.delete(alkemioRoomId);
      this.inFlight.add(alkemioRoomId);
      void this.compute(alkemioRoomId).finally(() => {
        this.inFlight.delete(alkemioRoomId);
        if (this.dirty.delete(alkemioRoomId)) {
          this.schedule(alkemioRoomId);
        }
        this.drain();
      });
    }
  }

  private async compute(alkemioRoomId: string): Promise<void> {
    const matrixRoomId = nativeMatrixId(alkemioRoomId, '!', this.client);
    const room = matrixRoomId ? this.client.getRoom(matrixRoomId) : null;
    if (!matrixRoomId || !room) {
      return;
    }
    this.stale.delete(alkemioRoomId);
    // The SDK emits count changes on the Room, including syncs with no timeline events.
    if (!this.unreadListeners.has(room)) {
      this.unreadListeners.add(room);
      room.on(ROOM_UNREAD_NOTIFICATIONS, () => {
        const summary = this.summaries.get(alkemioRoomId);
        const unreadCount = notificationCount(room);
        if (summary && summary.unreadCount !== unreadCount) {
          this.publish(alkemioRoomId, { ...summary, unreadCount });
        }
      });
    }
    try {
      const homeserver = homeserverOf(this.client);
      const fetchBatch = fetchBackward(this.client, matrixRoomId);
      const loaded = liveEvents(room);
      // Only a 1:1 call rings. A group call is a timeline entry.
      const withRings = this.ringRooms.has(alkemioRoomId);
      const inGroup = this.groupCallRooms.has(alkemioRoomId);
      // Read before the history is fetched: a ring that stops ringing meanwhile still gets its timer below.
      const now = Date.now();
      const lastMessage = await this.findLastMessage(loaded, fetchBatch, homeserver, {
        withCalls: withRings || inGroup,
        inGroup,
      });
      const unreadCount = notificationCount(room);
      // An existing pin and mute are kept: sync changes and the user's own toggles own them.
      const existing = this.summaries.get(alkemioRoomId);
      const pinned = existing?.pinned ?? isFavourite(room);
      const muted = existing?.muted ?? isMuted(this.client, room.roomId);
      if (!existing) {
        this.syncedMutes.set(alkemioRoomId, isMuted(this.client, room.roomId));
      }
      const ringing = withRings ? ringingRingOf(loaded, ownUserId(this.client), now) : undefined;
      const ringAt = withRings ? newestRingAt(loaded, ownUserId(this.client)) : undefined;
      this.publish(alkemioRoomId, {
        lastMessage,
        unreadCount,
        pinned,
        muted,
        mutePending: existing?.mutePending,
        ringing,
        ringAt,
      });
      // The preview changes when a ring stops even if no event arrives.
      clearTimeout(this.ringEnds.get(alkemioRoomId));
      const until = withRings ? ringingUntil(loaded, now) : undefined;
      if (until === undefined) {
        this.ringEnds.delete(alkemioRoomId);
      } else {
        this.ringEnds.set(
          alkemioRoomId,
          setTimeout(() => this.invalidate(alkemioRoomId), Math.max(0, until - Date.now()))
        );
      }
    } catch {
      // Left as it was; the room's next change recomputes it.
    }
  }

  private async findLastMessage(
    live: RawEvent[],
    fetchBatch: ReturnType<typeof fetchBackward>,
    homeserver: string,
    options: { withCalls: boolean; inGroup: boolean }
  ): Promise<ParsedMessage | undefined> {
    const local = lastMessageOf(live, homeserver, options);
    if (local) {
      return local;
    }
    let from: string | undefined;
    // Oldest first: a ring found further back is judged by everything newer already scanned.
    let scanned = live;
    for (const batchSize of BATCH_SIZES) {
      const { events, end } = await fetchBatch(from, batchSize);
      scanned = [...[...events].reverse(), ...scanned];
      const found = lastMessageOf(scanned, homeserver, options);
      if (found) {
        return found;
      }
      if (!end) {
        return undefined;
      }
      from = end;
    }
    return undefined;
  }
}

const stores = new WeakMap<MatrixClient, ConversationSummaryStore>();

const storeFor = (client: MatrixClient): ConversationSummaryStore => {
  let store = stores.get(client);
  if (!store) {
    store = new ConversationSummaryStore(client);
    stores.set(client, store);
  }
  return store;
};

const EMPTY: Summaries = new Map();
const noSubscription = () => () => {};

/**
 * Latest message, unread count, pin and mute per Alkemio room id, from sync. Undefined
 * while no Matrix client is established.
 */
const useConversationSummaries = (alkemioRoomIds: readonly string[]): Summaries | undefined => {
  const client = useMatrixClient();
  const store = client ? storeFor(client) : null;
  const watchKey = [...alkemioRoomIds].sort().join(',');

  useEffect(() => {
    if (!store || watchKey === '') {
      return;
    }
    return store.watch(watchKey.split(','));
  }, [store, watchKey]);

  const summaries = useSyncExternalStore(store?.subscribe ?? noSubscription, store?.getSnapshot ?? (() => EMPTY));
  return store ? summaries : undefined;
};

/**
 * A conversation's unread count as badges show it: the conversation being
 * viewed counts as read, as it did before its count came from sync, so a new
 * message there does not flash the badge before its read marker lands.
 */
const displayedUnreadCount = (
  summaries: Summaries | undefined,
  alkemioRoomId: string,
  viewedRoomId: string | null | undefined
): number => (alkemioRoomId === viewedRoomId ? 0 : (summaries?.get(alkemioRoomId)?.unreadCount ?? 0));

export type { RoomSummary, Summaries };
export { ConversationSummaryStore, displayedUnreadCount, storeFor, useConversationSummaries };
