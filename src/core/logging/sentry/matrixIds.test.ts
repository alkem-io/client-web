import * as Sentry from '@sentry/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALKEMIO_COOKIE_NAME } from '@/main/cookies/useAlkemioCookies';
import bootstrap from './bootstrap';

// Runs the real SDK, started by the real bootstrap, with its real transport. Only the network is a stub.

const SERVER = 'matrix.example.org';
const ROOM = `!madeUpRoomAbcdefgh:${SERVER}`;
const USER_UUID = '11111111-2222-4333-8444-555555555555';
const USER = `@${USER_UUID}:${SERVER}`;
const TXN = 'm1700000000000.7';
const CLIENT = 'https://app.example.org/_matrix/client/v3';
const GRAPHQL = 'https://app.example.org/api/private/graphql';
const IDS = ['madeUpRoomAbcdefgh', USER_UUID, 'madeUpMedia', TXN];

const sent: string[] = [];
const network = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  if (String(input).includes('sentry_key')) {
    sent.push(typeof init?.body === 'string' ? init.body : new TextDecoder().decode(init?.body as Uint8Array));
  }
  return new Response('{}');
});

let consent = '';
const setConsent = (types: string[]) => {
  consent = `${ALKEMIO_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(types))}`;
};
const recorded = () => sent.join('\n');
const expectNoIds = () => {
  for (const id of IDS) expect(recorded()).not.toContain(id);
};
const chatRequests = async () => {
  await fetch(`${CLIENT}/user/${encodeURIComponent(USER)}/filter`);
  await fetch(`${CLIENT}/rooms/${encodeURIComponent(ROOM)}/send/m.room.message/${TXN}?cursor=made-up-cursor`);
  await fetch(`${CLIENT}/sync?since=cursor&timeout=30000`);
  await fetch(`https://app.example.org/_matrix/client/v1/media/download/${SERVER}/madeUpMedia`);
  await fetch(GRAPHQL);
};

beforeAll(() => {
  vi.stubGlobal('fetch', network);
  vi.spyOn(document, 'cookie', 'get').mockImplementation(() => consent);
  // Every trace is sampled.
  vi.spyOn(Math, 'random').mockReturnValue(0);
  setConsent(['technical', 'analysis']);
  bootstrap(true, 'http://public@127.0.0.1:9/1', 'test');
});

beforeEach(async () => {
  setConsent(['technical', 'analysis']);
  await Sentry.flush(100);
  Sentry.getIsolationScope().clearBreadcrumbs();
  sent.length = 0;
});

afterAll(async () => {
  await Sentry.getClient()?.close(0);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('what Sentry sends about homeserver requests', () => {
  it('templates request spans, drops the long poll and media, and keeps ordinary requests', async () => {
    await Sentry.startSpan({ name: 'made-up action' }, chatRequests);
    // A request span waits a moment for the browser's own timing entry before it ends.
    await new Promise(resolve => setTimeout(resolve, 400));
    await Sentry.flush(100);

    expect(recorded()).toContain('"type":"span"');
    expectNoIds();
    expect(recorded()).toContain(`"${CLIENT}/user/:userId/filter"`);
    expect(recorded()).toContain(`"${CLIENT}/rooms/:roomId/send/m.room.message/:txnId"`);
    expect(recorded()).toContain(`"${GRAPHQL}"`);
    expect(recorded()).not.toContain('/sync');
    expect(recorded()).not.toContain('/media/');
    expect(recorded()).not.toContain('made-up-cursor');
  });

  it('templates breadcrumbs of an error report, drops the long poll and media, and keeps ordinary requests', async () => {
    await chatRequests();
    // How matrix-js-sdk reports a warning: through the console, which Sentry also records.
    // biome-ignore lint/suspicious/noConsole: the console is the source under test
    console.warn(`made-up warning about ${ROOM}`);
    Sentry.captureException(new Error('boom'));
    await Sentry.flush(100);

    expect(recorded()).toContain('"category":"fetch"');
    expectNoIds();
    expect(recorded()).toContain(`"${CLIENT}/user/:userId/filter"`);
    expect(recorded()).toContain(`"${GRAPHQL}"`);
    expect(recorded()).toContain('made-up warning about :roomId');
    expect(recorded()).not.toContain('/sync');
    expect(recorded()).not.toContain('/media/');
  });

  it.each([
    ['with', ['technical', 'analysis']],
    ['without', ['technical']],
  ])('masks the message of a homeserver error %s analysis consent', async (label, types) => {
    setConsent(types);
    const url = `${CLIENT}/rooms/${encodeURIComponent(ROOM)}/messages?dir=b`;
    Sentry.captureException(new Error(`${label}: [403] User ${USER} not in room ${ROOM} (${url})`));
    await Sentry.flush(100);

    expectNoIds();
    expect(recorded()).toContain(`User :userId not in room :roomId (${CLIENT}/rooms/:roomId/messages)`);
  });
});
