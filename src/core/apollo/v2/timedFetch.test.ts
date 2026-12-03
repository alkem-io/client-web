import { afterEach, describe, expect, test, vi } from 'vitest';
import { timedFetch } from './createV2ApolloClient';

afterEach(() => vi.unstubAllGlobals());

describe('timedFetch', () => {
  test('a request with fetchOptions.timeoutMs gets its own time limit; the option is not passed on', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    const caller = new AbortController();
    await timedFetch('/api/private/graphql', { method: 'POST', signal: caller.signal, timeoutMs: 8000 } as RequestInit);
    const init = fetchMock.mock.calls[0][1] as RequestInit & { timeoutMs?: number };
    expect(init.timeoutMs).toBeUndefined();
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(init.signal).not.toBe(caller.signal);
    expect(init.signal?.aborted).toBe(false);
    caller.abort();
    expect(init.signal?.aborted).toBe(true);
  });

  test('every other request is passed through unchanged', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    const init = { method: 'POST' };
    await timedFetch('/api/private/graphql', init);
    expect(fetchMock.mock.calls[0][1]).toBe(init);
  });
});
