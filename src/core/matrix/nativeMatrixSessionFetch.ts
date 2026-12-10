import { v4 as uuid } from 'uuid';
import { appendMatrixSyncRooms, onMatrixSyncRoomsChange } from './matrixSyncRooms';

const tabKey = 'alkemio-matrix-client-instance';
const instancePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
let tabInstance: Promise<string> | undefined;

function claimTabInstance(): Promise<string> {
  const ready = Promise.withResolvers<string>();
  const released = Promise.withResolvers<void>();
  const lifetime = new AbortController();
  const release = () => {
    lifetime.abort();
    released.resolve();
    ready.reject(lifetime.signal.reason);
    if (tabInstance === ready.promise) tabInstance = undefined;
  };
  window.addEventListener('pagehide', release, { once: true });

  void (async () => {
    const stored = sessionStorage.getItem(tabKey);
    let candidate = stored && instancePattern.test(stored) ? stored : uuid();
    while (!lifetime.signal.aborted) {
      const claimed = await navigator.locks.request(
        `alkemio-matrix-instance:${candidate}`,
        { ifAvailable: true },
        async lock => {
          if (!lock || lifetime.signal.aborted) return false;
          sessionStorage.setItem(tabKey, candidate);
          ready.resolve(candidate);
          await released.promise;
          return true;
        }
      );
      if (claimed) return;
      candidate = uuid();
    }
  })().catch(error => {
    ready.reject(error);
    window.removeEventListener('pagehide', release);
    release();
  });
  return ready.promise;
}

export async function withTabInstance(signal: AbortSignal, run: (id: string) => Promise<void>) {
  if (signal.aborted) return;
  // All Matrix operations in this document share the claim, even while it is being acquired.
  tabInstance ??= claimTabInstance();
  const claim = tabInstance;
  const instance = await claim;
  if (!signal.aborted && claim === tabInstance) await run(instance);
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

const replacement = Symbol('Matrix sync replaced');
/** How long room mounts and unmounts are collected before the pending `/sync` is compared with them. */
const roomChangeWindowMs = 100;

/**
 * `abortSync` abandons the in-flight `/sync` request once it has been pending for
 * 30 s, the long-poll's own limit: by then it is dead or about to answer. A
 * younger sync, other requests and later syncs are untouched.
 *
 * A `/sync` carries the mounted rooms it was built with, and the server wakes a
 * waiting poll only for those. When the set of mounted rooms differs from the one
 * the waiting poll was sent with, that network request is replaced by the same
 * `/sync` with the current rooms. The caller keeps awaiting one promise and sees
 * no failure: a rejected `/sync` would put the SDK into reconnect and back-off.
 * The server answers a changed room list at once, so a replacement does not
 * extend the caller's wait by another long-poll.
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
  // Set only while a `/sync` awaits its response headers.
  let waiting: { url: URL; rooms: string; replace: () => void } | undefined;
  const roomsFor = (url: URL) => {
    const next = new URL(url);
    appendMatrixSyncRooms(next.searchParams);
    return next;
  };

  const sendSync = async (input: RequestInfo | URL, url: URL, init: RequestInit, signals: AbortSignal[]) => {
    const request = input instanceof Request ? input : undefined;
    for (;;) {
      const target = roomsFor(url);
      const attempt = new AbortController();
      sync = attempt;
      syncStarted = Date.now();
      const current = { url, rooms: target.search, replace: () => attempt.abort(replacement) };
      // Only a long-poll waits on the rooms. A sync with no timeout answers at once and the next one carries the rooms.
      if (Number(url.searchParams.get('timeout')) > 0) waiting = current;
      try {
        return await fetch(target.search === url.search ? input : request ? new Request(target, request) : target, {
          ...init,
          signal: AbortSignal.any([...signals, attempt.signal]),
        });
      } catch (error) {
        // Only a replacement is retried: an abort by the caller, the session or a wake still rejects.
        if (attempt.signal.reason !== replacement) throw error;
        for (const signal of signals) signal.throwIfAborted();
      } finally {
        if (waiting === current) waiting = undefined;
      }
    }
  };

  let roomChange: ReturnType<typeof setTimeout> | undefined;
  let listening = false;
  // Started by the first `/sync`: an instance made for one media or history read never listens.
  const listenForRoomChanges = () => {
    if (listening || lifetime.aborted) return;
    listening = true;
    const stopListening = onMatrixSyncRoomsChange(() => {
      // One comparison per window: mounting a page changes many rooms at once, and
      // an unmount followed by a remount leaves the set as it was.
      roomChange ??= setTimeout(() => {
        roomChange = undefined;
        if (waiting && waiting.rooms !== roomsFor(waiting.url).search) waiting.replace();
      }, roomChangeWindowMs);
    });
    lifetime.addEventListener(
      'abort',
      () => {
        stopListening();
        clearTimeout(roomChange);
      },
      { once: true }
    );
  };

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
    const options: RequestInit = { ...init, headers, credentials: 'same-origin', redirect: 'error' };
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    if (method === 'GET' && url.pathname === syncPath) {
      listenForRoomChanges();
      return sendSync(input, url, options, signals);
    }
    return fetch(input, { ...options, signal: AbortSignal.any(signals) });
  };
  return Object.assign(send, {
    abortSync: () => {
      if (Date.now() - syncStarted >= 30_000) sync?.abort();
    },
  });
}
