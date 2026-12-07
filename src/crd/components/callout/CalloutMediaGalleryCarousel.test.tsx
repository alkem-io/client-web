import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { CalloutMediaGalleryCarousel, shouldDragCarousel } from './CalloutMediaGalleryCarousel';

const emblaOptions = vi.hoisted(() => ({
  last: undefined as unknown,
  api: undefined as { reInit: () => void } | undefined,
}));
vi.mock('embla-carousel-react', async importOriginal => {
  const actual = await importOriginal<typeof import('embla-carousel-react')>();
  return {
    ...actual,
    default: (options: unknown, plugins: unknown) => {
      emblaOptions.last = options;
      const result = actual.default(options as never, plugins as never);
      emblaOptions.api = result[1];
      return result;
    },
  };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { index?: number }) => (opts?.index ? `${key}:${opts.index}` : key),
  }),
}));

// Embla observes slide visibility; jsdom has no IntersectionObserver.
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

describe('CalloutMediaGalleryCarousel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('uses the small file for a thumbnail and keeps the slide and download at their requested sizes', () => {
    const file = '/api/files/01940000-0000-7000-8000-000000000001';
    const external = 'https://images.example.org/second.png';
    render(
      <CalloutMediaGalleryCarousel
        items={[
          { id: 'one', uri: file, alternativeText: 'First image', download: { href: file, fileName: 'first.png' } },
          { id: 'two', uri: external, alternativeText: 'External image' },
        ]}
      />
    );
    expect(screen.getByAltText('First image')).toHaveAttribute('src', `${file}?size=screen`);
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToImage:1' }).querySelector('img')).toHaveAttribute(
      'src',
      `${file}?size=small`
    );
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToImage:2' }).querySelector('img')).toHaveAttribute(
      'src',
      external
    );
    expect(screen.getByRole('link', { name: 'mediaGallery.download' })).toHaveAttribute('href', file);
  });

  test('pauses a video once the carousel moves off its slide', async () => {
    const paused: string[] = [];
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      paused.push(this.getAttribute('aria-label') ?? '');
    });

    const { container } = render(
      <CalloutMediaGalleryCarousel
        items={[
          { id: 'v1', uri: 'https://alkem.io/v1.mp4', kind: 'video', alternativeText: 'first' },
          { id: 'v2', uri: 'https://alkem.io/v2.mp4', kind: 'video', alternativeText: 'second' },
        ]}
        onDownload={vi.fn()}
      />
    );
    expect(container.querySelectorAll('video')).toHaveLength(2);
    // Let Embla initialise and hand its api to the component.
    await act(async () => {});

    await userEvent.click(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' }));

    expect(paused).toContain('first');
    expect(paused).not.toContain('second');
  });

  const mixed = [
    { id: 'i1', uri: 'https://alkem.io/i1.png', alternativeText: 'picture' },
    { id: 'v1', uri: 'https://alkem.io/v1.mp4', kind: 'video' as const, alternativeText: 'clip' },
  ];

  test('arrow keys on a focused video seek it instead of changing the slide', async () => {
    render(<CalloutMediaGalleryCarousel items={mixed} initialIndex={1} onDownload={vi.fn()} />);
    await act(async () => {});
    const player = screen.getByLabelText('clip');
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' })).toHaveAttribute('aria-selected', 'true');

    player.focus();
    const event = fireEvent.keyDown(player, { key: 'ArrowRight' });
    await act(async () => {});

    expect(event).toBe(true); // not default-prevented: the native control keeps the key
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' })).toHaveAttribute('aria-selected', 'true');
  });

  test('arrow keys elsewhere in the gallery still change the slide', async () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    await act(async () => {});

    fireEvent.keyDown(screen.getByRole('tab', { name: 'mediaGallery.goToImage:1' }), { key: 'ArrowRight' });
    await act(async () => {});

    expect(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' })).toHaveAttribute('aria-selected', 'true');
  });

  test('a pointer drag that starts on a video is left to the video, not the carousel', () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    expect((emblaOptions.last as { watchDrag?: unknown }).watchDrag).toBe(shouldDragCarousel);

    const onVideo = new MouseEvent('mousedown');
    Object.defineProperty(onVideo, 'target', { value: screen.getByLabelText('clip') });
    const onImage = new MouseEvent('mousedown');
    Object.defineProperty(onImage, 'target', { value: screen.getByRole('img', { name: 'picture' }) });

    expect(shouldDragCarousel(undefined, onVideo)).toBe(false);
    expect(shouldDragCarousel(undefined, onImage)).toBe(true);
  });

  test('a drag on a zoomed image, or with a second finger down, is left to the image', () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    const image = screen.getByRole('img', { name: 'picture' });

    const pinch = new Event('touchstart') as TouchEvent;
    Object.defineProperty(pinch, 'target', { value: image });
    Object.defineProperty(pinch, 'touches', { value: [{}, {}] });
    expect(shouldDragCarousel(undefined, pinch)).toBe(false);

    const swipe = new Event('touchstart') as TouchEvent;
    Object.defineProperty(swipe, 'target', { value: image });
    Object.defineProperty(swipe, 'touches', { value: [{}] });
    expect(shouldDragCarousel(undefined, swipe)).toBe(true);

    image.parentElement?.setAttribute('data-zoomed', '');
    expect(shouldDragCarousel(undefined, swipe)).toBe(false);
  });

  test('zoom buttons zoom the image on show, and a video slide has none', async () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    await act(async () => {});
    const image = screen.getByRole('img', { name: 'picture' });
    const zoomOut = screen.getByRole('button', { name: 'mediaGallery.zoomOut' });
    expect(zoomOut).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'mediaGallery.zoomIn' }));
    expect(image.style.transform).toContain('scale(1.5)');
    expect(zoomOut).toBeEnabled();

    await userEvent.click(zoomOut);
    expect(image.style.transform).toContain('scale(1)');
    expect(zoomOut).toBeDisabled();

    await userEvent.click(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' }));
    expect(screen.queryByRole('button', { name: 'mediaGallery.zoomIn' })).not.toBeInTheDocument();
  });

  test('arrow keys move around a zoomed image instead of changing the slide', async () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    await act(async () => {});
    const zoomIn = screen.getByRole('button', { name: 'mediaGallery.zoomIn' });
    await userEvent.click(zoomIn);

    const event = fireEvent.keyDown(zoomIn, { key: 'ArrowRight' });
    await act(async () => {});
    expect(event).toBe(false); // default-prevented: the key was taken for the image
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToImage:1' })).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'mediaGallery.zoomOut' }));
    fireEvent.keyDown(zoomIn, { key: 'ArrowRight' });
    await act(async () => {});
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' })).toHaveAttribute('aria-selected', 'true');
  });

  test('arrow keys move around a zoomed image even with focus on the carousel’s own buttons', async () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    await act(async () => {});
    await userEvent.click(screen.getByRole('button', { name: 'mediaGallery.zoomIn' }));

    const next = screen.getByRole('button', { name: 'mediaGallery.next' });
    next.focus();
    fireEvent.keyDown(next, { key: 'ArrowRight' });
    await act(async () => {});

    expect(screen.getByRole('tab', { name: 'mediaGallery.goToImage:1' })).toHaveAttribute('aria-selected', 'true');
  });

  test('a re-layout of the same slide keeps its zoom controls in step with the image', async () => {
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={vi.fn()} />);
    await act(async () => {});
    await userEvent.click(screen.getByRole('button', { name: 'mediaGallery.zoomIn' }));

    await act(async () => emblaOptions.api?.reInit());

    expect(screen.getByRole('img', { name: 'picture' }).style.transform).toContain('scale(1.5)');
    expect(screen.getByRole('button', { name: 'mediaGallery.zoomOut' })).toBeEnabled();
  });

  test('video slides use video wording for their download and thumbnail labels', async () => {
    const onDownload = vi.fn();
    render(<CalloutMediaGalleryCarousel items={mixed} onDownload={onDownload} />);
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'mediaGallery.download' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'mediaGallery.goToImage:1' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'mediaGallery.goToVideo:2' }));
    await userEvent.click(screen.getByRole('button', { name: 'mediaGallery.downloadVideo' }));

    expect(onDownload).toHaveBeenCalledWith(mixed[1]);
  });
});
