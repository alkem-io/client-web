import { renderHook } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALKEMIO_COOKIE_NAME, AlkemioCookieTypes } from '@/main/cookies/useAlkemioCookies';

// Runs the real agent, started by the real hook. Only the network is a stub.

vi.mock('react-cookie', () => ({
  useCookies: () => [
    { apm: 'apm-existing', [ALKEMIO_COOKIE_NAME]: [AlkemioCookieTypes.technical, AlkemioCookieTypes.analysis] },
    vi.fn(),
  ],
}));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ apm: { rumEnabled: true, endpoint: 'http://apm.test' }, locations: { environment: 'test' } }),
}));

const SERVER = 'matrix.example.org';
const ROOM = `!madeUpRoomAbcdefgh:${SERVER}`;
const USER_UUID = '11111111-2222-4333-8444-555555555555';
const USER = `@${USER_UUID}:${SERVER}`;
const EVENT = `$${'madeUpEvent-_'.repeat(4).slice(0, 43)}`;
const TXN = 'm1700000000000.7';
const CLIENT = 'https://app.example.org/_matrix/client/v3';
const GRAPHQL = 'https://app.example.org/api/private/graphql';
const IDS = ['madeUpRoomAbcdefgh', USER_UUID, 'madeUpEvent', 'madeUpMedia', TXN];

type Recorded = { name: string; type: string; duration: number; context?: { http?: { url: string } } };

const sent: string[] = [];
let answerSync: () => void = () => {};
const network = vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const request = new Request(input, init);
  if (request.url.startsWith('http://apm.test')) {
    sent.push(await request.text());
    return new Response('{}');
  }
  await new Promise<void>(resolve => {
    if (request.url.includes('/sync')) answerSync = resolve;
    else setTimeout(resolve, 20);
  });
  return new Response('{}');
});

// Unlike a browser's, Node's Request refuses a relative address, and the agent probes with `new Request('')`.
class BrowserRequest extends Request {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input === '' ? window.location.href : input, init);
  }
}

let apm: import('@elastic/apm-rum').ApmBase;

const lines = () =>
  sent
    .join('')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as { transaction?: Recorded; span?: Recorded; error?: unknown });
const names = (kind: 'transaction' | 'span') => lines().flatMap(line => line[kind]?.name ?? []);
const expectNoIds = () => {
  for (const id of IDS) expect(sent.join('')).not.toContain(id);
};
const request = async (url: string) => {
  await (await window.fetch(url)).text();
};

beforeAll(async () => {
  vi.stubEnv('MODE', 'production');
  vi.stubGlobal('CompressionStream', undefined);
  // jsdom has no navigation timing, and the agent reads it for the page load.
  Object.defineProperty(performance, 'timing', { configurable: true, value: {} });
  vi.stubGlobal('fetch', network);
  vi.stubGlobal('Request', BrowserRequest);
  // The agent wraps `fetch` when its module loads, so it is loaded after the stub is in place.
  vi.resetModules();
  const { useApmInit } = await import('./useApmInit');
  const { result } = renderHook(() => useApmInit(undefined));
  const agent = result.current();
  if (!agent) throw new Error('The agent did not start');
  apm = agent;
  // The page load is recorded under its own transaction. The cases below start once it has been sent.
  await vi.waitFor(() => expect(apm.getCurrentTransaction()).toBeUndefined(), { timeout: 5000 });
});

beforeEach(() => {
  sent.length = 0;
});

afterAll(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(performance, 'timing');
  vi.unstubAllEnvs();
});

describe('what the Elastic agent sends about homeserver requests', () => {
  it('templates the span name, the span address and the transaction name, and keeps ordinary requests', async () => {
    const encoded = encodeURIComponent;
    await request(`${CLIENT}/user/${encoded(USER)}/filter?made=up`);
    await vi.waitFor(() => expect(apm.getCurrentTransaction()).toBeUndefined());
    await Promise.all([
      request(`${CLIENT}/rooms/${encoded(ROOM)}/send/m.room.message/${TXN}`),
      request(`${CLIENT}/rooms/${encoded(ROOM)}/receipt/m.read/${encoded(EVENT)}?user_id=${encoded(USER)}`),
      request(GRAPHQL),
    ]);

    await vi.waitFor(() => expect(names('span')).toHaveLength(4), { timeout: 3000 });
    expectNoIds();
    expect(names('transaction')).toEqual([
      `GET ${CLIENT}/user/:userId/filter`,
      `GET ${CLIENT}/rooms/:roomId/send/m.room.message/:txnId`,
    ]);
    expect(lines().flatMap(line => line.span?.context?.http?.url ?? [])).toEqual(
      expect.arrayContaining([
        `${CLIENT}/user/:userId/filter`,
        `${CLIENT}/rooms/:roomId/send/m.room.message/:txnId`,
        `${CLIENT}/rooms/:roomId/receipt/m.read/:eventId`,
        GRAPHQL,
      ])
    );
  });

  it('drops the long poll and media, and keeps a request made during the poll with its own name and time', async () => {
    const poll = request(`${CLIENT}/sync?since=cursor&timeout=30000`);
    await request(`https://app.example.org/_matrix/client/v1/media/download/${SERVER}/madeUpMedia`);
    await request(GRAPHQL);
    await new Promise(resolve => setTimeout(resolve, 300));
    answerSync();
    await poll;

    await vi.waitFor(() => expect(names('transaction')).toEqual([`GET ${GRAPHQL}`]), { timeout: 3000 });
    expect(names('span')).toEqual([`GET ${GRAPHQL}`]);
    // The transaction lasts as long as its request, not as long as the poll it was filed under.
    const [span] = lines().flatMap(line => line.span ?? []);
    expect(lines().find(line => line.transaction)?.transaction).toMatchObject({ duration: span.duration });
    expectNoIds();
    expect(sent.join('')).not.toContain('/sync');
  });

  it('sends nothing for a poll with no other request', async () => {
    const poll = request(`${CLIENT}/sync?since=cursor&timeout=30000`);
    await new Promise(resolve => setTimeout(resolve, 20));
    answerSync();
    await poll;
    await vi.waitFor(() => expect(apm.getCurrentTransaction()).toBeUndefined());
    await request(GRAPHQL);

    await vi.waitFor(() => expect(names('transaction')).toEqual([`GET ${GRAPHQL}`]), { timeout: 3000 });
    expect(sent.join('')).not.toContain('/sync');
  });

  it('masks a homeserver error, in its message and in the address the SDK puts on it', async () => {
    const url = `${CLIENT}/rooms/${encodeURIComponent(ROOM)}/messages?dir=b`;
    apm.captureError(Object.assign(new Error(`[403] User ${USER} not in room ${ROOM} (${url})`), { url }));

    await vi.waitFor(() => expect(lines().some(line => line.error)).toBe(true), { timeout: 3000 });
    expectNoIds();
    expect(sent.join('')).toContain(`User :userId not in room :roomId (${CLIENT}/rooms/:roomId/messages)`);
  });
});
