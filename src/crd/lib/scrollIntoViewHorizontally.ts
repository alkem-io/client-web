/**
 * Bring `element` into view inside its nearest horizontally scrollable
 * ancestor (e.g. a tab strip), without scrolling the page.
 *
 * `element.scrollIntoView()` scrolls every scrollable ancestor, including the
 * window. Tab strips call it on mount to reveal the active tab, so when the
 * strip starts below the fold the whole page jumps down to it.
 */
export function scrollIntoViewHorizontally(
  element: HTMLElement | null | undefined,
  { align = 'center', behavior = 'smooth' }: { align?: 'center' | 'nearest'; behavior?: ScrollBehavior } = {}
): void {
  if (!element) return;

  let container = element.parentElement;
  while (container) {
    const { overflowX } = getComputedStyle(container);
    if ((overflowX === 'auto' || overflowX === 'scroll') && container.scrollWidth > container.clientWidth) break;
    container = container.parentElement;
  }
  if (!container) return;

  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const offsetLeft = elementRect.left - containerRect.left + container.scrollLeft;

  let left: number;
  if (align === 'center') {
    left = offsetLeft - (container.clientWidth - elementRect.width) / 2;
  } else if (elementRect.left < containerRect.left) {
    left = offsetLeft;
  } else if (elementRect.right > containerRect.right) {
    left = offsetLeft + elementRect.width - container.clientWidth;
  } else {
    return;
  }

  container.scrollTo({ left: Math.max(0, left), behavior });
}
