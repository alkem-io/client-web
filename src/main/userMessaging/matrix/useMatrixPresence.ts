import { ClientEvent, type MatrixClient, type MatrixEvent, type User } from 'matrix-js-sdk';
import { useRef, useState, useSyncExternalStore } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import type { UserPresence } from '../models';
import { homeserverOf } from './matrixRooms';
import { setPresenceRetryingOnce, showOnlineOf, statusShownOf } from './useShowOnlinePreference';

/** A person's availability and the status message they set, if any. */
export type UserStatus = { presence: UserPresence; statusMessage?: string };

const noop = () => {};

// The client re-emits each m.presence after its User is in the store. The User's
// own events fire before a newly met User is stored, and Presence only fires when
// the state changes, so a new status message alone would go unnoticed.
// The first sync and a change of the "Show when you're online" setting decide whether
// any status is shown at all, so they notify too.
const subscribeToPresence = (client: MatrixClient | null) => (listener: () => void) => {
  if (!client) {
    return noop;
  }
  const onEvent = (event: MatrixEvent) => {
    if (event.getType() === 'm.presence') {
      listener();
    }
  };
  client.on(ClientEvent.Event, onEvent);
  client.on(ClientEvent.Sync, listener);
  client.on(ClientEvent.AccountData, listener);
  return () => {
    client.removeListener(ClientEvent.Event, onEvent);
    client.removeListener(ClientEvent.Sync, listener);
    client.removeListener(ClientEvent.AccountData, listener);
  };
};

// Read from the event itself: the SDK keeps User.presenceStatusMsg when a later
// event clears the message.
const statusMessageOf = (presence: MatrixEvent | undefined): string => presence?.getContent().status_msg?.trim() ?? '';

const presenceOf = (user: User): UserPresence => {
  switch (user.presence) {
    case 'online':
      return 'online';
    case 'unavailable':
      return 'away';
    case 'offline':
      return 'offline';
    default:
      return 'unknown';
  }
};

// Only a received m.presence counts: the SDK defaults a User it built from room
// state to 'offline', and a homeserver with presence disabled sends none at all.
const statusOf = (user: User | null): UserStatus => {
  if (!user?.events.presence) {
    return { presence: 'unknown' };
  }
  return { presence: presenceOf(user), statusMessage: statusMessageOf(user.events.presence) || undefined };
};

/**
 * Live Matrix presence and status message per actor id; 'unknown' without a client or a presence event.
 * Everyone is 'unknown' until the user's own "Show when you're online" setting is known, and while it is off.
 */
export const useMatrixPresence = (actorIds: readonly string[]): ReadonlyMap<string, UserStatus> => {
  const client = useMatrixClient();
  const readSnapshot = () =>
    JSON.stringify(
      actorIds.map(actorId =>
        client && statusShownOf(client)
          ? statusOf(client.getUser(`@${actorId}:${homeserverOf(client)}`))
          : { presence: 'unknown' }
      )
    );
  // A string snapshot compares by value, so an unrelated emit does not re-render.
  const snapshot = useSyncExternalStore(subscribeToPresence(client), readSnapshot, readSnapshot);
  const statuses = JSON.parse(snapshot) as UserStatus[];
  return new Map(actorIds.map((actorId, index) => [actorId, statuses[index]]));
};

/** The signed-in user's own status message, live, and a setter; an empty message clears it. */
export const useOwnStatusMessage = () => {
  const client = useMatrixClient();
  const readSnapshot = () => {
    const userId = client?.getUserId();
    return userId ? client?.getUser(userId)?.events.presence : undefined;
  };
  const synced = useSyncExternalStore(subscribeToPresence(client), readSnapshot, readSnapshot);
  // What the user just saved, shown while it is being sent and then until sync replaces the presence
  // event it was `savedOver`, so the old text does not come back in between.
  const [pending, setPending] = useState<{ text: string; sending: boolean; savedOver?: MatrixEvent } | null>(null);
  // Counts saves, so one that a newer save overtook neither sends nor clears.
  const latestSave = useRef(0);

  // Rejects when there is no client or the homeserver refuses the update.
  const setStatusMessage = async (text: string) => {
    // Until the first sync is done the setting is unknown.
    if (!client?.isInitialSyncComplete()) {
      throw new Error('Chat is not connected');
    }
    // Setting a message also says 'online', which the "Show when I'm online" setting forbids.
    if (!showOnlineOf(client)) {
      return;
    }
    const update = { presence: 'online' as const, status_msg: text.trim().slice(0, 100) };
    latestSave.current += 1;
    const save = latestSave.current;
    const before = readSnapshot();
    let shown: typeof pending = null;
    setPending({ text: update.status_msg, sending: true, savedOver: before });
    try {
      // A newer save, or switching the setting off, now owns the value; sending this one late would undo it.
      await setPresenceRetryingOnce(client, update, () => save === latestSave.current && showOnlineOf(client));
      // Switched off meanwhile: the message may not have been sent, and is cleared anyway.
      if (showOnlineOf(client)) {
        shown = { text: update.status_msg, sending: false, savedOver: before };
      }
    } finally {
      if (save === latestSave.current) {
        setPending(shown);
      }
    }
  };

  const showPending = pending !== null && (pending.sending || pending.savedOver === synced);
  return { statusMessage: showPending ? pending.text : statusMessageOf(synced), setStatusMessage };
};
