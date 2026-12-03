import { act } from '@testing-library/react';

/** The end markers jsdom's IntersectionObserver stand-in (setupTests.ts) observes, with their callbacks. */
export const observedSentinels = new Map<Element, IntersectionObserverCallback>();

/** Scroll every observed end marker inside scope into view, as a user reaching the end of the list. */
export const revealSentinels = (scope: Element = document.body) =>
  act(() => {
    for (const [target, callback] of [...observedSentinels]) {
      if (scope.contains(target)) {
        callback(
          [{ isIntersecting: true, target } as unknown as IntersectionObserverEntry],
          {} as IntersectionObserver
        );
      }
    }
  });

/** Whether a list inside scope still offers its next page on scroll. */
export const hasSentinel = (scope: Element = document.body) =>
  [...observedSentinels.keys()].some(target => scope.contains(target));
