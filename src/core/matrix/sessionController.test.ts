import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getActiveClient, getSyncState, isSessionEstablishing } from './activeClient';
import { stopActiveSession } from './activeSession';
import { roomNameGenerator } from './roomNameGenerator';
import { establishSession, onWake } from './sessionController';

const { createClient, quietSdkLogging } = vi.hoisted(() => ({
  createClient: vi.fn(),
  quietSdkLogging: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('matrix-js-sdk', () => ({
  ClientEvent: { Sync: 'sync' },
  HttpApiEvent: { SessionLoggedOut: 'logout' },
  SyncState: { Prepared: 'PREPARED', Syncing: 'SYNCING', Reconnecting: 'RECONNECTING', Error: 'ERROR' },
  createClient,
}));
vi.mock('./sdkLogging', () => ({ quietSdkLogging }));

const base = '/';
const access = {
  userId: '@actor:platform.example.test',
  sessionBaseUrl: base,
};

describe('the Matrix platform session', () => {
  beforeEach(() => {
    createClient.mockReset();
    vi.stubGlobal('navigator', {
      locks: {
        request: async (_key: string, _options: object, callback: (lock: object) => Promise<unknown>) =>
          callback({ name: 'tab' }),
      },
    });
  });
  afterEach(() => {
    stopActiveSession();
    window.dispatchEvent(new Event('pagehide'));
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it.each(['RECONNECTING', 'ERROR'])('ends initial loading on %s and publishes only on PREPARED', async failure => {
    const lifetime = new AbortController();
    const callbacks = new Map<string, (state?: string) => void>();
    const discoverRtcTransports = vi.fn();
    const discoverHomeserver = vi.fn();
    const sync = {
      makeTxnId: () => 'sdk-default',
      cachedRtcTransports: { start: discoverRtcTransports },
      cachedWellKnown: { start: discoverHomeserver },
      on: vi.fn((event: string, callback: (state?: string) => void) => callbacks.set(event, callback)),
      startClient: vi.fn(async () => {
        sync.cachedRtcTransports.start();
        sync.cachedWellKnown.start();
      }),
      stopClient: vi.fn(),
    };
    createClient
      .mockReturnValueOnce({ whoami: vi.fn().mockResolvedValue({ user_id: access.userId, device_id: 'TAB' }) })
      .mockReturnValueOnce(sync);

    const running = establishSession(base, access, lifetime.signal);
    await vi.waitFor(() => expect(sync.startClient).toHaveBeenCalledOnce());
    expect(discoverRtcTransports).not.toHaveBeenCalled();
    expect(discoverHomeserver).not.toHaveBeenCalled();
    expect(isSessionEstablishing()).toBe(true);
    expect(getActiveClient()).toBe(null);
    callbacks.get('sync')?.(failure);
    expect(isSessionEstablishing()).toBe(false);
    expect(getActiveClient()).toBe(null);
    callbacks.get('sync')?.('PREPARED');
    expect(getActiveClient()).toBe(sync);
    expect(isSessionEstablishing()).toBe(false);
    // PX-GAP-17: the connection-lost notice reads the active client's sync state.
    expect(getSyncState()).toBe('PREPARED');
    callbacks.get('sync')?.(failure);
    expect(getSyncState()).toBe(failure);
    expect(createClient.mock.calls[1][0]).toMatchObject({ userId: access.userId, deviceId: 'TAB' });
    // The SDK computes an English name for an unnamed room unless it is given a generator.
    expect(createClient.mock.calls[1][0].roomNameGenerator).toBe(roomNameGenerator);
    expect(createClient.mock.calls[1][0]).not.toHaveProperty('accessToken');
    const first = sync.makeTxnId();
    expect(first).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    expect(sync.makeTxnId()).not.toBe(first);

    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    lifetime.abort('pagehide');
    await running;
    expect(fetch).toHaveBeenCalledExactlyOnceWith(new URL('/api/auth/matrix/instance', location.href).href, {
      method: 'DELETE',
      credentials: 'same-origin',
      keepalive: true,
      headers: {
        'X-Alkemio-Client': 'web',
        'X-Alkemio-Client-Instance': sessionStorage.getItem('alkemio-matrix-client-instance'),
      },
    });
    expect(getActiveClient()).toBe(null);
    expect(sync.stopClient).toHaveBeenCalledOnce();
  });

  it('abandons a hung sync on a wake signal and stops listening once the session stops', async () => {
    const lifetime = new AbortController();
    const callbacks = new Map<string, (state?: string) => void>();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_input: unknown, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
          })
      )
    );
    let hung: Promise<Response> | undefined;
    const sync = {
      cachedRtcTransports: { start: vi.fn() },
      cachedWellKnown: { start: vi.fn() },
      on: vi.fn((event: string, callback: (state?: string) => void) => callbacks.set(event, callback)),
      retryImmediately: vi.fn(() => true),
      // Stands in for the SDK's sync loop: a failed sync request moves it to RECONNECTING.
      startClient: vi.fn(async () => {
        hung = createClient.mock.calls[1][0].fetchFn('/_matrix/client/v3/sync?since=cursor', {});
        hung?.catch(() => callbacks.get('sync')?.('RECONNECTING'));
      }),
      stopClient: vi.fn(),
    };
    createClient
      .mockReturnValueOnce({ whoami: vi.fn().mockResolvedValue({ user_id: access.userId, device_id: 'TAB' }) })
      .mockReturnValueOnce(sync);
    const running = establishSession(base, access, lifetime.signal);
    await vi.waitFor(() => expect(sync.startClient).toHaveBeenCalledOnce());
    callbacks.get('sync')?.('PREPARED');

    // A sync younger than its long-poll is healthy: a wake leaves it alone and only pokes the SDK.
    const started = Date.now();
    const now = vi.spyOn(Date, 'now').mockReturnValue(started);
    window.dispatchEvent(new Event('online'));
    expect(fetch).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ signal: expect.objectContaining({ aborted: false }) })
    );
    expect(sync.retryImmediately).toHaveBeenCalledTimes(1);
    callbacks.get('sync')?.('SYNCING');

    // Thirty seconds on it is dead, whatever state the SDK is in: abandoned, and retried when the SDK reports the failure.
    now.mockReturnValue(started + 30_000);
    window.dispatchEvent(new Event('online'));
    await expect(hung).rejects.toMatchObject({ name: 'AbortError' });
    await vi.waitFor(() => expect(sync.retryImmediately).toHaveBeenCalledTimes(3));
    // Only the failure the wake caused is retried at once; later ones keep the SDK's back-off.
    callbacks.get('sync')?.('RECONNECTING');
    expect(sync.retryImmediately).toHaveBeenCalledTimes(3);
    now.mockRestore();

    expect(stopActiveSession()).toBe(true);
    await running;
    window.dispatchEvent(new Event('online'));
    expect(sync.retryImmediately).toHaveBeenCalledTimes(3);
  });

  it.each(['M_MISSING_TOKEN', 'M_UNKNOWN_TOKEN'])(
    'ends, without failing, when the chat server refuses the start with 401 %s',
    async errcode => {
      createClient.mockReturnValue({
        whoami: vi.fn().mockRejectedValue(Object.assign(new Error('refused'), { httpStatus: 401, errcode })),
      });
      await expect(establishSession(base, access, new AbortController().signal)).resolves.toBeUndefined();
      expect(createClient).toHaveBeenCalledTimes(1);
      expect(getActiveClient()).toBe(null);
      expect(isSessionEstablishing()).toBe(false);
    }
  );

  it('ends the running session when a sync is refused with 401, and not on any other sync failure', async () => {
    const callbacks = new Map<string, (...args: unknown[]) => void>();
    const sync = {
      cachedRtcTransports: { start: vi.fn() },
      cachedWellKnown: { start: vi.fn() },
      on: vi.fn((event: string, callback: (...args: unknown[]) => void) => callbacks.set(event, callback)),
      startClient: vi.fn(async () => undefined),
      stopClient: vi.fn(),
    };
    createClient
      .mockReturnValueOnce({ whoami: vi.fn().mockResolvedValue({ user_id: access.userId, device_id: 'TAB' }) })
      .mockReturnValueOnce(sync);
    let ended = false;
    const running = establishSession(base, access, new AbortController().signal).then(() => {
      ended = true;
    });
    await vi.waitFor(() => expect(sync.startClient).toHaveBeenCalledOnce());
    callbacks.get('sync')?.('PREPARED');

    callbacks.get('sync')?.('RECONNECTING', 'SYNCING', {
      error: Object.assign(new Error('down'), { httpStatus: 503 }),
    });
    await Promise.resolve();
    expect(ended).toBe(false);
    expect(getActiveClient()).toBe(sync);

    // No cookie reaches the chat server, e.g. after a sign-out in another tab: the SDK alone would retry for ever.
    const refusal = Object.assign(new Error('missing access token'), { httpStatus: 401, errcode: 'M_MISSING_TOKEN' });
    callbacks.get('sync')?.('RECONNECTING', 'SYNCING', { error: refusal });
    await running;
    expect(sync.stopClient).toHaveBeenCalledOnce();
    expect(getActiveClient()).toBe(null);
  });

  it('rejects an unexpected whoami result before starting sync', async () => {
    createClient.mockReturnValue({
      whoami: vi.fn().mockResolvedValue({ user_id: '@other:platform.example.test', device_id: 'TAB' }),
    });
    await expect(establishSession(base, access, new AbortController().signal)).rejects.toThrow('identity mismatch');
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(getActiveClient()).toBe(null);
    expect(isSessionEstablishing()).toBe(false);
  });
});

describe('the chat wake signal', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const setVisibility = (state: DocumentVisibilityState) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  };

  it('fires on return after at least 30 s hidden, never after a shorter absence', () => {
    const wake = vi.fn();
    const off = onWake(wake);
    setVisibility('hidden');
    vi.setSystemTime(Date.now() + 29_999);
    setVisibility('visible');
    expect(wake).not.toHaveBeenCalled();

    setVisibility('hidden');
    vi.setSystemTime(Date.now() + 30_000);
    setVisibility('visible');
    expect(wake).toHaveBeenCalledOnce();
    off();
  });

  it('fires on return when the page was suspended before its hidden event arrived', () => {
    const wake = vi.fn();
    const off = onWake(wake);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    vi.setSystemTime(Date.now() + 50_000);
    setVisibility('visible');
    expect(wake).toHaveBeenCalledOnce();
    // The return was handled: the next reading does not wake again.
    vi.advanceTimersByTime(10_000);
    expect(wake).toHaveBeenCalledOnce();
    off();
  });

  it('fires when a visible page was suspended, which the wall clock shows, and not while hidden', () => {
    const wake = vi.fn();
    const off = onWake(wake);
    vi.advanceTimersByTime(60_000);
    expect(wake).not.toHaveBeenCalled();

    vi.setSystemTime(Date.now() + 30_000);
    vi.advanceTimersByTime(10_000);
    expect(wake).toHaveBeenCalledOnce();

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    vi.setSystemTime(Date.now() + 60_000);
    vi.advanceTimersByTime(10_000);
    expect(wake).toHaveBeenCalledOnce();

    off();
    window.dispatchEvent(new Event('online'));
    expect(wake).toHaveBeenCalledOnce();
  });
});
