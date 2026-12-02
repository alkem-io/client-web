import { Reply, Smile } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CommentReactions } from '@/crd/components/comment/CommentReactions';
import { MessageAttachments } from '@/crd/components/comment/MessageAttachments';
import { hasRenderableText } from '@/crd/components/comment/messageText';
import { EmojiPicker } from '@/crd/components/common/EmojiPicker';
import { MarkdownContent, type NewTabLinks } from '@/crd/components/common/MarkdownContent';
import { VirtualContributorBadge } from '@/crd/components/common/VirtualContributorBadge';
import { cn } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import { initials } from './initials';
import type { GroupPosition } from './messageRuns';
import type { ChatMessage } from './types';
import { UserPresencePopover } from './UserPresencePopover';

/**
 * Bubble corners per position in a group. The tail corner (small, on the
 * sender's side) sits at the bottom of a lone bubble; inside a group the
 * corners where bubbles meet go small so the group reads as one block, and the
 * last bubble gets its round bottom corner back.
 */
const GROUP_CORNERS: Record<'own' | 'other', Record<GroupPosition, string>> = {
  other: {
    single: 'rounded-bl-sm',
    first: 'rounded-bl-sm',
    middle: 'rounded-tl-sm rounded-bl-sm',
    last: 'rounded-tl-sm',
  },
  own: {
    single: 'rounded-br-sm',
    first: 'rounded-br-sm',
    middle: 'rounded-tr-sm rounded-br-sm',
    last: 'rounded-tr-sm',
  },
};

type ChatMessageBubbleProps = {
  /** Which links open in a new tab. Every web link unless the host says otherwise. */
  newTabLinks?: NewTabLinks;
  message: ChatMessage;
  /** Show the author name above the bubble — true only for the first message of a run. */
  showAuthor?: boolean;
  /** Render the sender's avatar in the left gutter — true only for the first message of a run. */
  showAvatar?: boolean;
  /** Reserve the left avatar gutter (group conversations only — indents run continuations). */
  avatarGutter?: boolean;
  /** Where this message sits in a group of consecutive messages — sets the corners. */
  groupPosition?: GroupPosition;
  /**
   * The message was tapped open on a touch screen. Without hover the add-reaction
   * trigger stays hidden until then, so a calm thread is not one smiley per bubble.
   */
  revealed?: boolean;
  canReact?: boolean;
  onAddReaction?: (emoji: string) => void;
  onRemoveReaction?: (emoji: string) => void;
  onReply?: () => void;
  /**
   * Wraps the message's visible box — the text bubble, or the attachments when
   * there is no text — so the host can attach behaviour (the time tooltip) to
   * exactly that box rather than to the full-width row around it.
   */
  wrapBubble?: (box: ReactElement) => ReactNode;
};

/**
 * A single chat message: own messages align right, others left. Reuses the
 * markdown renderer, the VC badge, and the comment reaction pills + emoji picker.
 *
 * When `avatarGutter` is falsy the rendered DOM is byte-identical to before
 * this component grew group-thread run-grouping (contract I7 — own messages,
 * 1:1, Guidance are never given a gutter).
 */
export function ChatMessageBubble({
  message,
  showAuthor,
  showAvatar,
  avatarGutter,
  groupPosition = 'single',
  revealed = false,
  canReact = false,
  newTabLinks = 'all',
  onAddReaction,
  onRemoveReaction,
  onReply,
  wrapBubble = box => box,
}: ChatMessageBubbleProps) {
  const { t } = useTranslation(['crd-chat', 'crd-space']);
  const { isOwn, author } = message;
  // No reactions on optimistic/pending messages or the synthetic guidance intro (FR-016a).
  const effectiveCanReact = canReact && !message.isPending;
  const hasAttachments = Boolean(message.attachments && message.attachments.length > 0);
  // Shared with CommentItem — see `hasRenderableText` for the MSC2530 filename-echo rule.
  const hasText = hasRenderableText(message.content, message.attachments);

  // Picking an emoji the user already reacted with takes the reaction back,
  // exactly as clicking its pill does — the server refuses a second identical one.
  const handlePick = (emoji: string) => {
    if (message.reactions.some(reaction => reaction.emoji === emoji && reaction.hasReacted)) {
      onRemoveReaction?.(emoji);
    } else {
      onAddReaction?.(emoji);
    }
  };

  const addReactionTrigger = effectiveCanReact && onAddReaction && (
    <EmojiPicker
      onSelect={handlePick}
      mode="reaction"
      trigger={
        <button
          type="button"
          aria-label={t('thread.addReaction')}
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            // `group-hover` only applies where the device can hover, so without
            // hover the trigger is hidden outright until the message is tapped open.
            revealed ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 [@media(hover:none)]:hidden'
          )}
        >
          <Smile aria-hidden="true" className="size-4" />
        </button>
      }
    />
  );

  const replyTrigger = onReply && !message.isPending && (
    <button
      type="button"
      onClick={onReply}
      aria-label={t('comments.reply', { ns: 'crd-space' })}
      className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 hover:bg-accent focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
    >
      <Reply aria-hidden="true" className="size-4" />
    </button>
  );
  const bubbleColumn = (
    <div
      className={cn(
        'group flex flex-col gap-0.5',
        isOwn ? 'items-end' : 'items-start',
        avatarGutter && !isOwn && 'min-w-0 flex-1'
      )}
    >
      {showAuthor && !isOwn && author && (
        <span className="flex items-center gap-1 px-1 text-caption text-muted-foreground">
          <span className="truncate">{author.name}</span>
          {author.isVirtualContributor && <VirtualContributorBadge />}
        </span>
      )}
      {/* Run continuation: the name is visually omitted but sender attribution must
          still reach assistive technology (FR-008). No new i18n key — author.name is
          business data, not UI copy (FR-016). */}
      {avatarGutter && !showAuthor && !isOwn && author && <span className="sr-only">{author.name}</span>}
      {message.replyPreview !== undefined && (
        <blockquote className="max-w-full truncate border-l-2 border-border px-2 text-caption text-muted-foreground">
          {message.replyPreview}
        </blockquote>
      )}
      {(hasText || !hasAttachments) && (
        // Full width, so the bubble's 85% cap is taken of the thread rather than
        // of a row that shrinks to fit the text and wraps short messages early.
        <div className={cn('flex w-full items-center gap-1', isOwn && 'flex-row-reverse')}>
          {/* The bubble exists to hold TEXT. An attachment-only message renders
              just its attachments below, and a message with neither text nor
              attachments renders no bubble at all — the previous condition
              (`hasText || !hasAttachments`) painted an empty bubble around an
              empty MarkdownContent in that case. */}
          {hasText &&
            wrapBubble(
              <div
                className={cn(
                  // `overflow-wrap:anywhere` lets an unbroken token (a long URL) wrap
                  // and, unlike `break-words`, also shrinks the bubble's minimum
                  // width, so the token cannot push the bubble past its cap.
                  'min-w-0 max-w-[85%] rounded-2xl px-3 py-2 [overflow-wrap:anywhere]',
                  isOwn ? 'bg-primary/15' : 'bg-muted',
                  GROUP_CORNERS[isOwn ? 'own' : 'other'][groupPosition],
                  message.isPending && 'opacity-60'
                )}
              >
                {/* Markdown joins a single line break into a space; a chat line break
                  (Shift+Enter) should stay one, so paragraphs keep their newlines.
                  Chat floats over the page the user is on, so every web link opens
                  in a new tab rather than navigating that page away. A markdown image
                  renders as a link: chat images are uploaded media, and a remote src would
                  leak the reader's IP and read time to the author's host. */}
                <MarkdownContent
                  allowHtml={false}
                  newTabLinks={newTabLinks}
                  imagesAsLinks={true}
                  content={message.content}
                  className="text-body [&_p]:mb-1 [&_p]:whitespace-pre-line [&_p]:text-foreground [&_p:last-child]:mb-0"
                />
              </div>
            )}
          {!hasAttachments && addReactionTrigger}
          {!hasAttachments && replyTrigger}
        </div>
      )}
      {hasAttachments &&
        (hasText ? (
          <MessageAttachments
            attachments={message.attachments ?? []}
            align={isOwn ? 'end' : 'start'}
            className="mt-0.5"
          />
        ) : (
          // Without text the attachments are the message's visible box.
          wrapBubble(
            <div className="mt-0.5 rounded-lg">
              <MessageAttachments attachments={message.attachments ?? []} align={isOwn ? 'end' : 'start'} />
            </div>
          )
        ))}
      {message.reactions.length > 0 && (
        <CommentReactions
          reactions={message.reactions}
          canReact={effectiveCanReact}
          onAdd={emoji => onAddReaction?.(emoji)}
          onRemove={emoji => onRemoveReaction?.(emoji)}
        />
      )}
      {/* With media the trigger sits below the attachments and their reactions. */}
      {hasAttachments && (addReactionTrigger || replyTrigger) && (
        <div className="flex items-center gap-1">
          {addReactionTrigger}
          {replyTrigger}
        </div>
      )}
    </div>
  );

  if (!avatarGutter || isOwn) {
    return bubbleColumn;
  }

  return (
    <div className="flex items-start gap-2">
      <div className="flex w-8 shrink-0 justify-center">
        {showAvatar && author ? (
          <UserPresencePopover
            displayName={author.name}
            statusMessage={author.statusMessage}
            presence={author.presence}
          >
            <Avatar className="size-8" aria-hidden="true">
              {author.avatarUrl && <AvatarImage src={author.avatarUrl} alt="" />}
              <AvatarFallback className="text-caption">{initials(author.name)}</AvatarFallback>
            </Avatar>
          </UserPresencePopover>
        ) : null}
      </div>
      {bubbleColumn}
    </div>
  );
}
