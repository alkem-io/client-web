import { type MatrixClient, MatrixEvent, type Room } from 'matrix-js-sdk';
import { describe, expect, it } from 'vitest';
import { rememberEdit } from '@/core/matrix/editRelations';
import { projectMessages } from './matrixEvents';
import { isFavourite, nativeEntityId, nativeMatrixId, toRawEvent } from './matrixRooms';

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
  it('leaves the message as it was, with no deleted message beside it', () => {
    const message = (id: string, content: Record<string, unknown>, type = 'm.room.message') =>
      new MatrixEvent({
        event_id: id,
        type,
        sender: '@alice:hs.test',
        origin_server_ts: 1,
        room_id: '!r:hs.test',
        content,
        ...(type === 'm.room.redaction' && { redacts: '$edit' }),
      });
    const original = message('$original', { msgtype: 'm.text', body: 'before' });
    const edit = message('$edit', {
      msgtype: 'm.text',
      body: '* after',
      'm.new_content': { msgtype: 'm.text', body: 'after' },
      'm.relates_to': { rel_type: 'm.replace', event_id: '$original' },
    });
    const shown = (...events: MatrixEvent[]) =>
      projectMessages(events.map(toRawEvent), 'hs.test').map(({ body, deleted }) => ({ body, deleted }));
    rememberEdit(edit);
    expect(shown(original, edit)).toEqual([{ body: 'after', deleted: undefined }]);

    const redaction = message('$redaction', { redacts: '$edit' }, 'm.room.redaction');
    edit.makeRedacted(redaction, {} as Room);
    expect(edit.getOriginalContent()).toEqual({});
    expect(shown(original, edit, redaction)).toEqual([{ body: 'before', deleted: undefined }]);
  });
});
