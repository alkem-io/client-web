import { ClientEvent, type MatrixClient, type MatrixEvent, SetPresence, SyncState } from 'matrix-js-sdk';
import { useSyncExternalStore } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { createUnsyncedValue } from './unsyncedValue';

const SHOW_ONLINE_EVENT = 'io.alkemio.chat.presence';

declare module 'matrix-js-sdk/lib/@types/event' {
  interface AccountDataEvents {
    'io.alkemio.chat.presence': { show_online: boolean };
  }
}

const noop = () => {};

type PresenceUpdate = Parameters<MatrixClient['setPresence']>[0];

// Synapse allows one presence update per user every 10 seconds by default and
// answers 429 with the wait, so setting then clearing in quick succession is refused.
const retryAfterMs = (error: unknown): number | undefined => {
  const data = (error as { errcode?: string; data?: { retry_after_ms?: number } } | null) ?? {};
  return data.errcode === 'M_LIMIT_EXCEEDED' ? (data.data?.retry_after_ms ?? 10_000) : undefined;
};

/** Sends the presence unless `stillWanted` says no, and once more after the wait a rate-limited homeserver asks for, on the same condition. Resolves to whether it was sent. */
export const setPresenceRetryingOnce = async (
  client: MatrixClient,
  update: PresenceUpdate,
  stillWanted: () => boolean
): Promise<boolean> => {
  // While the "Show when you're online" setting is being saved the homeserver may still refuse it, and
  // a presence sent on the unsaved choice would stay published. Saving the setting never waits for a presence.
  const allowed = async () => {
    await ownShowOnline.settled(client);
    return stillWanted();
  };
  if (!(await allowed())) {
    return false;
  }
  try {
    await client.setPresence(update);
  } catch (error) {
    const wait = retryAfterMs(error);
    if (wait === undefined) {
      throw error;
    }
    await new Promise(resolve => setTimeout(resolve, wait));
    if (!(await allowed())) {
      return false;
    }
    await client.setPresence(update);
  }
  return true;
};

/** The setting the signed-in user chose here, while sync has not delivered it yet. */
export const ownShowOnline = createUnsyncedValue<boolean>();

/** The signed-in user's status message while sync has not delivered it yet. */
export const ownStatusMessage = createUnsyncedValue<string>();

const syncedShowOnlineOf = (client: MatrixClient): boolean =>
  client.getAccountData(SHOW_ONLINE_EVENT)?.getContent().show_online === true;

/** The "Show when you're online" setting: the user's own newest choice, else the account data; off until the user turns it on. */
export const showOnlineOf = (client: MatrixClient | null): boolean =>
  client !== null && (ownShowOnline.current(client) ?? syncedShowOnlineOf(client));

// Clients that have finished a first sync, which is when the setting is known. Kept past
// that sync so a reconnect does not hide everyone's status for a moment.
const settingKnown = new WeakSet<MatrixClient>();

/** Whether other people's status is shown: only once the setting is known, and only while it is on. Hiding yours hides theirs. */
export const statusShownOf = (client: MatrixClient | null): boolean => {
  if (!client) {
    return false;
  }
  if (client.isInitialSyncComplete()) {
    settingKnown.add(client);
  }
  return settingKnown.has(client) && showOnlineOf(client);
};

// An offline sync leaves the current presence as it is, and Synapse keeps the status
// message of a user who goes offline, so hiding a user clears both explicitly.
const OFFLINE_CLEAR = { presence: 'offline', status_msg: '' } as const;

const clearUnlessShown = (client: MatrixClient) =>
  ownStatusMessage.save(client, OFFLINE_CLEAR.status_msg, isNewest =>
    setPresenceRetryingOnce(client, OFFLINE_CLEAR, () => isNewest() && !showOnlineOf(client))
  );

// Clients whose session start has already cleared a hidden user's presence.
const clearedAtStart = new WeakSet<MatrixClient>();

// Follows what the homeserver has, so a choice it refuses never reaches the sync loop.
const apply = (client: MatrixClient) => {
  const showOnline = ownShowOnline.taken(client) ?? syncedShowOnlineOf(client);
  void client.setSyncPresence(showOnline ? SetPresence.Online : SetPresence.Offline);
};

// Every change, saved here or on another device, reaches the
// sync loop here. The device that switched it off sends the explicit offline presence, and
// so does each session that starts with it off.
const subscribeToSetting = (client: MatrixClient | null) => (listener: () => void) => {
  if (!client) {
    return noop;
  }
  // A session syncs offline until the setting is known, which is when the first sync is done.
  // Applied at once when that already happened.
  if (client.isInitialSyncComplete()) {
    apply(client);
  }
  const onSync = (state: SyncState) => {
    if (state === SyncState.Prepared) {
      apply(client);
      // A switch-off whose clear failed or was cut short by a reload left the status message
      // published, so a session that starts with the setting off clears it, once.
      if (!showOnlineOf(client) && !clearedAtStart.has(client)) {
        clearedAtStart.add(client);
        clearUnlessShown(client).catch(noop);
      }
      listener();
    }
  };
  const onChange = () => {
    apply(client);
    listener();
  };
  const onAccountData = (event: MatrixEvent) => {
    if (event.getType() === SHOW_ONLINE_EVENT) {
      onChange();
    }
  };
  const unsubscribe = ownShowOnline.subscribe(onChange);
  client.on(ClientEvent.Sync, onSync);
  client.on(ClientEvent.AccountData, onAccountData);
  return () => {
    unsubscribe();
    client.removeListener(ClientEvent.Sync, onSync);
    client.removeListener(ClientEvent.AccountData, onAccountData);
  };
};

/** The signed-in user's "Show when I'm online" chat setting, live across devices, and a setter. */
export const useShowOnlinePreference = () => {
  const client = useMatrixClient();
  const readSnapshot = () => showOnlineOf(client);
  const showOnline = useSyncExternalStore(subscribeToSetting(client), readSnapshot, readSnapshot);

  // Shown at once. Rejects when there is no client or the homeserver refuses the change, which undoes it.
  const setShowOnline = async (value: boolean) => {
    if (!client) {
      throw new Error('Chat is not connected');
    }
    // Not setAccountData: that waits for sync to echo the change back.
    const saved = await ownShowOnline.save(client, value, async () => {
      await client.setAccountDataRaw(SHOW_ONLINE_EVENT, { show_online: value });
      return true;
    });
    if (saved && !value) {
      // Sending it before the offline sync would let the next sync say online again. A failure
      // rejects and leaves the setting off: the next session start clears again.
      await clearUnlessShown(client);
    }
  };

  return { showOnline, setShowOnline };
};
