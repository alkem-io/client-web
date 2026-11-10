import type { MessageMentions } from '@/crd/components/common/MessageHtml';
import type { ContributorPreviewData } from '@/crd/components/contributor/ContributorHoverCard';

export type CommentAuthor = {
  id: string;
  name: string;
  avatarUrl?: string;
  profileUrl?: string;
  /** True when the author is a Virtual Contributor — drives the VC indicator badge. */
  isVirtualContributor?: boolean;
  /** Set for user and VC senders; opens a hover card on the linked avatar. */
  preview?: ContributorPreviewData;
};

export type CommentReactionSender = {
  id: string;
  name: string;
};

export type CommentReaction = {
  emoji: string;
  count: number;
  hasReacted: boolean;
  senders?: CommentReactionSender[];
};

/**
 * A single media attachment on a message (feature 013). Plain presentational
 * shape mapped from the GraphQL `MessageAttachment` by the integration layer —
 * `url` identifies the media resource protected by the destination policy,
 * so the render component treats every attachment uniformly. `width`/`height`
 * are present for images only and let the renderer reserve aspect ratio.
 */
export type MessageAttachment = {
  /** Presentation key, not an Alkemio file ID. */
  id?: string;
  /** Integration requests a fresh presentation after the same resource becomes ready. */
  retryKey?: number;
  onLoadError?: () => void;
  /** Authorized bucket/reference resource URL. */
  url?: string;
  /** Fetch bytes for a private media locator through its authorised transport. */
  load?: (id: string, signal: AbortSignal, rendition?: 'screen') => Promise<Blob>;
  /** Filename / display name. */
  displayName: string;
  mimeType?: string;
  /** Size in bytes. */
  size?: number;
  /** Pixel width — images only. */
  width?: number;
  /** Pixel height — images only. */
  height?: number;
  /**
   * Set for a voice message, which then renders as an inline voice player
   * whatever its MIME type. The integration layer has already validated the
   * values: `durationMs` is a positive integer, every waveform item is an
   * integer in 0..MAX_WAVEFORM_VALUE.
   */
  voice?: { durationMs?: number; waveform: number[] };
};

/** Upper bound of a voice-message waveform item (MSC1767). */
export const MAX_WAVEFORM_VALUE = 1024;

export type CommentData = {
  id: string;
  author: CommentAuthor;
  content: string;
  /** The comment as HTML, when it was sent in that form: shown in place of `content`. Sanitised when rendered. */
  formattedBody?: string;
  /** The people `formattedBody` mentions, by Matrix user id. */
  mentions?: MessageMentions;
  /** Pre-formatted relative-time display string (e.g. "2 minutes ago",
   *  "just now"). Produced by the integration-layer mapper via
   *  `formatTimeElapsed` so the CRD component renders it as-is. The mapper's
   *  consumer is expected to re-run periodically (see `useNow` in
   *  `useCrdRoomComments`) to keep the string current. */
  timestamp: string;
  /** Raw epoch milliseconds for the message. Used by `CommentThread` to
   *  sort comments numerically (newest-first for top-level, oldest-first
   *  for replies within a parent). Kept separate from `timestamp` because
   *  the display string ("2 minutes ago") cannot be reliably parsed back
   *  into a Date. */
  timestampMs: number;
  parentId?: string;
  isDeleted?: boolean;
  reactions: CommentReaction[];
  canDelete: boolean;
  /** Offers Edit: the viewer's own text comment, while they may comment. */
  canEdit?: boolean;
  /** Pre-formatted time of the newest edit; set only for an edited comment. */
  editedAt?: string;
  /** Media attachments on this comment (feature 013). Empty/omitted when the
   *  feature is off or the message has none. */
  attachments?: MessageAttachment[];
};

export type CommentsContainerData = {
  comments: CommentData[];
  currentUser?: CommentAuthor;
  loading?: boolean;
  /** Whether the current viewer is allowed to post / reply / react.
   *  When false, per-comment Reply, the add-reaction picker, and the reaction
   *  pill toggles are rendered non-interactive. Existing reaction pills and
   *  per-comment Delete (gated separately by `comment.canDelete`) remain
   *  visible. Defaults to true for backwards compatibility. */
  canComment?: boolean;
  canReact?: boolean;
  /** A returned promise keeps the reply box open until it resolves, and open
   *  when it resolves `false`, so a failed send can be retried. */
  // biome-ignore lint/suspicious/noConfusingVoidType: existing callers return nothing, so void must stay accepted
  onReply: (parentId: string, content: string) => void | Promise<boolean>;
  onDelete: (commentId: string) => void;
  onAddReaction: (commentId: string, emoji: string) => void;
  onRemoveReaction: (commentId: string, emoji: string) => void;
};

/**
 * A staged attachment in the composer (feature 013) — its upload lifecycle is
 * owned by the integration layer; the input only renders the chip + remove
 * affordance and reports picks/removals via callbacks.
 */
export type ComposerAttachment = {
  id: string;
  name: string;
  /** Upload lifecycle of the staged file. */
  status: 'uploading' | 'ready' | 'error';
  mimeType?: string;
};

/**
 * Shape of a single @mention suggestion as rendered by the CRD comment input.
 * The `id` is the actor's UUID: it is the target of the draft token `[@Name](id)`
 * and what the sender turns into the mentioned actor's Matrix user id.
 */
export type CrdMentionSuggestion = {
  id: string;
  displayName: string;
  avatarUrl?: string;
  city?: string;
  country?: string;
  virtualContributor?: boolean;
  /** TEMP: VCs disabled (#10398) — shown greyed out and cannot be picked. */
  unavailable?: boolean;
};

/**
 * Async search callback supplied by the integration layer. Called by
 * react-mentions each time the `@`-query changes; returns suggestions to render.
 */
export type CrdMentionSearch = (query: string) => Promise<CrdMentionSuggestion[]>;
