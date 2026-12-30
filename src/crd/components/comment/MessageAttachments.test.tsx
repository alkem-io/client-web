import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MessageAttachments } from './MessageAttachments';
import type { MessageAttachment } from './types';

// Mock react-i18next with a tiny interpolating `t` so assertions can match the
// attachment's display name inside aria-labels.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { name?: string }) => (opts?.name ? `${key}:${opts.name}` : key),
  }),
}));

// The media viewer's carousel (Embla) observes slide visibility; jsdom has no
// IntersectionObserver.
if (!('IntersectionObserver' in globalThis)) {
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
}

const image: MessageAttachment = {
  id: 'att-img',
  url: 'https://alkem.io/storage/document/img-1',
  displayName: 'photo.jpg',
  mimeType: 'image/jpeg',
  size: 102400,
  width: 1920,
  height: 1080,
};

const file: MessageAttachment = {
  id: 'att-file',
  url: 'https://alkem.io/storage/document/doc-1',
  displayName: 'report.pdf',
  mimeType: 'application/pdf',
  size: 2_500_000,
};

const video: MessageAttachment = {
  id: 'att-video',
  url: 'https://alkem.io/storage/document/video-1',
  displayName: 'clip.mp4',
  mimeType: 'video/mp4',
  size: 5_000_000,
};

describe('MessageAttachments', () => {
  test('renders nothing when there are no attachments', () => {
    const { container } = render(<MessageAttachments attachments={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('renders an image preview inside a viewer button, never a link that leaves the page', () => {
    render(<MessageAttachments attachments={[image]} />);
    const img = screen.getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });
    expect(img).toHaveAttribute('src', image.url);
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img.closest('a')).toBeNull();
    expect(img.closest('button')).toHaveAccessibleName(`messageAttachments.openMedia:${image.displayName}`);
    expect(document.querySelector('a[target="_blank"] img')).toBeNull();
  });

  test('clicking an image opens the media viewer over the page, and closing it returns', async () => {
    const user = userEvent.setup();
    render(<MessageAttachments attachments={[image]} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${image.displayName}` }));

    const dialog = screen.getByRole('dialog');
    const slide = within(dialog).getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });
    expect(slide).toHaveAttribute('src', image.url);
    expect(within(dialog).getByRole('button', { name: 'close' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // The inline preview is still there — nothing navigated away.
    expect(
      screen.getByRole('button', { name: `messageAttachments.openMedia:${image.displayName}` })
    ).toBeInTheDocument();
  });

  test("the viewer holds only the message's http(s) images and videos, opened at the clicked one", async () => {
    const user = userEvent.setup();
    const secondImage = { ...image, id: 'att-img-2', displayName: 'second.jpg', url: `${image.url}-2` };
    const unsafeImage = { ...image, id: 'att-img-unsafe', displayName: 'unsafe.jpg', url: 'javascript:alert(1)' };
    render(<MessageAttachments attachments={[image, file, unsafeImage, video, secondImage]} />);

    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${secondImage.displayName}` }));

    const dialog = screen.getByRole('dialog');
    const thumbnails = within(dialog).getAllByRole('tab');
    expect(thumbnails).toHaveLength(3);
    expect(thumbnails[2]).toHaveAttribute('aria-selected', 'true');
    expect(within(dialog).queryByText(file.displayName)).not.toBeInTheDocument();
  });

  test('the video expand control opens the viewer at the video, which plays there with native controls', async () => {
    const user = userEvent.setup();
    render(<MessageAttachments attachments={[image, video]} />);

    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${video.displayName}` }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    const player = within(dialog).getByLabelText(`messageAttachments.videoLabel:${video.displayName}`);
    expect(player.tagName).toBe('VIDEO');
    expect(player).toHaveAttribute('src', video.url);
    expect(player).toHaveAttribute('controls');
    expect(player).toHaveAttribute('playsinline');
  });

  test('the viewer download is a download link to the current media under its file name', async () => {
    const user = userEvent.setup();
    render(<MessageAttachments attachments={[image, video]} />);

    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${video.displayName}` }));
    const link = within(screen.getByRole('dialog')).getByRole('link', { name: 'mediaGallery.downloadVideo' });

    expect(link).toHaveAttribute('href', video.url);
    expect(link).toHaveAttribute('download', video.displayName);
  });

  test('opening a video in the viewer pauses the inline player first', async () => {
    const user = userEvent.setup();
    const paused: (string | null)[] = [];
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      paused.push(this.closest('[role="dialog"]') ? 'viewer' : 'inline');
    });
    render(<MessageAttachments attachments={[video]} />);

    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${video.displayName}` }));

    expect(paused).toContain('inline');
    pause.mockRestore();
  });

  test('an image that failed to load inline is not offered in the viewer', async () => {
    const user = userEvent.setup();
    const broken = { ...image, id: 'att-img-broken', displayName: 'broken.jpg', url: `${image.url}-broken` };
    render(<MessageAttachments attachments={[broken, image]} />);

    fireEvent.error(screen.getByRole('img', { name: `messageAttachments.imageAlt:${broken.displayName}` }));
    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${image.displayName}` }));

    const dialog = screen.getByRole('dialog');
    // A single slide has no thumbnail strip.
    expect(within(dialog).queryAllByRole('tab')).toHaveLength(0);
    expect(
      within(dialog).getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` })
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('img', { name: `messageAttachments.imageAlt:${broken.displayName}` })
    ).not.toBeInTheDocument();
  });

  test('a retried image is offered in the viewer again', async () => {
    const user = userEvent.setup();
    const broken = { ...image, id: 'att-img-broken', displayName: 'broken.jpg', url: `${image.url}-broken` };
    const { rerender } = render(<MessageAttachments attachments={[broken, image]} />);
    fireEvent.error(screen.getByRole('img', { name: `messageAttachments.imageAlt:${broken.displayName}` }));

    rerender(<MessageAttachments attachments={[{ ...broken, retryKey: 1 }, image]} />);
    await user.click(screen.getByRole('button', { name: `messageAttachments.openMedia:${image.displayName}` }));

    expect(within(screen.getByRole('dialog')).getAllByRole('tab')).toHaveLength(2);
  });

  test('displays an authenticated image from an object URL and revokes it when the thread closes', async () => {
    const blob = new Blob(['image'], { type: 'image/jpeg' });
    const load = vi.fn().mockResolvedValue(blob);
    const url = 'blob:https://app.example/authorized-image';
    const objectURL = vi.fn().mockReturnValue(url);
    const revoke = vi.fn();
    const create = URL.createObjectURL;
    const cleanup = URL.revokeObjectURL;
    URL.createObjectURL = objectURL;
    URL.revokeObjectURL = revoke;
    try {
      const { unmount } = render(<MessageAttachments attachments={[{ ...image, url: undefined, load }]} />);
      const preview = await screen.findByRole('img');
      expect(preview).toHaveAttribute('src', url);
      expect(load).toHaveBeenCalledWith(image.id, expect.any(AbortSignal), 'screen');
      expect(objectURL).toHaveBeenCalledWith(blob);
      unmount();
      await waitFor(() => expect(revoke).toHaveBeenCalledWith(url));
    } finally {
      URL.createObjectURL = create;
      URL.revokeObjectURL = cleanup;
    }
  });

  test('a Matrix image requests a thumbnail first and its original only when needed', async () => {
    const user = userEvent.setup();
    const thumbnail = new Blob(['preview'], { type: 'image/png' });
    const original = new Blob(['full resolution'], { type: 'image/png' });
    const load = vi.fn((_id, _signal, rendition) => Promise.resolve(rendition ? thumbnail : original));
    const create = URL.createObjectURL;
    const cleanup = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(blob => (blob === thumbnail ? 'blob:screen' : 'blob:original'));
    URL.revokeObjectURL = vi.fn();
    try {
      render(<MessageAttachments attachments={[{ ...image, url: undefined, load }]} />);
      await user.click(
        await screen.findByRole('button', { name: `messageAttachments.openMedia:${image.displayName}` })
      );
      const dialog = within(screen.getByRole('dialog'));
      expect(load).toHaveBeenCalledExactlyOnceWith(image.id, expect.any(AbortSignal), 'screen');
      const preview = dialog.getByRole('img');
      Object.defineProperties(preview, { offsetWidth: { value: 300 }, naturalWidth: { value: 400 } });
      preview.style.width = '300px';
      await user.click(dialog.getByRole('button', { name: 'mediaGallery.zoomIn' }));
      await waitFor(() => expect(load).toHaveBeenLastCalledWith(image.id, expect.any(AbortSignal)));
      const full = document.querySelector('img[src="blob:original"]') as HTMLImageElement;
      fireEvent.load(full);
      expect(dialog.getByRole('img')).toHaveAttribute('src', 'blob:original');
    } finally {
      URL.createObjectURL = create;
      URL.revokeObjectURL = cleanup;
    }
  });

  test('an image the integration loads itself opens in the viewer at its local object URL', async () => {
    const user = userEvent.setup();
    const load = vi.fn().mockResolvedValue(new Blob(['image'], { type: 'image/jpeg' }));
    const url = 'blob:https://app.example/loaded-image';
    const create = URL.createObjectURL;
    const cleanup = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn().mockReturnValue(url);
    URL.revokeObjectURL = vi.fn();
    try {
      render(<MessageAttachments attachments={[{ ...image, url: undefined, load }]} />);
      await user.click(
        await screen.findByRole('button', { name: `messageAttachments.openMedia:${image.displayName}` })
      );

      const dialog = screen.getByRole('dialog');
      const slide = within(dialog).getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });
      expect(slide).toHaveAttribute('src', url);
    } finally {
      URL.createObjectURL = create;
      URL.revokeObjectURL = cleanup;
    }
  });

  test('renders a non-image attachment as a downloadable file chip with size', () => {
    render(<MessageAttachments attachments={[file]} />);
    const link = screen.getByRole('link', { name: `messageAttachments.download:${file.displayName}` });
    expect(link).toHaveAttribute('href', file.url);
    expect(link).toHaveAttribute('download', file.displayName);
    expect(screen.getByText(file.displayName)).toBeInTheDocument();
    // 2_500_000 bytes → ~2.4 MB (base-1024 steps, conventional MB/KB labels — the
    // same convention `comments.attachments.errorTooLarge` renders).
    expect(screen.getByText('2.4 MB')).toBeInTheDocument();
  });

  test('provides an independent image download without opening the viewer', async () => {
    const user = userEvent.setup();
    render(<MessageAttachments attachments={[image]} />);
    const img = screen.getByRole('img');
    const openButton = img.closest('button');
    const download = screen.getByRole('link', { name: `messageAttachments.download:${image.displayName}` });
    // Prevent jsdom navigation while observing which control receives activation.
    download.addEventListener('click', event => event.preventDefault());

    expect(download).toHaveAttribute('href', image.url);
    expect(download).toHaveAttribute('download', image.displayName);
    expect(download).not.toHaveAttribute('target');
    expect(openButton).not.toContainElement(download);
    await user.tab();
    expect(openButton).toHaveFocus();
    await user.tab();
    expect(download).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('renders video with native inline controls and does not preload or autoplay', () => {
    render(<MessageAttachments attachments={[video]} />);
    const player = screen.getByLabelText(`messageAttachments.videoLabel:${video.displayName}`);
    expect(player.tagName).toBe('VIDEO');
    expect(player).toHaveAttribute('src', video.url);
    expect(player).toHaveAttribute('controls');
    expect(player).toHaveAttribute('playsinline');
    expect(player).toHaveAttribute('preload', 'none');
    expect(player).not.toHaveAttribute('autoplay');
    expect(player.closest('a')).toBeNull();

    const download = screen.getByRole('link', { name: `messageAttachments.download:${video.displayName}` });
    expect(download).toHaveAttribute('href', video.url);
    expect(download).toHaveAttribute('download', video.displayName);
    expect(player).not.toContainElement(download);
  });

  test('video metadata without a picture falls back to the existing download chip', () => {
    const onLoadError = vi.fn();
    const unsupported = { ...video, displayName: 'unsupported.mov', mimeType: 'video/quicktime', onLoadError };
    render(<MessageAttachments attachments={[unsupported]} />);
    const player = screen.getByLabelText(`messageAttachments.videoLabel:${unsupported.displayName}`);
    Object.defineProperty(player, 'videoWidth', { value: 0 });

    fireEvent.loadedMetadata(player);
    expect(onLoadError).not.toHaveBeenCalled();

    expect(screen.queryByLabelText(`messageAttachments.videoLabel:${unsupported.displayName}`)).not.toBeInTheDocument();
    expect(screen.getByText('messageAttachments.videoUnavailableHint')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: `messageAttachments.download:${unsupported.displayName}` })
    ).toHaveAttribute('download', unsupported.displayName);
  });

  test('video metadata with a picture keeps the native player', () => {
    render(<MessageAttachments attachments={[video]} />);
    const player = screen.getByLabelText(`messageAttachments.videoLabel:${video.displayName}`);
    Object.defineProperty(player, 'videoWidth', { value: 640 });

    fireEvent.loadedMetadata(player);

    expect(player).toBeInTheDocument();
    expect(screen.queryByText('messageAttachments.videoUnavailableHint')).not.toBeInTheDocument();
  });

  test('video download activation does not activate playback', async () => {
    const user = userEvent.setup();
    render(<MessageAttachments attachments={[video]} />);
    const player = screen.getByLabelText(`messageAttachments.videoLabel:${video.displayName}`);
    const play = vi.fn();
    player.addEventListener('click', play);
    const download = screen.getByRole('link', { name: `messageAttachments.download:${video.displayName}` });
    download.addEventListener('click', event => event.preventDefault());
    await user.click(download);
    expect(play).not.toHaveBeenCalled();
  });

  test('an unsupported or broken video falls back to a download and retries a fresh URL', () => {
    const { rerender } = render(<MessageAttachments attachments={[video]} />);
    fireEvent.error(screen.getByLabelText(`messageAttachments.videoLabel:${video.displayName}`));
    expect(screen.queryByLabelText(`messageAttachments.videoLabel:${video.displayName}`)).not.toBeInTheDocument();
    expect(screen.getByText('messageAttachments.videoUnavailableHint')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `messageAttachments.download:${video.displayName}` })).toHaveAttribute(
      'href',
      video.url
    );

    const rehomed = { ...video, url: `${video.url}-rehomed` };
    rerender(<MessageAttachments attachments={[rehomed]} />);
    expect(screen.getByLabelText(`messageAttachments.videoLabel:${video.displayName}`)).toHaveAttribute(
      'src',
      rehomed.url
    );
    expect(screen.queryByText('messageAttachments.videoUnavailableHint')).not.toBeInTheDocument();
  });

  test.each([undefined, 'javascript:alert(1)'])(
    'does not offer playback or download for unavailable video URL %s',
    url => {
      render(<MessageAttachments attachments={[{ ...video, url }]} />);
      expect(screen.queryByLabelText(`messageAttachments.videoLabel:${video.displayName}`)).not.toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(screen.getByText(video.displayName)).toBeInTheDocument();
      expect(screen.getByText('messageAttachments.unavailableNoDownload')).toBeInTheDocument();
      expect(screen.queryByText('messageAttachments.videoUnavailableHint')).not.toBeInTheDocument();
    }
  );

  test('renders a non-http(s) URL as a non-interactive unavailable chip', () => {
    const unsafe: MessageAttachment = { ...file, id: 'att-unsafe', url: 'javascript:alert(1)' };
    render(<MessageAttachments attachments={[unsafe]} />);
    // No link or image is rendered for an unsafe URL.
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    // There is nothing to click, so the hint must not tell the user to download.
    expect(screen.getByText('messageAttachments.unavailableNoDownload')).toBeInTheDocument();
    expect(screen.queryByText('messageAttachments.unavailableHint')).not.toBeInTheDocument();
  });

  // An *image* with an unsafe URL takes the AttachmentImage fallback, which
  // passes the download-oriented hint explicitly. The chip is still
  // non-interactive, so that hint must not win.
  test('a non-http(s) image falls back to a chip that does not offer a download', () => {
    const unsafeImage: MessageAttachment = { ...image, id: 'att-unsafe-img', url: 'javascript:alert(1)' };
    render(<MessageAttachments attachments={[unsafeImage]} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('messageAttachments.unavailableNoDownload')).toBeInTheDocument();
    expect(screen.queryByText('messageAttachments.unavailableHint')).not.toBeInTheDocument();
  });

  test('renders multiple attachments as a labelled list', () => {
    render(<MessageAttachments attachments={[image, file]} />);
    expect(screen.getByRole('list', { name: 'messageAttachments.listLabel' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  test('falls back to a download chip with an unavailable hint when an image fails to load', () => {
    render(<MessageAttachments attachments={[image]} />);
    const img = screen.getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });
    fireEvent.error(img);
    // Image is replaced by the downloadable chip carrying the unavailable hint.
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: `messageAttachments.download:${image.displayName}` })).toBeInTheDocument();
    expect(screen.getByText('messageAttachments.unavailableHint')).toBeInTheDocument();
  });

  test('recovers from an error state when the attachment URL changes (re-home, FR-017)', () => {
    const { rerender } = render(<MessageAttachments attachments={[image]} />);
    const img = screen.getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });
    fireEvent.error(img);
    // Errored → fallback chip, no image.
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('messageAttachments.unavailableHint')).toBeInTheDocument();

    // The document is re-homed: same id, fresh URL. The component must retry.
    const rehomed: MessageAttachment = { ...image, url: 'https://alkem.io/storage/document/img-1-rehomed' };
    rerender(<MessageAttachments attachments={[rehomed]} />);

    const retried = screen.getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });
    expect(retried).toHaveAttribute('src', rehomed.url);
    expect(screen.queryByText('messageAttachments.unavailableHint')).not.toBeInTheDocument();
  });

  test('reports media load failure and retries the same URL only when its integration asks', () => {
    const onLoadError = vi.fn();
    const attachment = { ...image, onLoadError };
    const { rerender } = render(<MessageAttachments attachments={[attachment]} />);
    fireEvent.error(screen.getByRole('img'));
    expect(onLoadError).toHaveBeenCalledOnce();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    rerender(<MessageAttachments attachments={[{ ...attachment, retryKey: 1 }]} />);
    expect(screen.getByRole('img')).toHaveAttribute('src', image.url);
  });

  test('shows a loading status until the image fires onLoad', () => {
    render(<MessageAttachments attachments={[image]} />);
    expect(screen.getByRole('status', { name: 'messageAttachments.loading' })).toBeInTheDocument();
    fireEvent.load(screen.getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  // Regression guard: the image used to be `display: none` (Tailwind `hidden`)
  // until it fired onLoad. A `loading="lazy"` image that is not in the layout is
  // never intersected by the browser's lazy-load observer, so it never fetches,
  // onLoad never fires, and the skeleton is permanent — i.e. NO attachment image
  // ever rendered. It must stay in the layout and merely be transparent.
  test('keeps the lazily-loaded image in the layout while it loads (never display:none)', () => {
    render(<MessageAttachments attachments={[image]} />);
    const img = screen.getByRole('img', { name: `messageAttachments.imageAlt:${image.displayName}` });

    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).not.toHaveClass('hidden');
    expect(img.style.display).not.toBe('none');
  });
});

test('an unavailable event keeps its filename without a fabricated document URL', () => {
  render(<MessageAttachments attachments={[{ displayName: 'unavailable.png' }]} />);
  expect(screen.getByText('unavailable.png')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

describe('voice messages', () => {
  const voiceMsg: MessageAttachment = {
    id: 'att-voice',
    url: 'https://alkem.io/storage/document/voice-1',
    displayName: 'Voice message',
    mimeType: 'audio/ogg',
    voice: { durationMs: 7300, waveform: [0, 512, 1024] },
  };
  const MIN_BAR = '10%';
  const barHeights = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLElement>('[data-voice-bar]'), bar => bar.style.height);
  const getAudio = (container: HTMLElement) => container.querySelector('audio') as HTMLAudioElement;
  const queryAudio = (container: HTMLElement) => container.querySelector('audio');

  test.each(['audio/ogg', 'video/webm', 'image/png'])('plays an Element voice message inline (%s)', mimeType => {
    const { container } = render(<MessageAttachments attachments={[{ ...voiceMsg, mimeType }]} />);
    expect(screen.getByRole('button', { name: 'messageAttachments.playVoice' })).toBeInTheDocument();
    expect(getAudio(container)).toHaveAttribute('preload', 'none');
    expect(getAudio(container)).toHaveAttribute('src', voiceMsg.url);
    expect(container.querySelectorAll('[data-voice-bar]')).toHaveLength(40);
    expect(screen.getByText('0:07')).toBeInTheDocument();
    expect(within(screen.getByRole('listitem')).queryByRole('link')).toBeNull();
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByRole('button', { name: 'messageAttachments.openMedia:Voice message' })).toBeNull();
  });

  describe('playback', () => {
    beforeEach(() => {
      // jsdom has no playback: these do what a browser's do, events included.
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
        fireEvent.play(this);
      });
      vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
        fireEvent.pause(this);
      });
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });
    const playButtons = () => screen.queryAllByRole('button', { name: 'messageAttachments.playVoice' });
    const pauseButtons = () => screen.queryAllByRole('button', { name: 'messageAttachments.pauseVoice' });
    const playedBars = (container: HTMLElement) => container.querySelectorAll('[data-voice-bar="played"]').length;

    test('plays, pauses, and starts over once it has ended', () => {
      const { container } = render(<MessageAttachments attachments={[voiceMsg]} />);
      fireEvent.click(playButtons()[0]);
      expect(pauseButtons()).toHaveLength(1);
      fireEvent.click(pauseButtons()[0]);
      expect(playButtons()).toHaveLength(1);

      fireEvent.change(screen.getByRole('slider'), { target: { value: '20' } });
      fireEvent.ended(getAudio(container));
      expect(playedBars(container)).toBe(0);
      expect(screen.getByText('0:07')).toBeInTheDocument();
    });

    test('starting one voice message pauses the other, and no other sound on the page', () => {
      const call = document.body.appendChild(document.createElement('audio'));
      render(<MessageAttachments attachments={[voiceMsg, { ...voiceMsg, id: 'att-voice-2' }]} />);
      fireEvent.click(playButtons()[0]);
      fireEvent.click(playButtons()[0]);
      expect(pauseButtons()).toHaveLength(1);
      expect(playButtons()).toHaveLength(1);
      expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.contexts).not.toContain(call);
      call.remove();
    });

    test('the waveform seeks and fills up to the position', () => {
      const { container } = render(<MessageAttachments attachments={[voiceMsg]} />);
      fireEvent.change(screen.getByRole('slider', { name: 'messageAttachments.seekVoice' }), {
        target: { value: '20' },
      });
      expect(getAudio(container).currentTime).toBeCloseTo(3.65);
      expect(playedBars(container)).toBe(20);
      expect(screen.getByText('0:03')).toBeInTheDocument();
      expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '0:03');
    });

    test('takes the length from the file once it is known, when that is a length', () => {
      const { container } = render(<MessageAttachments attachments={[voiceMsg]} />);
      const audio = getAudio(container);
      Object.defineProperty(audio, 'duration', { configurable: true, value: Number.POSITIVE_INFINITY });
      fireEvent.loadedMetadata(audio);
      expect(screen.getByText('0:07')).toBeInTheDocument();
      Object.defineProperty(audio, 'duration', { configurable: true, value: 12 });
      fireEvent.loadedMetadata(audio);
      expect(screen.getByText('0:12')).toBeInTheDocument();
    });
  });

  test('a quiet recording shows its shape, scaled to its own loudest peak', () => {
    const { container } = render(<MessageAttachments attachments={[{ ...voiceMsg, voice: { waveform: [10, 20] } }]} />);
    expect(barHeights(container)).toEqual([...Array(20).fill('50%'), ...Array(20).fill('100%')]);
  });

  test('resamples a waveform to 40 bars by slice peak', () => {
    const { container, rerender } = render(
      <MessageAttachments attachments={[{ ...voiceMsg, voice: { waveform: [0, 1024] } }]} />
    );
    expect(barHeights(container)).toEqual([...Array(20).fill(MIN_BAR), ...Array(20).fill('100%')]);

    // The spike sits mid-slice of bar 21 ([52, 55)): only the slice peak catches it.
    const spiked = Array.from({ length: 100 }, (_, index) => (index === 53 ? 1024 : 0));
    rerender(<MessageAttachments attachments={[{ ...voiceMsg, voice: { waveform: spiked } }]} />);
    expect(barHeights(container)).toEqual(Array.from({ length: 40 }, (_, index) => (index === 21 ? '100%' : MIN_BAR)));
  });

  test('shows 40 flat bars and no duration without metadata', () => {
    const { container } = render(<MessageAttachments attachments={[{ ...voiceMsg, voice: { waveform: [] } }]} />);
    expect(barHeights(container)).toEqual(Array(40).fill(MIN_BAR));
    expect(screen.queryByText(/\d+:\d\d/)).toBeNull();
    expect(screen.getByRole('slider')).toBeDisabled();
    expect(queryAudio(container)).not.toBeNull();
  });

  test('rounds a length to the second, never to 0:00, and writes minutes as m:ss', () => {
    const { rerender } = render(
      <MessageAttachments attachments={[{ ...voiceMsg, voice: { durationMs: 65000, waveform: [] } }]} />
    );
    expect(screen.getByText('1:05')).toBeInTheDocument();
    rerender(<MessageAttachments attachments={[{ ...voiceMsg, voice: { durationMs: 1700, waveform: [] } }]} />);
    expect(screen.getByText('0:02')).toBeInTheDocument();
    rerender(<MessageAttachments attachments={[{ ...voiceMsg, voice: { durationMs: 300, waveform: [] } }]} />);
    expect(screen.getByText('0:01')).toBeInTheDocument();
    rerender(<MessageAttachments attachments={[{ ...voiceMsg, voice: { durationMs: 900000, waveform: [] } }]} />);
    expect(screen.getByText('15:00')).toBeInTheDocument();
  });

  test('falls back to the download chip when a voice message fails to load', () => {
    const onLoadError = vi.fn();
    const attachment = { ...voiceMsg, onLoadError };
    const { container, rerender } = render(<MessageAttachments attachments={[attachment]} />);

    fireEvent.error(getAudio(container));
    expect(screen.getByText('messageAttachments.voiceUnavailableHint')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'messageAttachments.download:Voice message' })).toHaveAttribute(
      'href',
      voiceMsg.url
    );
    expect(queryAudio(container)).toBeNull();
    expect(onLoadError).toHaveBeenCalledTimes(1);

    rerender(<MessageAttachments attachments={[{ ...attachment, retryKey: 1 }]} />);
    expect(queryAudio(container)).not.toBeNull();
    expect(screen.queryByText('messageAttachments.voiceUnavailableHint')).toBeNull();

    fireEvent.error(getAudio(container));
    expect(screen.getByText('messageAttachments.voiceUnavailableHint')).toBeInTheDocument();

    const rehomed = { ...attachment, retryKey: 1, url: `${voiceMsg.url}-rehomed` };
    rerender(<MessageAttachments attachments={[rehomed]} />);
    expect(getAudio(container)).toHaveAttribute('src', rehomed.url);
    expect(screen.queryByText('messageAttachments.voiceUnavailableHint')).toBeNull();
  });

  test.each([undefined, 'javascript:alert(1)'])('shows the unavailable chip without a playable URL (%s)', url => {
    const onLoadError = vi.fn();
    const { container } = render(<MessageAttachments attachments={[{ ...voiceMsg, url, onLoadError }]} />);
    expect(screen.getByText('messageAttachments.unavailableNoDownload')).toBeInTheDocument();
    expect(screen.queryByText('messageAttachments.voiceUnavailableHint')).toBeNull();
    expect(queryAudio(container)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(onLoadError).not.toHaveBeenCalled();
  });

  test.each(['audio/ogg', 'video/webm'])('plays a voice message the chat loads as a blob (%s)', async mimeType => {
    const blob = new Blob(['voice'], { type: mimeType });
    const url = 'blob:https://app.example/voice';
    const create = URL.createObjectURL;
    const cleanup = URL.revokeObjectURL;
    const objectURL = vi.fn().mockReturnValue(url);
    URL.createObjectURL = objectURL;
    URL.revokeObjectURL = vi.fn();
    try {
      const load = vi.fn().mockResolvedValue(blob);
      const { container } = render(
        <MessageAttachments attachments={[{ ...voiceMsg, mimeType, url: undefined, load }]} />
      );
      await screen.findByRole('button', { name: 'messageAttachments.playVoice' });
      expect(getAudio(container)).toHaveAttribute('src', url);
      expect(objectURL.mock.calls[0][0]).toBe(blob);
      expect(container.querySelector('video')).toBeNull();
    } finally {
      URL.createObjectURL = create;
      URL.revokeObjectURL = cleanup;
    }
  });

  test('shows the unavailable chip when a voice message cannot be loaded', async () => {
    const load = vi.fn().mockRejectedValue(new Error('gone'));
    const { container } = render(<MessageAttachments attachments={[{ ...voiceMsg, url: undefined, load }]} />);
    expect(await screen.findByText('messageAttachments.unavailableNoDownload')).toBeInTheDocument();
    expect(screen.queryByText('messageAttachments.voiceUnavailableHint')).toBeNull();
    expect(queryAudio(container)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('renders non-voice audio as a file chip', () => {
    const mp3: MessageAttachment = { ...file, id: 'att-mp3', displayName: 'song.mp3', mimeType: 'audio/mpeg' };
    const { container } = render(<MessageAttachments attachments={[mp3]} />);
    expect(screen.getByRole('link', { name: 'messageAttachments.download:song.mp3' })).toBeInTheDocument();
    expect(queryAudio(container)).toBeNull();
    expect(container.querySelector('[data-voice-bar]')).toBeNull();
  });
});
