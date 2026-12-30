import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { clampZoom, MAX_ZOOM, ZoomableImage, type ZoomableImageHandle } from './ZoomableImage';

const IMAGE = { width: 300, height: 200 };
const FRAME = { width: 300, height: 200 };

describe('clampZoom', () => {
  test('keeps the scale between 1 and the maximum', () => {
    expect(clampZoom({ scale: 0.4, x: 0, y: 0 }, IMAGE, FRAME).scale).toBe(1);
    expect(clampZoom({ scale: 9, x: 0, y: 0 }, IMAGE, FRAME).scale).toBe(MAX_ZOOM);
  });

  test('an unzoomed image cannot be moved', () => {
    expect(clampZoom({ scale: 1, x: 80, y: -80 }, IMAGE, FRAME)).toEqual({ scale: 1, x: 0, y: 0 });
  });

  test('a zoomed image moves only as far as it overflows its frame', () => {
    // At 2x a 300x200 image overflows a 300x200 frame by 150 and 100 on each side.
    expect(clampZoom({ scale: 2, x: 999, y: -999 }, IMAGE, FRAME)).toEqual({ scale: 2, x: 150, y: -100 });
    expect(clampZoom({ scale: 2, x: 40, y: -30 }, IMAGE, FRAME)).toEqual({ scale: 2, x: 40, y: -30 });
  });

  test('an image smaller than its frame stays centred on the axis where it still fits', () => {
    const zoom = clampZoom({ scale: 2, x: 500, y: 500 }, { width: 100, height: 200 }, { width: 300, height: 200 });
    expect(zoom).toEqual({ scale: 2, x: 0, y: 100 });
  });
});

describe('ZoomableImage', () => {
  test('loads the original only beyond the preview resolution, retaining the transform after it decodes', () => {
    const handle = createRef<ZoomableImageHandle>();
    const { container } = render(
      <ZoomableImage ref={handle} src="/screen.png" original="/original.png" alt="picture" active={true} />
    );
    const preview = screen.getByRole('img', { name: 'picture' });
    Object.defineProperties(preview, {
      offsetWidth: { value: 300 },
      naturalWidth: { value: 450 },
      naturalHeight: { value: 300 },
    });
    preview.style.width = '300px';
    preview.style.height = '200px';
    fireEvent.load(preview);
    act(() => handle.current?.zoomIn());
    expect(container.querySelector('img[src="/original.png"]')).toBeNull();

    act(() => handle.current?.zoomIn());
    act(() => handle.current?.pan(1, 0));
    const transform = preview.style.transform;
    const original = container.querySelector('img[src="/original.png"]') as HTMLImageElement;
    expect(original).toBeInTheDocument();
    // The browser offers its image menu (copy, save) only when the pointer can hit the image itself.
    // jsdom has no layout or stylesheet to hit-test with, so the class is what can be checked here.
    expect(preview).not.toHaveClass('pointer-events-none');
    expect(original).not.toHaveClass('pointer-events-none');
    expect(screen.getByRole('img', { name: 'picture' })).toBe(preview);
    fireEvent.load(original);
    expect(screen.getByRole('img', { name: 'picture' })).toBe(original);
    expect(original.style.transform).toBe(transform);
    act(() => handle.current?.zoomOut());
    expect(screen.getByRole('img', { name: 'picture' })).toBe(original);
  });

  test('checks fullscreen and device pixels and keeps the preview if the original fails to decode', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    try {
      const { container } = render(
        <ZoomableImage src="/screen.png" original="/original.heic" alt="picture" active={true} />
      );
      const preview = screen.getByRole('img', { name: 'picture' });
      Object.defineProperties(preview, {
        offsetWidth: { value: 250 },
        naturalWidth: { value: 500 },
        naturalHeight: { value: 500 },
      });
      preview.style.width = '250px';
      preview.style.height = '250px';
      fireEvent.load(preview);
      expect(container.querySelector('img[src="/original.heic"]')).toBeNull();
      preview.style.height = '251px';
      fireEvent(document, new Event('fullscreenchange'));
      const original = container.querySelector('img[src="/original.heic"]') as HTMLImageElement;
      expect(original).toBeInTheDocument();
      fireEvent.error(original);
      fireEvent(window, new Event('resize'));
      expect(screen.getByRole('img', { name: 'picture' })).toBe(preview);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // jsdom (ours, newer than upstream's) serializes translate(Xpx, 0px) as translate(Xpx); compare the value, not the form.
  const transformOf = (element: HTMLElement) =>
    element.style.transform.replace(/translate\(([^,)]+)\)/, 'translate($1, 0px)');

  const setup = (active = true) => {
    const view = render(<ZoomableImage src="https://alkem.io/i.png" alt="picture" active={active} />);
    const image = screen.getByRole('img', { name: 'picture' });
    const frame = image.parentElement?.parentElement as HTMLElement;
    // jsdom lays nothing out, so give the image and its frame a size.
    Object.defineProperty(image, 'offsetWidth', { configurable: true, value: 300 });
    Object.defineProperty(image, 'offsetHeight', { configurable: true, value: 200 });
    Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 300 });
    Object.defineProperty(frame, 'clientHeight', { configurable: true, value: 200 });
    return { ...view, image, frame };
  };

  // jsdom has no PointerEvent, so a pointer event is a mouse event carrying a pointer id.
  const fire = (
    target: HTMLElement,
    type: 'pointerdown' | 'pointermove' | 'pointerup',
    pointerId: number,
    clientX: number,
    clientY: number,
    timeStamp = 0
  ) => {
    const event = new MouseEvent(type, { bubbles: true, clientX, clientY, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    Object.defineProperty(event, 'pointerType', { value: 'touch' });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    act(() => {
      target.dispatchEvent(event);
    });
  };

  const tap = (target: HTMLElement, timeStamp: number) => {
    fire(target, 'pointerdown', 1, 150, 100, timeStamp);
    fire(target, 'pointerup', 1, 150, 100, timeStamp);
  };

  test('starts unzoomed, leaving a swipe to its host', () => {
    const { image, frame } = setup();
    expect(frame).not.toHaveAttribute('data-zoomed');
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(1)');
  });

  test('a double tap zooms in, and another zooms back out', () => {
    const { image, frame } = setup();

    tap(frame, 1000);
    expect(frame).not.toHaveAttribute('data-zoomed');
    tap(frame, 1200);
    expect(frame).toHaveAttribute('data-zoomed');
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(2.5)');

    tap(frame, 3000);
    tap(frame, 3200);
    expect(frame).not.toHaveAttribute('data-zoomed');
  });

  test('gestures that begin on the image itself still zoom and move it', () => {
    const { image, frame } = setup();

    tap(image, 1000);
    tap(image, 1200);
    expect(frame).toHaveAttribute('data-zoomed');

    fire(image, 'pointerdown', 1, 150, 100);
    fire(image, 'pointermove', 1, 190, 80);
    expect(transformOf(image)).toBe('translate(40px, -20px) scale(2.5)');
  });

  test('two slow taps do not zoom', () => {
    const { frame } = setup();
    tap(frame, 1000);
    tap(frame, 2000);
    expect(frame).not.toHaveAttribute('data-zoomed');
  });

  test('spreading two fingers zooms in by how far they spread', () => {
    const { image, frame } = setup();

    fire(frame, 'pointerdown', 1, 100, 100);
    fire(frame, 'pointerdown', 2, 200, 100);
    fire(frame, 'pointermove', 2, 300, 100);

    // 100px apart to 200px apart, around a centre that moved 50px right.
    expect(transformOf(image)).toBe('translate(50px, 0px) scale(2)');
    expect(frame).toHaveAttribute('data-zoomed');
  });

  test('one finger moves a zoomed image, within its overflow', () => {
    const { image, frame } = setup();
    tap(frame, 1000);
    tap(frame, 1200);

    fire(frame, 'pointerdown', 1, 150, 100);
    fire(frame, 'pointermove', 1, 190, 80);
    expect(transformOf(image)).toBe('translate(40px, -20px) scale(2.5)');

    fire(frame, 'pointermove', 1, 2000, 100);
    // 2.5x of 300 overflows a 300 frame by 225 on each side.
    expect(transformOf(image)).toBe('translate(225px, 0px) scale(2.5)');
  });

  test('one finger does not move an unzoomed image', () => {
    const { image, frame } = setup();
    fire(frame, 'pointerdown', 1, 150, 100);
    fire(frame, 'pointermove', 1, 250, 100);
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(1)');
  });

  test('drops the zoom when it stops being the image on show', () => {
    const { frame, rerender } = setup();
    tap(frame, 1000);
    tap(frame, 1200);
    expect(frame).toHaveAttribute('data-zoomed');

    rerender(<ZoomableImage src="https://alkem.io/i.png" alt="picture" active={false} />);
    expect(frame).not.toHaveAttribute('data-zoomed');
  });
  test('a pointer still down when the slide changes no longer zooms or moves the image', () => {
    const { image, frame, rerender } = setup();
    tap(frame, 1000);
    tap(frame, 1200);
    fire(frame, 'pointerdown', 1, 150, 100);

    rerender(<ZoomableImage src="https://alkem.io/i.png" alt="picture" active={false} />);
    fire(frame, 'pointermove', 1, 190, 80);
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(1)');

    // Nor does a new touch, until the image is on show again.
    fire(frame, 'pointerdown', 2, 100, 100);
    fire(frame, 'pointerdown', 3, 200, 100);
    fire(frame, 'pointermove', 3, 300, 100);
    expect(frame).not.toHaveAttribute('data-zoomed');
  });

  test('a host can zoom in and out in steps, move a zoomed image, and is told the scale', () => {
    const handle = createRef<ZoomableImageHandle>();
    const scales: number[] = [];
    render(
      <ZoomableImage
        src="https://alkem.io/i.png"
        alt="picture"
        active={true}
        ref={handle}
        onScaleChange={scale => scales.push(scale)}
      />
    );
    const image = screen.getByRole('img', { name: 'picture' });
    const frame = image.parentElement?.parentElement as HTMLElement;
    Object.defineProperty(image, 'offsetWidth', { configurable: true, value: 300 });
    Object.defineProperty(image, 'offsetHeight', { configurable: true, value: 200 });
    Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 300 });
    Object.defineProperty(frame, 'clientHeight', { configurable: true, value: 200 });

    act(() => handle.current?.zoomIn());
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(1.5)');

    act(() => handle.current?.pan(1, -1));
    expect(transformOf(image)).toBe('translate(48px, -48px) scale(1.5)');
    act(() => handle.current?.pan(1, 0));
    // 1.5x of 300 overflows a 300 frame by 75 on each side.
    expect(transformOf(image)).toBe('translate(75px, -48px) scale(1.5)');

    act(() => handle.current?.zoomOut());
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(1)');
    act(() => handle.current?.zoomOut());
    expect(transformOf(image)).toBe('translate(0px, 0px) scale(1)');

    for (let step = 0; step < 6; step++) act(() => handle.current?.zoomIn());
    expect(transformOf(image)).toBe(`translate(0px, 0px) scale(${MAX_ZOOM})`);
    expect(scales).toEqual([1, 1.5, 1, 1.5, 2.25, 3.375, MAX_ZOOM]);
  });
  test('fits a zoomed image again when it and its frame change size', () => {
    const resized: (() => void)[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized.push(callback);
        }
        observe() {}
        disconnect() {}
      }
    );
    const { image, frame } = setup();
    tap(frame, 1000);
    tap(frame, 1200);
    fire(frame, 'pointerdown', 1, 150, 100);
    fire(frame, 'pointermove', 1, 2000, 100);
    expect(transformOf(image)).toBe('translate(225px, 0px) scale(2.5)');

    // Half the size: 2.5x of 150 overflows a 150 frame by 112.5 on each side.
    Object.defineProperty(image, 'offsetWidth', { configurable: true, value: 150 });
    Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 150 });
    act(() => {
      for (const notify of resized) notify();
    });

    expect(transformOf(image)).toBe('translate(112.5px, 0px) scale(2.5)');
    vi.unstubAllGlobals();
  });
});
