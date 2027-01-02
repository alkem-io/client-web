import {
  AtSign,
  Check,
  CircleAlert,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Mic,
  Paperclip,
  Send,
  Smile,
  X,
} from 'lucide-react';
import {
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type FocusEvent as ReactFocusEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Mention, MentionsInput, type SuggestionDataItem } from 'react-mentions';
import { EmojiPicker } from '@/crd/components/common/EmojiPicker';
import { useScreenSize } from '@/crd/hooks/useMediaQuery';
import { pastedFiles } from '@/crd/lib/pastedFiles';
import { cn } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import { Button } from '@/crd/primitives/button';
import { MentionSuggestionItem } from './MentionSuggestionItem';
import {
  countMentionsOf,
  escapeMentionName,
  MENTION_MARKUP,
  MENTION_REGEX,
  mapPlainIndexToMarkupIndex,
  mentionsAsPlainText,
  unescapeMentionName,
} from './mentionMarkup';
import type { CommentAuthor, ComposerAttachment, CrdMentionSearch, CrdMentionSuggestion } from './types';

type CommentInputProps = {
  currentUser?: CommentAuthor;
  /** Leaves out the avatar, where the composer already sits beside its author's. */
  hideAvatar?: boolean;
  onSubmit: (content: string) => void;
  /**
   * A send is in flight (or the composer is otherwise busy). The textarea is
   * not natively disabled — that would blur it and, on a phone, drop the
   * on-screen keyboard mid-conversation. It keeps focus, is marked
   * `aria-disabled`, and ignores input until the composer is free again.
   */
  disabled?: boolean;
  maxLength?: number;
  /**
   * Text shown in the empty field, also its accessible name. Defaults to the
   * comment wording; a surface that is not a comment thread (chat) passes its own.
   */
  placeholder?: string;
  /**
   * Controlled text. When provided, the consumer owns the value *and* the
   * clearing after a submit — the input no longer empties itself, so a send that
   * fails leaves the typed message in place. Omit for the default self-contained
   * behaviour (clears on submit).
   */
  value?: string;
  onValueChange?: (value: string) => void;
  /**
   * Async `@`-lookup callback wired by the integration layer. When omitted the
   * input falls back to a plain textarea (standalone preview + any non-space
   * surface that can't provide a contributor search).
   */
  mentionSearch?: CrdMentionSearch;
  /**
   * The last send was stopped because a mention in the text is not a person picked
   * from the list. Says so under the composer, asking for it to be picked again.
   */
  mentionUnresolved?: boolean;
  /**
   * When true, focus the textarea and scroll it into view on mount. Used by the
   * per-comment reply input: it renders at the end of the parent's reply group,
   * so on a comment with many replies it lands below the fold — without this the
   * user clicks Reply and sees nothing until they scroll down. The top-level
   * input leaves this off so the page doesn't jump to the box on load.
   */
  autoFocus?: boolean;
  /**
   * Chat-composer behaviour: return focus to the textarea on submit. Clicking
   * Send (or attaching a file first) parks focus on a button, which would
   * close the on-screen keyboard between messages.
   */
  refocusAfterSubmit?: boolean;
  /**
   * Enables the attach-file affordance. When true an attach button + preview
   * chips appear and the message can be sent with attachments only (no text
   * required). Composers that leave it off render exactly as before.
   */
  attachmentsEnabled?: boolean;
  /** Currently staged attachments (with their upload lifecycle state). */
  attachments?: ComposerAttachment[];
  /** User picked, dropped or pasted one or more files. */
  onAttachFiles?: (files: File[]) => void;
  /** User removed a staged attachment chip. */
  onRemoveAttachment?: (id: string) => void;
  /** A localized validation / upload error to surface under the composer. */
  attachmentError?: string;
  /** `accept` attribute for the file picker, derived from the bucket policy. */
  acceptMimeTypes?: string;
  /**
   * Image-only composers show an image button and image chips instead of the
   * paperclip metaphor, which reads as "any file". Behaviour is unchanged; the
   * accepted types still come from `acceptMimeTypes`.
   */
  imagesOnly?: boolean;
  /** Starts recording a voice message: a microphone button sits beside the attach button when set. */
  onStartVoiceMessage?: () => void;
  /** Names the send button and shows a check on it, for a composer that saves rather than sends. */
  submitLabel?: string;
};

type EnrichedSuggestion = SuggestionDataItem & CrdMentionSuggestion;

const MAX_ROWS = 5;

const STAGED_LIST_CLASS = 'mb-1.5 flex flex-wrap gap-1.5';

const carriesFiles = (transfer: DataTransfer) => Array.from(transfer.types).includes('Files');

// The small-screen mention list stops short of the site/dialog header (h-16).
const MOBILE_LIST_TOP_GUTTER = 72;
// With less room than this above the input, the list opens below it instead of
// shrinking until a suggestion can no longer be tapped.
const MOBILE_LIST_MIN_HEIGHT = 144;
const MOBILE_LIST_INPUT_GAP = 4;

// react-mentions renders an overlay + textarea stack. These inline styles
// neutralize its defaults so the textarea blends with the surrounding Tailwind
// bordered container (no double borders, transparent background).
const mentionsInputStyle = {
  control: {
    minHeight: 24,
    backgroundColor: 'transparent',
    fontSize: 'inherit',
    fontFamily: 'inherit',
    lineHeight: 'inherit',
  } satisfies CSSProperties,
  highlighter: {
    padding: '4px 4px',
    border: 'none',
  } satisfies CSSProperties,
  input: {
    padding: '4px 4px',
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: 'inherit',
    font: 'inherit',
    resize: 'none',
    overflow: 'hidden',
  } satisfies CSSProperties,
  suggestions: {
    // react-mentions' default for this wrapper is zIndex 1, so the `relative
    // z-10` author links of a post and its comments would paint over the list
    // and take its clicks. Stays below the site header (z-50).
    zIndex: 30,
    list: {
      backgroundColor: 'transparent',
      listStyle: 'none',
      margin: 0,
      padding: 0,
    } satisfies CSSProperties,
    item: {
      padding: 0,
    } satisfies CSSProperties,
  },
};

// `react-mentions` paints the styled mention chip in an overlay layer on top
// of the underlying textarea, and BOTH layers paint their text (it relies on
// pixel-perfect alignment to look like one). Any property that changes glyph
// width on the overlay but not on the textarea — font-weight, font-size,
// font-family — desyncs the two layers and the typed mention shows up
// blurry/doubled. Keep this to non-metric-affecting properties only
// (color + background-color are safe).
const mentionStyle: CSSProperties = {
  color: 'var(--primary)',
  backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)',
  borderRadius: 4,
};

// react-mentions removes its caret element on blur, before the browser has focused the next control. The focus trap
// of a dialog sees a node removed while nothing has the focus, and takes the focus to the dialog. So the field
// learns of the blur only once the next control has the focus.
const holdBlurUntilFocusMoved = (event: ReactFocusEvent<HTMLElement>) => {
  if (!event.relatedTarget) return;
  event.stopPropagation();
  const field = event.currentTarget;
  // React's onBlur listens to `focusout`.
  document.addEventListener('focusin', () => field.dispatchEvent(new FocusEvent('focusout', { bubbles: true })), {
    once: true,
  });
};

export function CommentInput({
  currentUser,
  hideAvatar = false,
  onSubmit,
  disabled,
  maxLength = 2000,
  placeholder,
  value,
  onValueChange,
  mentionSearch,
  mentionUnresolved,
  autoFocus,
  refocusAfterSubmit,
  attachmentsEnabled = false,
  attachments = [],
  onAttachFiles,
  onRemoveAttachment,
  attachmentError,
  acceptMimeTypes,
  imagesOnly = false,
  onStartVoiceMessage,
  submitLabel,
}: CommentInputProps) {
  const { t } = useTranslation('crd-space');
  const fieldLabel = placeholder ?? t('comments.addComment');
  const AttachIcon = imagesOnly ? ImagePlus : Paperclip;
  const ChipIcon = imagesOnly ? ImageIcon : Paperclip;
  const { isSmallScreen } = useScreenSize();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uncontrolledContent, setUncontrolledContent] = useState('');
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const controlled = value !== undefined;
  const content = controlled ? value : uncontrolledContent;
  const setContent = (next: string) => {
    // Text typed during a send would be lost: the consumer clears the draft
    // when the send is confirmed and restores the sent text when it fails.
    if (disabled) return;
    if (controlled) {
      onValueChange?.(next);
    } else {
      setUncontrolledContent(next);
    }
  };

  const trimmedContent = content.trim();
  const anyUploading = attachments.some(attachment => attachment.status === 'uploading');
  // Failed files remain selected and can be retried explicitly with Send.
  const canSend =
    !disabled &&
    !(attachmentsEnabled && anyUploading) &&
    (trimmedContent.length > 0 || (attachmentsEnabled && attachments.length > 0));
  const mentionsEnabled = Boolean(mentionSearch);
  const characterCount = (mentionsEnabled ? mentionsAsPlainText(content) : content).length;
  const showCharCount = characterCount >= Math.floor(maxLength * 0.8);
  // TEMP: VCs disabled (#10398) — ids of suggestions that cannot be picked; a change that adds one is rejected.
  const unavailableMentionIdsRef = useRef(new Set<string>());
  const addsUnavailableMention = (next: string) =>
    Array.from(unavailableMentionIdsRef.current).some(id => countMentionsOf(next, id) > countMentionsOf(content, id));

  const handleFilesPicked = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onAttachFiles?.(Array.from(fileList));
    // Reset so picking the same file again re-triggers onChange.
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const acceptsFiles = attachmentsEnabled && Boolean(onAttachFiles);

  // Cancelling dragenter/dragover is what makes the composer a drop target, so a
  // file dropped here never navigates the tab away from the conversation. While
  // a send is in flight the drop is refused visibly (dropEffect none), the same
  // way the attach button is disabled.
  const handleFileDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    setIsDraggingFiles(true);
  };

  // relatedTarget is null when the drag is cancelled or leaves the window.
  const handleFileDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDraggingFiles(false);
  };

  const handleFileDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event.dataTransfer)) return;
    event.preventDefault();
    setIsDraggingFiles(false);
    if (disabled || event.dataTransfer.files.length === 0) return;
    onAttachFiles?.(Array.from(event.dataTransfer.files));
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const files = pastedFiles(event.clipboardData);
    if (disabled || files.length === 0) return;
    event.preventDefault();
    // react-mentions pastes text from its own document-level listener.
    event.stopPropagation();
    onAttachFiles?.(files);
    // The paste may land beside the box, e.g. on the attach button.
    textareaRef.current?.focus();
  };

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // With mentions the textarea is stretched over its container, which takes
    // its height from the text layer. Release the layer's last height first, or
    // the measurement cannot fall below it and a cleared draft keeps its height.
    const textLayer = mentionsEnabled ? textarea.previousElementSibling : null;
    // Releasing the heights lets the content fit, which resets the scroll to
    // the top; keep the reader where they were (at the caret while typing).
    const scrollTop = textarea.scrollTop;
    if (textLayer instanceof HTMLElement) {
      textLayer.style.height = 'auto';
    }
    textarea.style.height = 'auto';
    const style = window.getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(style.lineHeight) || 20;
    const paddingY = (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0);
    // scrollHeight includes the padding, so the cap does too: five whole rows.
    const maxHeight = lineHeight * MAX_ROWS + paddingY;

    const height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
    textarea.style.height = height;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
    textarea.scrollTop = scrollTop;

    // With mentions, react-mentions lays the textarea over its text layer (the
    // previous sibling), and that layer is what gives the field its height.
    // Capping it at the textarea's height keeps the two one surface: the
    // textarea scrolls, and react-mentions scrolls the layer along with it.
    if (textLayer instanceof HTMLElement) {
      textLayer.style.height = height;
      textLayer.scrollTop = textarea.scrollTop;
    }
  };

  useEffect(() => {
    resizeTextarea();
  }, [content]);

  // Reply input opens at the end of a (possibly long) reply group — reveal it
  // and place the cursor so the user can type immediately. `preventScroll` on
  // focus lets the explicit smooth scroll own the motion instead of the
  // browser's instant default scroll fighting it.
  useEffect(() => {
    if (!autoFocus) return;

    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.focus({ preventScroll: true });
    // A prefilled text is continued at its end.
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [autoFocus]);

  const handleSubmit = () => {
    if (!canSend) return;

    // Synchronously, inside the user's gesture: iOS raises the keyboard and
    // reveals the field only for a focus that comes from a gesture, and a
    // focus that scrolls. A deferred or `preventScroll` focus leaves the
    // keyboard on top of the field.
    if (refocusAfterSubmit) {
      textareaRef.current?.focus();
    }
    onSubmit(trimmedContent);
    // Controlled: the consumer clears its draft on submit and restores it if the send is not confirmed.
    if (!controlled) {
      setContent('');
    }
  };

  const insertAtCursor = (insertion: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // With mentions on, `content` holds react-mentions markup (`[@Name](id)`)
    // while the textarea's selection indexes the plain text it renders
    // (`@Name`). Splicing markup at a raw selection index lands inside a
    // mention — the insertion either joins the display name or disappears into
    // the id, which is never rendered. Map the indices first.
    const start = mentionsEnabled
      ? mapPlainIndexToMarkupIndex(content, textarea.selectionStart)
      : { markupIndex: textarea.selectionStart, plainIndex: textarea.selectionStart };
    const end = mentionsEnabled
      ? mapPlainIndexToMarkupIndex(content, textarea.selectionEnd)
      : { markupIndex: textarea.selectionEnd, plainIndex: textarea.selectionEnd };

    const next = `${content.slice(0, start.markupIndex)}${insertion}${content.slice(end.markupIndex)}`;

    if ((mentionsEnabled ? mentionsAsPlainText(next) : next).length > maxLength) return;

    setContent(next);

    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start.plainIndex + insertion.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const shouldSubmit = event.key === 'Enter' && !event.shiftKey;
    const shouldSubmitWithCtrl = event.key === 'Enter' && (event.ctrlKey || event.metaKey);

    if (shouldSubmit || shouldSubmitWithCtrl) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleMentionSearch = async (query: string, callback: (items: EnrichedSuggestion[]) => void) => {
    if (!mentionSearch) return callback([]);
    const results = await mentionSearch(query);
    for (const suggestion of results) {
      if (suggestion.unavailable) unavailableMentionIdsRef.current.add(suggestion.id);
    }
    callback(
      results.map(suggestion => ({
        id: suggestion.id,
        display: escapeMentionName(suggestion.displayName),
        avatarUrl: suggestion.avatarUrl,
        city: suggestion.city,
        country: suggestion.country,
        virtualContributor: suggestion.virtualContributor,
        unavailable: suggestion.unavailable,
        displayName: suggestion.displayName,
      }))
    );
  };

  return (
    <div className="flex gap-3" data-dialog-submit-ignore="">
      {!hideAvatar && (
        <Avatar className="h-8 w-8 shrink-0">
          {currentUser?.avatarUrl && <AvatarImage src={currentUser.avatarUrl} alt={currentUser.name} />}
          <AvatarFallback className="text-caption">{currentUser?.name?.charAt(0) ?? '?'}</AvatarFallback>
        </Avatar>
      )}

      {/* biome-ignore lint/a11y/noStaticElementInteractions: drop/paste wrapper — the keyboard path is the attach button, and pastes come from the textarea inside */}
      <div
        className="min-w-0 flex-1"
        onDragEnter={acceptsFiles ? handleFileDragOver : undefined}
        onDragOver={acceptsFiles ? handleFileDragOver : undefined}
        onDragLeave={acceptsFiles ? handleFileDragLeave : undefined}
        onDrop={acceptsFiles ? handleFileDrop : undefined}
        onPaste={acceptsFiles ? handlePaste : undefined}
      >
        {/* The list label is distinct from the paperclip button's — sharing one makes a
            screen reader announce "Attach files, list" then "Attach files, button". */}
        {attachmentsEnabled && attachments.length > 0 && (
          // biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style
          // biome-ignore lint/a11y/useSemanticElements: role="list" needed to restore semantics after Tailwind reset
          <ul role="list" aria-label={t('comments.attachments.stagedListLabel')} className={STAGED_LIST_CLASS}>
            {attachments.map(attachment => (
              <li
                key={attachment.id}
                className={cn(
                  'flex max-w-[12rem] items-center gap-1.5 rounded-md border border-border bg-muted/40 py-1 pl-2 pr-1 text-caption',
                  attachment.status === 'error' && 'border-destructive/50 text-destructive'
                )}
              >
                {attachment.status === 'uploading' ? (
                  // `<output>` is an implicit live region (role="status" +
                  // aria-live="polite"), so the chip appearing mid-upload is
                  // actually announced — an aria-label on the spinner alone
                  // describes it but never announces its insertion. Mirrors the
                  // loading skeleton in MessageAttachments.
                  <output aria-label={t('comments.attachments.uploading')} className="flex shrink-0">
                    <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                  </output>
                ) : attachment.status === 'error' ? (
                  <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
                ) : (
                  <ChipIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 truncate">{attachment.name}</span>
                {attachment.status === 'error' && <span className="sr-only">{t('comments.attachments.failed')}</span>}
                <button
                  type="button"
                  // The consumer snapshots the ready document ids *before*
                  // awaiting the send, so a removal accepted mid-send would drop
                  // the chip while the message still ships that attachment. The
                  // callback is guarded too: `disabled` only blocks pointer and
                  // keyboard activation, not a programmatic call.
                  disabled={disabled}
                  onClick={() => {
                    if (disabled) return;
                    onRemoveAttachment?.(attachment.id);
                  }}
                  aria-label={t('comments.attachments.removeAttachment', { name: attachment.name })}
                  className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="relative flex items-end gap-1 rounded-md border border-border bg-input-background px-2 py-1.5 transition-colors focus-within:border-primary/50">
          {acceptsFiles && isDraggingFiles && !disabled && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-md border-2 border-dashed border-primary bg-background/90 text-caption text-primary">
              {t('comments.attachments.dropHint')}
            </div>
          )}
          {/* On iOS, 16px text: WebKit zooms the page on focus when a field's
              text is smaller, and does not zoom back out. The mentions
              textarea inherits its font from this wrapper (and its overlay must
              match it), so the size is set here rather than on the textarea. */}
          {mentionsEnabled ? (
            <div
              className={cn(
                'min-h-6 min-w-0 flex-1 text-body ios:text-base [&_textarea]:placeholder:text-muted-foreground',
                disabled && 'opacity-50'
              )}
            >
              <MentionsInput
                value={content}
                onChange={(_event, newValue) => {
                  if (addsUnavailableMention(newValue)) return;
                  setContent(newValue);
                }}
                onKeyDown={handleKeyDown}
                aria-disabled={disabled || undefined}
                maxLength={maxLength}
                placeholder={fieldLabel}
                aria-label={fieldLabel}
                allowSpaceInQuery={true}
                forceSuggestionsAboveCursor={true}
                onBlurCapture={holdBlurUntilFocusMoved}
                style={mentionsInputStyle}
                inputRef={(input: HTMLTextAreaElement | null) => {
                  textareaRef.current = input;
                }}
                customSuggestionsContainer={children => {
                  // On phones react-mentions' cursor-anchored popover often
                  // spills past the viewport edge. Position the dropdown as a
                  // fixed overlay just above the input, or just below it when
                  // there is too little room above, so it stays near the text
                  // the user is typing while still being fully tappable.
                  // On a wider screen react-mentions anchors the list at the caret, or, when it would
                  // overflow the input, at the input's right edge. A list wider than a narrow input (the
                  // chat panel's) then sticks out past its left edge, where the panel clips it, so it is
                  // never wider than the input.
                  const inputWidth = textareaRef.current?.offsetWidth;
                  let listStyle: CSSProperties | undefined = inputWidth ? { maxWidth: `${inputWidth}px` } : undefined;
                  if (isSmallScreen) {
                    const input = textareaRef.current;
                    const inputRect = input?.getBoundingClientRect();
                    // A transformed dialog is the containing block of its fixed
                    // descendants, so `top` is relative to it, not the viewport.
                    // It also clips them.
                    const block = input?.closest('[data-slot="dialog-content"]')?.getBoundingClientRect();
                    const blockTop = block?.top ?? 0;
                    // The visual viewport is what the on-screen keyboard and
                    // iOS panning leave visible of the layout viewport.
                    const viewport = window.visualViewport;
                    const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
                    const listBottom = (inputRect?.top ?? 0) - blockTop - MOBILE_LIST_INPUT_GAP;
                    const listTop = (inputRect?.bottom ?? 0) - blockTop + MOBILE_LIST_INPUT_GAP;
                    const roomAbove =
                      listBottom - Math.max(MOBILE_LIST_TOP_GUTTER, (viewport?.offsetTop ?? 0) - blockTop);
                    const roomBelow =
                      Math.min(viewportBottom, block?.bottom ?? viewportBottom) -
                      blockTop -
                      listTop -
                      MOBILE_LIST_INPUT_GAP;
                    const opensAbove = roomAbove >= MOBILE_LIST_MIN_HEIGHT || roomAbove >= roomBelow;
                    listStyle = {
                      position: 'fixed',
                      left: '0.5rem',
                      right: '0.5rem',
                      top: `${opensAbove ? listBottom : listTop}px`,
                      transform: opensAbove ? 'translateY(-100%)' : undefined,
                      maxHeight: `min(14rem, ${opensAbove ? roomAbove : roomBelow}px)`,
                    };
                  }

                  return (
                    <div
                      className={cn(
                        'overflow-y-auto rounded-md border border-border bg-popover shadow-md',
                        !isSmallScreen && 'max-h-72 w-72 max-w-[calc(100vw-1rem)]'
                      )}
                      style={listStyle}
                    >
                      {children}
                    </div>
                  );
                }}
              >
                <Mention
                  trigger="@"
                  data={handleMentionSearch}
                  appendSpaceOnAdd={true}
                  markup={MENTION_MARKUP}
                  regex={MENTION_REGEX}
                  displayTransform={(_id, display) => `@${unescapeMentionName(display)}`}
                  style={mentionStyle}
                  renderSuggestion={(suggestion, _search, _highlighted, _index, focused) => (
                    <MentionSuggestionItem suggestion={suggestion as EnrichedSuggestion} focused={focused} />
                  )}
                />
              </MentionsInput>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={content}
              aria-disabled={disabled || undefined}
              maxLength={maxLength}
              onChange={event => setContent(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={fieldLabel}
              className={cn(
                'min-h-6 min-w-0 flex-1 resize-none bg-transparent px-1 py-1 text-body ios:text-base outline-hidden placeholder:text-muted-foreground',
                disabled && 'opacity-50'
              )}
              rows={1}
              aria-label={fieldLabel}
            />
          )}

          <div className="flex shrink-0 items-center gap-0.5 pb-0.5">
            {attachmentsEnabled && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple={true}
                  accept={acceptMimeTypes}
                  className="hidden"
                  onChange={event => handleFilesPicked(event.target.files)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground md:h-7 md:w-7"
                  disabled={disabled}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={t(imagesOnly ? 'comments.attachments.addImage' : 'comments.attachments.attach')}
                >
                  <AttachIcon className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                </Button>
                {onStartVoiceMessage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground md:h-7 md:w-7"
                    disabled={disabled}
                    onClick={onStartVoiceMessage}
                    aria-label={t('comments.attachments.recordVoice')}
                  >
                    <Mic className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                  </Button>
                )}
              </>
            )}
            {mentionsEnabled && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-foreground md:h-7 md:w-7"
                disabled={disabled}
                onClick={() => insertAtCursor('@')}
                aria-label={t('comments.mention')}
              >
                <AtSign className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
              </Button>
            )}
            <EmojiPicker
              onSelect={insertAtCursor}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground md:h-7 md:w-7"
                  disabled={disabled}
                  aria-label={t('comments.reactions.add')}
                >
                  <Smile className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                </Button>
              }
            />
            <Button
              type="button"
              size="icon"
              className="h-6 w-6 md:h-7 md:w-7"
              disabled={!canSend}
              onClick={handleSubmit}
              // Browsers do not all click a focused button for Enter with a modifier.
              onKeyDown={handleKeyDown}
              aria-label={submitLabel ?? t('comments.send')}
              title={submitLabel}
            >
              {submitLabel ? (
                <Check className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
              ) : (
                <Send className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {showCharCount && (
          <div className="mt-1 text-right text-caption text-muted-foreground">
            {t('comments.charCount', { count: characterCount, max: maxLength })}
          </div>
        )}

        {mentionUnresolved ? (
          <p role="alert" className="mt-1 text-caption text-destructive">
            {t('comments.mentionUnresolved')}
          </p>
        ) : (
          attachmentsEnabled &&
          attachmentError && (
            <p role="alert" className="mt-1 text-caption text-destructive">
              {attachmentError}
            </p>
          )
        )}
      </div>
    </div>
  );
}
