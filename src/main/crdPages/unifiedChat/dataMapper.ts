import { ActorType } from '@/core/apollo/generated/graphql-schema';
import type { ChatCall, ChatListItem, ChatMessage, GroupMember } from '@/crd/components/chat/types';
import { mentionsAsPlainText } from '@/crd/components/comment/mentionMarkup';
import { isVoiceOnly } from '@/crd/components/comment/messageText';
import type { CommentAuthor, CommentReaction } from '@/crd/components/comment/types';
import type { RingingRing } from '@/main/userMessaging/matrix/matrixEvents';
import type { SenderProfile } from '@/main/userMessaging/matrix/toConversationMessage';
import type { ReplyPreview } from '@/main/userMessaging/matrix/useConversationTimeline';
import type {
  ConversationMember,
  ConversationMessage,
  MessageReaction,
  UserConversation,
} from '@/main/userMessaging/models';

/** A conversation enriched with unified-chat presentation flags. */
export type UnifiedConversation = UserConversation & {
  isGuidance: boolean;
  /** Fixed at the top: the Guidance conversation. */
  pinned: boolean;
  /** Pinned by the user, from their Matrix favourite tag on the room. */
  userPinned: boolean;
  /** Muted by the user, from their muted tag on the room. */
  userMuted: boolean;
  mutePending?: boolean;
  /** The ring from the other person still ringing in a 1:1. */
  ringing?: RingingRing;
};

const activityTime = (conversation: UnifiedConversation): number =>
  conversation.lastMessage ? conversation.lastMessage.timestamp : conversation.createdDate.getTime();

/**
 * Sorts unified conversations: pinned (guidance) first, then the user-pinned
 * ones, then the newly-created conversation, then the rest. Each group is
 * ordered by most-recent activity (last message, else created date).
 */
export const sortUnifiedConversations = <T extends UnifiedConversation>(
  conversations: T[],
  newlyCreatedConversationId: string | null
): T[] =>
  [...conversations].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    if (a.userPinned !== b.userPinned) {
      return a.userPinned ? -1 : 1;
    }
    if (a.userPinned) {
      return activityTime(b) - activityTime(a);
    }
    if (a.id === newlyCreatedConversationId) return -1;
    if (b.id === newlyCreatedConversationId) return 1;
    return activityTime(b) - activityTime(a);
  });

/**
 * Moves the conversations with a call running to the top, below the pinned
 * ones and the newly-created one: a call is their latest activity, though not a
 * message. The order is otherwise kept.
 */
export const withActiveCallsFirst = <
  T extends { id: string; pinned?: boolean; userPinned?: boolean; hasActiveCall?: boolean },
>(
  items: T[],
  newlyCreatedConversationId: string | null
): T[] => {
  const rank = (item: T) => {
    if (item.pinned) return 0;
    if (item.userPinned) return 1;
    if (item.id === newlyCreatedConversationId) return 2;
    return item.hasActiveCall ? 3 : 4;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
};

/**
 * The guidance conversation is the direct conversation with the guidance virtual contributor: the VC and at most one
 * other member. A group that happens to include the VC is a normal group.
 */
export const isGuidanceConversation = (
  members: Pick<ConversationMember, 'id'>[],
  guidanceVcId: string | null
): boolean => !!guidanceVcId && members.some(m => m.id === guidanceVcId) && members.length <= 2;

export const mapMemberToCommentAuthor = (member: ConversationMember): CommentAuthor => ({
  id: member.id,
  name: member.displayName,
  avatarUrl: member.avatarUri,
  profileUrl: member.url,
  isVirtualContributor: member.type === ActorType.VirtualContributor,
});

export const mapMembersToGroupMembers = (
  members: ConversationMember[],
  currentUserId: string | undefined,
  profiles: ReadonlyMap<string, SenderProfile>
): GroupMember[] =>
  members.map(member => ({
    id: member.id,
    name: member.displayName,
    avatarUrl: member.avatarUri,
    profileUrl: profiles.get(member.id)?.url,
    isCurrentUser: member.id === currentUserId,
    presence: member.presence,
    statusMessage: member.statusMessage,
  }));

/**
 * Groups the flat reaction list (one entry per user per emoji) into the
 * comment-system shape (one entry per emoji with a count + hasReacted).
 */
export const mapReactionsToCommentReactions = (
  reactions: MessageReaction[],
  currentUserId: string | undefined
): CommentReaction[] => {
  const byEmoji = new Map<string, CommentReaction>();
  for (const reaction of reactions) {
    const existing = byEmoji.get(reaction.emoji);
    const senderName = reaction.sender?.profile.displayName ?? '';
    const senderId = reaction.sender?.id;
    if (existing) {
      existing.count += 1;
      if (senderId === currentUserId) existing.hasReacted = true;
      if (senderId) existing.senders?.push({ id: senderId, name: senderName });
    } else {
      byEmoji.set(reaction.emoji, {
        emoji: reaction.emoji,
        count: 1,
        hasReacted: senderId === currentUserId,
        senders: senderId ? [{ id: senderId, name: senderName }] : [],
      });
    }
  }
  return [...byEmoji.values()];
};

/** How the viewer reads a call: a ring nobody answered is missed by the person rung, and unanswered for the ringer. */
const chatCallOf = (message: ConversationMessage, currentUserId: string | undefined): ChatCall | undefined => {
  const { call } = message;
  if (!call) {
    return undefined;
  }
  if (call.outcome === 'unanswered') {
    return { kind: currentUserId && message.sender?.id === currentUserId ? 'noAnswer' : 'missed' };
  }
  if (call.outcome === 'declined') {
    return { kind: 'declined' };
  }
  // Answered: a call, with its length once the leave that ended it is loaded.
  return {
    kind: 'call',
    minutes: call.durationMs === undefined ? undefined : Math.max(1, Math.round(call.durationMs / 60_000)),
  };
};

type ListItemOptions = {
  currentUserId: string | undefined;
  formatTimestamp: (timestampMs: number) => string;
};

export const mapConversationToListItem = (
  conv: UnifiedConversation,
  { currentUserId, formatTimestamp }: ListItemOptions
): ChatListItem => {
  const otherMembers = conv.members.filter(m => m.id !== currentUserId);
  return {
    id: conv.id,
    displayName: conv.displayName ?? '',
    avatarUrl: conv.avatarUri,
    isGroup: conv.isGroup,
    isGuidance: conv.isGuidance,
    memberAvatars: otherMembers.map(m => ({ id: m.id, name: m.displayName, avatarUrl: m.avatarUri })),
    lastMessagePreview: conv.lastMessage && mentionsAsPlainText(conv.lastMessage.message),
    // A media-only message carries no body text, so the row needs the attachment
    // count to render something instead of an empty preview line.
    lastMessageAttachmentCount: conv.lastMessage?.attachments.length,
    lastMessageIsVoice: conv.lastMessage && isVoiceOnly(conv.lastMessage.message, conv.lastMessage.attachments),
    lastMessageCall: conv.lastMessage && chatCallOf(conv.lastMessage, currentUserId)?.kind,
    lastMessageTimestamp: conv.lastMessage ? formatTimestamp(conv.lastMessage.timestamp) : undefined,
    unreadCount: conv.unreadCount,
    pinned: conv.pinned,
    presence: conv.isGroup || conv.isGuidance ? undefined : otherMembers[0]?.presence,
    userPinned: conv.userPinned,
    userMuted: conv.userMuted,
    mutePending: conv.mutePending,
  };
};

type MessageOptions = {
  currentUserId: string | undefined;
  /** The thread's loaded messages by id, where a reply finds the message it quotes. */
  loadedMessages: ReadonlyMap<string, ConversationMessage>;
  /** Excerpts of parents that are not loaded; `null` while one is still being looked up. */
  replyPreviews?: ReadonlyMap<string, ReplyPreview | null>;
  /** The one message to show as seen, and who read it. */
  seenBy?: { messageId: string; readerNames: string[] };
  /** A group names the readers of a seen message. */
  isGroup?: boolean;
};

/** Quote a loaded parent first, then use an authorized room-context excerpt. */
const replyToOf = (
  message: ConversationMessage,
  { loadedMessages, replyPreviews }: MessageOptions
): ChatMessage['replyTo'] => {
  if (!message.replyTo) {
    return undefined;
  }
  const parent = loadedMessages.get(message.replyTo.eventId);
  if (!parent) {
    const id = message.replyTo.eventId;
    const preview = replyPreviews?.get(id);
    if (preview === null) return { id, isLoading: true };
    if (preview === undefined) return { id, isMissing: true };
    return preview.deleted ? { id, isDeleted: true } : { id, excerpt: preview.excerpt, isVoice: preview.isVoice };
  }
  if (parent.deleted) return { id: parent.id, isDeleted: true };
  return {
    id: parent.id,
    authorName: parent.sender?.displayName,
    // A file sent without text is quoted by its name.
    excerpt: parent.message || parent.attachments[0]?.displayName,
    isVoice: isVoiceOnly(parent.message, parent.attachments),
    formattedBody: parent.formattedBody,
    mentions: parent.mentions,
  };
};

export const mapMessageToChatMessage = (message: ConversationMessage, options: MessageOptions): ChatMessage => ({
  id: message.id,
  rowKey: message.txnId,
  isPending: message.isPending,
  // A call has no author: it stands alone between the messages around it.
  author:
    message.sender && !message.call
      ? {
          id: message.sender.id,
          name: message.sender.displayName,
          avatarUrl: message.sender.avatarUri,
          presence: message.sender.presence,
          statusMessage: message.sender.statusMessage,
        }
      : undefined,
  content: message.message,
  formattedBody: message.formattedBody,
  mentions: message.mentions,
  timestampMs: message.timestamp,
  reactions: mapReactionsToCommentReactions(message.reactions, options.currentUserId),
  attachments: message.attachments,
  isOwn: Boolean(options.currentUserId && message.sender?.id === options.currentUserId),
  call: chatCallOf(message, options.currentUserId),
  replyTo: replyToOf(message, options),
  editedAtMs: message.editedAt,
  deleted: message.deleted,
  seen:
    options.seenBy?.messageId === message.id
      ? { readerNames: options.isGroup ? options.seenBy.readerNames : undefined }
      : undefined,
});

/** Sentinel id for the synthetic Guidance introduction message. */
export const GUIDANCE_INTRO_ID = '__intro';

/**
 * Always prepends the synthetic Guidance intro message to the guidance thread
 * (matching the legacy `useChatGuidanceCommunication` behavior): when there is no
 * real history the intro is the only message, otherwise it sorts first via
 * `timestampMs: 0`. The intro is never sent, read, or counted toward unread.
 */
export const injectGuidanceIntro = (
  messages: ChatMessage[],
  intro: { text: string; author: CommentAuthor }
): ChatMessage[] => {
  const introMessage: ChatMessage = {
    id: GUIDANCE_INTRO_ID,
    author: intro.author,
    content: intro.text,
    timestampMs: 0,
    reactions: [],
    isOwn: false,
  };
  return messages.length === 0 ? [introMessage] : [introMessage, ...messages];
};
