import { useApolloClient } from '@apollo/client';
import type { EventType, MsgType, RelationType } from 'matrix-js-sdk';
import type { RoomMessageEventContent } from 'matrix-js-sdk/lib/types';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthorizationPrivilege, VisualType } from '@/core/apollo/generated/graphql-schema';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { CommentInput } from '@/crd/components/comment/CommentInput';
import { CommentThread } from '@/crd/components/comment/CommentThread';
import { type SerializedMessage, serializeMentions } from '@/crd/components/comment/mentionMarkup';
import type { ContributorPreviewData } from '@/crd/components/contributor/ContributorHoverCard';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { useNow } from '@/crd/hooks/useNow';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import type { CommentsWithMessagesModel } from '@/domain/communication/room/models/CommentsWithMessagesModel';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import { useConversationAttachments } from '@/main/crdPages/unifiedChat/attachments/useConversationAttachments';
import { actorIdOf, EVENT_MESSAGE } from '@/main/userMessaging/matrix/matrixEvents';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';
import { editContentOf, editDraftOf } from '@/main/userMessaging/matrix/messageEdit';
import { type UploadedRoomAttachment, useNativeRoomMediaLimit } from '@/main/userMessaging/matrix/nativeRoomMedia';
import { mentionedActorIds, mentionsOf, nonMemberActorIds } from '@/main/userMessaging/matrix/toConversationMessage';
import { useActorProfiles } from '@/main/userMessaging/matrix/useActorProfiles';
import { useNativeRoomTimeline } from '@/main/userMessaging/matrix/useNativeRoomTimeline';
import { mapRoomToCommentData } from '../dataMappers/commentDataMapper';
import { useMentionableContributors } from './useMentionableContributors';

/**
 * Comments accept JPEG, PNG, GIF and WebP images only — the types every
 * browser renders inline and whose location and device metadata the upload
 * route strips on the server (GIF carries none). HEIC, HEIF and AVIF are left
 * out. The server enforces the same set.
 */
const COMMENT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const mentionSetOf = ({ userIds }: SerializedMessage) => userIds && { 'm.mentions': { user_ids: userIds } };

const textContentOf = (message: SerializedMessage) => ({
  msgtype: 'm.text' as MsgType.Text,
  ...(message.formattedBody && {
    format: 'org.matrix.custom.html' as const,
    formatted_body: message.formattedBody,
  }),
  body: message.body,
  ...mentionSetOf(message),
});

type UseCrdRoomCommentsParams = {
  roomId: string;
  open?: boolean;
  room:
    | (Pick<CommentsWithMessagesModel, 'authorization'> & Partial<Pick<CommentsWithMessagesModel, 'messagesCount'>>)
    | undefined;
  confirmOverlayClassName?: string;
  confirmContentClassName?: string;
  /** Message action on the author hover card; without it the button hides. */
  onMessageContributor?: (contributor: ContributorPreviewData) => void;
  /**
   * Tells a dialog around the comments whether closing it would lose typed text: a comment, a reply or a changed edit.
   * Pass a stable function, such as a state setter. Reports `false` when the comments unmount.
   */
  onUnsavedTextChange?: (hasUnsavedText: boolean) => void;
};

export type CrdRoomCommentsSlots = {
  thread: ReactNode;
  commentInput: ReactNode | null;
  commentCount: number | undefined;
};

/** The admitted room provides verdicts and an initial count. Matrix supplies the thread. */
export function useCrdRoomComments({
  roomId,
  open = true,
  room,
  confirmOverlayClassName,
  confirmContentClassName,
  onMessageContributor,
  onUnsavedTextChange,
}: UseCrdRoomCommentsParams): CrdRoomCommentsSlots {
  const { t } = useTranslation('crd-space');
  const { t: tMain } = useTranslation();
  const notify = useNotification();
  const { data } = useNativeFoundation();
  const viewer = data?.viewer;
  const isAuthenticated = viewer?.session.authenticated;
  const user = viewer?.actor ?? undefined;
  const client = useMatrixClient();
  const { searchMentions: mentionSearch } = useMentionableContributors(open ? roomId : undefined);
  const matrixRoomId = client && open ? nativeMatrixId(roomId, '!', client) : undefined;
  const timeline = useNativeRoomTimeline(open ? roomId : undefined);
  // Only hosts that offer Message ask the authors' Message verdict (FR-004).
  const actors = useActorProfiles(
    // Authors, and the people the comments mention: a mention shows the current name and profile.
    [...nonMemberActorIds(timeline.messages, []), ...mentionedActorIds(timeline.messages)],
    true,
    Boolean(onMessageContributor && isAuthenticated)
  );
  useNow(30_000);
  const privileges = room?.authorization?.myPrivileges ?? [];
  const mayComment = isAuthenticated && privileges.includes(AuthorizationPrivilege.CreateMessage);
  const mayReply = isAuthenticated && privileges.includes(AuthorizationPrivilege.CreateMessageReply);
  const writable = Boolean(matrixRoomId && !timeline.unavailable);
  const canComment = writable && Boolean(mayComment);
  const canReply = writable && Boolean(mayReply);
  const canReact = Boolean(
    client && matrixRoomId && isAuthenticated && privileges.includes(AuthorizationPrivilege.CreateMessageReaction)
  );
  const currentUser = user && {
    id: user.id,
    name: user.about?.displayName ?? t('comments.unknownUser'),
    avatarUrl: aboutImage(user.about, 'avatar')?.uri,
  };
  const messages: CommentsWithMessagesModel['messages'] = timeline.messages.map(message => {
    const id = actorIdOf(message.sender);
    const author = actors.get(id);
    return {
      id: message.eventId,
      message: message.body,
      timestamp: message.timestamp,
      editedAt: message.editedAt,
      threadID: message.threadRoot ?? message.replyToEventId,
      sender: {
        id,
        type: author?.kind,
        canMessage: author?.canMessage,
        profile: author && {
          id,
          displayName: author.displayName,
          url: author.url ?? '',
          avatar: author.avatarUri ? { id, uri: author.avatarUri, name: VisualType.Avatar } : undefined,
        },
      },
      reactions: message.reactions.map(reaction => {
        const actor = actorIdOf(reaction.sender);
        return {
          id: reaction.eventId,
          emoji: reaction.emoji,
          timestamp: reaction.timestamp,
          sender: { id: actor, profile: actors.get(actor) },
        };
      }),
      attachments: message.media ? [message.media] : [],
    };
  });
  // The loaded thread counts what the server counts: comments and replies, without removed ones.
  // A thread too long to load whole counts fewer, so the server's total stays.
  const liveCount =
    !open || timeline.loading || timeline.unavailable || timeline.truncated ? undefined : messages.length;
  const apollo = useApolloClient();
  // Every card and dialog reads this room's count from the cache; the server's value there dates from page load.
  useEffect(() => {
    if (liveCount === undefined) return;
    apollo.cache.modify({
      id: apollo.cache.identify({ __typename: 'Room', id: roomId }),
      fields: { messageCount: () => liveCount },
    });
  }, [apollo, roomId, liveCount]);
  const mapped = mapRoomToCommentData(
    { messages, authorization: room?.authorization },
    { currentUserId: user?.id, mayEdit: canComment || canReply, t: tMain }
  );
  const sources = new Map(timeline.messages.map(message => [message.eventId, message]));
  const comments = mapped.map(comment => ({
    ...comment,
    formattedBody: sources.get(comment.id)?.formattedBody,
    mentions: mentionsOf(sources.get(comment.id), actors),
    attachments: comment.attachments?.map(attachment => ({ ...attachment, load: timeline.loadMedia })),
  }));
  const [draft, setDraft] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<string>();
  // `initial` is the draft the edit started from, to tell an edit that changes nothing.
  const [edit, setEdit] = useState<{ commentId: string; text: string; initial: string }>();
  // The reply box and the editor live in the thread and close with it, so their drafts go too.
  const threadShown = open && !timeline.unavailable;
  useEffect(() => {
    if (threadShown) return;
    setReplyTarget(undefined);
    setReplyDraft('');
    setEdit(undefined);
  }, [threadShown]);
  // A comment deleted meanwhile takes its reply box or editor with it.
  const isShown = (id: string | undefined) => comments.some(comment => comment.id === id && !comment.isDeleted);
  const hasUnsavedText =
    Boolean(draft.trim()) ||
    (isShown(replyTarget) && Boolean(replyDraft.trim())) ||
    (edit !== undefined && isShown(edit.commentId) && edit.text.trim() !== edit.initial.trim());
  useEffect(() => {
    onUnsavedTextChange?.(hasUnsavedText);
    return () => onUnsavedTextChange?.(false);
  }, [hasUnsavedText, onUnsavedTextChange]);
  const mediaLimit = useNativeRoomMediaLimit(canComment || canReply);
  const imagePolicy = mediaLimit ? { allowedMimeTypes: COMMENT_IMAGE_MIME_TYPES, maxFileSize: mediaLimit } : undefined;
  const imageOptions = {
    maxAttachments: 1,
    textWithAttachment: true,
  };
  const topLevelFiles = useConversationAttachments(
    imagePolicy && { ...imagePolicy, canUpload: canComment },
    open ? { roomID: roomId } : undefined,
    imageOptions
  );
  const replyFiles = useConversationAttachments(
    imagePolicy && { ...imagePolicy, canUpload: canReply },
    open && replyTarget ? { roomID: roomId, threadID: replyTarget } : undefined,
    imageOptions
  );
  const [deleteId, setDeleteId] = useState<string>();
  // The composer whose last send was stopped because a mention in it is not a picked actor.
  const [unresolvedMentionIn, setUnresolvedMentionIn] = useState<'comment' | 'reply' | 'edit'>();
  const toMatrixUserId = (actorId: string) => (client ? nativeMatrixId(actorId, '@', client) : undefined);
  const reportFailure = () => notify(tMain('apollo.errors.network.generic'), 'error');
  const sendMessage = async (content: RoomMessageEventContent & Record<string, unknown>, threadRoot?: string) => {
    if (!client || !matrixRoomId) return false;
    const { event_id } = await client.sendEvent(
      matrixRoomId,
      threadRoot || null,
      EVENT_MESSAGE as EventType.RoomMessage,
      content
    );
    if (!event_id) return false;
    timeline.acceptSentEvent?.({
      eventId: event_id,
      type: EVENT_MESSAGE,
      sender: client.getUserId() ?? '',
      timestamp: Date.now(),
      content,
    });
    return true;
  };
  const [send, sending] = useLoadingState(async (body: string, parentId?: string, upload?: UploadedRoomAttachment) => {
    if (!(parentId ? canReply : canComment)) return false;
    const root = parentId && (timeline.messages.find(message => message.eventId === parentId)?.threadRoot ?? parentId);
    const message = serializeMentions(body, toMatrixUserId);
    if (!message) return false;
    try {
      const content = {
        ...(upload?.externalReference
          ? {
              msgtype: 'm.image' as MsgType.Image,
              url: upload.externalReference,
              filename: upload.displayName,
              // The sender's own copy is drawn from this content until sync returns the server's; without the type it is a file chip.
              info: { mimetype: upload.mimeType },
              // The rich form belongs to a text message; an image caption names its mentions in the body and the set.
              body: message.body,
              ...mentionSetOf(message),
            }
          : textContentOf(message)),
        ...(parentId &&
          root && {
            'm.relates_to': {
              rel_type: 'm.thread' as RelationType.Thread,
              event_id: root,
              is_falling_back: false,
              'm.in_reply_to': { event_id: parentId },
            },
          }),
      };
      return await sendMessage(content, root);
    } catch {
      reportFailure();
      return false;
    }
  });
  // A draft whose mention is not a picked actor is not sent: it stays, and its composer says why.
  const mentionsResolve = (text: string, composer: 'comment' | 'reply') => {
    const resolved = Boolean(serializeMentions(text, toMatrixUserId));
    setUnresolvedMentionIn(resolved ? undefined : composer);
    return resolved;
  };
  // Sent even when commenting has closed since the editor opened: the server refuses it, and its answer is shown.
  const [saveEdit, savingEdit] = useLoadingState(async (commentId: string, text: string) => {
    if (text.trim() === edit?.initial.trim()) return true;
    const message = serializeMentions(text, toMatrixUserId);
    setUnresolvedMentionIn(message ? undefined : 'edit');
    if (!message) return false;
    try {
      return await sendMessage(
        editContentOf(commentId, textContentOf(message), sources.get(commentId)?.mentionedUserIds)
      );
    } catch (error) {
      if ((error as { errcode?: string })?.errcode === 'M_FORBIDDEN') notify(t('comments.editRefused'), 'error');
      else reportFailure();
      return false;
    }
  });
  const [confirmDelete, deleting] = useLoadingState(async () => {
    if (!client || !matrixRoomId || !deleteId) return;
    try {
      const { event_id } = await client.redactEvent(matrixRoomId, deleteId);
      // The removal is confirmed here; the thread shows it now instead of waiting for sync to deliver it.
      timeline.acceptSentEvent?.({
        eventId: event_id,
        type: 'm.room.redaction',
        sender: client.getUserId() ?? '',
        timestamp: Date.now(),
        content: {},
        redacts: deleteId,
      });
      setDeleteId(undefined);
    } catch {
      reportFailure();
    }
  });
  const attachmentProps = (files: ReturnType<typeof useConversationAttachments>) => ({
    attachmentsEnabled: files.enabled,
    attachments: files.attachments,
    onAttachFiles: files.attachFiles,
    onRemoveAttachment: files.removeAttachment,
    attachmentError: files.error,
    acceptMimeTypes: files.accept,
    imagesOnly: true,
    disabled: sending || deleting || files.isSending,
  });
  const unavailable = <output className="text-body text-muted-foreground">{t('comments.unavailable')}</output>;
  const thread = timeline.unavailable ? (
    unavailable
  ) : !timeline.loading && open && comments.length === 0 ? (
    <p className="text-body text-muted-foreground">{t('comments.empty')}</p>
  ) : (
    <>
      <CommentThread
        loading={timeline.loading}
        comments={comments}
        currentUser={currentUser}
        canComment={canReply}
        canReact={canReact}
        mentionSearch={mentionSearch}
        onMessageContributor={onMessageContributor}
        onReply={(parentId, text) =>
          mentionsResolve(text, 'reply')
            ? replyFiles.send(
                text,
                (body, attachment) => send(body, parentId, attachment),
                () => setReplyDraft('')
              )
            : Promise.resolve(false)
        }
        onReplyTargetChange={id => {
          setReplyTarget(id);
          setReplyDraft('');
          setUnresolvedMentionIn(undefined);
        }}
        replyInputProps={{
          ...attachmentProps(replyFiles),
          value: replyDraft,
          onValueChange: value => {
            setReplyDraft(value);
            setUnresolvedMentionIn(undefined);
          },
          mentionUnresolved: unresolvedMentionIn === 'reply',
        }}
        replyTogglesLocked={replyFiles.isSending}
        onEdit={saveEdit}
        onEditTargetChange={id => {
          const comment = comments.find(item => item.id === id);
          const initial = comment && editDraftOf(comment.content, comment.formattedBody, comment.mentions);
          setEdit(id === undefined || initial === undefined ? undefined : { commentId: id, text: initial, initial });
          setUnresolvedMentionIn(undefined);
        }}
        editInputProps={{
          value: edit?.text ?? '',
          onValueChange: text => {
            setEdit(current => current && { ...current, text });
            setUnresolvedMentionIn(undefined);
          },
          mentionUnresolved: unresolvedMentionIn === 'edit',
          disabled: savingEdit,
        }}
        onDelete={setDeleteId}
        onAddReaction={(messageId, emoji) => {
          const content = {
            'm.relates_to': {
              rel_type: 'm.annotation' as RelationType.Annotation,
              event_id: messageId,
              key: emoji,
            },
          };
          if (canReact && client && matrixRoomId)
            void client
              .sendEvent(matrixRoomId, 'm.reaction' as EventType.Reaction, content)
              .then(({ event_id }) =>
                timeline.acceptSentEvent?.({
                  eventId: event_id,
                  type: 'm.reaction',
                  sender: client.getUserId() ?? '',
                  timestamp: Date.now(),
                  content,
                })
              )
              .catch((error: unknown) => {
                if ((error as { errcode?: string })?.errcode !== 'M_DUPLICATE_ANNOTATION') reportFailure();
              });
        }}
        onRemoveReaction={(messageId, emoji) => {
          const reaction = messages
            .find(message => message.id === messageId)
            ?.reactions.find(item => item.emoji === emoji && item.sender?.id === user?.id);
          if (canReact && client && matrixRoomId && reaction)
            void client.redactEvent(matrixRoomId, reaction.id).catch(reportFailure);
        }}
      />
      <ConfirmationDialog
        open={Boolean(deleteId)}
        onOpenChange={next => {
          if (!next) setDeleteId(undefined);
        }}
        title={t('comments.deleteConfirmTitle')}
        description={t('comments.deleteConfirmDescription')}
        confirmLabel={t('comments.delete')}
        variant="destructive"
        overlayClassName={confirmOverlayClassName}
        contentClassName={confirmContentClassName}
        loading={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
  const commentInput =
    (mayComment || mayReply) && (!matrixRoomId || timeline.unavailable) ? (
      timeline.loading ? (
        <output>{t('comments.loading')}</output>
      ) : (
        unavailable
      )
    ) : canComment ? (
      <CommentInput
        currentUser={currentUser}
        value={draft}
        onValueChange={value => {
          setDraft(value);
          setUnresolvedMentionIn(undefined);
        }}
        mentionUnresolved={unresolvedMentionIn === 'comment'}
        mentionSearch={mentionSearch}
        {...attachmentProps(topLevelFiles)}
        onSubmit={text => {
          if (!mentionsResolve(text, 'comment')) return;
          void topLevelFiles.send(
            text,
            (body, attachment) => send(body, undefined, attachment),
            () => setDraft('')
          );
        }}
      />
    ) : canReply || canReact ? null : (
      <p className="rounded-md border border-dashed border-border bg-muted/30 px-4 py-3 text-center text-body text-muted-foreground">
        {t(isAuthenticated ? 'comments.cantComment' : 'comments.signInToComment')}
      </p>
    );
  return {
    thread,
    commentInput,
    commentCount: liveCount ?? (room?.messagesCount || undefined),
  };
}
