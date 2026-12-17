import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Globe } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAppBack } from '@/core/appMode/appBack';
import { hasSentinel, revealSentinels } from '@/test/sentinels';
import type { SearchCategoryId } from './SearchCategorySidebar';
import { SearchOverlay, type SearchOverlayCategory, type SearchOverlayProps } from './SearchOverlay';
import type { SearchScopeData } from './SearchTagInput';

const screenSize = { isSmallScreen: false, isMediumScreen: false, isLargeScreen: true };
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useScreenSize: () => screenSize }));
// The key, with its values when it takes any: 'search.a11y.categoryResults(Users)'.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) => (values ? `${key}(${Object.values(values).join(',')})` : key),
  }),
}));

const renderOverlay = (onClose = vi.fn(), scope?: SearchScopeData) => {
  render(
    <SearchOverlay
      isOpen={true}
      onClose={onClose}
      state="empty"
      tags={[]}
      inputValue=""
      onInputChange={() => {}}
      onTagAdd={() => {}}
      onTagRemove={() => {}}
      maxTags={5}
      scope={scope}
      onScopeChange={() => {}}
      categories={[]}
      allSidebarCategories={[]}
      disclaimer=""
      noResultsTerms=""
    />
  );
  return onClose;
};

const escapeOnBody = () => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  act(() => {
    document.body.dispatchEvent(event);
  });
  return event;
};

/** Stands in for a Radix layer above the overlay: it handles the Escape first (document capture). */
const layerAboveClaimsEscape = () => {
  const claim = (e: KeyboardEvent) => e.preventDefault();
  document.addEventListener('keydown', claim, true);
  return () => document.removeEventListener('keydown', claim, true);
};

describe('SearchOverlay Escape', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('closes on Escape and claims it', () => {
    const onClose = renderOverlay();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const event = escapeOnBody();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('stays open on an Escape a higher layer already handled', () => {
    const onClose = renderOverlay();
    const release = layerAboveClaimsEscape();
    try {
      escapeOnBody();
    } finally {
      release();
    }
    expect(onClose).not.toHaveBeenCalled();
  });

  it('is closed by the app Back button, which reports it consumed the press', () => {
    const onClose = renderOverlay();
    let consumed = false;
    act(() => {
      consumed = handleAppBack();
    });
    expect(consumed).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('SearchOverlay — full screen on a small screen', () => {
  afterEach(() => {
    screenSize.isSmallScreen = false;
  });

  const icon = (name: string) => screen.getByRole('dialog').querySelector(`.lucide-${name}`);

  it('drops the card edges and closes from a back arrow in place of the close button', () => {
    screenSize.isSmallScreen = true;
    const onClose = renderOverlay();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('rounded-none');
    expect(dialog).not.toHaveClass('border', 'rounded-xl');
    expect(icon('x')).toBeNull();

    fireEvent.click(icon('chevron-left')?.closest('button') as HTMLButtonElement);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps the input usable by wrapping the scope chip to its own line', () => {
    screenSize.isSmallScreen = true;
    renderOverlay(vi.fn(), { currentSpaceName: 'Space A', activeScope: 'Space A' });

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('min-w-40');
    const row = input.parentElement as HTMLElement;
    expect(row).toHaveClass('flex-wrap');
    expect(row.querySelector('button[aria-haspopup="menu"]')).toHaveClass('max-w-full');
  });

  it('stays a card with its close button above a small screen', () => {
    renderOverlay();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('border', 'rounded-xl');
    expect(icon('x')).not.toBeNull();
    expect(icon('chevron-left')).toBeNull();
    expect(screen.getByRole('textbox').parentElement).not.toHaveClass('flex-wrap');
  });
});

describe('SearchOverlay — a refused search', () => {
  it('shows the refusal in place of the results, and announces it', () => {
    render(
      <SearchOverlay
        isOpen={true}
        onClose={() => {}}
        state="unavailable"
        tags={['wb']}
        inputValue=""
        onInputChange={() => {}}
        onTagAdd={() => {}}
        onTagRemove={() => {}}
        maxTags={5}
        categories={[]}
        allSidebarCategories={[]}
        disclaimer=""
        noResultsTerms="wb"
        unavailableMessage="Search is not available yet."
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Search is not available yet.');
    expect(screen.queryByLabelText('search.loading')).not.toBeInTheDocument();
  });

  it('shows a search term as it was typed, not in the capitals of a control label (AOB-05)', () => {
    render(
      <SearchOverlay
        isOpen={true}
        onClose={() => {}}
        state="unavailable"
        tags={['ggg']}
        inputValue=""
        onInputChange={() => {}}
        onTagAdd={() => {}}
        onTagRemove={() => {}}
        maxTags={5}
        categories={[]}
        allSidebarCategories={[]}
        disclaimer=""
        noResultsTerms="ggg"
        unavailableMessage="Search is not available yet."
      />
    );
    // typography.css capitalises every `.text-control` element; a stylesheet is not applied in this test.
    expect(screen.getByText('ggg', { selector: 'li' })).not.toHaveClass('text-control');
  });
});

const labels: Record<SearchCategoryId, string> = {
  spaces: 'Spaces',
  posts: 'Posts',
  responses: 'Responses',
  users: 'Users',
  organizations: 'Organizations',
};
const counts: Record<SearchCategoryId, number> = { spaces: 3, posts: 20, responses: 1, users: 4, organizations: 14 };
const category = (id: SearchCategoryId, overrides: Partial<SearchOverlayCategory> = {}): SearchOverlayCategory => ({
  id,
  label: labels[id],
  icon: Globe,
  count: counts[id],
  activeFilter: 'all',
  onFilterChange: () => {},
  hasMore: false,
  autoLoad: true,
  onLoadMore: () => {},
  children: <li>{`${labels[id]} card`}</li>,
  ...overrides,
});
const fiveCategories = (overrides: Partial<Record<SearchCategoryId, Partial<SearchOverlayCategory>>> = {}) =>
  (Object.keys(labels) as SearchCategoryId[]).map(id => category(id, overrides[id]));
const sidebarOf = (categories: SearchOverlayCategory[]) =>
  categories.map(({ id, label, icon, count }) => ({ id, label, icon, count }));

const resultsProps = (overrides: Partial<SearchOverlayProps> = {}): SearchOverlayProps => {
  const categories = overrides.categories ?? fiveCategories();
  return {
    isOpen: true,
    onClose: () => {},
    state: 'results',
    tags: ['plan'],
    inputValue: '',
    onInputChange: () => {},
    onTagAdd: () => {},
    onTagRemove: () => {},
    maxTags: 5,
    scope: { currentSpaceName: 'Space A', activeScope: 'Space A' },
    onScopeChange: () => {},
    categories,
    allSidebarCategories: sidebarOf(categories),
    disclaimer: '',
    noResultsTerms: '',
    ...overrides,
  };
};

const navigations = () => screen.getAllByRole('navigation', { name: 'search.a11y.resultCategories' });
const desktopEntries = () => within(navigations()[0]).getAllByRole('button');
const pills = () => within(navigations()[1]).getAllByRole('button');
const named = (buttons: HTMLElement[], label: string) =>
  buttons.find(button => button.textContent?.startsWith(label)) as HTMLElement;
const entry = (label: string) => named(desktopEntries(), label);
const ALL = 'search.filters.all';
const resultsPane = () => screen.getByRole('region', { name: 'search.a11y.searchResults' });
const region = (label: string) => screen.queryByRole('region', { name: `search.a11y.categoryResults(${label})` });
const shownSections = () =>
  within(resultsPane())
    .queryAllByRole('region')
    .map(found => found.getAttribute('aria-label'));
const allSections = Object.values(labels).map(label => `search.a11y.categoryResults(${label})`);
const setScrollTop = (pane: HTMLElement, value: number) =>
  Object.defineProperty(pane, 'scrollTop', { value, writable: true, configurable: true });

describe('SearchOverlay — category filters', () => {
  it('starts on All, first in the sidebar, with the sum of the category counts', () => {
    render(<SearchOverlay {...resultsProps()} />);

    const [first] = desktopEntries();
    expect(first).toHaveTextContent(`${ALL}42`);
    expect(first).toHaveAttribute('aria-pressed', 'true');
    expect(first).toHaveAttribute('aria-current', 'true');
    expect(first).toHaveClass('font-semibold');
    expect(first).toBeEnabled();
    expect(screen.getByText('search.a11y.resultsFound(42)')).toBeInTheDocument();
    expect(shownSections()).toEqual(allSections);
  });

  it('a category shows only its section, and All shows them all again', () => {
    render(<SearchOverlay {...resultsProps()} />);
    const pane = resultsPane();

    setScrollTop(pane, 300);
    fireEvent.click(entry('Users'));
    expect(shownSections()).toEqual(['search.a11y.categoryResults(Users)']);
    expect(entry('Users')).toHaveAttribute('aria-pressed', 'true');
    expect(entry('Users')).toHaveAttribute('aria-current', 'true');
    expect(entry(ALL)).toHaveAttribute('aria-pressed', 'false');
    expect(pane.scrollTop).toBe(0);

    setScrollTop(pane, 300);
    fireEvent.click(entry(ALL));
    expect(shownSections()).toEqual(allSections);
    expect(entry(ALL)).toHaveAttribute('aria-pressed', 'true');
    expect(pane.scrollTop).toBe(0);
  });

  it('a long section never loads while another category is selected (#10871)', () => {
    const onLoadMore = vi.fn();
    render(
      <SearchOverlay {...resultsProps({ categories: fiveCategories({ posts: { hasMore: true, onLoadMore } }) })} />
    );

    for (let click = 0; click < 4; click++) {
      fireEvent.click(entry('Users'));
      revealSentinels();
    }
    expect(onLoadMore).not.toHaveBeenCalled();

    // The same end marker loads once Posts is shown again.
    fireEvent.click(entry(ALL));
    revealSentinels();
    expect(onLoadMore).toHaveBeenCalledOnce();
  });

  it('with All selected the border follows the section in view and returns to All at the top', () => {
    const { rerender } = render(<SearchOverlay {...resultsProps()} />);
    const scrollTo = (scrollTop: number, tops: Record<SearchCategoryId, number>) => {
      const pane = resultsPane();
      setScrollTop(pane, scrollTop);
      Object.defineProperty(pane, 'clientHeight', { value: 500, configurable: true });
      Object.defineProperty(pane, 'scrollHeight', { value: 2000, configurable: true });
      pane.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
      for (const [id, top] of Object.entries(tops)) {
        const section = region(labels[id as SearchCategoryId]) as HTMLElement;
        section.getBoundingClientRect = () => ({ top }) as DOMRect;
      }
      fireEvent.scroll(pane);
    };
    const current = () => desktopEntries().filter(button => button.getAttribute('aria-current') === 'true');
    // The line is the pane's top (100) + 120: Posts starts above it, Responses below it.
    const midway = { spaces: -500, posts: 150, responses: 260, users: 700, organizations: 1200 };

    scrollTo(400, midway);
    expect(current()).toEqual([entry('Posts')]);
    expect(entry('Posts')).toHaveClass('border-primary');
    expect(entry(ALL)).not.toHaveClass('border-primary');
    expect(entry(ALL)).toHaveAttribute('aria-pressed', 'true');
    expect(entry(ALL)).toHaveClass('font-semibold');

    // At the bottom the last section is in view, though its top never reaches the line.
    scrollTo(1500, { spaces: -2000, posts: -1500, responses: -1200, users: -800, organizations: 400 });
    expect(current()).toEqual([entry('Organizations')]);

    scrollTo(0, midway);
    expect(current()).toEqual([entry(ALL)]);
    expect(entry(ALL)).toHaveClass('border-primary');

    scrollTo(400, midway);
    expect(current()).toEqual([entry('Posts')]);
    rerender(<SearchOverlay {...resultsProps({ tags: ['other'], state: 'loading' })} />);
    rerender(<SearchOverlay {...resultsProps({ tags: ['other'] })} />);
    expect(current()).toEqual([entry(ALL)]);
    expect(entry(ALL)).toHaveClass('border-primary');
  });

  it('the selected filter survives a new search, a scope change and a type filter, and is All again after close and reopen', () => {
    const { rerender } = render(<SearchOverlay {...resultsProps()} />);
    fireEvent.click(entry('Users'));
    const usersPressed = () => expect(entry('Users')).toHaveAttribute('aria-pressed', 'true');

    rerender(<SearchOverlay {...resultsProps({ tags: ['other'] })} />);
    usersPressed();
    rerender(
      <SearchOverlay
        {...resultsProps({ tags: ['other'], scope: { currentSpaceName: 'Space A', activeScope: 'all' } })}
      />
    );
    usersPressed();
    rerender(
      <SearchOverlay
        {...resultsProps({ tags: ['other'], categories: fiveCategories({ spaces: { activeFilter: 'subspace' } }) })}
      />
    );
    usersPressed();

    const withoutUsers = fiveCategories().filter(found => found.id !== 'users');
    rerender(
      <SearchOverlay
        {...resultsProps({
          tags: ['other'],
          categories: withoutUsers,
          allSidebarCategories: sidebarOf(fiveCategories({ users: { count: 0 } })),
        })}
      />
    );
    usersPressed();
    expect(entry('Users')).toBeEnabled();
    expect(shownSections()).toEqual([]);

    rerender(<SearchOverlay {...resultsProps({ isOpen: false })} />);
    rerender(<SearchOverlay {...resultsProps()} />);
    expect(entry(ALL)).toHaveAttribute('aria-pressed', 'true');
    expect(entry('Users')).toHaveAttribute('aria-pressed', 'false');
  });

  it('a section loads automatically while autoLoad, then offers Load more', () => {
    const firstLoad = vi.fn();
    const posts = (overrides: Partial<SearchOverlayCategory>) =>
      resultsProps({ categories: [category('posts', { hasMore: true, ...overrides })] });
    const section = () => region('Posts') as HTMLElement;
    const loadMore = () => within(section()).queryByRole('button', { name: 'search.loadMore' });

    const { rerender } = render(<SearchOverlay {...posts({ autoLoad: true, onLoadMore: firstLoad })} />);
    expect(loadMore()).toBeNull();
    expect(hasSentinel(section())).toBe(true);
    revealSentinels(section());
    expect(firstLoad).toHaveBeenCalledOnce();

    const nextLoad = vi.fn();
    rerender(<SearchOverlay {...posts({ autoLoad: false, onLoadMore: nextLoad })} />);
    expect(hasSentinel(section())).toBe(false);
    fireEvent.click(loadMore() as HTMLElement);
    expect(nextLoad).toHaveBeenCalledOnce();

    rerender(<SearchOverlay {...posts({ hasMore: false, autoLoad: false, onLoadMore: vi.fn() })} />);
    expect(loadMore()).toBeNull();
    expect(hasSentinel(section())).toBe(false);
  });

  const cards = (
    <>
      <li>
        <button type="button">First post</button>
      </li>
      <li>
        <button type="button">Last post</button>
      </li>
    </>
  );

  it('keeps keyboard focus in the section when Load more loads the last page', () => {
    const posts = (overrides: Partial<SearchOverlayCategory>) =>
      resultsProps({
        categories: [category('posts', { hasMore: true, autoLoad: false, children: cards, ...overrides })],
      });
    const section = () => region('Posts') as HTMLElement;
    const loadMore = () => within(section()).getByRole('button', { name: 'search.loadMore' });
    const lastCard = () => Array.from(section().querySelectorAll<HTMLElement>('ul button')).pop() as HTMLElement;

    const { rerender } = render(<SearchOverlay {...posts({})} />);
    loadMore().focus();
    fireEvent.click(loadMore());
    rerender(<SearchOverlay {...posts({})} />);
    expect(loadMore()).toHaveFocus();

    rerender(<SearchOverlay {...posts({ hasMore: false })} />);
    expect(lastCard()).toBeInTheDocument();
    expect(lastCard()).toHaveFocus();
  });

  it('does not take focus when the last page arrives after the user moved on', () => {
    const posts = (overrides: Partial<SearchOverlayCategory>) =>
      resultsProps({
        categories: [category('posts', { hasMore: true, autoLoad: false, children: cards, ...overrides })],
      });
    const section = () => region('Posts') as HTMLElement;
    const firstCard = () => section().querySelector<HTMLElement>('ul button') as HTMLElement;

    const { rerender } = render(<SearchOverlay {...posts({})} />);
    const loadMore = within(section()).getByRole('button', { name: 'search.loadMore' });
    loadMore.focus();
    fireEvent.click(loadMore);
    firstCard().focus();
    rerender(<SearchOverlay {...posts({ hasMore: false })} />);
    expect(firstCard()).toHaveFocus();
  });

  it('does not take focus when Load more was pressed without having it', () => {
    const posts = (overrides: Partial<SearchOverlayCategory>) =>
      resultsProps({
        categories: [category('posts', { hasMore: true, autoLoad: false, children: cards, ...overrides })],
      });
    const loadMore = () => within(region('Posts') as HTMLElement).queryByRole('button', { name: 'search.loadMore' });

    // A tap, or a mouse click in a browser that does not focus a button on click.
    const { rerender } = render(<SearchOverlay {...posts({})} />);
    (document.activeElement as HTMLElement | null)?.blur();
    fireEvent.click(loadMore() as HTMLElement);
    rerender(<SearchOverlay {...posts({ loadingMore: true })} />);
    rerender(<SearchOverlay {...posts({})} />);
    expect(document.body).toHaveFocus();

    fireEvent.click(loadMore() as HTMLElement);
    rerender(<SearchOverlay {...posts({ hasMore: false })} />);
    expect(loadMore()).toBeNull();
    expect(document.body).toHaveFocus();
  });

  it('Load more is busy while its page loads, and takes focus back when the page is in', () => {
    const posts = (overrides: Partial<SearchOverlayCategory>) =>
      resultsProps({
        categories: [category('posts', { hasMore: true, autoLoad: false, children: cards, ...overrides })],
      });
    const loadMore = () => within(region('Posts') as HTMLElement).getByRole('button', { name: 'search.loadMore' });

    const { rerender } = render(<SearchOverlay {...posts({})} />);
    expect(loadMore()).toBeEnabled();
    expect(loadMore()).toHaveAttribute('aria-busy', 'false');
    loadMore().focus();
    fireEvent.click(loadMore());

    rerender(<SearchOverlay {...posts({ loadingMore: true })} />);
    expect(loadMore()).toBeDisabled();
    expect(loadMore()).toHaveAttribute('aria-busy', 'true');
    // A browser may drop focus from a control that becomes disabled.
    loadMore().blur();

    rerender(<SearchOverlay {...posts({})} />);
    expect(loadMore()).toBeEnabled();
    expect(loadMore()).toHaveFocus();
  });

  it('says so when the selected category has no results, and keeps the filter', () => {
    const { rerender } = render(<SearchOverlay {...resultsProps()} />);
    fireEvent.click(entry('Users'));
    expect(screen.queryByText('search.a11y.noResultsFound', { selector: 'p' })).toBeNull();

    rerender(
      <SearchOverlay
        {...resultsProps({
          categories: fiveCategories().filter(found => found.id !== 'users'),
          allSidebarCategories: sidebarOf(fiveCategories({ users: { count: 0 } })),
        })}
      />
    );
    expect(shownSections()).toEqual([]);
    expect(screen.getByText('search.a11y.noResultsFound', { selector: 'p' })).toBeInTheDocument();
    expect(entry('Users')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(entry(ALL));
    expect(screen.queryByText('search.a11y.noResultsFound', { selector: 'p' })).toBeNull();
  });

  it('the small-screen pills filter the same way', () => {
    render(<SearchOverlay {...resultsProps()} />);

    expect(pills()[0]).toHaveTextContent(`${ALL}42`);
    expect(pills()[0]).toHaveAttribute('aria-pressed', 'true');
    expect(pills()[0]).toHaveClass('font-semibold');

    fireEvent.click(named(pills(), 'Organizations'));
    expect(named(pills(), 'Organizations')).toHaveAttribute('aria-pressed', 'true');
    expect(named(pills(), 'Organizations')).toHaveClass('font-semibold');
    expect(pills()[0]).toHaveAttribute('aria-pressed', 'false');
    expect(shownSections()).toEqual(['search.a11y.categoryResults(Organizations)']);
    expect(pills().filter(pill => pill.hasAttribute('aria-current'))).toEqual([]);
  });
});
