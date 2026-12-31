import { describe, expect, it } from 'vitest';
import { maskMatrixIds, UNRECORDED_MATRIX_REQUEST } from './matrixTelemetry';

const SERVER = 'matrix.example.org';
const ROOM = `!madeUpRoomAbcdefgh:${SERVER}`;
const USER = `@11111111-2222-4333-8444-555555555555:${SERVER}`;
const EVENT = `$${'madeUpEvent-_'.repeat(4).slice(0, 43)}`;
const NATIVE_EVENT = '$11111111-2222-4333-8444-555555555555';
const NATIVE_STATE_EVENT = `$st${'madeUpState-_'.repeat(2).slice(0, 24)}`;
const ALIAS = `#made-up-alias:${SERVER}`;
const ROOM_WITHOUT_SERVER = `!${'madeUpRoom-_'.repeat(4).slice(0, 43)}`;

const enc = encodeURIComponent;
const raw = (id: string) => id;
const lowerCaseHex = (id: string) => enc(id).replace(/%[0-9A-F]{2}/g, hex => hex.toLowerCase());
// encodeURIComponent leaves `!` alone; some encoders do not.
const everySign = (id: string) => enc(id).replace(/!/g, '%21');

const HOST = 'https://app.example.org';
const V3 = `${HOST}/_matrix/client/v3`;
const V1 = `${HOST}/_matrix/client/v1`;
const MSC4140 = `${HOST}/_matrix/client/unstable/org.matrix.msc4140`;

describe('maskMatrixIds on homeserver addresses', () => {
  describe.each([
    ['raw', raw],
    ['percent-encoded', enc],
    ['percent-encoded in lower case', lowerCaseHex],
    ['percent-encoded including "!"', everySign],
  ])('with %s ids', (_label, id) => {
    it.each([
      [`${V3}/rooms/${id(ROOM)}/messages?dir=b&limit=100`, `${V3}/rooms/:roomId/messages`],
      [`${V3}/rooms/${id(ROOM_WITHOUT_SERVER)}/members`, `${V3}/rooms/:roomId/members`],
      [`${V3}/rooms/${id(ROOM)}/read_markers`, `${V3}/rooms/:roomId/read_markers`],
      [
        `${V3}/rooms/${id(ROOM)}/send/m.room.message/m1700000000000.0`,
        `${V3}/rooms/:roomId/send/m.room.message/:txnId`,
      ],
      [`${V3}/rooms/${id(ROOM)}/redact/${id(EVENT)}/m1700000000000.1`, `${V3}/rooms/:roomId/redact/:eventId/:txnId`],
      [`${V3}/rooms/${id(ROOM)}/receipt/m.read/${id(EVENT)}`, `${V3}/rooms/:roomId/receipt/m.read/:eventId`],
      [`${V3}/rooms/${id(ROOM)}/typing/${id(USER)}`, `${V3}/rooms/:roomId/typing/:userId`],
      [
        `${V3}/rooms/${id(ROOM)}/state/org.matrix.msc3401.call.member/${id(`_${USER}_DEVICE_m.call`)}`,
        `${V3}/rooms/:roomId/state/org.matrix.msc3401.call.member/:userId`,
      ],
      [
        `${V1}/rooms/${id(ROOM)}/relations/${id(EVENT)}/m.annotation?limit=50`,
        `${V1}/rooms/:roomId/relations/:eventId/m.annotation`,
      ],
      [`${V3}/user/${id(USER)}/filter`, `${V3}/user/:userId/filter`],
      [`${V3}/user/${id(USER)}/filter/42`, `${V3}/user/:userId/filter/:id`],
      [
        `${V3}/user/${id(USER)}/rooms/${id(ROOM)}/account_data/m.fully_read`,
        `${V3}/user/:userId/rooms/:roomId/account_data/m.fully_read`,
      ],
      [`${V3}/profile/${id(USER)}`, `${V3}/profile/:userId`],
      [`${V3}/join/${id(ROOM)}?server_name=${SERVER}`, `${V3}/join/:roomId`],
      [`${HOST}/_synapse/admin/v1/whois/${id(USER)}`, `${HOST}/_synapse/admin/v1/whois/:userId`],
    ])('%s', (address, expected) => {
      expect(maskMatrixIds(address)).toBe(expected);
    });
  });

  it.each([
    [`${V3}/directory/room/${enc(ALIAS)}`, `${V3}/directory/room/:roomAlias`],
    [`${V3}/directory/room/${ALIAS}`, `${V3}/directory/room/`],
    [`${V3}/sendToDevice/m.room.encrypted/m1700000000000.2`, `${V3}/sendToDevice/m.room.encrypted/:txnId`],
    [
      `${MSC4140}/rooms/${ROOM}/delayed_event/m.reaction/m1700000000000.3?delay=1`,
      `${MSC4140}/rooms/:roomId/delayed_event/m.reaction/:txnId`,
    ],
    [`${MSC4140}/delayed_events/syd_made_up/restart`, `${MSC4140}/delayed_events/:id/restart`],
    [`${V1}/media/download/${SERVER}/madeUpMedia/photo.png?allow_redirect=true`, `${V1}/media/download/:media`],
    [`/_matrix/client/v3/rooms/${ROOM}/members#fragment`, '/_matrix/client/v3/rooms/:roomId/members'],
    [`${V3}/account/whoami`, `${V3}/account/whoami`],
  ])('%s', (address, expected) => {
    expect(maskMatrixIds(address)).toBe(expected);
  });
});

describe('maskMatrixIds on text and structures', () => {
  it.each([
    [`GET ${V3}/profile/${enc(USER)}`, `GET ${V3}/profile/:userId`],
    [`2x GET ${V3}/rooms/${enc(ROOM)}/members`, `2x GET ${V3}/rooms/:roomId/members`],
    [
      `MatrixError: [403] User ${USER} not in room ${ROOM} (${V3}/rooms/${enc(ROOM)}/messages?dir=b)`,
      `MatrixError: [403] User :userId not in room :roomId (${V3}/rooms/:roomId/messages)`,
    ],
    [`Could not find event ${EVENT}`, 'Could not find event :eventId'],
    // Our own homeserver names a message by its UUID, and room state it generates by `$st` and a short hash.
    [`Event ${NATIVE_EVENT} not found`, 'Event :eventId not found'],
    [`eventId=${enc(NATIVE_EVENT)}&lang=en`, 'eventId=:eventId&lang=en'],
    [`Received state entry ${NATIVE_STATE_EVENT}.`, 'Received state entry :eventId.'],
    ['User @someone:localhost:3000 left', 'User :userId left'],
    [
      `${HOST}/element-call/index.html#?roomId=${everySign(ROOM)}&userId=${enc(USER)}&lang=en`,
      `${HOST}/element-call/index.html#?roomId=:roomId&userId=:userId&lang=en`,
    ],
  ])('%s', (text, expected) => {
    expect(maskMatrixIds(text)).toBe(expected);
  });

  it.each([
    `${HOST}/api/private/graphql?operation=Space#top`,
    `${HOST}/home?chat=11111111-2222-4333-8444-555555555555`,
    `${HOST}/user/someone/settings`,
    'someone@example.org wrote: costs $20!',
    'costs $11111111 or $start-of-a-template-name',
    'button.hover:!mt-0.@container/card.flex',
    `${HOST}/assets/index-abc123.js:10:20`,
  ])('leaves "%s" as it is', text => {
    expect(maskMatrixIds(text)).toBe(text);
  });

  it('masks strings at any depth and leaves the input and other values alone', () => {
    const input = { list: [{ url: `${V3}/profile/${USER}` }, 1, null], flag: true, missing: undefined };

    expect(maskMatrixIds(input)).toEqual({
      list: [{ url: `${V3}/profile/:userId` }, 1, null],
      flag: true,
      missing: undefined,
    });
    expect(input.list[0]).toEqual({ url: `${V3}/profile/${USER}` });
  });
});

describe('UNRECORDED_MATRIX_REQUEST', () => {
  it.each([
    `${V3}/sync?since=cursor&timeout=30000`,
    `GET ${V3}/sync`,
    '/_matrix/client/v3/sync',
    `${HOST}/_matrix/client/unstable/org.matrix.simplified_msc3575/sync?pos=1`,
    `${HOST}/_matrix/media/v3/upload?filename=photo.png`,
    `${HOST}/_matrix/media/v3/download/${SERVER}/madeUpMedia`,
    `${V1}/media/download/${SERVER}/madeUpMedia`,
    `${V1}/media/thumbnail/${SERVER}/madeUpMedia?width=96`,
  ])('matches %s', address => {
    expect(UNRECORDED_MATRIX_REQUEST.test(address)).toBe(true);
  });

  it.each([
    `${V3}/rooms/${ROOM}/initialSync`,
    `${V3}/rooms/${ROOM}/messages`,
    `${V3}/sync_other`,
    `${HOST}/api/sync`,
    `${HOST}/media/download/file`,
  ])('does not match %s', address => {
    expect(UNRECORDED_MATRIX_REQUEST.test(address)).toBe(false);
  });
});
