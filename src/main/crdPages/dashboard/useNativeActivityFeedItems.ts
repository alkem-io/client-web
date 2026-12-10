import type { TFunction } from 'i18next';
import type { MatrixClient } from 'matrix-js-sdk';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import type { ActivityItemData } from '@/crd/components/dashboard/ActivityItem';
import { projectMessages } from '@/main/userMessaging/matrix/matrixEvents';
import { homeserverOf, nativeMatrixId, readReplyContext } from '@/main/userMessaging/matrix/matrixRooms';
import { activityMessageRef, mapNativeActivityToFeedItems, type NativeActivity } from './dashboardDataMappers';

/**
 * Comment and update text never travels through GraphQL: a comment or update activity carries the id of its message
 * and the room it was sent in, and the text is read through the viewer's own Matrix session, one event at a time.
 */
export type ActivityMessageRef = { roomId: string; messageId: string };

/** A message's current text; null when it cannot be read (denied, redacted, missing, or the read failed). */
type MessageText = string | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Kept per client so a new session (a new client) never shows what the previous one read. The settled texts are an
// immutable map, replaced on every settle that changes a text, so a reader re-renders exactly when one of them changes.
const settledByClient = new WeakMap<MatrixClient, ReadonlyMap<string, MessageText>>();
const inFlightByClient = new WeakMap<MatrixClient, Set<string>>();
const listeners = new Set<() => void>();
const NONE: ReadonlyMap<string, MessageText> = new Map();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const settle = (client: MatrixClient, messageId: string, text: MessageText) => {
  const settled = settledByClient.get(client) ?? NONE;
  if (settled.has(messageId) && settled.get(messageId) === text) return;
  settledByClient.set(client, new Map(settled).set(messageId, text));
  for (const listener of listeners) listener();
};

/** The body the comment thread shows: the latest edit applied, nothing once redacted. */
const readMessageText = async (client: MatrixClient, roomId: string, messageId: string): Promise<MessageText> => {
  const matrixRoomId = nativeMatrixId(roomId, '!', client);
  if (!matrixRoomId || !UUID.test(messageId)) return null;
  const events = await readReplyContext(client, matrixRoomId, `$${messageId}`, new AbortController().signal);
  const [message] = projectMessages(events, homeserverOf(client));
  return message?.body || message?.media?.displayName || null;
};

/** Reads a message's text; asks while a read of it is in flight share that read. */
const request = (client: MatrixClient, roomId: string, messageId: string) => {
  let inFlight = inFlightByClient.get(client);
  if (!inFlight) {
    inFlight = new Set();
    inFlightByClient.set(client, inFlight);
  }
  if (inFlight.has(messageId)) return;
  inFlight.add(messageId);
  readMessageText(client, roomId, messageId)
    .catch(() => null)
    .then(text => {
      inFlight.delete(messageId);
      settle(client, messageId, text);
    });
};

/**
 * The text of each referenced message, read through the active Matrix client: absent while there is no client or the
 * read is in flight, the text once read, and null when it cannot be read. Each feed reads a message once when it
 * mounts, and again each time `readScope` turns to a new truthy value (a dialog that stays mounted opening again), and
 * shows the last text read meanwhile. So a message edited or deleted since shows as it is now the next time its feed
 * opens. Between openings a feed does not re-read and does not retry a failed read.
 */
const useActivityMessageTexts = (
  refs: readonly ActivityMessageRef[],
  readScope: unknown
): ReadonlyMap<string, MessageText> => {
  const client = useMatrixClient();
  const texts = useSyncExternalStore(
    subscribe,
    () => (client && settledByClient.get(client)) || NONE,
    () => NONE
  );
  const requestedKey = [...new Set(refs.map(ref => `${ref.roomId}/${ref.messageId}`))].join(',');
  const readHere = useRef<{ client: MatrixClient | null; scope: unknown; messageIds: Set<string> }>({
    client: null,
    scope: undefined,
    messageIds: new Set(),
  });

  useEffect(() => {
    if (!client) return;
    const here = readHere.current;
    if (here.client !== client || (readScope && readScope !== here.scope)) {
      readHere.current = { client, scope: readScope, messageIds: new Set() };
    } else {
      here.scope = readScope;
    }
    if (!requestedKey) return;
    const { messageIds } = readHere.current;
    for (const pair of requestedKey.split(',')) {
      const [roomId, messageId] = pair.split('/');
      if (messageIds.has(messageId)) continue;
      messageIds.add(messageId);
      request(client, roomId, messageId);
    }
  }, [client, requestedKey, readScope]);

  return texts;
};

/**
 * The feed rows of native activities, with each comment and update showing its message text once read. Every feed
 * of native activity (the home feeds and their dialogs, the space and subspace Recent Activity dialog, and the entries
 * the activityCreated subscription prepends to it) renders through here. A feed that stays mounted while its dialog
 * closes passes the dialog's open state as `readScope`, so each opening reads the current text again.
 */
export const useNativeActivityFeedItems = (
  activities: NativeActivity[],
  t: TFunction,
  readScope?: unknown
): ActivityItemData[] => {
  const refs = activities.flatMap(activity => activityMessageRef(activity) ?? []);
  const texts = useActivityMessageTexts(refs, readScope);
  return mapNativeActivityToFeedItems(activities, t, texts);
};
