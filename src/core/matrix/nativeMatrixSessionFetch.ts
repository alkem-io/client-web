import { v4 as uuid } from 'uuid';
import { appendMatrixSyncRooms } from './matrixSyncRooms';

const tabKey = 'alkemio-matrix-client-instance';
const instancePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export async function withTabInstance(signal: AbortSignal, run: (id: string) => Promise<void>) {
  const stored = sessionStorage.getItem(tabKey);
  let candidate = stored && instancePattern.test(stored) ? stored : uuid();
  while (!signal.aborted) {
    const ran = await navigator.locks.request(
      `alkemio-matrix-instance:${candidate}`,
      { ifAvailable: true },
      async lock => {
        if (!lock || signal.aborted) return false;
        sessionStorage.setItem(tabKey, candidate);
        await run(candidate);
        return true;
      }
    );
    if (ran) return;
    candidate = uuid();
  }
}

export function sessionEndpoint(value: string): string {
  const url = new URL(value, window.location.origin);
  if (
    url.origin !== window.location.origin ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  ) {
    throw new Error('Invalid platform Matrix endpoint');
  }
  return url.origin;
}

/**
 * `abortSync` abandons the in-flight `/sync` request once it has been pending for
 * 30 s, the long-poll's own limit: by then it is dead or about to answer. A
 * younger sync, other requests and later syncs are untouched.
 */
export function matrixSessionFetch(
  base: string,
  instance: string,
  lifetime: AbortSignal
): typeof fetch & { abortSync: () => void } {
  const endpoint = sessionEndpoint(base);
  const syncPath = new URL(`${endpoint}/_matrix/client/v3/sync`).pathname;
  let sync: AbortController | undefined;
  let syncStarted = 0;
  const send: typeof fetch = (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request?.url ?? String(input), window.location.origin);
    const headers = new Headers(init?.headers ?? request?.headers);
    if (
      !url.href.startsWith(`${endpoint}/_matrix/`) ||
      url.searchParams.has('access_token') ||
      headers.has('Authorization')
    ) {
      return Promise.reject(new Error('Matrix request outside platform session'));
    }
    headers.set('X-Alkemio-Client', 'web');
    headers.set('X-Alkemio-Client-Instance', instance);
    const signals = [lifetime];
    const caller = init?.signal ?? request?.signal;
    if (caller) signals.push(caller);
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    if (method === 'GET' && url.pathname === syncPath) {
      const query = url.search;
      appendMatrixSyncRooms(url.searchParams);
      if (url.search !== query) input = request ? new Request(url, request) : url;
      sync = new AbortController();
      syncStarted = Date.now();
      signals.push(sync.signal);
    }
    return fetch(input, {
      ...init,
      headers,
      credentials: 'same-origin',
      redirect: 'error',
      signal: AbortSignal.any(signals),
    });
  };
  return Object.assign(send, {
    abortSync: () => {
      if (Date.now() - syncStarted >= 30_000) sync?.abort();
    },
  });
}
