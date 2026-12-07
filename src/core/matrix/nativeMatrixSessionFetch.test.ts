import { afterEach, describe, expect, it, vi } from 'vitest';
import { retainMatrixSyncRoom } from './matrixSyncRooms';
import { matrixSessionFetch, withTabInstance } from './nativeMatrixSessionFetch';

describe('Matrix platform session transport', () => {
  afterEach(() => vi.unstubAllGlobals());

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
    const lifetime = new AbortController();
    const request = matrixSessionFetch('/', 'web-tab', lifetime.signal);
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
    const request = matrixSessionFetch('/', 'web-tab', new AbortController().signal);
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

  it('leaves an in-flight sync running when a room is mounted or unmounted', async () => {
    const firstResponse = Promise.withResolvers<Response>();
    const fetch = vi.fn().mockReturnValueOnce(firstResponse.promise).mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    const consoleError = vi.spyOn(console, 'error');
    const sdk = new AbortController();
    const request = matrixSessionFetch('/', 'web-tab', new AbortController().signal);
    const sync = new URL('/_matrix/client/v3/sync?since=cursor', window.location.href);
    const first = request(sync, { signal: sdk.signal });
    const room = '!760929c0-b042-47ed-9c26-f27a956706ae:matrix.test';
    const close = retainMatrixSyncRoom(room);
    try {
      expect(fetch).toHaveBeenCalledOnce();
      expect(fetch.mock.calls[0][0]).toBe(sync);
      expect(fetch.mock.calls[0][1].signal.aborted).toBe(false);
      firstResponse.resolve(new Response('{}'));
      expect((await first).ok).toBe(true);

      expect((await request(sync, { signal: sdk.signal })).ok).toBe(true);
      close();
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch.mock.calls[1][0].searchParams.getAll('io.alkemio.rooms')).toEqual([room]);
      expect(fetch.mock.calls[1][1].signal.aborted).toBe(false);
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      close();
      consoleError.mockRestore();
    }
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
    const request = matrixSessionFetch('/', 'web-tab', new AbortController().signal);
    const hung = request('/_matrix/client/v3/sync?since=cursor', { signal: new AbortController().signal });
    void request('/_matrix/client/v3/rooms/room/messages');

    now.mockReturnValue(started + 29_999);
    request.abortSync();
    expect(fetch.mock.calls[0][1].signal?.aborted).toBe(false);

    now.mockReturnValue(started + 30_000);
    request.abortSync();
    await expect(hung).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch.mock.calls[1][1].signal?.aborted).toBe(false);

    void request('/_matrix/client/v3/sync?since=next');
    request.abortSync();
    expect(fetch.mock.calls[2][1].signal?.aborted).toBe(false);
    now.mockRestore();
  });

  it('keeps each SDK request tied to the platform session after response headers arrive', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    const lifetime = new AbortController();
    const sdk = new AbortController();
    const request = matrixSessionFetch('/', 'web-tab', lifetime.signal);
    await request('/_matrix/client/v3/sync', { signal: sdk.signal });
    const signal = fetch.mock.calls[0][1].signal as AbortSignal;
    expect(signal.aborted).toBe(false);
    lifetime.abort();
    expect(signal.aborted).toBe(true);
  });
});
