import { EllipsisVertical, Mic, Pencil, Reply, Smile, Trash2 } from 'lucide-react';
import { type PointerEvent, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CommentReactions } from '@/crd/components/comment/CommentReactions';
import { MessageAttachments } from '@/crd/components/comment/MessageAttachments';
import { hasRenderableText } from '@/crd/components/comment/messageText';
import { EmojiPicker } from '@/crd/components/common/EmojiPicker';
import { InlineMarkdown } from '@/crd/components/common/InlineMarkdown';
import { MarkdownContent, type NewTabLinks } from '@/crd/components/common/MarkdownContent';
import { MessageHtml } from '@/crd/components/common/MessageHtml';
import { VirtualContributorBadge } from '@/crd/components/common/VirtualContributorBadge';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { cn } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';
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

/** A quoted HTML message reads as one clamped line of plain text, whatever blocks it holds. */
const QUOTE_ONE_LINE =
  'line-clamp-1 text-caption text-muted-foreground [&_*]:inline! [&_*]:m-0! [&_*]:border-0! [&_*]:bg-transparent! [&_*]:p-0! [&_*]:text-caption! [&_*]:text-muted-foreground! [&_hr]:hidden!';

/** How far a touch must travel before it counts as a drag, and which way. */
const SWIPE_SLOP_PX = 10;
/** Released this far to the right, a swipe replies; short of it, the message snaps back. */
const SWIPE_REPLY_PX = 64;
/** The message follows the finger no further than this. */
const SWIPE_MAX_PX = 88;

/** A group's seen label names this many readers and counts the rest. */
const MAX_SEEN_NAMES = 3;

const seenNames = (names: string[]) => {
  const shown = names.slice(0, MAX_SEEN_NAMES).join(', ');
  return names.length > MAX_SEEN_NAMES ? `${shown} +${names.length - MAX_SEEN_NAMES}` : shown;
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
  /**
   * Starts a reply to this message: offered as a Reply action beside the message, in
   * the menu of an own one, and on touch by swiping the message to the right.
   */
  onReply?: (messageId: string) => void;
  /** Starts editing this message: offered in the menu of an own message. */
  onEdit?: (messageId: string) => void;
  /** Deletes this message: offered in the menu of an own message, called only once the reader confirms. */
  onDelete?: (messageId: string) => void;
  /** Brings the quoted message into view; called with its id when the quote is clicked. */
  onJumpToMessage?: (id: string) => void;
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
  onEdit,
  onDelete,
  onJumpToMessage,
  wrapBubble,
}: ChatMessageBubbleProps) {
  const { t } = useTranslation('crd-chat');
  const { isOwn, author, replyTo, seen } = message;
  // The touch being tracked; it becomes a drag once it has moved past the slop to the right.
  const swipeRef = useRef<{ pointerId: number; x: number; y: number; dragging: boolean } | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  // Confirming takes the menu away, so focus moves to what stands in the message's place.
  const placeholderRef = useRef<HTMLParagraphElement>(null);
  const deletedHereRef = useRef(false);
  useEffect(() => {
    if (message.deleted && deletedHereRef.current) placeholderRef.current?.focus();
    deletedHereRef.current = false;
  }, [message.deleted]);
  // No reactions on optimistic/pending messages, deleted ones or the synthetic guidance intro (FR-016a).
  const effectiveCanReact = canReact && !message.isPending && !message.deleted;
  // A deleted message is its placeholder alone, whatever else it still carries.
  const hasAttachments = !message.deleted && Boolean(message.attachments && message.attachments.length > 0);
  // Shared with CommentItem — see `hasRenderableText` for the MSC2530 filename-echo rule.
  const hasText = !message.deleted && hasRenderableText(message.content, message.attachments);
  // Not a default parameter: React Compiler cannot compile a component with an arrow function as one.
  const wrap = (box: ReactElement) => (wrapBubble ? wrapBubble(box) : box);

  // Picking an emoji the user already reacted with takes the reaction back,
  // exactly as clicking its pill does — the server refuses a second identical one.
  const handlePick = (emoji: string) => {
    if (message.reactions.some(reaction => reaction.emoji === emoji && reaction.hasReacted)) {
      onRemoveReaction?.(emoji);
    } else {
      onAddReaction?.(emoji);
    }
  };

  const actionButtonClass = cn(
    'flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    // `group-hover` only applies where the device can hover, so without
    // hover the trigger is hidden outright until the message is tapped open.
    revealed ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 [@media(hover:none)]:hidden'
  );

  const replyAction = !isOwn && onReply && !message.deleted && (
    <button
      type="button"
      aria-label={t('reply.action')}
      onClick={() => onReply(message.id)}
      className={actionButtonClass}
    >
      <Reply aria-hidden="true" className="size-4" />
    </button>
  );

  // Reply and Edit move the focus to the composer. A modal menu would hold it back, and a non-modal one gives it
  // back to its button only when it did not go elsewhere. No closing animation: a pointer that crosses the menu
  // while it fades out would take the focus into it again.
  const ownMenu = isOwn && !message.deleted && (onReply || onEdit || onDelete) && (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild={true}>
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={t('thread.messageOptions')}
            className={cn(actionButtonClass, 'data-[state=open]:flex data-[state=open]:opacity-100')}
          >
            <EllipsisVertical aria-hidden="true" className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="data-[state=closed]:animate-none!">
          {onReply && (
            <DropdownMenuItem onSelect={() => onReply(message.id)}>
              <Reply aria-hidden="true" />
              {t('reply.action')}
            </DropdownMenuItem>
          )}
          {onEdit && (
            <DropdownMenuItem onSelect={() => onEdit(message.id)}>
              <Pencil aria-hidden="true" />
              {t('edit.action')}
            </DropdownMenuItem>
          )}
          {onDelete && (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmingDelete(true)}>
              <Trash2 aria-hidden="true" />
              {t('delete.action')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {onDelete && (
        <ConfirmationDialog
          open={confirmingDelete}
          onOpenChange={setConfirmingDelete}
          onCloseAutoFocus={() => menuButtonRef.current?.focus()}
          variant="destructive"
          title={t('delete.confirmTitle')}
          description={t('delete.confirmBody')}
          confirmLabel={t('delete.confirm')}
          cancelLabel={t('delete.cancel')}
          onConfirm={() => {
            deletedHereRef.current = true;
            onDelete(message.id);
          }}
        />
      )}
    </>
  );

  const addReactionTrigger = effectiveCanReact && onAddReaction && (
    <EmojiPicker
      onSelect={handlePick}
      mode="reaction"
      trigger={
        <button type="button" aria-label={t('thread.addReaction')} className={actionButtonClass}>
          <Smile aria-hidden="true" className="size-4" />
        </button>
      }
    />
  );

  const quote =
    replyTo &&
    !message.deleted &&
    (replyTo.isMissing || replyTo.isLoading || replyTo.isDeleted ? (
      <p className="mb-1 rounded-md border-l-2 border-muted-foreground/40 bg-background/60 px-2 py-1 text-caption text-muted-foreground italic">
        {replyTo.isDeleted ? t('delete.deleted') : t(replyTo.isLoading ? 'reply.loading' : 'reply.missing')}
      </p>
    ) : (
      <button
        type="button"
        onClick={() => onJumpToMessage?.(replyTo.id)}
        className="mb-1 flex w-full min-w-0 flex-col rounded-md border-l-2 border-primary bg-background/60 px-2 py-1 text-left hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="sr-only">{t('reply.inReplyTo')}</span>
        {replyTo.authorName && (
          <span className="truncate text-caption font-medium text-primary">{replyTo.authorName}</span>
        )}
        {/* The parent is markdown like any message; its links stay text, the quote being the one control. */}
        {replyTo.isVoice ? (
          <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
            <Mic aria-hidden="true" className="size-3 shrink-0" />
            {t('voice.message')}
          </span>
        ) : replyTo.formattedBody ? (
          <MessageHtml
            html={replyTo.formattedBody}
            mentions={replyTo.mentions}
            linksAsText={true}
            className={QUOTE_ONE_LINE}
          />
        ) : (
          replyTo.excerpt && (
            <InlineMarkdown
              content={replyTo.excerpt}
              clampLines={1}
              rawHtml="skip"
              className="text-caption text-muted-foreground"
            />
          )
        )}
      </button>
    ));

  // A touch that moves right more than it moves up or down drags the message
  // along; anything else is left to the thread's scrolling (`touch-pan-y`).
  // Presses on the message's own controls — reaction pills, links — pass.
  const handleSwipeStart = (event: PointerEvent<HTMLDivElement>) => {
    if (!onReply || event.pointerType === 'mouse' || !event.currentTarget.contains(event.target as Node)) return;
    if ((event.target as HTMLElement).closest('button, a, input')) return;
    // A second finger does not take over a drag already under way.
    if (swipeRef.current?.dragging) return;
    swipeRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  };

  const handleSwipeMove = (event: PointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (!swipe.dragging) {
      if (Math.abs(dx) < SWIPE_SLOP_PX && Math.abs(dy) < SWIPE_SLOP_PX) return;
      if (dx <= Math.abs(dy)) {
        swipeRef.current = null;
        return;
      }
      swipe.dragging = true;
    }
    setSwipeX(Math.min(Math.max(dx, 0), SWIPE_MAX_PX));
  };

  const handleSwipeEnd = (event: PointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    swipeRef.current = null;
    if (!swipe.dragging) return;
    // A swipe is not a tap: the message's time stays as it was.
    event.stopPropagation();
    setSwipeX(0);
    if (event.clientX - swipe.x >= SWIPE_REPLY_PX) onReply?.(message.id);
  };

  const handleSwipeCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (swipeRef.current?.pointerId !== event.pointerId) return;
    swipeRef.current = null;
    setSwipeX(0);
  };

  const attachments = (
    <div className="min-w-0 rounded-lg [&_li>button]:max-w-full">
      <MessageAttachments attachments={message.attachments ?? []} align={isOwn ? 'end' : 'start'} />
    </div>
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
      {/* Full width, so the content's cap is taken of the thread rather than of a
          row that shrinks to fit the text and wraps short messages early. */}
      <div className={cn('flex min-h-7 w-full items-center gap-1', isOwn && 'flex-row-reverse')}>
        {/* The cap leaves exactly the room of the two actions and their gaps, also while
            they are hidden on touch, so showing them never moves or resizes the message.
            The row's minimum height is theirs, for the same reason. */}
        <div
          className={cn('flex min-w-0 max-w-[calc(100%-4rem)] flex-col gap-0.5', isOwn ? 'items-end' : 'items-start')}
        >
          {/* Media comes first, with its caption below it; a quote stays above both.
              As wide as an attachment gets: a long quote, an image's natural width or a long file
              name would otherwise widen the content and push the actions away from it. */}
          {(!hasText || hasAttachments) && quote && (
            <div className={cn('flex w-full max-w-80', isOwn && 'justify-end')}>{quote}</div>
          )}
          {hasAttachments && (
            <div className={cn('mt-0.5 flex w-full max-w-80', isOwn && 'justify-end')}>
              {/* Without text the attachments are the message's visible box. */}
              {hasText ? attachments : wrap(attachments)}
            </div>
          )}
          {/* The bubble exists to hold TEXT. An attachment-only message renders
              just its attachments, and a message with neither text nor
              attachments renders no bubble at all — the previous condition
              (`hasText || !hasAttachments`) painted an empty bubble around an
              empty MarkdownContent in that case. */}
          {hasText &&
            wrap(
              <div
                className={cn(
                  // `overflow-wrap:anywhere` lets an unbroken token (a long URL) wrap
                  // and, unlike `break-words`, also shrinks the bubble's minimum
                  // width, so the token cannot push the bubble past its cap.
                  'max-w-full rounded-2xl px-3 py-2 [overflow-wrap:anywhere]',
                  isOwn ? 'bg-primary/15' : 'bg-muted',
                  GROUP_CORNERS[isOwn ? 'own' : 'other'][groupPosition],
                  message.isPending && 'opacity-60'
                )}
              >
                {!hasAttachments && quote}
                {/* Markdown joins a single line break into a space; a chat line break
                  (Shift+Enter) should stay one, so paragraphs keep their newlines.
                  Chat floats over the page the user is on, so every web link opens
                  in a new tab rather than navigating that page away. A markdown image
                  renders as a link: chat images are uploaded media, and a remote src would
                  leak the reader's IP and read time to the author's host. */}
                {message.formattedBody ? (
                  // Sent as HTML by a Matrix client, this one included when the message mentions someone.
                  <MessageHtml html={message.formattedBody} mentions={message.mentions} newTabLinks={newTabLinks} />
                ) : (
                  <MarkdownContent
                    allowHtml={false}
                    newTabLinks={newTabLinks}
                    imagesAsLinks={true}
                    content={message.content}
                    className="text-body [&_p]:mb-1 [&_p]:whitespace-pre-line [&_p]:text-foreground [&_p:last-child]:mb-0"
                  />
                )}
                {message.editedAtMs !== undefined && (
                  <span className="text-caption text-muted-foreground">{t('edit.edited')}</span>
                )}
              </div>
            )}
          {message.deleted &&
            wrap(
              <p
                ref={placeholderRef}
                className={cn(
                  'rounded-2xl border border-border px-3 py-2 text-body text-muted-foreground italic',
                  GROUP_CORNERS[isOwn ? 'own' : 'other'][groupPosition]
                )}
              >
                {t('delete.deleted')}
              </p>
            )}
        </div>
        {replyAction}
        {ownMenu}
        {addReactionTrigger}
      </div>
      {!message.deleted && message.reactions.length > 0 && (
        <CommentReactions
          reactions={message.reactions}
          canReact={effectiveCanReact}
          onAdd={emoji => onAddReaction?.(emoji)}
          onRemove={emoji => onRemoveReaction?.(emoji)}
        />
      )}
      {seen && isOwn && !message.isPending && !message.deleted && (
        <span className="max-w-[85%] px-1 text-right text-caption text-muted-foreground [overflow-wrap:anywhere]">
          {seen.readerNames ? t('seen.by', { names: seenNames(seen.readerNames) }) : t('seen.label')}
        </span>
      )}
    </div>
  );

  const row =
    !avatarGutter || isOwn ? (
      bubbleColumn
    ) : (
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

  // The same tree whether or not the message can be replied to, so a change of that never remounts it.
  const armed = swipeX >= SWIPE_REPLY_PX;
  return (
    <div
      className={cn('relative', onReply && 'touch-pan-y')}
      onPointerDown={handleSwipeStart}
      onPointerMove={handleSwipeMove}
      onPointerUp={handleSwipeEnd}
      onPointerCancel={handleSwipeCancel}
    >
      {/* Revealed under the message as it is dragged; turns to the accent once a release would reply. */}
      {swipeX > 0 && (
        <span
          aria-hidden="true"
          style={{ opacity: Math.min(swipeX / SWIPE_REPLY_PX, 1) }}
          className={cn(
            'absolute top-1/2 left-0 flex size-8 -translate-y-1/2 items-center justify-center rounded-full',
            armed ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          )}
        >
          <Reply className="size-4" />
        </span>
      )}
      <div
        style={swipeX > 0 ? { transform: `translateX(${swipeX}px)` } : undefined}
        // Follows the finger while dragged; a release short of the threshold snaps back.
        className={cn(swipeX === 0 && 'motion-safe:transition-transform motion-safe:duration-200')}
      >
        {row}
      </div>
    </div>
  );
}
