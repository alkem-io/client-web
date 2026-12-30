import { ClientEvent, type MatrixClient, SyncState } from 'matrix-js-sdk';

type Save<T> = { value: T };

type ClientSaves<T> = {
  /** The newest value the user chose, until its request is settled. */
  wanted?: Save<T>;
  /** The last value the homeserver took, until sync is sure to include it. */
  taken?: Save<T>;
  /** Settles with the last request, so that requests reach the homeserver in the order they were made. */
  queue: Promise<unknown>;
};

const noop = () => {};

// The sync request already waiting when the homeserver took a value may still answer with the
// older one. The request after it includes the value, or whatever another device saved since.
const onceSynced = (client: MatrixClient, callback: () => void) => {
  let responses = 0;
  const onSync = (state: SyncState) => {
    if (state !== SyncState.Syncing) {
      return;
    }
    responses += 1;
    if (responses === 2) {
      client.removeListener(ClientEvent.Sync, onSync);
      callback();
    }
  };
  client.on(ClientEvent.Sync, onSync);
};

/**
 * The user's own value for something the homeserver only shows back through sync, which can take
 * as long as one long poll. Held per client, so everything that reads it agrees; undefined
 * means that what sync delivered is current.
 */
export const createUnsyncedValue = <T>() => {
  const savesByClient = new WeakMap<MatrixClient, ClientSaves<T>>();
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  /** The value the homeserver took and sync may not have delivered yet. */
  const taken = (client: MatrixClient): T | undefined => savesByClient.get(client)?.taken?.value;

  /** The value to show: the user's newest choice, saved or still being saved. */
  const current = (client: MatrixClient): T | undefined =>
    (savesByClient.get(client)?.wanted ?? savesByClient.get(client)?.taken)?.value;

  /**
   * Shows the value at once and sends it after the saves before it. `send` answers whether it sent anything.
   * Resolves to whether the value was sent and is still the newest. Rejects, and stops showing the
   * value, when the request fails; a save that a newer one overtook is dropped silently.
   */
  const save = (
    client: MatrixClient,
    value: T,
    send: (isNewest: () => boolean) => Promise<boolean>
  ): Promise<boolean> => {
    const saves: ClientSaves<T> = savesByClient.get(client) ?? { queue: Promise.resolve() };
    savesByClient.set(client, saves);
    const own: Save<T> = { value };
    const isNewest = () => saves.wanted === own;

    const run = async () => {
      try {
        if (!isNewest() || !(await send(isNewest))) {
          return false;
        }
        saves.taken = own;
        onceSynced(client, () => {
          if (saves.taken === own) {
            saves.taken = undefined;
            notify();
          }
        });
        return isNewest();
      } catch (error) {
        if (isNewest()) {
          throw error;
        }
        return false;
      } finally {
        if (isNewest()) {
          saves.wanted = undefined;
        }
        notify();
      }
    };

    saves.wanted = own;
    notify();
    const result = saves.queue.then(run);
    saves.queue = result.catch(noop);
    return result;
  };

  /** Resolves once no save is queued or in flight, including any that start meanwhile. Never rejects. */
  const settled = async (client: MatrixClient): Promise<void> => {
    let seen: Promise<unknown> | undefined;
    while (seen !== savesByClient.get(client)?.queue) {
      seen = savesByClient.get(client)?.queue;
      await seen;
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return { current, taken, save, settled, subscribe };
};
