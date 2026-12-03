import { getActiveClient, setActiveClient, setSessionEstablishing } from './activeClient';
import { registerActiveSession, unregisterActiveSession } from './activeSession';
import { matrixSessionFetch, sessionEndpoint, withTabInstance } from './nativeMatrixSessionFetch';
import { quietSdkLogging } from './sdkLogging';

type MatrixAccess = { userId: string; sessionBaseUrl: string; expiresAt: string };

/**
 * Calls `wake` when chat's sync connection is likely dead: the page returns after
 * at least 30 s hidden, the browser reports `online`, or a visible page was
 * suspended (a closed lid gives no reliable visibility event; the clock jumps).
 */
export function onWake(wake: () => void): () => void {
  let hiddenAt = document.visibilityState === 'hidden' ? Date.now() : undefined;
  let tick = Date.now();
  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt ??= Date.now();
      return;
    }
    const away = hiddenAt === undefined ? 0 : Date.now() - hiddenAt;
    hiddenAt = undefined;
    tick = Date.now();
    if (away >= 30_000) wake();
  };
  const suspension = setInterval(() => {
    const now = Date.now();
    if (now - tick >= 40_000 && document.visibilityState === 'visible') wake();
    tick = now;
  }, 10_000);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('online', wake);
  return () => {
    clearInterval(suspension);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('online', wake);
  };
}

/** Settles when the session ends (resolves) or cannot start (rejects); `onSynced` runs on each first sync. */
export async function establishSession(
  configEndpoint: string,
  access: MatrixAccess,
  lifetime: AbortSignal,
  onSynced?: () => void
): Promise<void> {
  if (lifetime.aborted) return;
  const baseUrl = sessionEndpoint(configEndpoint);
  if (sessionEndpoint(access.sessionBaseUrl) !== baseUrl || !(Date.parse(access.expiresAt) > Date.now())) {
    throw new Error('Matrix session metadata is invalid or expired');
  }

  const controller = new AbortController();
  const stop = () => controller.abort();
  const signal = AbortSignal.any([lifetime, controller.signal]);
  registerActiveSession(stop);
  setSessionEstablishing(true);
  try {
    await quietSdkLogging();
    const { ClientEvent, HttpApiEvent, SyncState, createClient } = await import('matrix-js-sdk');
    await withTabInstance(signal, async instance => {
      const fetchFn = matrixSessionFetch(baseUrl, instance, signal);
      const probe = createClient({ baseUrl, fetchFn, disableVoip: true });
      const identity = await probe.whoami();
      if (signal.aborted) return;
      if (identity.user_id !== access.userId || !identity.device_id) {
        throw new Error('Matrix session identity mismatch');
      }
      const client = createClient({
        baseUrl,
        fetchFn,
        userId: identity.user_id,
        deviceId: identity.device_id,
        disableVoip: true,
      });
      // This text-only session already has its homeserver URL. SDK 42 starts
      // both discovery caches even with VoIP disabled and no polling period.
      client.cachedRtcTransports.start = () => undefined;
      // biome-ignore lint/complexity/useLiteralKeys: SDK 42 declares the cache protected.
      client['cachedWellKnown'].start = () => undefined;
      const ended = new Promise<void>(resolve => {
        signal.addEventListener('abort', () => resolve(), { once: true });
      });
      client.on(HttpApiEvent.SessionLoggedOut, stop);
      // After abandoning a hung sync, skip the SDK's 2-7 s wait before it reconnects.
      let retryOnFailure = false;
      const offWake = onWake(() => {
        const state = client.getSyncState();
        if (state === SyncState.Prepared || state === SyncState.Syncing) {
          retryOnFailure = true;
          fetchFn.abortSync();
        } else {
          client.retryImmediately();
        }
      });
      client.on(ClientEvent.Sync, state => {
        if (signal.aborted) return;
        if (retryOnFailure) {
          retryOnFailure = false;
          if (state === SyncState.Reconnecting || state === SyncState.Error) client.retryImmediately();
        }
        if (state === SyncState.Prepared) {
          setActiveClient(client);
          onSynced?.();
        }
        if (state === SyncState.Prepared || state === SyncState.Reconnecting || state === SyncState.Error) {
          setSessionEstablishing(false);
        }
      });
      try {
        await client.startClient({ initialSyncLimit: 20, lazyLoadMembers: true, threadSupport: false });
        await ended;
      } finally {
        offWake();
        stop();
        client.stopClient();
        if (getActiveClient() === client) setActiveClient(null);
      }
    });
  } finally {
    stop();
    unregisterActiveSession(stop);
    if (!lifetime.aborted) setSessionEstablishing(false);
  }
}
