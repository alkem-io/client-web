import { fireEvent, render, screen } from '@testing-library/react';
import { Search } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { revealSentinels } from '@/test/sentinels';
import { SearchResultSection } from './SearchResultSection';

const renderSection = (hasMore: boolean) => {
  const onLoadMore = vi.fn();
  render(
    <SearchResultSection id="posts" icon={Search} label="Posts" count={92} hasMore={hasMore} onLoadMore={onLoadMore}>
      <li>post</li>
    </SearchResultSection>
  );
  return onLoadMore;
};

const loadMoreButton = () => screen.queryByRole('button', { name: /load ?more/i });

describe('SearchResultSection paging', () => {
  // The sections are stacked in one scrolling pane, so the end of a long section is in view whenever a later, short
  // section is scrolled to. Loading on visibility would grow the long section and push the later ones away again.
  it('does not load the next page when the end of the section scrolls into view', async () => {
    const onLoadMore = renderSection(true);

    await revealSentinels();

    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('loads the next page only when the Load more button is activated', () => {
    const onLoadMore = renderSection(true);

    fireEvent.click(loadMoreButton() as HTMLElement);

    expect(onLoadMore).toHaveBeenCalledOnce();
  });

  it('offers no Load more button when there are no more pages', () => {
    renderSection(false);

    expect(loadMoreButton()).not.toBeInTheDocument();
  });
});
