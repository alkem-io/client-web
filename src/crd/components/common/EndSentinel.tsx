import { useEffect, useRef } from 'react';

/** The /spaces infinite scroll: when this end marker scrolls into view, the next page loads. Pass onVisible only while
 *  more pages exist and none is loading. */
export function EndSentinel({ onVisible }: { onVisible?: () => void }) {
  const marker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!onVisible || !marker.current) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      onVisible();
    });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [onVisible]);
  return onVisible ? <div ref={marker} className="h-px" aria-hidden="true" /> : null;
}
