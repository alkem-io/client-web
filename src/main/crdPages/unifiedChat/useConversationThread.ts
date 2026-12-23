import { type ComponentProps, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { serializeMentions } from '@/crd/components/comment/mentionMarkup';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useMentionableContributors } from '@/main/crdPages/space/hooks/useMentionableContributors';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';
import type { ConversationMessage } from '@/main/userMessaging/models';
import { useConversationMessages } from '@/main/userMessaging/useConversationMessages';
import type { ConversationThread } from './ConversationThread';
import { resolveChatLocale } from './chatLocale';
import { mapMessageToChatMessage, type UnifiedConversation } from './dataMapper';
import { useUnifiedConversationView } from './useUnifiedConversationView';

type ThreadProps = ComponentProps<typeof ConversationThread>;

/** A message as it shows once deleted: in its place, with nothing of what it said. */
const asDeleted = (message: ConversationMessage): ConversationMessage => ({
  ...message,
  message: '',
  formattedBody: undefined,
  mentions: undefined,
  reactions: [],
  attachments: [],
  replyTo: undefined,
  editedAt: undefined,
  deleted: true,
});

/**
 * One conversation's thread: its messages, read marker, sending, reactions and deletion, as props for
 * `ConversationThread`. `conversation` is null while the conversation of `conversationId` is not resolved.
 * Nothing is marked read while the thread is not `inView`: covered by a call, or hidden beside one.
 */
export const useConversationThread = (
  conversationId: string | null,
  conversation: UnifiedConversation | null,
  inView: boolean
) => {
  const { t, i18n } = useTranslation('crd-chat');
  const { userModel } = useCurrentUserContext();
  const currentUserId = userModel?.id;
  const notify = useNotification();
  const matrixClient = useMatrixClient();

  const {
    messages: rawMessages,
    replyPreviews,
    readUpToEventId,
    seenBy,
    isLoading: messagesLoading,
    hasOlder,
    canSeekOlder,
    isLoadingOlder,
    loadOlder,
  } = useConversationMessages(conversation);

  // The conversation the reader has scrolled up in. Messages that arrive there are not on
  // screen, so the read marker waits until the reader is back at the latest message.
  const [scrolledUpIn, setScrolledUpIn] = useState<string | null>(null);
  const isReadingOlder = scrolledUpIn !== null && scrolledUpIn === conversationId;
  // Not inline in the thread's props: the thread's rows are memoized on it, and the props are rebuilt on every render.
  const handleFollowingChange = (following: boolean) => setScrolledUpIn(following ? null : conversationId);
  const { isSending, handleSendMessage, handleAddReaction, handleRedact, handleLeaveGroup, clearGuidance } =
    useUnifiedConversationView(conversation, inView && !isReadingOlder ? readUpToEventId : null);

  // The AI assistant's thread has no reactions, replies, deletion, attachments or mentions.
  const isPeopleThread = conversation !== null && !conversation.isGuidance;
  // A group thread offers mentions of the people who can read it, the room's members, as comments do (FC-D19).
  const mentionRoom = isPeopleThread && conversation.isGroup ? conversation.roomId : undefined;
  const { searchMentions } = useMentionableContributors(mentionRoom);
  // The conversation whose last send was stopped because a mention in it is not a picked actor.
  const [unresolvedMentionIn, setUnresolvedMentionIn] = useState<string | null>(null);
  // A message being deleted shows as deleted until sync brings its redaction, so it offers no second Delete.
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<string>>(new Set());

  const shownMessages = rawMessages.map(message => (deletingIds.has(message.id) ? asDeleted(message) : message));
  const loadedMessages = new Map(shownMessages.map(message => [message.id, message]));
  const messages = shownMessages.map(message =>
    mapMessageToChatMessage(message, {
      currentUserId,
      loadedMessages,
      replyPreviews,
      seenBy,
      isGroup: conversation?.isGroup,
    })
  );

  // When Matrix refuses an event nothing changes, so surface the same generic error toast a
  // failed GraphQL mutation shows.
  const notifyMatrixFailed = () => notify(t('apollo.errors.generic', { ns: 'crd-common' }), 'error');

  const onAddReaction = (messageId: string, emoji: string) => {
    handleAddReaction(messageId)(emoji)?.catch(notifyMatrixFailed);
  };

  // CommentReactions toggles by emoji; resolve the current user's reaction id for removal.
  const onRemoveReaction = (messageId: string, emoji: string) => {
    const raw = rawMessages.find(message => message.id === messageId);
    const reaction = raw?.reactions.find(item => item.emoji === emoji && item.sender?.id === currentUserId);
    if (reaction) {
      handleRedact(reaction.id)?.catch(notifyMatrixFailed);
    }
  };

  const onDeleteMessage = (messageId: string) => {
    const redaction = deletingIds.has(messageId) ? undefined : handleRedact(messageId);
    if (!redaction) return;
    setDeletingIds(ids => new Set(ids).add(messageId));
    redaction.catch(() => {
      setDeletingIds(ids => new Set([...ids].filter(id => id !== messageId)));
      notifyMatrixFailed();
    });
  };

  const sendEvent: ThreadProps['sendEvent'] = async (
    message,
    attachmentUpload,
    replyToEventId,
    replacesEventId,
    alreadyMentioned
  ) => {
    // An edit carries no media and no reply.
    const send = (body: string, mention?: { formattedBody: string; userIds: readonly string[] }) =>
      replacesEventId
        ? handleSendMessage(body, undefined, undefined, mention, replacesEventId, alreadyMentioned)
        : handleSendMessage(body, attachmentUpload, replyToEventId, mention);
    if (!mentionRoom) {
      return replacesEventId ? send(message) : handleSendMessage(message, attachmentUpload, replyToEventId);
    }
    const serialized = serializeMentions(
      message,
      actorId => (matrixClient && nativeMatrixId(actorId, '@', matrixClient)) ?? undefined
    );
    // A draft whose mention is not a picked actor is not sent: it stays, and the composer says why.
    setUnresolvedMentionIn(serialized ? null : conversationId);
    if (!serialized) return false;
    const { body, formattedBody, userIds } = serialized;
    return send(body, formattedBody && userIds ? { formattedBody, userIds } : undefined);
  };

  const threadProps = {
    roomId: conversation?.roomId,
    attachmentsAllowed: isPeopleThread && Boolean(conversation.roomId),
    conversation: conversation
      ? {
          id: conversation.id,
          displayName: conversation.displayName ?? '',
          avatarUrl: conversation.avatarUri,
          isGroup: conversation.isGroup,
          isGuidance: conversation.isGuidance,
          memberCount: conversation.members.length,
        }
      : undefined,
    onFollowingChange: handleFollowingChange,
    messages,
    messagesLoading,
    hasOlder,
    isLoadingOlder,
    onLoadOlder: loadOlder,
    canSeekOlder,
    locale: resolveChatLocale(i18n.language, navigator.languages),
    currentUser: userModel?.id
      ? { id: userModel.id, name: userModel.profile?.displayName ?? '', avatarUrl: userModel.profile?.avatar?.uri }
      : undefined,
    isSending,
    canReact: isPeopleThread,
    canReply: isPeopleThread,
    mentionSearch: mentionRoom ? searchMentions : undefined,
    sendEvent,
    mentionUnresolved: unresolvedMentionIn !== null && unresolvedMentionIn === conversationId,
    // Told of a change and not of the draft itself: reading the draft here would rebuild the thread on every keystroke.
    onDraftChange: () => setUnresolvedMentionIn(null),
    onAddReaction,
    onRemoveReaction,
    onDelete: isPeopleThread ? onDeleteMessage : undefined,
  } satisfies Partial<ThreadProps>;

  return { threadProps, handleLeaveGroup, clearGuidance };
};
