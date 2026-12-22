import type { EventType, MatrixClient, MsgType, RelationType, Room } from 'matrix-js-sdk';
import { useEffect, useRef, useState } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { nativeMatrixId } from './matrix/matrixRooms';
import type { UploadedRoomAttachment } from './matrix/nativeRoomMedia';
import type { UserConversation } from './models';
import { useIsDocumentActive } from './useIsDocumentActive';

// matrix-js-sdk enum values, as strings so the SDK stays a lazily loaded chunk.
const NOT_SENT = 'not_sent';
const ROOM_MESSAGE = 'm.room.message' as EventType.RoomMessage;
const REACTION = 'm.reaction' as EventType.Reaction;
const TEXT = 'm.text' as MsgType.Text;
const mediaTypes: Record<string, MsgType.Image | MsgType.Video | MsgType.Audio> = {
  image: 'm.image' as MsgType.Image,
  video: 'm.video' as MsgType.Video,
  audio: 'm.audio' as MsgType.Audio,
};
const ANNOTATION = 'm.annotation' as RelationType.Annotation;
const REPLACE = 'm.replace' as RelationType.Replace;
// Synapse's answer to a second identical reaction from the same user.
const DUPLICATE_ANNOTATION = 'M_DUPLICATE_ANNOTATION';

type TextAttempt = { key: string; txnId: string; discard?: () => void };

const localEcho = (room: Room | null, txnId: string) =>
  room
    ?.getLiveTimeline()
    .getEvents()
    .find(event => event.getTxnId() === txnId);

export const useConversationView = (
  conversation: UserConversation | null,
  /** The newest message-like event of the open thread, rendered or not. */
  readUpToEventId: string | null,
  onLeaveConversation?: () => void
) => {
  const [isSendingDirect, setIsSendingDirect] = useState(false);
  const sendingText = useRef(false);
  const pendingText = useRef<TextAttempt | null>(null);
  const matrixClient = useMatrixClient();
  const lastMarkedRef = useRef<string | null>(null);
  const isDocumentActive = useIsDocumentActive();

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

    const matrixRoomId = nativeMatrixId(conversation.roomId, '!', matrixClient);
    if (!matrixRoomId) return;
    void matrixClient.setRoomReadMarkersHttpRequest(matrixRoomId, readUpToEventId, readUpToEventId).catch(() => {
      // Not marked: the next run of this effect (a new client after a
      // rejected token, among others) writes it again.
      if (lastMarkedRef.current === key) {
        lastMarkedRef.current = null;
      }
    });
  }, [conversation?.roomId, readUpToEventId, matrixClient, isDocumentActive]);

  const handleLeaveGroup = async () => {
    if (!conversation?.roomId) return;
    if (!matrixClient) throw new Error('No Matrix session');
    const roomId = nativeMatrixId(conversation.roomId, '!', matrixClient);
    if (!roomId) throw new Error('No Matrix room for the conversation');
    await matrixClient.leave(roomId);
    onLeaveConversation?.();
  };

  const sendDirect = async (
    roomId: string,
    send: (client: MatrixClient, matrixRoomId: string, txnId: string) => Promise<unknown>,
    attempt?: TextAttempt
  ) => {
    if (!matrixClient) {
      throw new Error('No Matrix session');
    }
    const matrixRoomId = nativeMatrixId(roomId, '!', matrixClient);
    if (!matrixRoomId) {
      throw new Error('No Matrix room for the conversation');
    }
    const txnId = attempt?.txnId ?? matrixClient.makeTxnId();
    const room = matrixClient.getRoom(matrixRoomId);
    try {
      const echo = attempt && localEcho(room, txnId);
      if (echo && room) {
        if (echo.status === NOT_SENT) await matrixClient.resendEvent(echo, room);
        return;
      }
      await send(matrixClient, matrixRoomId, txnId);
    } catch (error) {
      const echo = localEcho(room, txnId);
      if (echo?.status === NOT_SENT) {
        if (attempt) {
          // The SDK keeps the transaction registered even after cancel. Retain
          // the hidden echo for resendEvent unless the user changes the message.
          attempt.discard = () => {
            if (echo.status === NOT_SENT) matrixClient.cancelPendingEvent(echo);
          };
        } else {
          matrixClient.cancelPendingEvent(echo);
        }
      }
      throw error;
    }
  };

  const handleSendMessage = async (
    message: string,
    attachmentUpload?: UploadedRoomAttachment,
    replyToEventId?: string,
    /**
     * Set when the message mentions someone: the message as HTML with each mention a `matrix.to` anchor, and
     * the Matrix ids of the people mentioned, sent as `m.mentions`, the only place the server reads them.
     */
    mention?: { formattedBody: string; userIds: readonly string[] },
    /** The message this text replaces: an edit carries no media and no reply. */
    replacesEventId?: string,
    /** The Matrix ids of the people the replaced message already mentions: an edit does not tell them again. */
    alreadyMentioned: readonly string[] = []
  ) => {
    const text = message.trim();
    if (!conversation?.roomId || (!text && !attachmentUpload)) return;
    const roomId = conversation.roomId;

    if (!matrixClient || sendingText.current) return false;
    const key = JSON.stringify([
      matrixClient.getUserId(),
      matrixClient.getDeviceId(),
      roomId,
      text,
      replyToEventId,
      attachmentUpload?.externalReference,
      mention?.formattedBody,
      mention?.userIds,
      replacesEventId,
      alreadyMentioned,
    ]);
    let attempt = pendingText.current;
    if (attempt?.key !== key) {
      attempt?.discard?.();
      attempt = { key, txnId: matrixClient.makeTxnId() };
      pendingText.current = attempt;
    }
    sendingText.current = true;
    setIsSendingDirect(true);
    try {
      const media = attachmentUpload && {
        msgtype: mediaTypes[attachmentUpload.mimeType.split('/')[0]] ?? ('m.file' as MsgType.File),
        url: attachmentUpload.externalReference,
        filename: attachmentUpload.displayName,
      };
      const textContent = {
        msgtype: TEXT,
        ...(mention && { format: 'org.matrix.custom.html' as const, formatted_body: mention.formattedBody }),
      };
      const mentions = mention && { 'm.mentions': { user_ids: [...mention.userIds] } };
      // An edit names everyone it mentions in the new content, and at the top level only the people it
      // mentions for the first time: Matrix tells those, and never tells anyone twice.
      const newlyMentioned = mention?.userIds.filter(userId => !alreadyMentioned.includes(userId)) ?? [];
      const content = replacesEventId
        ? {
            msgtype: TEXT,
            body: `* ${text}`,
            'm.new_content': { ...textContent, body: text, ...mentions },
            ...(newlyMentioned.length > 0 && { 'm.mentions': { user_ids: newlyMentioned } }),
            'm.relates_to': { rel_type: REPLACE, event_id: replacesEventId },
          }
        : {
            ...(media ?? textContent),
            body: text,
            ...mentions,
            ...(replyToEventId ? { 'm.relates_to': { 'm.in_reply_to': { event_id: replyToEventId } } } : {}),
          };
      await sendDirect(
        roomId,
        (client, matrixRoomId, txnId) => client.sendEvent(matrixRoomId, ROOM_MESSAGE, content, txnId),
        attempt
      );
      pendingText.current = null;
      return true;
    } catch (_error) {
      return false;
    } finally {
      sendingText.current = false;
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

  // Removes a reaction or deletes a message by its Matrix event id. Only the
  // user's own are ever redacted, so this is a plain self-redaction, and it is
  // the only event sent: the server tells no one of it.
  const handleRedact = (eventId: string) => {
    if (!conversation?.roomId) return;
    return sendDirect(conversation.roomId, (client, matrixRoomId, txnId) =>
      client.redactEvent(matrixRoomId, eventId, txnId)
    );
  };

  return {
    isSending: isSendingDirect,
    handleLeaveGroup,
    handleSendMessage,
    handleAddReaction,
    handleRedact,
  };
};
