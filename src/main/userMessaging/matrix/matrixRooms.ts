import type { IEvent, MatrixClient, MatrixEvent, Room, RoomEvent } from 'matrix-js-sdk';
import type { IContextResponse } from 'matrix-js-sdk/lib/@types/requests';
import { Method } from 'matrix-js-sdk/lib/http-api/method';
import { contentOf } from '@/core/matrix/editRelations';
import type { RawEvent } from './matrixEvents';
import { serverNameOf } from './matrixEvents';

// matrix-js-sdk enum values, as strings so the SDK stays a lazily loaded chunk.
const ROOM_TIMELINE = 'Room.timeline';
const ROOM_TIMELINE_RESET = 'Room.timelineReset';
const ROOM_REDACTION = 'Room.redaction';
const ROOM_LOCAL_ECHO_UPDATED = 'Room.localEchoUpdated';
const ROOM_RECEIPT = 'Room.receipt';
const ROOM_TAGS = 'Room.tags';
const ROOM_UNREAD_NOTIFICATIONS = 'Room.UnreadNotifications' as RoomEvent.UnreadNotifications;
const CLIENT_ROOM = 'Room';
const CLIENT_SYNC = 'sync';
const DIRECTION_BACKWARD = 'b';
const NOTIFICATION_TOTAL = 'total';
const SPACE_PARENT = 'm.space.parent';
// A pin is the user's own favourite tag on the room, so every client of the
// account sees it; other members of the room do not.
const FAVOURITE_TAG = 'm.favourite';
// A mute is the user's own tag on the room in the same way: the chat sound and push skip the room.
const MUTED_TAG = 'io.alkemio.muted';
const HISTORY_DEPTH = 1000;
const HISTORY_PAGE_SIZE = 100;

const toRawEvent = (event: MatrixEvent): RawEvent => ({
  eventId: event.getId() ?? '',
  type: event.getType(),
  sender: event.getSender() ?? '',
  timestamp: event.getTs(),
  content: contentOf(event),
  redacts: event.event?.redacts,
  unsigned: event.event?.unsigned,
});

// The SDK puts our own unsent events (local echoes) into the live timeline
// under a temporary id; only events the server has accepted are rendered.
const liveEvents = (room: Room): RawEvent[] =>
  room
    .getLiveTimeline()
    .getEvents()
    .filter(event => !event.status)
    .map(toRawEvent);

const ownUserId = (client: MatrixClient): string => client.getUserId() ?? '';

const homeserverOf = (client: MatrixClient): string => serverNameOf(ownUserId(client));

const nativeId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const nilId = '00000000-0000-0000-0000-000000000000';

const nativeMatrixIdForServer = (id: string, sigil: '@' | '!', server: string): string | undefined =>
  server && nativeId.test(id) && id !== nilId ? `${sigil}${id}:${server}` : undefined;

const nativeMatrixId = (id: string, sigil: '@' | '!', client: MatrixClient): string | undefined =>
  nativeMatrixIdForServer(id, sigil, homeserverOf(client));

// A native conversation room's Matrix id is its own id on this homeserver: no alias lookup (the calls modules ask).
const resolveMatrixRoomId = (client: MatrixClient, alkemioRoomId: string): Promise<string | null> =>
  Promise.resolve(nativeMatrixId(alkemioRoomId, '!', client) ?? null);

const nativeEntityId = (matrixId: string, sigil: '@' | '!', client: MatrixClient): string | undefined => {
  const id = matrixId.slice(1, 37);
  return nativeMatrixId(id, sigil, client) === matrixId ? id : undefined;
};

const isFavourite = (room: Room): boolean => FAVOURITE_TAG in room.tags;

const isMuted = (room: Room): boolean => MUTED_TAG in room.tags;

// The platform places a Space's own rooms (its updates, the comments of its posts and forum discussions) in that
// Space with a parent edge; a direct or group conversation never has one. A page showing such a room keeps it in the
// chat session's sync, and the SDK holds on to it after that page is gone, so the room itself has to tell.
const isConversationRoom = (room: Room): boolean =>
  !room.currentState.getStateEvents(SPACE_PARENT).some(parent => Array.isArray(parent.getContent().via));

type MatrixHistoryResponse = Awaited<ReturnType<MatrixClient['createMessagesRequest']>>;

const fromRoomEvent = (event: MatrixHistoryResponse['chunk'][number]): RawEvent => ({
  eventId: event.event_id,
  type: event.type,
  sender: event.sender,
  timestamp: event.origin_server_ts,
  content: event.content as Record<string, unknown>,
  redacts: (event as { redacts?: string }).redacts,
  unsigned: event.unsigned,
});

const historyPage = (response: MatrixHistoryResponse): { events: RawEvent[]; end?: string } => ({
  events: response.chunk.map(fromRoomEvent),
  end: response.end,
});

async function readReplyContext(client: MatrixClient, roomId: string, eventId: string, signal: AbortSignal) {
  const { event } = await client.http.authedRequest<IContextResponse>(
    Method.Get,
    `/rooms/${encodeURIComponent(roomId)}/context/${encodeURIComponent(eventId)}`,
    { limit: '0' },
    undefined,
    { abortSignal: signal }
  );
  if (event?.event_id !== eventId || event.room_id !== roomId) return [];
  const replacement: IEvent | undefined = event.unsigned?.['m.relations']?.['m.replace'];
  const original = fromRoomEvent(event);
  return replacement?.room_id === roomId && !replacement.unsigned?.redacted_because
    ? [original, fromRoomEvent(replacement)]
    : [original];
}

const fetchBackward = (client: MatrixClient, roomId: string) => async (from: string | undefined, limit: number) =>
  historyPage(
    await client.createMessagesRequest(
      roomId,
      from ?? null,
      limit,
      DIRECTION_BACKWARD as Parameters<MatrixClient['createMessagesRequest']>[3]
    )
  );

/**
 * The last 1,000 events, in the server's order, from Matrix's backward pagination.
 * `truncated` says the reading stopped before the start of the room.
 */
async function readRoomHistory(page: ReturnType<typeof fetchBackward>, cancelled: () => boolean, newestOnly = false) {
  const events: RawEvent[] = [];
  let cursor: string | undefined;
  let truncated = true;
  do {
    const next = await page(cursor, Math.min(HISTORY_PAGE_SIZE, HISTORY_DEPTH - events.length));
    events.push(...next.events);
    truncated = Boolean(next.end) && next.end !== cursor && next.events.length > 0;
    if (newestOnly || !truncated) break;
    cursor = next.end;
  } while (events.length < HISTORY_DEPTH && !cancelled());
  return { events: events.reverse(), truncated };
}

const notificationCount = (room: Room): number =>
  room.getUnreadNotificationCount(NOTIFICATION_TOTAL as Parameters<Room['getUnreadNotificationCount']>[0]) ?? 0;

export {
  CLIENT_ROOM,
  CLIENT_SYNC,
  FAVOURITE_TAG,
  fetchBackward,
  HISTORY_DEPTH,
  HISTORY_PAGE_SIZE,
  historyPage,
  homeserverOf,
  isConversationRoom,
  isFavourite,
  isMuted,
  liveEvents,
  type MatrixHistoryResponse,
  MUTED_TAG,
  nativeEntityId,
  nativeMatrixId,
  nativeMatrixIdForServer,
  notificationCount,
  ownUserId,
  ROOM_LOCAL_ECHO_UPDATED,
  ROOM_RECEIPT,
  ROOM_REDACTION,
  ROOM_TAGS,
  ROOM_TIMELINE,
  ROOM_TIMELINE_RESET,
  ROOM_UNREAD_NOTIFICATIONS,
  readReplyContext,
  readRoomHistory,
  resolveMatrixRoomId,
  toRawEvent,
};
