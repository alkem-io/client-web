import type { CommentAuthor, CommentReaction, MessageAttachment } from '@/crd/components/comment/types';
import type { MessageMentions } from '@/crd/components/common/MessageHtml';

/** A person's availability, 'busy' meaning in a call; 'unknown' renders nothing, never a fake 'offline'. */
export type ChatPresence = 'online' | 'away' | 'offline' | 'busy' | 'unknown';

/** Why a group name cannot be saved: it is too short or too long, or the group has a photo and so needs a name. */
export type GroupNameIssue = 'length';

/** A message author, with what the avatar popover shows. */
export type ChatAuthor = CommentAuthor & {
  presence?: ChatPresence;
  statusMessage?: string;
};

/** A single avatar shown in a group composite avatar. */
export type ChatMemberAvatar = {
  id: string;
  name: string;
  avatarUrl?: string;
};

/** A call as the viewer reads it: one they missed, one nobody answered when they rang, one turned down, or one that took place. */
export type ChatCallKind = 'missed' | 'noAnswer' | 'declined' | 'call';

export type ChatCall = {
  kind: ChatCallKind;
  /** How long a call that took place lasted, when known. */
  minutes?: number;
};

/** A row in the unified conversation list. Pure presentational shape. */
export type ChatListItem = {
  id: string;
  displayName: string;
  avatarUrl?: string;
  isGroup: boolean;
  /** The pinned Guidance AI conversation. */
  isGuidance: boolean;
  /** Members for the group composite avatar (excludes the current user). */
  memberAvatars?: ChatMemberAvatar[];
  lastMessagePreview?: string;
  /** How many media attachments the last message carried (feature 013). A
   *  media-only message has no `lastMessagePreview`, so the row falls back to
   *  an attachment label instead of rendering a blank line. */
  lastMessageAttachmentCount?: number;
  /** The last message is a voice message: the preview line says so instead of showing its file name. */
  lastMessageIsVoice?: boolean;
  /** The last entry is a call: the preview line says what became of it. */
  lastMessageCall?: ChatCallKind;
  /** Unsent text for this conversation — shown instead of `lastMessagePreview`. */
  draftPreview?: string;
  /** Pre-formatted relative-time display string for the last message. */
  lastMessageTimestamp?: string;
  unreadCount: number;
  /** True for the Guidance row; sorts first while search is empty. */
  pinned?: boolean;
  /** Pinned by the user: shows the pin indicator and offers Unpin. */
  userPinned?: boolean;
  /** Muted by the user: shows the muted indicator and offers Unmute. */
  userMuted?: boolean;
  mutePending?: boolean;
  /** A call is running in this conversation: the preview line says so. */
  hasActiveCall?: boolean;
  /** Joins the running call; the row shows a Join chip only when set. */
  onJoinCall?: () => void;
  /** The counterpart's availability in a 1:1 conversation; 'busy' for any conversation with a call running. */
  presence?: ChatPresence;
};

/** A single message in a thread. Shape compatible with the comment system. */
export type ChatMessage = {
  id: string;
  /** Identifies the row when `id` changes under it: a message being sent gets its `id` once the server answers. */
  rowKey?: string;
  /** Undefined for synthetic/system messages. */
  author?: ChatAuthor;
  content: string;
  /** The message as HTML, when it was sent in that form: shown in place of `content`. Sanitised when rendered. */
  formattedBody?: string;
  /** The people `formattedBody` mentions, by Matrix user id. */
  mentions?: MessageMentions;
  /** Epoch milliseconds; sort key and the source of every time shown in the
   *  thread. Synthetic intro uses 0 to sort first and carries no time. */
  timestampMs: number;
  reactions: CommentReaction[];
  /** Media attachments on this message (feature 013). Empty/omitted when the
   *  feature is off or the message has none. */
  attachments?: MessageAttachment[];
  /** Authored by the current user → right-aligned bubble. */
  isOwn: boolean;
  /** Optimistic send, not yet confirmed by the server. */
  isPending?: boolean;
  /** A call rather than a message: rendered as a centred row, without author or bubble. */
  call?: ChatCall;
  /** The message this one replies to, quoted above its content. `isMissing` when that
   *  message is not loaded or was removed: the quote then says it is not available.
   *  `isLoading` while it is still being looked up, `isDeleted` once its sender deleted it:
   *  the quote then says so. */
  replyTo?: {
    id: string;
    authorName?: string;
    excerpt?: string;
    /** The quoted message is a voice message: named as one, without an excerpt. */
    isVoice?: boolean;
    /** The quoted message as HTML with the people it mentions, when it was sent in that form. */
    formattedBody?: string;
    mentions?: MessageMentions;
    isMissing?: boolean;
    isLoading?: boolean;
    isDeleted?: boolean;
  };
  /** Epoch ms of the newest edit; set only for an edited message. */
  editedAtMs?: number;
  /** The sender deleted it: shown as a placeholder, without text, attachments, reactions or actions. */
  deleted?: boolean;
  /** Set on the newest own message someone else has read. A group names its readers; a one-to-one chat has no names. */
  seen?: { readerNames?: string[] };
};

/** A member shown in group settings / used by the group composite avatar. */
export type GroupMember = {
  id: string;
  name: string;
  avatarUrl?: string;
  /** The member's profile page; unset while it is unknown, and the name is then plain text. */
  profileUrl?: string;
  isCurrentUser?: boolean;
  presence?: ChatPresence;
  statusMessage?: string;
};

/** Header model for the conversation/thread view. */
export type ChatThreadHeader = {
  id: string;
  displayName: string;
  avatarUrl?: string;
  isGroup: boolean;
  isGuidance: boolean;
  memberCount?: number;
  members?: GroupMember[];
  /** Whether the current user may open group settings. */
  canManage?: boolean;
};
