import { useMatrixClient, useMatrixSessionEstablishing } from '@/core/matrix/activeClient';
import { useMatrixSyncState } from './useMatrixSyncState';

// Not ERROR: that is an outage, which can last indefinitely and is not "checking".
// RECONNECTING turns into ERROR after a few failed syncs, so both states here are short.
const CATCHING_UP_STATES = new Set(['CATCHUP', 'RECONNECTING']);

/**
 * Whether the chat session may be missing messages it is about to receive:
 * the session is still being established, the Matrix client has not finished
 * its first sync, or it is catching up or reconnecting. A return after a while
 * away is covered too: the session abandons its stale sync then, which shows as
 * RECONNECTING until the next sync completes.
 */
export const useMatrixCatchingUp = (): boolean => {
  const client = useMatrixClient();
  const establishing = useMatrixSessionEstablishing();
  const syncState = useMatrixSyncState(client);

  if (!client) {
    return establishing;
  }
  return syncState === null || CATCHING_UP_STATES.has(syncState);
};
