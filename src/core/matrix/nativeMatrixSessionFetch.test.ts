import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { retainMatrixSyncRoom } from './matrixSyncRooms';
import { matrixSessionFetch, withTabInstance } from './nativeMatrixSessionFetch';

describe('Matrix platform session transport', () => {
  // A session that has sent a sync watches the mounted rooms until it ends, so every test's session ends with it.
  const lifetimes: AbortController[] = [];
  const startSession = () => {
    const lifetime = new AbortController();
    lifetimes.push(lifetime);
    return { lifetime, request: matrixSessionFetch('/', 'web-tab', lifetime.signal) };
  };
  afterEach(() => {
    for (const lifetime of lifetimes.splice(0)) lifetime.abort();
    vi.unstubAllGlobals();
  });

  it('shares the tab claim while operations overlap and reuses the saved ID after pagehide', async () => {
    const key = 'alkemio-matrix-client-instance';
    const pending = Promise.withResolvers<void>();
    const released = vi.fn();
    const request = vi.fn(async (name: string, _options: LockOptions, callback: LockGrantedCallback<boolean>) => {
      await pending.promise;
      const result = await callback({ name, mode: 'exclusive' });
      released(name);
      return result;
    });
    vi.stubGlobal('navigator', { locks: { request } });

    const { signal } = new AbortController();
    const first = vi.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined);
    const second = vi.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined);
    try {
      const operations = [withTabInstance(signal, first), withTabInstance(signal, second)];
      expect(request).toHaveBeenCalledOnce();
      pending.resolve();
      await Promise.all(operations);
      const id = sessionStorage.getItem(key);
      expect(id).toBeTruthy();
      expect(first).toHaveBeenCalledWith(id);
      expect(second).toHaveBeenCalledWith(id);
      expect(released).not.toHaveBeenCalled();

      window.dispatchEvent(new Event('pagehide'));
      await vi.waitFor(() => expect(released).toHaveBeenCalledWith(`alkemio-matrix-instance:${id}`));
      const restored = vi.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined);
      await withTabInstance(signal, restored);
      expect(request).toHaveBeenCalledTimes(2);
      expect(restored).toHaveBeenCalledWith(id);
    } finally {
      window.dispatchEvent(new Event('pagehide'));
      sessionStorage.removeItem(key);
    }
  });

  it('sends browser credentials and one tab instance only to the issued Matrix path', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    const { request } = startSession();
    const endpoint = new URL('/_matrix/client/v3/sync', window.location.href);
    await request(endpoint, { headers: { Accept: 'application/json' } });

    const [destination, init] = fetch.mock.calls[0];
    expect(destination).toEqual(endpoint);
    expect(init.credentials).toBe('same-origin');
    expect(init.redirect).toBe('error');
    expect(init.headers.get('X-Alkemio-Client')).toBe('web');
    expect(init.headers.get('X-Alkemio-Client-Instance')).toBe('web-tab');
    expect(init.headers.get('Accept')).toBe('application/json');
    expect(init.headers.has('Authorization')).toBe(false);

    await expect(request('https://untrusted.test/_matrix/client/v3/sync')).rejects.toThrow();
    await expect(request('/api/matrix-other/_matrix/client/v3/sync')).rejects.toThrow();
    await expect(request(new URL('?access_token=token', endpoint))).rejects.toThrow();
    await expect(request(endpoint, { headers: { Authorization: 'Bearer token' } })).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('adds only the mounted rooms to the next sync and leaves other Matrix reads alone', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    const { request } = startSession();
    const comments = '!74bf964e-47c7-445b-bb73-1c4bc5b18f2f:matrix.test';
    const updates = '!760929c0-b042-47ed-9c26-f27a956706ae:matrix.test';
    const closeComments = retainMatrixSyncRoom(comments);
    const closeDialog = retainMatrixSyncRoom(comments);
    const closeUpdates = retainMatrixSyncRoom(updates);
    const sync = new URL('/_matrix/client/v3/sync?since=cursor', window.location.href);
    try {
      await request(new Request(sync));
      const synced = new URL(fetch.mock.lastCall?.[0].url);
      expect(synced.searchParams.getAll('io.alkemio.rooms')).toEqual([comments, updates]);
      expect(synced.searchParams.get('since')).toBe('cursor');
      const messages = new URL('/_matrix/client/v3/rooms/room/messages', window.location.href);
      await request(messages);
      expect(fetch.mock.lastCall?.[0]).toBe(messages);
      closeComments();
      await request(sync);
      expect(fetch.mock.lastCall?.[0].searchParams.getAll('io.alkemio.rooms')).toEqual([comments, updates]);
      closeDialog();
      await request(sync);
      expect(fetch.mock.lastCall?.[0].searchParams.getAll('io.alkemio.rooms')).toEqual([updates]);
      closeUpdates();
      await request(sync);
      expect(fetch.mock.lastCall?.[0]).toBe(sync);
    } finally {
      closeComments();
      closeDialog();
      closeUpdates();
    }
  });

  describe('when the mounted rooms change while a sync is waiting', () => {
    const roomIds = Array.from({ length: 11 }, (_, index) => `!room-${String(index).padStart(2, '0')}:matrix.test`);
    const [room, other] = roomIds;
    const syncUrl = '/_matrix/client/v3/sync?since=cursor&timeout=30000';
    const roomsOf = (input: unknown) =>
      new URL(input instanceof Request ? input.url : String(input), window.location.href).searchParams.getAll(
        'io.alkemio.rooms'
      );

    // A network layer whose requests stay pending until answered and reject when their signal aborts.
    const setUp = () => {
      vi.useFakeTimers();
      const answers: PromiseWithResolvers<Response>[] = [];
      const fetch = vi.fn((_input: unknown, init: RequestInit) => {
        const answer = Promise.withResolvers<Response>();
        init.signal?.addEventListener('abort', () => answer.reject(init.signal?.reason), { once: true });
        answers.push(answer);
        return answer.promise;
      });
      vi.stubGlobal('fetch', fetch);
      const { lifetime, request } = startSession();
      const sdk = new AbortController();
      // Requests left waiting are aborted with the session when the test ends.
      const send = (url: string | Request, init?: RequestInit) => {
        const response = request(url, init);
        response.catch(() => undefined);
        return response;
      };
      const releases: (() => void)[] = [];
      const retain = (roomId: string) => {
        const release = retainMatrixSyncRoom(roomId);
        releases.push(release);
        return release;
      };
      const signalOf = (call: number) => fetch.mock.calls[call][1].signal as AbortSignal;
      onTestFinished(() => {
        for (const release of releases) release();
        vi.useRealTimers();
      });
      return { fetch, answers, lifetime, sdk, request, send, retain, signalOf };
    };
    const settle = () => vi.advanceTimersByTimeAsync(1_000);

    it('sends the waiting sync again with a newly mounted room and answers the caller with it', async () => {
      const { fetch, answers, sdk, send, retain, signalOf } = setUp();
      const rejected = vi.fn();
      const first = send(syncUrl, { signal: sdk.signal });
      first.catch(rejected);
      expect(roomsOf(fetch.mock.calls[0][0])).toEqual([]);

      retain(room);
      await vi.advanceTimersByTimeAsync(100);

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(signalOf(0).aborted).toBe(true);
      const resent = new URL(String(fetch.mock.calls[1][0]));
      expect(resent.searchParams.getAll('io.alkemio.rooms')).toEqual([room]);
      expect(resent.searchParams.get('since')).toBe('cursor');
      expect(resent.searchParams.get('timeout')).toBe('30000');
      expect(new Headers(fetch.mock.calls[1][1].headers).get('X-Alkemio-Client-Instance')).toBe('web-tab');
      expect(signalOf(1).aborted).toBe(false);

      const response = new Response('{}');
      answers[1].resolve(response);
      await expect(first).resolves.toBe(response);
      expect(rejected).not.toHaveBeenCalled();
    });

    it('sends one sync for a page that mounts eleven rooms together', async () => {
      const { fetch, send, retain } = setUp();
      send(syncUrl);
      for (const roomId of roomIds) retain(roomId);
      await settle();

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(roomsOf(fetch.mock.calls[1][0])).toEqual(roomIds);
    });

    it('leaves the waiting sync alone while the set of rooms is the one it was sent with', async () => {
      const { fetch, send, retain, signalOf } = setUp();
      const release = retain(room);
      send(syncUrl);
      expect(roomsOf(fetch.mock.calls[0][0])).toEqual([room]);

      // A second surface on the same room, and the first one unmounting while it stays.
      retain(room);
      await settle();
      release();
      await settle();
      // An unmount and remount in one tick, as an effect cleanup and setup do.
      const remounted = retain(other);
      await settle();
      expect(fetch).toHaveBeenCalledTimes(2);
      remounted();
      retain(other);
      await settle();

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(signalOf(1).aborted).toBe(false);
    });

    it('sends the waiting sync again without a room once its last holder leaves', async () => {
      const { fetch, send, retain } = setUp();
      const first = retain(room);
      const second = retain(room);
      retain(other);
      send(syncUrl);
      first();
      await settle();
      expect(fetch).toHaveBeenCalledOnce();

      second();
      await settle();
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(roomsOf(fetch.mock.calls[1][0])).toEqual([other]);
    });

    it('touches neither other requests nor a sync whose response has started', async () => {
      const { fetch, answers, send, retain, signalOf } = setUp();
      const sync = send(syncUrl);
      send('/_matrix/client/v3/rooms/room/messages');
      answers[0].resolve(new Response('{}'));
      await sync;

      retain(room);
      await settle();

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(signalOf(0).aborted).toBe(false);
      expect(signalOf(1).aborted).toBe(false);
    });

    it('leaves a sync that is not a long-poll alone', async () => {
      const { fetch, send, retain, signalOf } = setUp();
      send('/_matrix/client/v3/sync?timeout=0');
      send('/_matrix/client/v3/sync?since=cursor');
      retain(room);
      await settle();

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(signalOf(0).aborted).toBe(false);
      expect(signalOf(1).aborted).toBe(false);
    });

    it('sends a sync given as a Request again with its headers, and untouched while no room is mounted', async () => {
      const { fetch, send, retain } = setUp();
      const original = new Request(new URL(syncUrl, window.location.href), { headers: { Accept: 'application/json' } });
      send(original);
      expect(fetch.mock.calls[0][0]).toBe(original);

      retain(room);
      await settle();

      expect(fetch).toHaveBeenCalledTimes(2);
      const resent = fetch.mock.calls[1][0] as Request;
      expect(resent).toBeInstanceOf(Request);
      expect(roomsOf(resent)).toEqual([room]);
      expect(new URL(resent.url).searchParams.get('since')).toBe('cursor');
      expect(resent.headers.get('Accept')).toBe('application/json');
      expect(new Headers(fetch.mock.calls[1][1].headers).get('X-Alkemio-Client-Instance')).toBe('web-tab');
    });

    it('does not watch the rooms for an instance that has sent no sync', async () => {
      const { answers, send, retain } = setUp();
      const media = send('/_matrix/client/v1/media/download/matrix.test/media');
      answers[0].resolve(new Response('image'));
      await media;

      retain(room);
      expect(vi.getTimerCount()).toBe(0);

      send(syncUrl);
      retain(other);
      expect(vi.getTimerCount()).toBe(1);
    });

    it('still rejects when the caller or the session aborts, before or after a replacement', async () => {
      const { fetch, lifetime, sdk, send, retain } = setUp();
      const byCaller = send(syncUrl, { signal: sdk.signal });
      retain(room);
      await settle();
      expect(fetch).toHaveBeenCalledTimes(2);
      sdk.abort();
      await expect(byCaller).rejects.toMatchObject({ name: 'AbortError' });

      const bySession = send(syncUrl);
      lifetime.abort();
      await expect(bySession).rejects.toMatchObject({ name: 'AbortError' });
      retain(other);
      await settle();
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    it('keeps the wake rule: a replaced sync is abandoned only once it is itself 30 s old', async () => {
      const { fetch, request, send, retain, signalOf } = setUp();
      const sync = send(syncUrl);
      await vi.advanceTimersByTimeAsync(29_000);
      retain(room);
      await vi.advanceTimersByTimeAsync(100);
      expect(fetch).toHaveBeenCalledTimes(2);

      await vi.advanceTimersByTimeAsync(29_000);
      request.abortSync();
      expect(signalOf(1).aborted).toBe(false);

      await vi.advanceTimersByTimeAsync(1_000);
      request.abortSync();
      await expect(sync).rejects.toMatchObject({ name: 'AbortError' });
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  it('aborts only an in-flight sync that is 30 s old, leaving a younger sync, other requests and later syncs running', async () => {
    const fetch = vi.fn(
      (_input: unknown, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
        })
    );
    vi.stubGlobal('fetch', fetch);
    const started = Date.now();
    const now = vi.spyOn(Date, 'now').mockReturnValue(started);
    const { request } = startSession();
    const hung = request('/_matrix/client/v3/sync?since=cursor', { signal: new AbortController().signal });
    // These two stay pending and are aborted with the session when the test ends.
    request('/_matrix/client/v3/rooms/room/messages').catch(() => undefined);

    now.mockReturnValue(started + 29_999);
    request.abortSync();
    expect(fetch.mock.calls[0][1].signal?.aborted).toBe(false);

    now.mockReturnValue(started + 30_000);
    request.abortSync();
    await expect(hung).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch.mock.calls[1][1].signal?.aborted).toBe(false);

    request('/_matrix/client/v3/sync?since=next').catch(() => undefined);
    request.abortSync();
    expect(fetch.mock.calls[2][1].signal?.aborted).toBe(false);
    now.mockRestore();
  });

  it('keeps each SDK request tied to the platform session after response headers arrive', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    const { lifetime, request } = startSession();
    const sdk = new AbortController();
    await request('/_matrix/client/v3/sync', { signal: sdk.signal });
    const signal = fetch.mock.calls[0][1].signal as AbortSignal;
    expect(signal.aborted).toBe(false);
    lifetime.abort();
    expect(signal.aborted).toBe(true);
  });
});
