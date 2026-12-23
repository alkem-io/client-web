import { EventStatus, type MatrixClient, MatrixEvent, type Room } from 'matrix-js-sdk';
import { beforeEach, describe, expect, it } from 'vitest';
import { rememberEdit } from '@/core/matrix/editRelations';
import { projectMessages } from './matrixEvents';
import { isFavourite, liveEvents, nativeEntityId, nativeMatrixId, toRawEvent } from './matrixRooms';

const room = '019435a6-8be3-7d28-a5f2-b05f03f76455';
const server = 'hs.test:8448';
const client = { getUserId: () => `@me:${server}` } as MatrixClient;

describe('native Matrix IDs', () => {
  it('round-trips a canonical room UUID on the session homeserver', () => {
    expect(nativeMatrixId(room, '!', client)).toBe(`!${room}:${server}`);
    expect(nativeEntityId(`!${room}:${server}`, '!', client)).toBe(room);
  });

  it('refuses synthetic, foreign, wrong-kind and noncanonical IDs', () => {
    expect(nativeMatrixId('old-identifier', '!', client)).toBeUndefined();
    expect(nativeMatrixId(room.toUpperCase(), '!', client)).toBeUndefined();
    expect(nativeEntityId(`!${room}:other.test`, '!', client)).toBeUndefined();
    expect(nativeEntityId(`@${room}:${server}`, '!', client)).toBeUndefined();
  });
});

describe('isFavourite', () => {
  it('is true only for a room carrying the favourite tag', () => {
    expect(isFavourite({ tags: { 'm.favourite': {} } } as unknown as Room)).toBe(true);
    expect(isFavourite({ tags: { 'm.lowpriority': {} } } as unknown as Room)).toBe(false);
  });
});

describe('an edit removed on its own', () => {
  const relation = { rel_type: 'm.replace', event_id: '$original' };
  const message = (id: string, content: Record<string, unknown>, overrides: Record<string, unknown> = {}) =>
    new MatrixEvent({
      event_id: id,
      type: 'm.room.message',
      sender: '@alice:hs.test',
      origin_server_ts: 1,
      room_id: '!r:hs.test',
      content,
      ...overrides,
    });
  const redaction = message('$redaction', { redacts: '$edit' }, { type: 'm.room.redaction', redacts: '$edit' });
  const shown = (...events: MatrixEvent[]) =>
    projectMessages(events.map(toRawEvent), 'hs.test').map(({ body, deleted }) => ({ body, deleted }));
  let original: MatrixEvent;
  beforeEach(() => {
    original = message('$original', { msgtype: 'm.text', body: 'before' });
  });

  it('leaves the message as it was, with no deleted message beside it', () => {
    const edit = message('$edit', {
      msgtype: 'm.text',
      body: '* after',
      'm.new_content': { msgtype: 'm.text', body: 'after' },
      'm.relates_to': relation,
    });
    rememberEdit(edit);
    expect(shown(original, edit)).toEqual([{ body: 'after', deleted: undefined }]);

    edit.makeRedacted(redaction, {} as Room);
    expect(edit.getOriginalContent()).toEqual({});
    expect(shown(original, edit, redaction)).toEqual([{ body: 'before', deleted: undefined }]);
  });

  it('adds none in a session that starts after the removal either', () => {
    // The server serves a removed edit with what it edited and nothing it said.
    const edit = message('$edit', { 'm.relates_to': relation }, { unsigned: { redacted_because: {} } });
    rememberEdit(edit);
    edit.makeRedacted(redaction, {} as Room);
    expect(edit.getOriginalContent()).toEqual({});
    expect(shown(original, edit, redaction)).toEqual([{ body: 'before', deleted: undefined }]);
  });
});

describe('liveEvents — our own events while they are sent', () => {
  const ours = (id: string, status: EventStatus | null, type = 'm.room.message', extra: object = {}) => {
    const event = new MatrixEvent({
      event_id: id,
      type,
      sender: '@me:hs.test',
      origin_server_ts: 1,
      room_id: '!r:hs.test',
      content: { msgtype: 'm.text', body: id },
      ...extra,
    });
    event.setStatus(status);
    return event;
  };
  const roomOf = (...events: MatrixEvent[]) => ({ getLiveTimeline: () => ({ getEvents: () => events }) }) as Room;
  const shown = (room: Room, ownEchoes?: boolean) =>
    liveEvents(room, ownEchoes).map(({ eventId, pending }) => [eventId, Boolean(pending)]);

  it('shows a message from the moment it is sent, pending until the server has given it its id', () => {
    const room = roomOf(
      ours('$synced', null),
      ours('~sending', EventStatus.SENDING),
      ours('~queued', EventStatus.QUEUED),
      ours('~encrypting', EventStatus.ENCRYPTING),
      ours('$sent', EventStatus.SENT)
    );
    expect(shown(room)).toEqual([
      ['$synced', false],
      ['~sending', true],
      ['~queued', true],
      ['~encrypting', true],
      ['$sent', false],
    ]);
  });

  it('never shows a message that was not sent or was cancelled', () => {
    expect(shown(roomOf(ours('~failed', EventStatus.NOT_SENT), ours('~cancelled', EventStatus.CANCELLED)))).toEqual([]);
  });

  it('shows an edit from the moment it is sent', () => {
    const edit = ours('~edit', EventStatus.SENDING, 'm.room.message', {
      content: {
        body: '* after',
        'm.new_content': { body: 'after' },
        'm.relates_to': { rel_type: 'm.replace', event_id: '$synced' },
      },
    });
    const messages = projectMessages(liveEvents(roomOf(ours('$synced', null), edit)), 'hs.test');
    expect(messages.map(({ eventId, body, pending }) => ({ eventId, body, pending }))).toEqual([
      { eventId: '$synced', body: 'after', pending: undefined },
    ]);
  });

  it('shows a reaction or a removal only once the server has accepted it', () => {
    const reaction = (id: string, status: EventStatus) => ours(id, status, 'm.reaction');
    const removal = (id: string, status: EventStatus) => ours(id, status, 'm.room.redaction', { redacts: '$synced' });
    expect(shown(roomOf(reaction('~reaction', EventStatus.SENDING), removal('~removal', EventStatus.SENDING)))).toEqual(
      []
    );
    expect(shown(roomOf(reaction('$reaction', EventStatus.SENT), removal('$removal', EventStatus.SENT)))).toEqual([
      ['$reaction', false],
      ['$removal', false],
    ]);
  });

  it('returns only what sync delivered when our own echoes are not asked for', () => {
    const room = roomOf(ours('$synced', null), ours('~sending', EventStatus.SENDING), ours('$sent', EventStatus.SENT));
    expect(shown(room, false)).toEqual([['$synced', false]]);
  });
});
