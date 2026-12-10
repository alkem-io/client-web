import type { TFunction } from 'i18next';
import type { MatrixClient } from 'matrix-js-sdk';
import { useEffect, useSyncExternalStore } from 'react';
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
// immutable map, replaced on every settle, so a reader re-renders exactly when one of them changes.
const settledByClient = new WeakMap<MatrixClient, ReadonlyMap<string, MessageText>>();
const requestedByClient = new WeakMap<MatrixClient, Set<string>>();
const listeners = new Set<() => void>();
const NONE: ReadonlyMap<string, MessageText> = new Map();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const settle = (client: MatrixClient, messageId: string, text: MessageText) => {
  settledByClient.set(client, new Map(settledByClient.get(client) ?? NONE).set(messageId, text));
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

/** One read per message and client; repeated asks share it, and a settled read is never repeated. */
const request = (client: MatrixClient, roomId: string, messageId: string) => {
  let requested = requestedByClient.get(client);
  if (!requested) {
    requested = new Set();
    requestedByClient.set(client, requested);
  }
  if (requested.has(messageId)) return;
  requested.add(messageId);
  readMessageText(client, roomId, messageId)
    .catch(() => null)
    .then(text => settle(client, messageId, text));
};

/**
 * The text of each referenced message, read through the active Matrix client: absent while there is no client or the
 * read is in flight, the text once read, and null when it cannot be read.
 */
const useActivityMessageTexts = (refs: readonly ActivityMessageRef[]): ReadonlyMap<string, MessageText> => {
  const client = useMatrixClient();
  const texts = useSyncExternalStore(
    subscribe,
    () => (client && settledByClient.get(client)) || NONE,
    () => NONE
  );
  const requestedKey = [...new Set(refs.map(ref => `${ref.roomId}/${ref.messageId}`))].join(',');

  useEffect(() => {
    if (!client || !requestedKey) return;
    for (const pair of requestedKey.split(',')) {
      const [roomId, messageId] = pair.split('/');
      request(client, roomId, messageId);
    }
  }, [client, requestedKey]);

  return texts;
};

/**
 * The feed rows of native activities, with each comment and update showing its message text once read. Every feed
 * of native activity (the home feeds and their dialogs, the space and subspace Recent Activity dialog, and the entries
 * the activityCreated subscription prepends to it) renders through here.
 */
export const useNativeActivityFeedItems = (activities: NativeActivity[], t: TFunction): ActivityItemData[] => {
  const refs = activities.flatMap(activity => activityMessageRef(activity) ?? []);
  const texts = useActivityMessageTexts(refs);
  return mapNativeActivityToFeedItems(activities, t, texts);
};
