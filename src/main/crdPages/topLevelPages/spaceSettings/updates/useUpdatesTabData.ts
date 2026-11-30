import { Method } from 'matrix-js-sdk/lib/http-api/method';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { UpdateMessage } from '@/crd/components/space/settings/SpaceSettingsUpdatesView';
import { useCrdCommunityUpdates } from '@/main/crdPages/space/hooks/useCrdCommunityUpdates';
import { EVENT_MESSAGE } from '@/main/userMessaging/matrix/matrixEvents';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';

export type UseUpdatesTabDataResult = {
  messages: UpdateMessage[];
  ready: boolean;
  unavailable: boolean;
  draft: string;
  loading: boolean;
  submitting: boolean;
  removing: boolean;
  onDraftChange: (next: string) => void;
  onSubmit: () => Promise<boolean>;
  isDirty: boolean;
  onResetDraft: () => void;
  onRequestRemove: (messageId: string) => void;
  onConfirmRemove: () => Promise<void>;
  onCancelRemove: () => void;
  pendingRemoveMessage: UpdateMessage | null;
};

/** Manage updates in the same Matrix room the sidebar reads. */
export function useUpdatesTabData(spaceId: string | undefined): UseUpdatesTabDataResult {
  const { t } = useTranslation();
  const notify = useNotification();
  const { roomId, updates, loading, acceptSentEvent } = useCrdCommunityUpdates(spaceId, false, true);
  const client = useMatrixClient();
  const matrixRoomId = roomId && client ? nativeMatrixId(roomId, '!', client) : undefined;
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const messages: UpdateMessage[] = updates.map(update => ({
    id: update.id,
    body: update.body,
    timestamp: update.date?.getTime() ?? 0,
    author: update.author
      ? {
          id: update.author.id,
          displayName: update.author.name,
          avatarUrl: update.author.avatarUrl ?? null,
          profileUrl: update.author.href ?? null,
        }
      : null,
  }));

  const onSubmit = async () => {
    const body = draft.trim();
    if (!body || !client || !matrixRoomId || submitting) return false;
    setSubmitting(true);
    try {
      const path = `/rooms/${encodeURIComponent(matrixRoomId)}/send/${EVENT_MESSAGE}/${client.makeTxnId()}`;
      const content = { msgtype: 'm.text', body };
      const { event_id } = await client.http.authedRequest<{ event_id: string }>(Method.Put, path, undefined, content);
      if (event_id) {
        acceptSentEvent?.({
          eventId: event_id,
          type: EVENT_MESSAGE,
          sender: client.getUserId() ?? '',
          timestamp: Date.now(),
          content,
        });
      }
      setDraft(current => (current === draft ? '' : current));
      return true;
    } catch (error) {
      const refused = error instanceof Error && 'errcode' in error && error.errcode === 'M_FORBIDDEN';
      notify(
        t(refused ? 'apollo.errors.userMessages.authorization.forbiddenPolicy' : 'apollo.errors.network.generic'),
        'error'
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const onConfirmRemove = async () => {
    if (!client || !matrixRoomId || !pendingRemoveId || removing) return;
    setRemoving(true);
    try {
      await client.redactEvent(matrixRoomId, pendingRemoveId);
      setPendingRemoveId(null);
    } catch {
      notify(t('apollo.errors.network.generic'), 'error');
    } finally {
      setRemoving(false);
    }
  };

  return {
    messages,
    ready: !!matrixRoomId,
    unavailable: !loading && !matrixRoomId,
    draft,
    loading,
    submitting,
    removing,
    onDraftChange: setDraft,
    onSubmit,
    isDirty: draft.trim().length > 0,
    onResetDraft: () => setDraft(''),
    onRequestRemove: setPendingRemoveId,
    onConfirmRemove,
    onCancelRemove: () => setPendingRemoveId(null),
    pendingRemoveMessage: messages.find(message => message.id === pendingRemoveId) ?? null,
  };
}
