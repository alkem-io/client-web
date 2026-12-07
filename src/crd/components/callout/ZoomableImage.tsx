import { type Ref, useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { cn } from '@/crd/lib/utils';

export const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
const ZOOM_STEP = 1.5;
const PAN_STEP_PX = 48;
const DOUBLE_TAP_MS = 300;
const TAP_SLOP_PX = 10;

type Point = { x: number; y: number };
type Zoom = { scale: number; x: number; y: number };

const UNZOOMED: Zoom = { scale: 1, x: 0, y: 0 };

/**
 * Keeps the zoom within 1–MAX_ZOOM and the image over its frame: it can be panned only as
 * far as it overflows, so an edge never comes further in than the frame's own edge.
 */
export const clampZoom = (zoom: Zoom, image: { width: number; height: number }, frame: typeof image): Zoom => {
  const scale = Math.min(Math.max(zoom.scale, 1), MAX_ZOOM);
  const maxX = Math.max(0, (image.width * scale - frame.width) / 2);
  const maxY = Math.max(0, (image.height * scale - frame.height) / 2);
  return {
    scale,
    // `+ 0` turns a negative zero into zero.
    x: Math.min(Math.max(zoom.x, -maxX), maxX) + 0,
    y: Math.min(Math.max(zoom.y, -maxY), maxY) + 0,
  };
};

/** What a host's own controls (buttons, keys) can ask of the image. */
export type ZoomableImageHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  /** Moves a zoomed image by whole steps: -1, 0 or 1 on each axis. */
  pan: (stepsX: number, stepsY: number) => void;
};

export type ImageOriginal = string | ((signal: AbortSignal) => Promise<Blob>);

type ZoomableImageProps = {
  src: string;
  original?: ImageOriginal;
  alt: string;
  /** Zoom is dropped when the image stops being the one on show. */
  active: boolean;
  ref?: Ref<ZoomableImageHandle>;
  /** Told the scale whenever it changes, so a host can show what its controls can still do. */
  onScaleChange?: (scale: number) => void;
  className?: string;
};

/**
 * An image that zooms in place: pinch with two fingers, double-tap or double-click to zoom in
 * and back out, drag to move around while zoomed. While zoomed the frame carries `data-zoomed`,
 * which a host that has its own drag gesture (a carousel) can read to stand down.
 */
export function ZoomableImage({ src, original, alt, active, ref, onScaleChange, className }: ZoomableImageProps) {
  const [zoom, setZoom] = useState<Zoom>(UNZOOMED);
  const [gesturing, setGesturing] = useState(false);
  const [wantsOriginal, setWantsOriginal] = useState(false);
  const [originalBlobUrl, setOriginalBlobUrl] = useState<string>();
  const [originalReady, setOriginalReady] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Point>());
  // What the current gesture started from, so every move is applied to that, not accumulated.
  const start = useRef<{ zoom: Zoom; centre: Point; distance: number } | null>(null);
  const lastTap = useRef<{ time: number; at: Point } | null>(null);
  const moved = useRef(false);

  // A pointer still down when the slide changes is captured, so its moves keep arriving here:
  // drop the gesture with the zoom, and take no pointer input until the image is on show again.
  useEffect(() => {
    if (active) return;
    pointers.current.clear();
    start.current = null;
    lastTap.current = null;
    setGesturing(false);
    setZoom(UNZOOMED);
  }, [active]);

  useEffect(() => {
    onScaleChange?.(zoom.scale);
  }, [zoom.scale, onScaleChange]);

  const clamp = (next: Zoom): Zoom => {
    const image = imageRef.current;
    const frame = frameRef.current;
    if (!image || !frame) return UNZOOMED;
    return clampZoom(
      next,
      { width: image.offsetWidth, height: image.offsetHeight },
      { width: frame.clientWidth, height: frame.clientHeight }
    );
  };

  const checkResolution = (image: HTMLImageElement) => {
    if (!active || !original || wantsOriginal || !image.naturalWidth || !image.offsetWidth) return;
    const { width, height } = getComputedStyle(image);
    const density = zoom.scale * window.devicePixelRatio;
    if (parseFloat(width) * density > image.naturalWidth || parseFloat(height) * density > image.naturalHeight) {
      setWantsOriginal(true);
    }
  };
  const measureResolution = useEffectEvent(() => {
    if (imageRef.current) checkResolution(imageRef.current);
  });
  useEffect(() => {
    measureResolution();
  }, [zoom.scale, active, original]);

  const loadOriginal = useEffectEvent((signal: AbortSignal) =>
    typeof original === 'function' ? original(signal) : undefined
  );
  useEffect(() => {
    if (!wantsOriginal) return;
    const controller = new AbortController();
    let url: string | undefined;
    void loadOriginal(controller.signal)
      ?.then(blob => {
        // Only a raster image can get an object URL on this origin.
        if (controller.signal.aborted || !/^image\/(jpeg|png|gif|webp|avif|bmp|heic|heif|tiff)$/i.test(blob.type))
          return;
        url = URL.createObjectURL(blob);
        setOriginalBlobUrl(url);
      })
      .catch(() => undefined); // Keep the decoded preview when the original cannot be read.
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [wantsOriginal]);

  // A resize or a turn of the phone changes how far the image overflows its frame, so what was
  // a valid position can leave a blank strip at an edge: fit it again.
  useEffect(() => {
    const image = imageRef.current;
    const frame = frameRef.current;
    if (!image || !frame) return;
    const observer = new ResizeObserver(() => {
      measureResolution();
      setZoom(current => {
        const fitted = clampZoom(
          current,
          { width: image.offsetWidth, height: image.offsetHeight },
          { width: frame.clientWidth, height: frame.clientHeight }
        );
        return fitted.x === current.x && fitted.y === current.y ? current : fitted;
      });
    });
    observer.observe(image);
    observer.observe(frame);
    const remeasure = () => measureResolution();
    window.addEventListener('resize', remeasure);
    document.addEventListener('fullscreenchange', remeasure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', remeasure);
      document.removeEventListener('fullscreenchange', remeasure);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    zoomIn: () => setZoom(current => clamp({ ...current, scale: current.scale * ZOOM_STEP })),
    zoomOut: () => setZoom(current => clamp({ ...current, scale: current.scale / ZOOM_STEP })),
    pan: (stepsX, stepsY) =>
      setZoom(current =>
        clamp({ ...current, x: current.x + stepsX * PAN_STEP_PX, y: current.y + stepsY * PAN_STEP_PX })
      ),
  }));

  const beginGesture = () => {
    const points = [...pointers.current.values()];
    if (points.length === 0) {
      start.current = null;
      return;
    }
    const [first, second = first] = points;
    start.current = {
      zoom,
      centre: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!active || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved.current = pointers.current.size > 1;
    beginGesture();
    // A single pointer on an unzoomed image is the host's: a swipe to the next slide, a scroll.
    if (pointers.current.size > 1 || zoom.scale > 1) {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setGesturing(true);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const from = start.current;
    if (!from || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    const [first, second = first] = points;
    const centre = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
    const travelled = Math.hypot(centre.x - from.centre.x, centre.y - from.centre.y);
    if (travelled > TAP_SLOP_PX) moved.current = true;
    if (points.length === 1 && from.zoom.scale === 1) return;

    const distance = Math.hypot(first.x - second.x, first.y - second.y);
    const scale =
      points.length > 1 && from.distance > 0 ? from.zoom.scale * (distance / from.distance) : from.zoom.scale;
    setZoom(
      clamp({
        scale,
        x: from.zoom.x + centre.x - from.centre.x,
        y: from.zoom.y + centre.y - from.centre.y,
      })
    );
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    beginGesture();
    if (pointers.current.size > 0) return;
    setGesturing(false);
    if (event.type !== 'pointerup' || moved.current) {
      lastTap.current = null;
      return;
    }
    const at = { x: event.clientX, y: event.clientY };
    const previous = lastTap.current;
    const isDoubleTap =
      previous !== null &&
      event.timeStamp - previous.time < DOUBLE_TAP_MS &&
      Math.hypot(at.x - previous.at.x, at.y - previous.at.y) < TAP_SLOP_PX * 3;
    if (!isDoubleTap) {
      lastTap.current = { time: event.timeStamp, at };
      return;
    }
    lastTap.current = null;
    setZoom(current => (current.scale > 1 ? UNZOOMED : clamp({ scale: DOUBLE_TAP_ZOOM, x: 0, y: 0 })));
  };

  const zoomed = zoom.scale > 1;
  const fullSource = wantsOriginal ? (typeof original === 'string' ? original : originalBlobUrl) : undefined;
  const transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`;
  const imageClassName = cn(
    'pointer-events-none',
    !gesturing && 'transition-transform duration-150 motion-reduce:transition-none',
    className
  );

  return (
    <div
      ref={frameRef}
      data-zoomed={zoomed ? '' : undefined}
      className={cn(
        'flex w-full items-center justify-center overflow-hidden',
        // Unzoomed, the browser keeps vertical scrolling and the host keeps its swipe.
        zoomed ? 'touch-none cursor-grab' : 'touch-pan-y'
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <div className="relative min-w-0 max-w-full">
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          aria-hidden={originalReady || undefined}
          draggable={false}
          onLoad={event => checkResolution(event.currentTarget)}
          style={{ transform, visibility: originalReady ? 'hidden' : undefined }}
          className={imageClassName}
        />
        {fullSource && (
          <img
            src={fullSource}
            alt={alt}
            aria-hidden={!originalReady || undefined}
            draggable={false}
            onLoad={() => setOriginalReady(true)}
            onError={() => setOriginalReady(false)}
            style={{ transform, visibility: originalReady ? undefined : 'hidden' }}
            className={cn(imageClassName, 'absolute inset-0 size-full object-contain')}
          />
        )}
      </div>
    </div>
  );
}
