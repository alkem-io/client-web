import i18n from 'i18next';
import { v4 as uuid } from 'uuid';
import { getActiveClient, setActiveClient, setSessionEstablishing, setSyncState } from './activeClient';
import { registerActiveSession, unregisterActiveSession } from './activeSession';
import { matrixSessionFetch, sessionEndpoint, withTabInstance } from './nativeMatrixSessionFetch';
import { ROOM_NAME_NAMESPACE, roomNameGenerator } from './roomNameGenerator';
import { quietSdkLogging } from './sdkLogging';

type MatrixAccess = { userId: string; sessionBaseUrl: string };

/**
 * Calls `wake` when chat's sync connection is likely dead: the page was not seen
 * visible and running for at least 30 s, or the browser reports `online`.
 * It does not rely on a `hidden` event: a closed lid or a suspended app can stop
 * the page before one arrives, and only the clock shows the gap.
 */
export function onWake(wake: () => void): () => void {
  let seen = Date.now();
  const check = () => {
    if (document.visibilityState !== 'visible') return;
    const away = Date.now() - seen;
    seen = Date.now();
    if (away >= 30_000) wake();
  };
  const running = setInterval(check, 10_000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', wake);
  return () => {
    clearInterval(running);
    document.removeEventListener('visibilitychange', check);
    window.removeEventListener('online', wake);
  };
}

/**
 * A 401 is the chat server not accepting the platform session, whatever its error code: the SDK
 * treats only M_UNKNOWN_TOKEN as signed out and would retry a request that carried no cookie for ever.
 */
const sessionRefused = (error: unknown): boolean => (error as { httpStatus?: unknown } | null)?.httpStatus === 401;

/** Settles when the session ends (resolves), a refusal by the chat server included, or cannot start (rejects). */
export async function establishSession(
  configEndpoint: string,
  access: MatrixAccess,
  lifetime: AbortSignal
): Promise<void> {
  if (lifetime.aborted) return;
  const baseUrl = sessionEndpoint(configEndpoint);
  if (sessionEndpoint(access.sessionBaseUrl) !== baseUrl) {
    throw new Error('Matrix session metadata is invalid');
  }

  const controller = new AbortController();
  const stop = () => controller.abort();
  const signal = AbortSignal.any([lifetime, controller.signal]);
  let tabInstance: string | undefined;
  const release = () => {
    if (lifetime.reason !== 'pagehide' || !tabInstance) return;
    // The release must outlive the SDK requests aborted on pagehide.
    void fetch(`${baseUrl}/api/auth/matrix/instance`, {
      method: 'DELETE',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'X-Alkemio-Client': 'web', 'X-Alkemio-Client-Instance': tabInstance },
    }).catch(() => undefined);
  };
  lifetime.addEventListener('abort', release, { once: true });
  registerActiveSession(stop);
  setSessionEstablishing(true);
  try {
    await quietSdkLogging();
    // The SDK names rooms as soon as it syncs, so the texts of a computed name are loaded first.
    // Without them the generator leaves the name to the SDK.
    await i18n.loadNamespaces(ROOM_NAME_NAMESPACE).catch(() => undefined);
    const { ClientEvent, HttpApiEvent, SyncState, createClient } = await import('matrix-js-sdk');
    await withTabInstance(signal, async instance => {
      tabInstance = instance;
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
        roomNameGenerator,
      });
      // Tabs share a Matrix device, so their transaction IDs must share one namespace.
      client.makeTxnId = uuid;
      // This text-only session already has its homeserver URL. SDK 42 starts
      // both discovery caches even with VoIP disabled and no polling period.
      client.cachedRtcTransports.start = () => undefined;
      // biome-ignore lint/complexity/useLiteralKeys: SDK 42 declares the cache protected.
      client['cachedWellKnown'].start = () => undefined;
      const ended = new Promise<void>(resolve => {
        signal.addEventListener('abort', () => resolve(), { once: true });
      });
      client.on(HttpApiEvent.SessionLoggedOut, stop);
      // On a wake, abandon a sync that hung and skip the SDK's 2-7 s wait before it reconnects:
      // at once if it is already waiting, otherwise when the abandoned sync fails.
      let retryOnFailure = false;
      const offWake = onWake(() => {
        retryOnFailure = true;
        fetchFn.abortSync();
        client.retryImmediately();
      });
      client.on(ClientEvent.Sync, (state, _previous, data) => {
        if (signal.aborted) return;
        if (sessionRefused(data?.error)) {
          stop();
          return;
        }
        if (retryOnFailure) {
          retryOnFailure = false;
          if (state === SyncState.Reconnecting || state === SyncState.Error) client.retryImmediately();
        }
        if (state === SyncState.Prepared) {
          setActiveClient(client);
        }
        if (getActiveClient() === client) {
          setSyncState(state ?? null);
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
  } catch (error) {
    if (!sessionRefused(error)) throw error;
  } finally {
    lifetime.removeEventListener('abort', release);
    stop();
    unregisterActiveSession(stop);
    if (!lifetime.aborted) setSessionEstablishing(false);
  }
}
