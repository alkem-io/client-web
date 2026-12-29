import { Download, FileText, Loader2, Maximize2 } from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  CalloutMediaGalleryCarousel,
  type CalloutMediaGalleryCarouselItem,
} from '@/crd/components/callout/CalloutMediaGalleryCarousel';
import { formatBytes } from '@/crd/lib/formatBytes';
import { cn } from '@/crd/lib/utils';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import { MAX_WAVEFORM_VALUE, type MessageAttachment } from './types';

type MessageAttachmentsProps = {
  attachments: MessageAttachment[];
  /** Align the attachment stack — `end` for the current user's own chat
   *  bubbles (right-aligned), `start` everywhere else. */
  align?: 'start' | 'end';
  className?: string;
};

const isImage = (mimeType: string | undefined) => mimeType?.startsWith('image/');
const isVideo = (mimeType: string | undefined) => mimeType?.startsWith('video/');

/** Only ever use an attachment URL as an `href`/`src` when it is an
 *  http(s) URL — belt-and-suspenders against a `javascript:`/`data:` URL slipping
 *  through. */
const isHttpUrl = (url: string | undefined): url is string => typeof url === 'string' && /^https?:\/\//i.test(url);

// Identifies one load attempt of an attachment: a new URL or retryKey is a fresh
// attempt, so an earlier failure no longer applies.
const loadAttemptKey = (attachment: MessageAttachment, index: number) =>
  `${attachment.id ?? `unavailable-${index}`}:${attachment.retryKey ?? 0}:${attachment.url ?? ''}`;

function authenticatedOriginal({ id, load, mimeType }: MessageAttachment) {
  return id && load && isImage(mimeType) ? (signal: AbortSignal) => load(id, signal) : undefined;
}

async function downloadOriginal(load: (signal: AbortSignal) => Promise<Blob>, name: string) {
  const blob = await load(new AbortController().signal);
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Renders the media attachments on a message. Images show an inline preview
 * that opens the message's media in an in-page viewer; videos use native
 * controls without preloading the timeline, plus an expand control into the
 * same viewer. Voice messages play inline with native controls beside a static
 * waveform, whatever their MIME type. Other types render a downloadable file chip.
 * `url` is the integration-supplied media resource,
 * so web- and Element-origin attachments render identically. Images that fail
 * to load degrade to the same downloadable chip with an "unavailable" hint.
 */
export function MessageAttachments({ attachments, align = 'start', className }: MessageAttachmentsProps) {
  const { t } = useTranslation('crd-common');
  // Gallery item id of the media the viewer opened at; undefined = closed.
  const [openItemId, setOpenItemId] = useState<string | undefined>(undefined);
  // Load attempts whose inline preview failed; those are not offered in the viewer.
  const [failedAttempts, setFailedAttempts] = useState<ReadonlySet<string>>(() => new Set());
  // Local object URLs of attachments the integration loads itself (`load`), by load attempt.
  const [resolvedUrls, setResolvedUrls] = useState<ReadonlyMap<string, string>>(() => new Map());

  if (!attachments.length) {
    return null;
  }

  const saveOriginal = (load: (signal: AbortSignal) => Promise<Blob>, name: string) => {
    void downloadOriginal(load, name).catch(() => toast.error(t('messageAttachments.unavailableHint')));
  };

  // The viewer swipes through this message's images and videos only, and only
  // those with a URL we are willing to render and that did not fail to load inline.
  const galleryItems: (CalloutMediaGalleryCarouselItem & { downloadOriginal?: () => void })[] = [];
  const galleryIdByAttachment = new Map<number, string>();
  attachments.forEach((attachment, index) => {
    const kind = isImage(attachment.mimeType) ? 'image' : isVideo(attachment.mimeType) ? 'video' : undefined;
    const uri =
      resolvedUrls.get(loadAttemptKey(attachment, index)) ?? (isHttpUrl(attachment.url) ? attachment.url : undefined);
    const original = authenticatedOriginal(attachment);
    if (
      !kind ||
      !uri ||
      (original && !resolvedUrls.has(loadAttemptKey(attachment, index))) ||
      failedAttempts.has(loadAttemptKey(attachment, index))
    )
      return;
    galleryIdByAttachment.set(index, `${attachment.id ?? `media-${index}`}:${index}`);
    galleryItems.push({
      id: `${attachment.id ?? `media-${index}`}:${index}`,
      uri,
      kind,
      original,
      download: original ? undefined : { href: uri, fileName: attachment.displayName },
      downloadOriginal: original ? () => saveOriginal(original, attachment.displayName) : undefined,
      alternativeText: t(kind === 'image' ? 'messageAttachments.imageAlt' : 'messageAttachments.videoLabel', {
        name: attachment.displayName,
      }),
    });
  });

  const galleryIndex = openItemId === undefined ? -1 : galleryItems.findIndex(item => item.id === openItemId);

  const openGalleryAt = (attachmentIndex: number) => () => setOpenItemId(galleryIdByAttachment.get(attachmentIndex));

  const markFailed = (attachment: MessageAttachment, index: number) => () =>
    setFailedAttempts(previous => new Set(previous).add(loadAttemptKey(attachment, index)));

  const markResolved = (attachment: MessageAttachment, index: number) => (url: string) =>
    setResolvedUrls(previous => new Map(previous).set(loadAttemptKey(attachment, index), url));

  const listClassName = cn('flex flex-col gap-1.5', align === 'end' && 'items-end', className);

  return (
    <>
      {/* biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style */}
      {/* biome-ignore lint/a11y/useSemanticElements: role="list" needed to restore semantics after Tailwind reset */}
      <ul role="list" aria-label={t('messageAttachments.listLabel')} className={listClassName}>
        {attachments.map((attachment, index) => (
          <li
            key={`${attachment.id ?? `unavailable-${index}`}:${attachment.retryKey ?? 0}`}
            className="max-w-[min(320px,100%)]"
          >
            <AttachmentResource
              attachment={attachment}
              onOpen={openGalleryAt(index)}
              onFailed={markFailed(attachment, index)}
              onResolved={markResolved(attachment, index)}
              saveOriginal={saveOriginal}
            />
          </li>
        ))}
      </ul>
      <Dialog
        open={galleryIndex !== -1}
        onOpenChange={open => {
          if (!open) setOpenItemId(undefined);
        }}
      >
        <DialogContent
          closeLabel={t('close')}
          aria-describedby={undefined}
          className="max-h-[100dvh] w-full max-w-[calc(100%-1rem)] overflow-y-auto p-2 pt-12 sm:max-w-4xl sm:p-4 sm:pt-12"
        >
          <DialogTitle className="sr-only">{t('messageAttachments.listLabel')}</DialogTitle>
          {/* The viewer's labels live in a lazily-loaded namespace; suspend here,
              not in whatever boundary sits above the thread. */}
          <Suspense
            fallback={<Loader2 aria-hidden="true" className="mx-auto size-6 animate-spin text-muted-foreground" />}
          >
            {galleryIndex !== -1 && (
              <CalloutMediaGalleryCarousel
                items={galleryItems}
                initialIndex={galleryIndex}
                onDownload={item => item.downloadOriginal?.()}
              />
            )}
          </Suspense>
        </DialogContent>
      </Dialog>
    </>
  );
}

type InlineMediaProps = {
  attachment: MessageAttachment;
  onOpen: () => void;
  onFailed: () => void;
  onDownload?: () => void;
};

function AttachmentResource({
  attachment,
  onOpen,
  onFailed,
  onResolved,
  saveOriginal,
}: InlineMediaProps & {
  onResolved: (url: string) => void;
  saveOriginal: (load: (signal: AbortSignal) => Promise<Blob>, name: string) => void;
}) {
  const { t } = useTranslation('crd-common');
  const { id, load } = attachment;
  const original = authenticatedOriginal(attachment);
  const rendition = isImage(attachment.mimeType) ? 'screen' : undefined;
  const [resource, setResource] = useState<{ id: string; load: MessageAttachment['load']; url?: string }>();
  useEffect(() => {
    if (!id || !load) return;
    const controller = new AbortController();
    let url: string | undefined;
    void load(id, controller.signal, rendition).then(
      blob => {
        if (controller.signal.aborted) return;
        // A local object URL must not turn an active file type into a page on our origin.
        const inline =
          /^(image\/(jpeg|png|gif|webp)|video\/(mp4|webm|ogg)|audio\/(mpeg|ogg|wav|webm|aac|flac|mp4))$/i.test(
            blob.type
          );
        url = URL.createObjectURL(inline ? blob : new Blob([blob], { type: 'application/octet-stream' }));
        setResource({ id, load, url });
        onResolved(url);
      },
      () => {
        if (!controller.signal.aborted) setResource({ id, load });
      }
    );
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, load, rendition]);

  if (id && load && (resource?.id !== id || resource.load !== load)) {
    return (
      <output aria-label={t('messageAttachments.loading')} className="block h-32 animate-pulse rounded-lg bg-muted" />
    );
  }

  const url = id && load ? resource?.url : isHttpUrl(attachment.url) ? attachment.url : undefined;
  const resolved = { ...attachment, url };
  if (resolved.voice) return <AttachmentVoice attachment={resolved} voice={resolved.voice} />;
  if (isImage(resolved.mimeType)) {
    return (
      <AttachmentImage
        attachment={resolved}
        onOpen={onOpen}
        onFailed={onFailed}
        onDownload={original ? () => saveOriginal(original, attachment.displayName) : undefined}
      />
    );
  }
  if (isVideo(resolved.mimeType)) return <AttachmentVideo attachment={resolved} onOpen={onOpen} onFailed={onFailed} />;
  return <AttachmentFileChip attachment={resolved} />;
}

function AttachmentImage({ attachment, onOpen, onFailed, onDownload }: InlineMediaProps) {
  const { t } = useTranslation('crd-common');
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  // Retry presentation when the resolved URL changes.
  useEffect(() => {
    setStatus('loading');
  }, [attachment.url]);

  // Briefly-unfetchable / broken image, or a non-http(s) URL we won't honour →
  // fall back to the same downloadable chip the non-image branch uses, with an
  // explanatory hint (FR-017). Guards the `href`/`src` below.
  if (status === 'error' || !attachment.url) {
    return (
      <AttachmentFileChip
        attachment={attachment}
        hint={t('messageAttachments.unavailableHint')}
        onDownload={onDownload}
      />
    );
  }

  // The image's own intrinsic ratio reserves the final height *before* the bytes
  // arrive, so nothing in the thread shifts when it lands. Note this must live on
  // the <img> and must not be paired with an explicit height: an explicit
  // `height` fully determines the box and `aspect-ratio` is then ignored, which
  // is why the fixed-height fallback below is applied only when the server did
  // not give us dimensions.
  const aspectStyle =
    attachment.width && attachment.height ? { aspectRatio: `${attachment.width} / ${attachment.height}` } : undefined;

  return (
    <div className="group/media relative overflow-hidden rounded-lg border border-border">
      <button
        type="button"
        onClick={onOpen}
        aria-label={t('messageAttachments.openMedia', { name: attachment.displayName })}
        className="block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {/* Overlays the image rather than replacing it — see the `img` note below. */}
        {status === 'loading' && (
          <output aria-label={t('messageAttachments.loading')} className="absolute inset-0 animate-pulse bg-muted" />
        )}
        <img
          src={attachment.url}
          alt={t('messageAttachments.imageAlt', { name: attachment.displayName })}
          loading="lazy"
          onLoad={() => setStatus('loaded')}
          onError={() => {
            setStatus('error');
            onFailed();
            attachment.onLoadError?.();
          }}
          // Never take the image OUT of the layout while it loads. A
          // `loading="lazy"` image that is `display: none` is never intersected by
          // the browser's lazy-load observer, so it is never fetched, `onLoad`
          // never fires, and the skeleton stays forever. Fade it in instead — it
          // keeps its box (and therefore its reserved height) the whole time.
          className={cn(
            'block max-h-80 w-full object-cover transition-opacity duration-200',
            // Without server dimensions there is no ratio to reserve, so fall back
            // to a fixed placeholder height until the real image sizes itself.
            !aspectStyle && status !== 'loaded' ? 'h-32' : 'h-auto',
            status !== 'loaded' && 'opacity-0'
          )}
          style={aspectStyle}
        />
      </button>
      <AttachmentDownload attachment={attachment} onDownload={onDownload} />
    </div>
  );
}

function AttachmentVideo({ attachment, onOpen, onFailed }: InlineMediaProps) {
  const { t } = useTranslation('crd-common');
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setFailed(false);
  }, [attachment.url]);

  if (failed || !attachment.url) {
    return <AttachmentFileChip attachment={attachment} hint={t('messageAttachments.videoUnavailableHint')} />;
  }

  return (
    <div className="group/media relative overflow-hidden rounded-lg border border-border">
      {/* User-provided clips have no caption track supplied by the attachment API. */}
      {/* biome-ignore lint/a11y/useMediaCaption: no caption track is available for uploaded attachments */}
      <video
        ref={videoRef}
        src={attachment.url}
        controls={true}
        playsInline={true}
        preload="none"
        aria-label={t('messageAttachments.videoLabel', { name: attachment.displayName })}
        onLoadedMetadata={event => {
          if (event.currentTarget.videoWidth === 0) {
            setFailed(true);
            onFailed();
          }
        }}
        onError={() => {
          setFailed(true);
          onFailed();
          attachment.onLoadError?.();
        }}
        className="block aspect-video max-h-80 w-80 max-w-full bg-black object-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      />
      <button
        type="button"
        onClick={() => {
          // The viewer plays its own copy; don't leave this one playing behind it.
          videoRef.current?.pause();
          onOpen();
        }}
        aria-label={t('messageAttachments.openMedia', { name: attachment.displayName })}
        className={cn(MEDIA_ACTION_CLASS, 'right-11')}
      >
        <Maximize2 aria-hidden="true" className="size-4" />
      </button>
      <AttachmentDownload attachment={attachment} />
    </div>
  );
}

const VOICE_BAR_COUNT = 40;

/** Exactly VOICE_BAR_COUNT peaks: each bar is the max of its waveform slice, so a
 *  long waveform is downsampled and a short one stretched; empty gives flat bars. */
const barsOf = (waveform: number[]): number[] =>
  Array.from({ length: VOICE_BAR_COUNT }, (_, index) => {
    const start = Math.floor((index * waveform.length) / VOICE_BAR_COUNT);
    const end = Math.max(Math.floor(((index + 1) * waveform.length) / VOICE_BAR_COUNT), start + 1);
    return Math.max(0, ...waveform.slice(start, end));
  });

const formatDuration = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

function AttachmentVoice({
  attachment,
  voice,
}: {
  attachment: MessageAttachment;
  voice: NonNullable<MessageAttachment['voice']>;
}) {
  const { t } = useTranslation('crd-common');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [attachment.url]);

  if (failed || !attachment.url) {
    return <AttachmentFileChip attachment={attachment} hint={t('messageAttachments.voiceUnavailableHint')} />;
  }

  return (
    <div className="flex w-80 max-w-full flex-col gap-1.5 rounded-lg border border-border bg-background p-2">
      <div className="flex items-center gap-2">
        <div aria-hidden="true" className="flex h-8 flex-1 items-center gap-px">
          {barsOf(voice.waveform).map((peak, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed-length strip whose bars never reorder
              key={index}
              data-voice-bar=""
              className="flex-1 rounded-full bg-muted-foreground"
              style={{ height: `${Math.max(peak / MAX_WAVEFORM_VALUE, 0.1) * 100}%` }}
            />
          ))}
        </div>
        {voice.durationMs !== undefined && (
          <span className="text-caption tabular-nums text-muted-foreground">{formatDuration(voice.durationMs)}</span>
        )}
      </div>
      {/* biome-ignore lint/a11y/useMediaCaption: no caption track is available for voice messages */}
      <audio
        src={attachment.url}
        controls={true}
        preload="none"
        aria-label={attachment.displayName}
        onError={() => {
          setFailed(true);
          attachment.onLoadError?.();
        }}
        className="block w-full"
      />
    </div>
  );
}

// Shared by the overlay actions on an image/video: always visible on touch,
// revealed on hover/focus where the device can hover.
const MEDIA_ACTION_CLASS =
  'absolute top-2 z-10 flex size-8 items-center justify-center rounded-md border border-border bg-background text-foreground opacity-100 shadow-md transition-opacity hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [@media(hover:hover)]:opacity-0 group-hover/media:opacity-100 group-focus-within/media:opacity-100 focus-visible:opacity-100';

function AttachmentDownload({ attachment, onDownload }: { attachment: MessageAttachment; onDownload?: () => void }) {
  const { t } = useTranslation('crd-common');
  const label = t('messageAttachments.download', { name: attachment.displayName });
  const className = cn(MEDIA_ACTION_CLASS, 'right-2');
  const icon = <Download aria-hidden="true" className="size-4" />;
  return onDownload ? (
    <button type="button" onClick={onDownload} aria-label={label} className={className}>
      {icon}
    </button>
  ) : (
    <a href={attachment.url} download={attachment.displayName} aria-label={label} className={className}>
      {icon}
    </a>
  );
}

function AttachmentFileChip({
  attachment,
  hint,
  onDownload,
}: {
  attachment: MessageAttachment;
  hint?: string;
  onDownload?: () => void;
}) {
  const { t } = useTranslation('crd-common');
  const formattedSize = attachment.size === undefined ? '' : formatBytes(attachment.size);
  // The resolved URL is an http(s) URL or a local object URL; anything else
  // arrives without one and is surfaced as an unavailable, non-interactive chip.
  const downloadable = Boolean(attachment.url || onDownload);
  // A non-downloadable chip renders as a non-interactive <span> with no link to
  // follow, so it must never carry a "download it to view" hint — not even the
  // one the image fallback passes explicitly, which assumes a usable document
  // URL. Those chips get the generic unavailable message instead.
  const effectiveHint = downloadable ? hint : t('messageAttachments.unavailableNoDownload');

  const body = (
    <>
      <FileText aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body-emphasis text-foreground">{attachment.displayName}</span>
        {effectiveHint ? (
          <span className="block text-caption text-muted-foreground">{effectiveHint}</span>
        ) : (
          formattedSize && <span className="block text-caption text-muted-foreground">{formattedSize}</span>
        )}
      </span>
      {downloadable && <Download aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
    </>
  );

  const chipClassName =
    'flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 transition-colors';

  if (!downloadable) {
    return <span className={chipClassName}>{body}</span>;
  }

  if (onDownload) {
    return (
      <button
        type="button"
        onClick={onDownload}
        aria-label={t('messageAttachments.download', { name: attachment.displayName })}
        className={cn(chipClassName, 'text-left hover:bg-accent')}
      >
        {body}
      </button>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noopener noreferrer"
      download={attachment.displayName}
      aria-label={t('messageAttachments.download', { name: attachment.displayName })}
      className={cn(
        chipClassName,
        'hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      )}
    >
      {body}
    </a>
  );
}
