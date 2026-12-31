import { ChevronDown, Loader2, Pencil, Phone, PhoneMissed, Reply, X } from 'lucide-react';
import {
  type MouseEvent,
  type ReactElement,
  type Ref,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { CommentInput } from '@/crd/components/comment/CommentInput';
import { hasRenderableText, isVoiceOnly } from '@/crd/components/comment/messageText';
import type { CommentAuthor, ComposerAttachment, CrdMentionSearch } from '@/crd/components/comment/types';
import { EndSentinel } from '@/crd/components/common/EndSentinel';
import { InlineMarkdown } from '@/crd/components/common/InlineMarkdown';
import type { NewTabLinks } from '@/crd/components/common/MarkdownContent';
import { useComposerEscape } from '@/crd/hooks/useComposerEscape';
import { claimEscape } from '@/crd/lib/claimEscape';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/crd/primitives/tooltip';
import { ChatMessageBubble } from './ChatMessageBubble';
import { type ChatTimeFormat, createChatTimeFormat } from './chatTime';
import { computeMessageRunFlags, type MessageRunFlags } from './messageRuns';
import type { ChatMessage, ChatThreadHeader } from './types';
import { VoiceRecordingBar } from './VoiceRecordingBar';

/** What a host can ask of the thread. */
export type ChatThreadHandle = {
  /** Whether the focus is anywhere in the chat, its header included. */
  hasFocus: () => boolean;
  focusComposer: () => void;
};

type ChatThreadViewProps = {
  ref?: Ref<ChatThreadHandle>;
  conversation?: ChatThreadHeader;
  messages: ChatMessage[];
  /** Messages may be on their way (session starting, sync catching up, history loading): shows the loading bar. */
  messagesLoading: boolean;
  /** The room has messages older than those shown: reaching the top of the thread asks for them. */
  hasOlder?: boolean;
  /** An older page is on its way: shows a loading row at the top of the thread. */
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
  /** A jump to a quoted message that is not shown may page back for it; false stops it at what is loaded. */
  canSeekOlder?: boolean;
  /** BCP 47 locale for the times shown in the thread; undefined = browser default. */
  locale?: string;
  currentUser?: CommentAuthor;
  isSending?: boolean;
  canReact?: boolean;
  /**
   * Messages can be replied to: each offers a Reply action (and a swipe right on
   * touch) that calls this with the message's id. The consumer owns which message
   * is being replied to, since that decides what is sent.
   */
  onReply?: (messageId: string) => void;
  /** The message being replied to, shown above the composer with a cancel control. */
  replyTarget?: ChatMessage;
  onCancelReply?: () => void;
  /**
   * Own sent text messages can be edited: each offers an Edit action that calls
   * this with the message's id. The consumer owns which message is being edited.
   */
  onEdit?: (messageId: string) => void;
  /** The message being edited: the composer saves its text instead of sending a new message. */
  editTarget?: ChatMessage;
  onCancelEdit?: () => void;
  /** Own sent messages can be deleted: each offers a Delete action that calls this, once confirmed, with its id. */
  onDelete?: (messageId: string) => void;
  /** Which links in messages open in a new tab; see `ChatMessageBubble`. */
  newTabLinks?: NewTabLinks;
  /** Guidance only: the assistant is generating a reply — show a loader, disable input. */
  isAwaitingGuidanceResponse?: boolean;
  /**
   * Composer text, owned by the consumer so an unsent draft outlives this view.
   * Omit both to let the composer keep its own text (preview surfaces).
   */
  draft?: string;
  onDraftChange?: (value: string) => void;
  /** `@`-lookup for the composer; omit for a plain composer (1:1 and guidance threads). */
  mentionSearch?: CrdMentionSearch;
  /** The last send was stopped because a mention is not a picked person: the composer asks to pick it again. */
  mentionUnresolved?: boolean;
  onSendMessage?: (content: string) => void;
  /** Whether the reader is at the latest message; false once they scroll up to read older ones. */
  onFollowingChange?: (following: boolean) => void;
  onAddReaction?: (messageId: string, emoji: string) => void;
  onRemoveReaction?: (messageId: string, emoji: string) => void;
  /** Starts a call back from a missed call's row; the row offers it only when set. */
  onCallBack?: () => void;
  /** Attachments (feature 013): when enabled the composer shows the attach
   *  affordance + preview chips. Owned by the integration layer. */
  attachmentsEnabled?: boolean;
  attachments?: ComposerAttachment[];
  onAttachFiles?: (files: File[]) => void;
  onRemoveAttachment?: (id: string) => void;
  attachmentError?: string;
  acceptMimeTypes?: string;
  /** Voice messages can be recorded: the composer offers the microphone beside its attach control. */
  onStartVoiceMessage?: () => void;
  /** A voice message is being recorded: its bar takes the composer's place. */
  voiceRecording?: { startedAt: number; isSending?: boolean; onCancel: () => void; onSend: () => void };
};

/** How close to the bottom still counts as reading the latest message. */
const FOLLOW_THRESHOLD_PX = 80;
/** How long after the reader's input a scroll up can still be theirs. */
const READER_SCROLL_MS = 500;
/** What the reader scrolls with; `pointerdown` is for the scrollbar. */
const READER_SCROLL_INPUTS = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
/** How long a message brought into view from a quote stays highlighted. */
const HIGHLIGHT_MS = 1500;

const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** The chat around a thread, its header included. Marked, since a call's dialog holds the call as well as its chat. */
const chatOf = (thread: Element | null) => thread?.closest('[data-chat]') ?? thread;

const bottomOf = (row: HTMLElement) => row.offsetTop + row.offsetHeight;

const rowsOf = (scroller: HTMLElement) => Array.from(scroller.querySelectorAll<HTMLElement>('[data-row-id]'));

const layoutOf = ({ scrollHeight, clientHeight, scrollTop }: HTMLElement) => ({
  heights: `${scrollHeight}/${clientHeight}`,
  scrollTop,
});

/** The first row with a time that is in view, and its top edge: what the reader sees keeps its place relative to it. */
const measureAnchor = (scroller: HTMLElement) => {
  const first = rowsOf(scroller).find(row => bottomOf(row) > scroller.scrollTop);
  return first ? { id: first.dataset.rowId ?? '', top: first.offsetTop } : undefined;
};

/**
 * The message thread for a selected conversation. The back affordance and the
 * conversation title live in the panel header; this view owns the scrollable
 * message list and the composer. Follows the latest message while the reader is
 * at the bottom, and leaves the scroll position alone once they scroll up.
 *
 * Time is shown only where it tells the reader something: a separator opens
 * each day with the time its conversation started, and a small time marks
 * where the conversation continues after an hour of quiet. A single message's
 * exact time is in a tooltip on hover or keyboard focus, opens under the
 * message on a tap (touch has no hover), and is always there for screen readers.
 */
export function ChatThreadView({
  ref,
  conversation,
  messages,
  messagesLoading,
  hasOlder,
  isLoadingOlder,
  onLoadOlder,
  canSeekOlder,
  locale,
  currentUser,
  isSending,
  canReact,
  onReply,
  replyTarget,
  onCancelReply,
  onEdit,
  editTarget,
  onCancelEdit,
  onDelete,
  newTabLinks,
  isAwaitingGuidanceResponse,
  draft,
  onDraftChange,
  mentionSearch,
  mentionUnresolved,
  onSendMessage,
  onFollowingChange,
  onAddReaction,
  onRemoveReaction,
  onCallBack,
  attachmentsEnabled,
  attachments,
  onAttachFiles,
  onRemoveAttachment,
  attachmentError,
  acceptMimeTypes,
  onStartVoiceMessage,
  voiceRecording,
}: ChatThreadViewProps) {
  const { t } = useTranslation('crd-chat');
  const threadRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const playingVoiceRef = useRef<HTMLAudioElement>(undefined);
  const contentRef = useRef<HTMLDivElement>(null);
  // Whether the reader is at the latest message; only then does the thread follow new content.
  // The ref is what the scroll and resize handlers read; the state shows the jump button.
  const followingRef = useRef(true);
  const [following, setFollowingState] = useState(true);
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(() => new Set());
  const composerRef = useRef<HTMLDivElement>(null);
  const [highlightedId, setHighlightedId] = useState<string>();
  // A quoted message that is not loaded yet, paged back for until it is.
  const [seekingId, setSeekingId] = useState<string>();
  const anchorRef = useRef<{ id: string; top: number }>(undefined);
  // The heights of the thread and of what shows of it, and its position, when it last scrolled or was resized.
  const layoutRef = useRef<ReturnType<typeof layoutOf>>(undefined);
  const readerInputAtRef = useRef(Number.NEGATIVE_INFINITY);

  // A row without a time (an intro above the conversation) stays first while older pages go in below it.
  const firstMessageId = messages.find(message => message.timestampMs > 0)?.id ?? null;
  const lastMessageId = messages.length > 0 ? messages[messages.length - 1].id : null;
  const time = createChatTimeFormat(locale);

  // A tap (any pointer that cannot hover) toggles the message's time open and
  // closed. Taps on the message's own controls — reactions, links, media — pass.
  const toggleRevealedOnTap = (id: string, event: MouseEvent<HTMLDivElement>) => {
    // React bubbles events from portalled popovers (the emoji picker) through the
    // message; only a tap on the message itself toggles it.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if ((event.target as HTMLElement).closest('button, a, input, video')) return;
    setRevealedIds(previous => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const setFollowing = (next: boolean) => {
    if (followingRef.current !== next) {
      followingRef.current = next;
      setFollowingState(next);
      onFollowingChange?.(next);
    }
  };

  // Confined to the thread's own scroller; `scrollIntoView` would also scroll the page behind it.
  const jumpToLatest = () => {
    setFollowing(true);
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  };

  const focusComposer = () => composerRef.current?.querySelector('textarea')?.focus();

  const isRecording = voiceRecording !== undefined;
  const onCancelRecording = voiceRecording?.onCancel;
  // Escape drops the recording, the edit or the reply before it reaches what the thread is in, which would otherwise step back or close.
  useComposerEscape(
    composerRef,
    onCancelRecording ?? (editTarget ? () => onCancelEdit?.() : replyTarget ? () => onCancelReply?.() : undefined)
  );

  // Opening a conversation moves the focus into it: the row it was opened from is gone, which would leave the
  // focus on the page. Not to the composer, which would open the keyboard on a phone. Someone typing elsewhere
  // when a conversation opens by itself keeps their place. A frame later: a panel that opens together with the
  // conversation first notes what had the focus, to give it back when it closes.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (!chatOf(threadRef.current)?.contains(focused) && !focused?.closest(EDITABLE)) {
        threadRef.current?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useImperativeHandle(ref, () => ({
    hasFocus: () => chatOf(threadRef.current)?.contains(document.activeElement) ?? false,
    focusComposer,
  }));

  const startReply = (id: string) => {
    onReply?.(id);
    focusComposer();
  };

  const cancelReply = () => {
    onCancelReply?.();
    focusComposer();
  };

  const startEdit = (id: string) => {
    onEdit?.(id);
    focusComposer();
  };

  const cancelEdit = () => {
    onCancelEdit?.();
    focusComposer();
  };

  // The composer that replaces the recording bar takes over its focus, unless the user is working elsewhere.
  useEffect(() => {
    if (!isRecording) return;
    return () => {
      if (document.activeElement === document.body) focusComposer();
    };
  }, [isRecording]);
  // On document, because a click in the chat takes the focus off the bar. It runs before the panel's own
  // Escape, which would step back or close and lose the recording.
  useEffect(() => {
    if (!onCancelRecording) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      // The chat has no text field while it records: one that holds the focus is elsewhere on the page.
      if ((event.target as HTMLElement).closest('input:not([type="range"]), textarea, [contenteditable="true"]'))
        return;
      // An overlay opened over the chat since then (search, a drawer) closes first.
      if (document.querySelector('[aria-modal="true"]')) return;
      if (claimEscape(event)) onCancelRecording();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancelRecording]);

  // Confined to the thread's own scroller, like `jumpToLatest`. False when the message is not shown.
  const scrollToMessage = (id: string) => {
    const scroller = scrollerRef.current;
    const row = Array.from(scroller?.querySelectorAll<HTMLElement>('[data-message-id]') ?? []).find(
      element => element.dataset.messageId === id
    );
    if (!scroller || !row) return false;
    const offset = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    // A page that just loaded changed the heights: this scroll is still a move away from the latest message.
    layoutRef.current = layoutOf(scroller);
    scroller.scrollTop += offset - scroller.clientHeight / 3;
    setHighlightedId(id);
    return true;
  };

  // A quote that is shown ends any seek still pending for another.
  const jumpToMessage = (id: string) => setSeekingId(scrollToMessage(id) ? undefined : id);

  // One older page at a time until the sought message shows, the room starts, or seeking may go no further.
  useEffect(() => {
    if (!seekingId) return;
    if (scrollToMessage(seekingId) || !hasOlder || !canSeekOlder || !onLoadOlder) setSeekingId(undefined);
    else if (!isLoadingOlder) onLoadOlder();
  }, [seekingId, messages, hasOlder, isLoadingOlder, canSeekOlder]);

  useEffect(() => {
    if (!highlightedId) return;
    const timer = setTimeout(() => setHighlightedId(undefined), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlightedId]);

  // Moves the scroll position by as much as the first row in view moved since it was last measured (on every
  // scroll), so what the reader sees stays in place when something above it is added or changes height.
  // A row's day separator sits before the row, not in it: it goes once an older message of that day is above it,
  // and that moves the row up. What grows inside the row itself, below its top, does not move the reader.
  const keepPlace = (scroller: HTMLElement) => {
    const previous = anchorRef.current;
    const kept = previous && rowsOf(scroller).find(row => row.dataset.rowId === previous.id);
    if (previous && kept) scroller.scrollTop += kept.offsetTop - previous.top;
    anchorRef.current = measureAnchor(scroller);
  };

  // An older page, or the row saying one is loading, goes in above what the reader sees: keep the place before paint.
  useLayoutEffect(() => {
    if (scrollerRef.current) keepPlace(scrollerRef.current);
  }, [firstMessageId, isLoadingOlder]);

  // A new latest message is brought into view for a reader who is at the bottom.
  // A reader who scrolled up keeps their place.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (lastMessageId !== null && followingRef.current && scroller) {
      scroller.scrollTop = scroller.scrollHeight;
    }
  }, [lastMessageId]);

  // Images, videos and previews get their height after the messages render, and the
  // composer or keyboard can resize the scroller: stay at the bottom through both.
  // A reader who scrolled up keeps their place when a message above them changes height.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    const observer = new ResizeObserver(() => {
      if (followingRef.current) {
        scroller.scrollTop = scroller.scrollHeight;
      } else {
        keepPlace(scroller);
      }
      layoutRef.current = layoutOf(scroller);
    });
    observer.observe(scroller);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const noteInput = (event: Event) => {
      readerInputAtRef.current = event.timeStamp;
    };
    for (const type of READER_SCROLL_INPUTS) scroller.addEventListener(type, noteInput, { passive: true });
    return () => {
      for (const type of READER_SCROLL_INPUTS) scroller.removeEventListener(type, noteInput);
    };
  }, []);

  // A consumer may pass new handlers on every render; the rows get handlers that keep their identity, so a new
  // message re-renders only the rows it changes. Picked outside the rows: a render with new handlers and the same
  // messages does not map the rows again.
  const handlers = useRef({ onAddReaction, onRemoveReaction, onCallBack, onDelete });
  useLayoutEffect(() => {
    handlers.current = { onAddReaction, onRemoveReaction, onCallBack, onDelete };
  });
  const addReaction = (id: string, emoji: string) => handlers.current.onAddReaction?.(id, emoji);
  const removeReaction = (id: string, emoji: string) => handlers.current.onRemoveReaction?.(id, emoji);
  const callBack = () => handlers.current.onCallBack?.();
  const deleteMessage = (id: string) => handlers.current.onDelete?.(id);
  const rowAddReaction = onAddReaction ? addReaction : undefined;
  const rowRemoveReaction = onRemoveReaction ? removeReaction : undefined;
  const rowCallBack = onCallBack ? callBack : undefined;
  const rowDelete = onDelete ? deleteMessage : undefined;

  const runFlags = computeMessageRunFlags(messages, conversation?.isGroup ?? false);

  return (
    <div ref={threadRef} tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* One place for every loading state: a bar under the panel header, over the scroller, so it never moves the messages. */}
        {messagesLoading && (
          <output
            aria-label={t('thread.loading')}
            className="pointer-events-none absolute inset-x-0 top-0 z-10 block h-0.5 overflow-hidden bg-primary/15"
          >
            <span className="block h-full w-1/3 bg-primary motion-safe:animate-[chatLoadingSlide_1.2s_ease-in-out_infinite] motion-reduce:w-full motion-reduce:opacity-60" />
          </output>
        )}
        <div
          ref={scrollerRef}
          onScroll={event => {
            const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
            const previous = layoutRef.current;
            const layout = layoutOf(event.currentTarget);
            layoutRef.current = layout;
            const resized = previous !== undefined && previous.heights !== layout.heights;
            const readerScrolledUp =
              previous !== undefined &&
              layout.scrollTop < previous.scrollTop &&
              event.timeStamp - readerInputAtRef.current < READER_SCROLL_MS;
            // The new layout moved the thread, not the reader: the resize observer takes it back to the latest message.
            if (resized && followingRef.current && !readerScrolledUp) return;
            setFollowing(scrollHeight - scrollTop - clientHeight <= FOLLOW_THRESHOLD_PX);
            anchorRef.current = measureAnchor(event.currentTarget);
          }}
          // `overflow-x-hidden`: a message swiped to the right moves past the edge without a scrollbar.
          // No browser scroll anchoring: the thread keeps its place itself. `relative`: rows measure from the scroller.
          className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-1 pb-3 [overflow-anchor:none]"
        >
          <div
            ref={contentRef}
            // One voice message at a time. Capture, because `play` does not bubble.
            onPlayCapture={({ target }) => {
              if (!(target instanceof HTMLAudioElement)) return;
              if (playingVoiceRef.current !== target) playingVoiceRef.current?.pause();
              playingVoiceRef.current = target;
            }}
            className="flex flex-1 flex-col"
          >
            {/* Takes no height, so it showing or not never moves the messages. */}
            <div className="h-0">
              <EndSentinel onVisible={hasOlder && !isLoadingOlder && !messagesLoading ? onLoadOlder : undefined} />
            </div>
            {isLoadingOlder && (
              <output
                aria-label={t('thread.loadingOlder')}
                className="flex items-center justify-center gap-2 py-2 text-caption text-muted-foreground"
              >
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                {t('thread.loadingOlder')}
              </output>
            )}
            {messages.map((message, index) => (
              <ThreadRow
                key={message.rowKey ?? message.id}
                message={message}
                {...runFlags[index]}
                revealed={message.timestampMs > 0 && revealedIds.has(message.id)}
                highlighted={highlightedId === message.id}
                time={time}
                canReact={canReact}
                newTabLinks={newTabLinks}
                onAddReaction={rowAddReaction}
                onRemoveReaction={rowRemoveReaction}
                onReply={onReply ? startReply : undefined}
                onEdit={onEdit ? startEdit : undefined}
                onDelete={rowDelete}
                onJumpToMessage={jumpToMessage}
                onTap={toggleRevealedOnTap}
                onCallBack={message.call?.kind === 'missed' ? rowCallBack : undefined}
              />
            ))}
            {isAwaitingGuidanceResponse && (
              <output
                className="mt-3 flex items-center gap-2 self-start rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-caption text-muted-foreground"
                aria-label={t('guidance.thinking')}
              >
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                {t('guidance.thinking')}
              </output>
            )}
          </div>
        </div>
        {!following && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t('thread.jumpToLatest')}
            onClick={jumpToLatest}
            className="absolute right-3 bottom-3 z-10 size-8 rounded-full shadow-sm"
          >
            <ChevronDown aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
      {onSendMessage && (
        <div ref={composerRef} className="shrink-0 border-t border-border p-2">
          {editTarget && (
            <div
              data-testid="chat-edit-banner"
              className="mb-2 flex items-center gap-2 rounded-md border-l-2 border-primary bg-muted px-2 py-1"
            >
              <Pencil aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-caption font-medium">{t('edit.editing')}</span>
              <button
                type="button"
                aria-label={t('edit.cancel')}
                onClick={cancelEdit}
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
          {!editTarget && replyTarget && (
            <div
              data-testid="chat-reply-banner"
              className="mb-2 flex items-center gap-2 rounded-md border-l-2 border-primary bg-muted px-2 py-1"
            >
              <Reply aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-caption font-medium">
                  {t('reply.replyingTo', {
                    name: replyTarget.isOwn ? t('reply.you') : (replyTarget.author?.name ?? ''),
                  })}
                </span>
                {hasRenderableText(replyTarget.content, replyTarget.attachments) ? (
                  <InlineMarkdown
                    content={replyTarget.content}
                    clampLines={1}
                    rawHtml="skip"
                    className="text-caption text-muted-foreground"
                  />
                ) : (
                  <span className="truncate text-caption text-muted-foreground">
                    {t(
                      isVoiceOnly(replyTarget.content, replyTarget.attachments) ? 'voice.message' : 'reply.attachment'
                    )}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={t('reply.cancel')}
                onClick={cancelReply}
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
          {voiceRecording ? (
            <VoiceRecordingBar
              startedAt={voiceRecording.startedAt}
              isSending={voiceRecording.isSending}
              onCancel={voiceRecording.onCancel}
              // Sending takes the reader to their message, as the composer's own send does.
              onSend={() => {
                jumpToLatest();
                voiceRecording.onSend();
              }}
            />
          ) : (
            <CommentInput
              currentUser={currentUser}
              // Sending takes the reader to their message, wherever they were reading; an edit stays where it is.
              onSubmit={content => {
                if (!editTarget) jumpToLatest();
                onSendMessage(content);
              }}
              disabled={isSending || isAwaitingGuidanceResponse}
              refocusAfterSubmit={true}
              placeholder={t('thread.messagePlaceholder')}
              value={draft}
              onValueChange={onDraftChange}
              mentionSearch={mentionSearch}
              submitLabel={editTarget ? t('edit.save') : undefined}
              mentionUnresolved={mentionUnresolved}
              attachmentsEnabled={attachmentsEnabled && !editTarget}
              attachments={attachments}
              onAttachFiles={onAttachFiles}
              onRemoveAttachment={onRemoveAttachment}
              attachmentError={attachmentError}
              acceptMimeTypes={acceptMimeTypes}
              onStartVoiceMessage={onStartVoiceMessage}
            />
          )}
        </div>
      )}
    </div>
  );
}

type ThreadRowProps = MessageRunFlags & {
  message: ChatMessage;
  revealed: boolean;
  highlighted: boolean;
  time: ChatTimeFormat;
  canReact?: boolean;
  newTabLinks?: NewTabLinks;
  onAddReaction?: (messageId: string, emoji: string) => void;
  onRemoveReaction?: (messageId: string, emoji: string) => void;
  onReply?: (messageId: string) => void;
  onEdit?: (messageId: string) => void;
  onDelete?: (messageId: string) => void;
  onJumpToMessage: (id: string) => void;
  onTap: (id: string, event: MouseEvent<HTMLDivElement>) => void;
  onCallBack?: () => void;
};

/** One message of the thread: a row renders again only when one of its props changes. */
function ThreadRow({
  message,
  showAuthor,
  showAvatar,
  avatarGutter,
  groupPosition,
  dayStart,
  afterPause,
  revealed,
  highlighted,
  time,
  canReact,
  newTabLinks,
  onAddReaction,
  onRemoveReaction,
  onReply,
  onEdit,
  onDelete,
  onJumpToMessage,
  onTap,
  onCallBack,
}: ThreadRowProps) {
  const { t } = useTranslation('crd-chat');
  // Whether the press that just ended was a tap: not every browser gives a click its pointer type.
  const tappedRef = useRef(false);
  const ms = message.timestampMs;
  const hasTime = ms > 0;
  // A sent message that is still there; only those offer actions.
  const actionable = hasTime && !message.isPending && !message.deleted;
  const ownSent = actionable && message.isOwn && !message.call;
  const isFirstOfGroup = groupPosition === 'single' || groupPosition === 'first';
  const exactTime = message.editedAtMs
    ? `${time.exact(ms)} ${t('edit.editedAt', { time: time.exact(message.editedAtMs) })}`
    : time.exact(ms);
  // Only the bubble itself opens the time tooltip: the row around it spans
  // the full thread width, and hovering its empty side would open the
  // tooltip over the previous message.
  const withTimeTooltip = (box: ReactElement) => (
    <Tooltip delayDuration={300}>
      <TooltipTrigger
        asChild={true}
        // Keyboard focus is how the exact time is reached without hover.
        tabIndex={0}
        className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {box}
      </TooltipTrigger>
      <TooltipContent side="top" align={message.isOwn ? 'end' : 'start'} hideArrow={true}>
        {exactTime}
      </TooltipContent>
    </Tooltip>
  );
  const bubble = (
    <ChatMessageBubble
      message={message}
      showAuthor={showAuthor}
      showAvatar={showAvatar}
      avatarGutter={avatarGutter}
      groupPosition={groupPosition}
      revealed={revealed}
      canReact={canReact}
      newTabLinks={newTabLinks}
      onAddReaction={onAddReaction ? emoji => onAddReaction(message.id, emoji) : undefined}
      onRemoveReaction={onRemoveReaction ? emoji => onRemoveReaction(message.id, emoji) : undefined}
      onReply={actionable ? onReply : undefined}
      onEdit={ownSent && !message.attachments?.length ? onEdit : undefined}
      onDelete={ownSent ? onDelete : undefined}
      onJumpToMessage={onJumpToMessage}
      wrapBubble={hasTime ? withTimeTooltip : undefined}
    />
  );
  return (
    <>
      {dayStart && (
        <div
          data-testid="chat-day-separator"
          className="mt-3 mb-1 self-center rounded-full bg-muted px-2.5 py-0.5 text-caption text-muted-foreground"
        >
          {time.day(ms)} {time.clock(ms)}
        </div>
      )}
      {afterPause && (
        <div data-testid="chat-pause-time" className="mt-3 self-center text-caption text-muted-foreground">
          {time.clock(ms)}
        </div>
      )}
      {/* The gap to the row above is this element's margin, so the row's top edge is where its message starts. */}
      <div
        data-row-id={hasTime ? message.id : undefined}
        className={cn('flex flex-col', message.call || isFirstOfGroup ? 'mt-3' : 'mt-0.5')}
      >
        {message.call ? (
          <div
            data-chat-message={true}
            data-testid="chat-call-row"
            className={cn(
              'flex items-center gap-1.5 self-center rounded-full border px-2.5 py-0.5 text-caption',
              message.call.kind === 'missed'
                ? 'border-destructive text-destructive'
                : 'border-border text-muted-foreground'
            )}
          >
            {message.call.kind === 'missed' ? (
              <PhoneMissed aria-hidden="true" className="size-3.5 shrink-0" />
            ) : (
              <Phone aria-hidden="true" className="size-3.5 shrink-0" />
            )}
            <span>
              {[
                t(`call.row.${message.call.kind}` as 'call.row.missed'),
                message.call.minutes && t('call.row.minutes', { count: message.call.minutes }),
                time.clock(ms),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            {onCallBack && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onCallBack}
                  className="rounded-sm font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t('call.row.callBack')}
                </button>
              </>
            )}
          </div>
        ) : hasTime ? (
          // biome-ignore lint/a11y/noStaticElementInteractions: a tap only shows what hover and keyboard focus already reach
          // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard users focus the bubble for the time and the actions directly
          <div
            data-chat-message={true}
            data-message-id={message.id}
            onPointerUp={event => {
              tappedRef.current = event.pointerType !== 'mouse';
            }}
            // Not before the click: it would land on the actions the tap has just shown under the finger.
            onClick={event => {
              if (tappedRef.current) onTap(message.id, event);
              tappedRef.current = false;
            }}
            className={cn('flex flex-col rounded-lg transition-colors duration-700', highlighted && 'bg-primary/10')}
          >
            <span className="sr-only">{exactTime}</span>
            {bubble}
            {revealed && (
              <span
                data-testid="chat-revealed-time"
                aria-hidden="true"
                className={cn(
                  'px-1 pt-0.5 text-caption text-muted-foreground',
                  message.isOwn ? 'self-end' : 'self-start',
                  avatarGutter && 'pl-11'
                )}
              >
                {exactTime}
              </span>
            )}
          </div>
        ) : (
          <div data-chat-message={true} className="flex flex-col">
            {bubble}
          </div>
        )}
      </div>
    </>
  );
}
