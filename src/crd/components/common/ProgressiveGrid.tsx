import { type ReactElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

type ProgressiveGridProps = {
  children: readonly ReactElement[];
  className: string;
  label: string;
  onEndVisible?: () => void;
};

function columnCount(grid: HTMLUListElement | null) {
  // Resolved grid tracks include each auto-fill column, using the same CSS as the rendered cards.
  return grid ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length) : 1;
}

/** Mount whole rows at the fold and keep the rows already visited available to scroll and keyboard focus. */
export function ProgressiveGrid({ children, className, label, onEndVisible }: ProgressiveGridProps) {
  const grid = useRef<HTMLUListElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const itemCount = children.length;
  const hasItems = itemCount > 0;
  const hasHidden = shown < itemCount;

  useLayoutEffect(() => {
    if (hasItems) setShown(previous => Math.max(previous, columnCount(grid.current)));
  }, [hasItems]);

  useEffect(() => {
    if ((!hasHidden && !onEndVisible) || !end.current || (hasItems && shown === 0)) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (hasHidden) {
        const columns = columnCount(grid.current);
        setShown(previous => Math.min(itemCount, previous + columns));
      } else {
        onEndVisible?.();
      }
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [hasHidden, hasItems, itemCount, onEndVisible, shown]);

  return (
    <>
      {hasItems && (
        // biome-ignore lint/a11y/noRedundantRoles: CSS resets list styles
        // biome-ignore lint/a11y/useSemanticElements: restore list semantics after the CSS reset
        <ul ref={grid} role="list" className={className} aria-label={label}>
          {children.slice(0, shown).map(child => (
            <li key={child.key}>{child}</li>
          ))}
        </ul>
      )}
      {(hasHidden || onEndVisible) && <div ref={end} className="h-px" aria-hidden="true" />}
    </>
  );
}
