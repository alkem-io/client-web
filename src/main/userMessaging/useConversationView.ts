import type { EventType, MatrixClient, MsgType, RelationType } from 'matrix-js-sdk';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useActorDetailsLazyQuery,
  useLeaveConversationMutation,
  useSendMessageToRoomMutation,
} from '@/core/apollo/generated/apollo-hooks';
import { ActorType, type RoomMessageAttachmentInput } from '@/core/apollo/generated/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { resolveMatrixRoomId } from './matrix/matrixRooms';
import type { UserConversation } from './models';
import { useIsDocumentActive } from './useIsDocumentActive';

// matrix-js-sdk enum values, as strings so the SDK stays a lazily loaded chunk.
const NOT_SENT = 'not_sent';
const ROOM_MESSAGE = 'm.room.message' as EventType.RoomMessage;
const REACTION = 'm.reaction' as EventType.Reaction;
const TEXT = 'm.text' as MsgType.Text;
const ANNOTATION = 'm.annotation' as RelationType.Annotation;
// Synapse's answer to a second identical reaction from the same user.
const DUPLICATE_ANNOTATION = 'M_DUPLICATE_ANNOTATION';

const isEncryptedRoom = async (client: MatrixClient | null | undefined, roomId: string) => {
  if (!client) return false;
  const matrixRoomId = await resolveMatrixRoomId(client, roomId);
  return Boolean(matrixRoomId && client.getRoom(matrixRoomId)?.hasEncryptionStateEvent());
};

export const useConversationView = (
  conversation: UserConversation | null,
  /** The newest message-like event of the open thread, rendered or not. */
  readUpToEventId: string | null,
  onLeaveConversation?: () => void
) => {
  const [leaveConversation] = useLeaveConversationMutation();
  const [sendMessage, { loading: isSendingAttachments }] = useSendMessageToRoomMutation();
  const [getActorDetails] = useActorDetailsLazyQuery();
  const [isSendingDirect, setIsSendingDirect] = useState(false);
  const { userModel } = useCurrentUserContext();
  const currentUserId = userModel?.id;
  const notify = useNotification();
  const { t } = useTranslation();
  const matrixClient = useMatrixClient();
  const lastMarkedRef = useRef<string | null>(null);
  const isDocumentActive = useIsDocumentActive();
  // Held by room, so it never speaks for the conversation opened after it.
  const [encryptedRoomId, setEncryptedRoomId] = useState<string>();

  useEffect(() => {
    const roomId = conversation?.roomId;
    if (!roomId) return;
    let current = true;
    void isEncryptedRoom(matrixClient, roomId).then(encrypted => {
      if (current && encrypted) setEncryptedRoomId(roomId);
    });
    return () => {
      current = false;
    };
  }, [conversation?.roomId, matrixClient]);

  // Read receipts are gated on the user being genuinely present — the document
  // both visible and focused (FR-018b). This is not cosmetic: the server cancels
  // a pending message digest when the recipient's unread count drops to zero, so
  // an open-but-unattended tab reporting everything as read would silently
  // suppress every notification that user should have received.
  //
  // The marker goes straight to Synapse and sets m.fully_read together with
  // the m.read receipt: the unread count here and the server's digest check
  // both count from m.fully_read, so a receipt alone would leave the
  // conversation unread and its digest email due.
  useEffect(() => {
    if (!isDocumentActive) {
      // Forget what was last reported so RETURNING to a conversation that is
      // still open, with no new message since, marks it read again — the key
      // would otherwise still hold that same newest event and block it.
      lastMarkedRef.current = null;
      return;
    }

    if (!matrixClient || !conversation?.roomId || !readUpToEventId) return;

    const key = `${conversation.roomId}:${readUpToEventId}`;

    // Still keyed on the newest event, so regaining activity marks the visible
    // thread read exactly once rather than on every subsequent re-render.
    if (lastMarkedRef.current === key) return;
    lastMarkedRef.current = key;

    void resolveMatrixRoomId(matrixClient, conversation.roomId)
      .then(matrixRoomId => {
        if (matrixRoomId) {
          return matrixClient.setRoomReadMarkersHttpRequest(matrixRoomId, readUpToEventId, readUpToEventId);
        }
      })
      .catch(_error => {
        // Not marked: the next run of this effect (a new client after a
        // rejected token, among others) writes it again.
        if (lastMarkedRef.current === key) {
          lastMarkedRef.current = null;
        }
      });
  }, [conversation?.roomId, readUpToEventId, matrixClient, isDocumentActive]);

  const handleLeaveGroup = async () => {
    if (!conversation) return;
    await leaveConversation({
      variables: { leaveData: { conversationID: conversation.id } },
    });
    onLeaveConversation?.();
  };

  // Sends straight to Synapse and resolves once the server has accepted the
  // event. A rejected send leaves no local echo behind in the timeline.
  const sendDirect = async (
    roomId: string,
    send: (client: MatrixClient, matrixRoomId: string, txnId: string) => Promise<unknown>
  ) => {
    if (!matrixClient) {
      throw new Error('No Matrix session');
    }
    const matrixRoomId = await resolveMatrixRoomId(matrixClient, roomId);
    if (!matrixRoomId) {
      throw new Error('No Matrix room for the conversation');
    }
    const txnId = matrixClient.makeTxnId();
    try {
      await send(matrixClient, matrixRoomId, txnId);
    } catch (error) {
      // The client runs with chronological pending-event ordering, so local
      // echoes live in the live timeline (getPendingEvents would throw).
      const echo = matrixClient
        .getRoom(matrixRoomId)
        ?.getLiveTimeline()
        .getEvents()
        .find(event => event.getTxnId() === txnId);
      if (echo?.status === NOT_SENT) {
        matrixClient.cancelPendingEvent(echo);
      }
      throw error;
    }
  };

  // A reply relation rides only on the direct text send: the server's
  // sendMessageToRoom (attachments, encrypted rooms) has no field for it.
  const handleSendMessage = async (
    message: string,
    attachmentUpload?: RoomMessageAttachmentInput,
    replyToEventId?: string
  ) => {
    const text = message.trim();
    if (!conversation?.roomId || (!text && !attachmentUpload)) return;
    const roomId = conversation.roomId;

    try {
      if (attachmentUpload) {
        await sendMessage({
          variables: {
            messageData: {
              roomID: roomId,
              message: text,
              attachmentUpload,
            },
          },
          // The attachment composer shows its own error for an unconfirmed send.
          context: OWN_ERROR_HANDLING,
        });
      } else {
        setIsSendingDirect(true);
        // Direct messages honour the counterpart's "allow messages" setting, read fresh on every send.
        const counterpart = conversation.isGroup
          ? undefined
          : conversation.members.find(member => member.id !== currentUserId);
        if (counterpart?.type === ActorType.User) {
          const { data, error } = await getActorDetails({
            variables: { actorId: counterpart.id },
            fetchPolicy: 'network-only',
          });
          if (error) return false;
          if (
            data?.actor?.type === ActorType.User &&
            'isContactable' in data.actor &&
            data.actor.isContactable === false
          ) {
            notify(t('apollo.errors.MESSAGING_NOT_ENABLED'), 'error');
            return false;
          }
        }
        if (await isEncryptedRoom(matrixClient, roomId)) {
          // This client runs without crypto, so matrix-js-sdk refuses to send
          // into an end-to-end encrypted room before any request is made. Such
          // rooms predate Alkemio's own (unencrypted) rooms; the server's send
          // still reaches them.
          await sendMessage({ variables: { messageData: { roomID: roomId, message: text } } });
        } else {
          await sendDirect(roomId, (client, matrixRoomId, txnId) =>
            client.sendEvent(
              matrixRoomId,
              ROOM_MESSAGE,
              {
                msgtype: TEXT,
                body: text,
                ...(replyToEventId ? { 'm.relates_to': { 'm.in_reply_to': { event_id: replyToEventId } } } : {}),
              },
              txnId
            )
          );
        }
      }
      return true;
    } catch (_error) {
      return false;
    } finally {
      setIsSendingDirect(false);
    }
  };

  const handleAddReaction = (messageId: string) => (emoji: string) => {
    if (!conversation?.roomId) return;
    return sendDirect(conversation.roomId, (client, matrixRoomId, txnId) =>
      client.sendEvent(
        matrixRoomId,
        REACTION,
        { 'm.relates_to': { rel_type: ANNOTATION, event_id: messageId, key: emoji } },
        txnId
      )
    ).catch((error: unknown) => {
      // The user's own identical reaction already exists — added from another
      // tab or device before this view synced it. What they asked for is in
      // place (sendDirect has dropped this attempt's local echo), and the
      // existing reaction reaches this view with the next sync.
      if ((error as { errcode?: string } | undefined)?.errcode === DUPLICATE_ANNOTATION) return;
      throw error;
    });
  };

  // The reaction id is the Matrix reaction event id, and only the user's own
  // reaction is ever removed, so this is a plain self-redaction.
  const handleRemoveReaction = (reactionId: string) => {
    if (!conversation?.roomId) return;
    return sendDirect(conversation.roomId, (client, matrixRoomId, txnId) =>
      client.redactEvent(matrixRoomId, reactionId, txnId)
    );
  };

  return {
    isSending: isSendingAttachments || isSendingDirect,
    /** A send into this room goes through the server, which cannot carry a reply. */
    isEncrypted: Boolean(conversation?.roomId) && encryptedRoomId === conversation?.roomId,
    handleLeaveGroup,
    handleSendMessage,
    handleAddReaction,
    handleRemoveReaction,
  };
};
