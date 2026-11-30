import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { ActivityFeed } from './ActivityFeed';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const emptyFeed: ComponentProps<typeof ActivityFeed> = {
  variant: 'spaces',
  title: 'Activity',
  items: [],
  spaceFilter: 'all',
  spaceFilterOptions: [],
  onSpaceFilterChange: vi.fn(),
};

afterEach(() => vi.unstubAllGlobals());

test('keeps the all-items dialog reachable when the first page was entirely masked', () => {
  const showMore = vi.fn();
  render(<ActivityFeed {...emptyFeed} maxItems={7} hasMore={true} onShowMore={showMore} />);

  fireEvent.click(screen.getByRole('button', { name: 'activity.showMore' }));
  expect(showMore).toHaveBeenCalledOnce();
  expect(screen.queryByText('activity.noActivity')).toBeNull();
});

test('continues through a dialog page with no visible entries when its cursor has more', () => {
  const observe = vi.fn();
  let intersect: IntersectionObserverCallback | undefined;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = callback;
      }
      observe = observe;
      disconnect = vi.fn();
    }
  );
  const loadMore = vi.fn();
  const props = { ...emptyFeed, onLoadMore: loadMore };
  const { rerender } = render(<ActivityFeed {...props} hasMore={true} />);
  expect(observe).toHaveBeenCalledOnce();

  act(() => intersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
  expect(loadMore).toHaveBeenCalledOnce();

  rerender(<ActivityFeed {...props} hasMore={false} />);
  expect(screen.getByText('activity.noActivity')).toBeVisible();
});
