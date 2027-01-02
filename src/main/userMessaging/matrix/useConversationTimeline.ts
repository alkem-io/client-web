import type { MatrixEvent, Room } from 'matrix-js-sdk';
import { useEffect, useRef, useState } from 'react';
import { useMatrixClient, useMatrixSessionEstablishing } from '@/core/matrix/activeClient';
import { retainMatrixSyncRoom } from '@/core/matrix/matrixSyncRooms';
import { isVoiceOnly } from '@/crd/components/comment/messageText';
import { useCallsShown } from '../calls/useCallEligibility';
import { newestEntryId, type ParsedMessage, projectMessages, type RawEvent, ringingUntil } from './matrixEvents';
import {
  CLIENT_ROOM,
  fetchBackward,
  HISTORY_DEPTH,
  HISTORY_PAGE_SIZE,
  homeserverOf,
  liveEvents,
  nativeMatrixId,
  ownUserId,
  ROOM_LOCAL_ECHO_UPDATED,
  ROOM_RECEIPT,
  ROOM_REDACTION,
  ROOM_TIMELINE,
  ROOM_TIMELINE_RESET,
  readReplyContext,
  readRoomHistory,
} from './matrixRooms';
import { type SeenBy, seenByOf } from './seenBy';

/** A quoted parent that is not loaded: its text, or that its sender deleted it. */
type ReplyPreview = { readonly excerpt?: string; readonly isVoice?: boolean; readonly deleted?: boolean };

type TimelineState = {
  readonly roomKey: string | null;
  readonly messages: ParsedMessage[];
  /** Quotes of parents that are not loaded, by event id; `null` while a parent is still being looked up. */
  readonly replyPreviews?: ReadonlyMap<string, ReplyPreview | null>;
  /** The on-demand history stopped before the start of the room. */
  readonly truncated?: boolean;
  /** Where the read marker goes once the thread is seen. */
  readonly readUpToEventId: string | null;
  /** Sync path: the newest own message another member has read. */
  readonly seenBy?: SeenBy;
  readonly isLoading: boolean;
  readonly error?: Error;
  readonly acceptSentEvent?: (event: RawEvent) => void;
  /** Sync path: the room has history older than the loaded messages. */
  readonly hasOlder?: boolean;
  /** Sync path: a jump to an unloaded quote may page further back; bounded by loaded timeline events. */
  readonly canSeekOlder?: boolean;
  readonly isLoadingOlder?: boolean;
  /** Sync path: loads one older page; resolves to whether older history remains. */
  readonly loadOlder?: () => Promise<boolean>;
};

// Only the receipts the server sent: the SDK also makes one up for each live event a member sends, which can hide a
// newer real one after a gap in sync.
const receiptsOf = (room: Room) =>
  new Map(room.getJoinedMembers().map(({ userId }) => [userId, room.getEventReadUpTo(userId, true)]));

/**
 * The open conversation's messages, read from sync: the room is paged back
 * one page when opened, older pages load on demand, and it follows the live
 * timeline, including reactions and removals. A ring is an entry only in a
 * 1:1 conversation: in a group any member could send one, unattributed.
 */
const useConversationTimeline = (
  alkemioRoomId: string | null,
  isGroup = false,
  onDemand = false,
  newestOnly = false
): Omit<TimelineState, 'roomKey'> => {
  const client = useMatrixClient();
  const establishing = useMatrixSessionEstablishing();
  const roomKey = client && alkemioRoomId ? alkemioRoomId : null;
  const withCalls = useCallsShown();
  const [state, setState] = useState<TimelineState>({
    roomKey: null,
    messages: [],
    readUpToEventId: null,
    isLoading: false,
  });
  // Read by the subscription's refresh, so showing calls or not re-projects the loaded events in place:
  // loading them again would blank the thread and lose its scroll position.
  const withCallsRef = useRef(withCalls);
  const isGroupRef = useRef(isGroup);
  const refreshRef = useRef<() => void>(undefined);

  useEffect(() => {
    if (!client || !roomKey) {
      return;
    }
    const matrixRoomId = nativeMatrixId(roomKey, '!', client);
    if (!matrixRoomId) {
      setState({ roomKey, messages: [], readUpToEventId: null, isLoading: false });
      return;
    }
    const release = onDemand ? retainMatrixSyncRoom(matrixRoomId) : undefined;
    let cancelled = false;
    let loading = true;
    let room = client.getRoom(matrixRoomId);
    let ringEnd: ReturnType<typeof setTimeout> | undefined;
    let history: RawEvent[] = [];
    let truncated = false;
    const acknowledged = new Map<string, RawEvent>();
    const replyContexts = new Map<string, RawEvent[]>();
    const replyRequests = new AbortController();
    let loadingReply = false;
    let pageError: Error | undefined;
    let request = 0;
    let atStart = false;
    // A failed older page ends paging until the timeline loads again, so the top of the thread does not retry it.
    let pageFailed = false;
    let older: Promise<boolean> | undefined;
    const homeserver = homeserverOf(client);
    const reader = ownUserId(client);

    const refresh = () => {
      if (cancelled || (!room && !onDemand)) return;
      const withCalls = withCallsRef.current;
      const inGroup = isGroupRef.current;
      // The on-demand path shows its own writes through `acknowledged`, not through the SDK's echoes.
      const live = room ? liveEvents(room, !onDemand) : [];
      const received = onDemand ? [...history, ...live] : live;
      if (acknowledged.size) {
        for (const event of received) {
          acknowledged.delete(event.eventId);
          if (event.type === 'm.room.redaction') {
            const target = event.redacts ?? event.content.redacts;
            if (typeof target === 'string') acknowledged.delete(target);
          }
        }
      }
      // Writes have a server ID before the next sync. Replace them in place
      // when history or sync delivers the canonical event with that ID.
      const events = onDemand
        ? [...new Map([...acknowledged.values(), ...received].map(event => [event.eventId, event])).values()].sort(
            (a, b) => a.timestamp - b.timestamp
          )
        : received;
      const now = Date.now();
      const messages = projectMessages(events, homeserver, { withCalls, inGroup, now });
      const replyPreviews = onDemand ? undefined : resolveReplies(messages, events);
      setState({
        roomKey,
        messages,
        replyPreviews,
        truncated,
        readUpToEventId: newestEntryId(
          acknowledged.size ? events.filter(event => !acknowledged.has(event.eventId)) : events,
          reader,
          { withCalls, inGroup, now, partial: onDemand ? truncated : hasOlderEvents() }
        ),
        seenBy: room && !onDemand ? seenByOf(events, messages, ownUserId(client), receiptsOf(room)) : undefined,
        isLoading: loading,
        error: pageError,
        acceptSentEvent: onDemand ? acceptSentEvent : undefined,
        hasOlder: onDemand ? undefined : hasOlder(),
        canSeekOlder: room && !onDemand ? room.getLiveTimeline().getEvents().length < HISTORY_DEPTH : undefined,
        isLoadingOlder: onDemand ? undefined : Boolean(older),
        loadOlder: onDemand ? undefined : loadOlder,
      });
      // A ring still ringing shows once it stops, with no further event to say so.
      clearTimeout(ringEnd);
      // Only a 1:1 ring waits to become an entry.
      const until = withCalls && !inGroup ? ringingUntil(events, now) : undefined;
      ringEnd = until === undefined ? undefined : setTimeout(refresh, until - now);
    };
    const resolveReplies = (messages: ParsedMessage[], events: RawEvent[]) => {
      const loaded = new Set(events.map(event => event.eventId));
      const missing = new Set(
        messages.flatMap(({ replyToEventId }) =>
          replyToEventId && !loaded.has(replyToEventId) ? [replyToEventId] : []
        )
      );
      for (const id of replyContexts.keys()) {
        if (!missing.has(id)) replyContexts.delete(id);
      }
      const next = [...missing].find(id => !replyContexts.has(id));
      // Give normal history loading the first chance to find the parent, then resolve one quote at a time.
      if (next && !loading && !loadingReply) {
        loadingReply = true;
        void readReplyContext(client, matrixRoomId, next, replyRequests.signal)
          .catch(() => [])
          .then(context => {
            if (cancelled) return;
            replyContexts.set(next, context);
            loadingReply = false;
            refresh();
          });
      }
      const quotes = [...replyContexts.values()].flat();
      // A parent not asked for yet, or not answered yet, is pending: it is not known to be unavailable.
      const pending = [...missing].filter(id => !replyContexts.has(id)).map(id => [id, null] as const);
      // Project with live edits and redactions so a cached quote follows the current timeline.
      return new Map<string, ReplyPreview | null>([
        ...pending,
        ...(quotes.length
          ? projectMessages(
              [...quotes, ...events].sort((a, b) => a.timestamp - b.timestamp),
              homeserver
            )
              .filter(message => missing.has(message.eventId))
              .map(
                message =>
                  [
                    message.eventId,
                    message.deleted
                      ? { deleted: true }
                      : {
                          excerpt: message.body || message.media?.displayName || '',
                          isVoice: isVoiceOnly(message.body, message.media && [message.media]),
                        },
                  ] as const
              )
          : []),
        // A parent is the message replied to, never an edit: stripped, it was deleted.
        ...quotes
          .filter(quote => missing.has(quote.eventId) && quote.unsigned?.redacted_because)
          .map(quote => [quote.eventId, { deleted: true }] as const),
      ]);
    };
    refreshRef.current = refresh;

    const hasOlderEvents = () => !atStart && room !== null && room.oldState.paginationToken !== null;
    const hasOlder = () => !pageFailed && hasOlderEvents();
    // A page that outlived its timeline (a gap in sync replaced it) says nothing about the start of the room.
    const pageBack = (current: Room) => {
      const timeline = current.getLiveTimeline();
      const loaded = timeline.getEvents().length;
      return client.scrollback(current, HISTORY_PAGE_SIZE).then(() => {
        if (current.getLiveTimeline() === timeline && timeline.getEvents().length === loaded) atStart = true;
      });
    };
    const loadOlder = (): Promise<boolean> => {
      if (!room || !hasOlder()) return Promise.resolve(false);
      if (!older) {
        const current = room;
        const timeline = current.getLiveTimeline();
        // A failed page keeps what is loaded, and ends paging only on the timeline it was asked for.
        older = pageBack(current)
          .catch(() => {
            if (current.getLiveTimeline() === timeline) pageFailed = true;
          })
          .then(() => {
            older = undefined;
            refresh();
            return hasOlder();
          });
        refresh();
      }
      return older;
    };

    const acceptSentEvent = (event: RawEvent) => {
      if (cancelled) return;
      acknowledged.set(event.eventId, event);
      refresh();
    };

    const load = async () => {
      if (!room && !onDemand) return;
      const current = ++request;
      const superseded = () => cancelled || current !== request;
      loading = true;
      pageError = undefined;
      refresh();
      try {
        if (onDemand) {
          const read = await readRoomHistory(fetchBackward(client, matrixRoomId), superseded, newestOnly);
          if (!superseded()) {
            history = read.events;
            truncated = read.truncated;
          }
        } else if (room) {
          // Sync names only some members of a large group, and the receipts of the others count too.
          void room.loadMembersIfNeeded().then(refresh, () => {});
          atStart = false;
          pageFailed = false;
          if (room.getLiveTimeline().getEvents().length < HISTORY_PAGE_SIZE && hasOlder()) await pageBack(room);
        }
      } catch (error) {
        if (onDemand && !superseded()) {
          pageError = error instanceof Error ? error : new Error('Matrix history request failed');
        }
      } finally {
        if (!superseded()) {
          loading = false;
          refresh();
        }
      }
    };

    const onTimeline = (_event: MatrixEvent, eventRoom: Room | undefined, toStartOfTimeline?: boolean) => {
      if (room && eventRoom?.roomId === room.roomId && !toStartOfTimeline) {
        refresh();
      }
    };
    // A sent event swaps its temporary id for the server's, and a receipt arrives, without a timeline event.
    // Their third argument is not `toStartOfTimeline`: the client appends the room to every room event.
    const onRoomEvent = (event: MatrixEvent, eventRoom: Room) => onTimeline(event, eventRoom);
    // A gap in sync replaces the live timeline; page it back one page again.
    const onReset = (resetRoom: Room | undefined) => {
      if (room && resetRoom?.roomId === room.roomId) {
        void load();
      }
    };
    const onRoom = (newRoom: Room) => {
      if (!room && newRoom.roomId === matrixRoomId) {
        room = newRoom;
        if (onDemand) refresh();
        else void load();
      }
    };

    setState({ roomKey, messages: [], readUpToEventId: null, isLoading: Boolean(room) || onDemand });
    client.on(ROOM_TIMELINE as never, onTimeline as never);
    client.on(ROOM_REDACTION as never, onTimeline as never);
    client.on(ROOM_LOCAL_ECHO_UPDATED as never, onRoomEvent as never);
    client.on(ROOM_TIMELINE_RESET as never, onReset as never);
    client.on(CLIENT_ROOM as never, onRoom as never);
    if (!onDemand) client.on(ROOM_RECEIPT as never, onRoomEvent as never);
    if (room || onDemand) void load();

    return () => {
      cancelled = true;
      replyRequests.abort();
      clearTimeout(ringEnd);
      release?.();
      client.removeListener(ROOM_TIMELINE as never, onTimeline as never);
      client.removeListener(ROOM_REDACTION as never, onTimeline as never);
      client.removeListener(ROOM_LOCAL_ECHO_UPDATED as never, onRoomEvent as never);
      client.removeListener(ROOM_TIMELINE_RESET as never, onReset as never);
      client.removeListener(CLIENT_ROOM as never, onRoom as never);
      client.removeListener(ROOM_RECEIPT as never, onRoomEvent as never);
    };
  }, [client, roomKey, onDemand, newestOnly]);

  useEffect(() => {
    withCallsRef.current = withCalls;
    isGroupRef.current = isGroup;
    refreshRef.current?.();
  }, [withCalls, isGroup]);

  if (!client) {
    // Without a client the thread waits only while the session is being established
    // (silent sign-in can take a while); not configured or failed shows the empty state.
    return { messages: [], readUpToEventId: null, isLoading: Boolean(alkemioRoomId) && establishing };
  }
  if (state.roomKey !== roomKey) {
    return { messages: [], readUpToEventId: null, isLoading: Boolean(roomKey) };
  }
  return {
    messages: state.messages,
    replyPreviews: state.replyPreviews,
    truncated: state.truncated,
    readUpToEventId: state.readUpToEventId,
    seenBy: state.seenBy,
    isLoading: state.isLoading,
    error: state.error,
    acceptSentEvent: state.acceptSentEvent,
    hasOlder: state.hasOlder,
    canSeekOlder: state.canSeekOlder,
    isLoadingOlder: state.isLoadingOlder,
    loadOlder: state.loadOlder,
  };
};

export type { ReplyPreview };
export { HISTORY_DEPTH, useConversationTimeline };
