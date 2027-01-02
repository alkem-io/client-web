// Matrix ids say which chats a person is in, and a Matrix user id is built from the platform user id.
// Neither may leave the browser in Elastic APM or Sentry data. Both tools record text that embeds a
// homeserver address ("GET https://…"), so everything here works on any text, not only on a bare URL.

const SERVER_NAME = String.raw`(?:localhost|[\w-]+(?:\.[\w-]+)+)(?:(?::|%3A)\d+)?`;
const ROOM_ID = new RegExp(String.raw`(?:!|%21)(?:[\w-]+(?::|%3A)${SERVER_NAME}|[\w-]{43}(?![\w-]))`, 'gi');
const USER_ID = new RegExp(String.raw`(?:@|%40)[\w.=+-]+(?::|%3A)${SERVER_NAME}`, 'gi');
// Synapse names an event by a 43-character hash. Our own homeserver uses the message's UUID, and `st`
// with a 24-character hash for room state it generates.
const EVENT_ID = /(?:\$|%24)(?:[\w-]{43}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}|st[\w-]{24})(?![\w-])/gi;

/** Marks an address as the homeserver's. */
export const HOMESERVER_PATH = /\/_(?:matrix|synapse)\//i;
const HOMESERVER_ADDRESS = new RegExp(String.raw`(${HOMESERVER_PATH.source})([^\s"'<>()\\]*)`, 'gi');

/** Requests that are never recorded: the `/sync` long poll, and media, whose addresses carry file storage ids. */
export const UNRECORDED_MATRIX_REQUEST =
  /\/_matrix\/(?:client\/[^\s?#]+\/)?(?:sync(?![\w/.-])|media\/(?:[^\s/?#]+\/)?(?:upload|download|thumbnail)\b)/i;

// Matrix ids are recognised by their leading sign, wherever they stand in the path. A call's state key
// has text before the sign (`_@user…`), so the whole segment goes. Ids without a sign need their position.
const maskPath = (path: string): string =>
  path
    .replace(/[?#].*$/, '')
    .replace(/[^/]*(?:!|%21)[^/]*/gi, ':roomId')
    .replace(/[^/]*(?:@|%40)[^/]*/gi, ':userId')
    .replace(/[^/]*(?:\$|%24)[^/]*/gi, ':eventId')
    .replace(/[^/]*%23[^/]*/gi, ':roomAlias')
    .replace(/\/(send|sendToDevice|redact|delayed_event)\/([^/]+)\/[^/]+/g, '/$1/$2/:txnId')
    .replace(/\/(filter|delayed_events)\/[^/]+/g, '/$1/:id')
    .replace(/\/(upload|download|thumbnail)\/.*$/, '/$1/:media');

const maskText = (text: string): string =>
  text
    .replace(HOMESERVER_ADDRESS, (_address, prefix: string, rest: string) => prefix + maskPath(rest))
    // Homeserver errors and SDK warnings name ids in prose, and the call UI's address carries them in its fragment.
    .replace(ROOM_ID, ':roomId')
    .replace(USER_ID, ':userId')
    .replace(EVENT_ID, ':eventId');

/** Returns a copy of `value` with the Matrix ids masked in every string it contains, at any depth. */
export const maskMatrixIds = <T>(value: T): T => {
  if (typeof value === 'string') return maskText(value) as T;
  if (Array.isArray(value)) return value.map(maskMatrixIds) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, maskMatrixIds(item)])) as T;
  }
  return value;
};
