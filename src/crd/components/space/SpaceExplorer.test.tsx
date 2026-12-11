import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpaceCardData } from './SpaceCard';
import { SpaceExplorer } from './SpaceExplorer';

const renderCard = vi.hoisted(() => vi.fn());

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key} ${options.count}`),
  }),
}));
vi.mock('./SpaceCard', () => ({
  SpaceCard: ({
    space,
    lazyLoading,
    onClick,
  }: {
    space: SpaceCardData;
    lazyLoading?: boolean;
    onClick?: (space: SpaceCardData) => void;
  }) => {
    renderCard(space.id, lazyLoading);
    return (
      <a href={space.href} onClick={() => onClick?.(space)}>
        {space.name}
      </a>
    );
  },
  SpaceCardSkeleton: () => <div>Skeleton</div>,
}));

let intersect: IntersectionObserverCallback;
const disconnect = vi.fn();

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = callback;
      }
      observe() {}
      disconnect = disconnect;
    }
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const props = () => ({ spaces: [], loading: true, onLoadMore: vi.fn(async () => {}) });
const enter = () =>
  act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));

describe('FC-X1 root explorer presentation', () => {
  it('visibly disables unserved controls and removes the Load more button', () => {
    render(<SpaceExplorer {...props()} loading={false} />);
    expect(screen.getByPlaceholderText('spaces.searchPlaceholder')).toBeDisabled();
    expect(screen.getByRole('button', { name: /spaces.filters/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /loadMore/ })).not.toBeInTheDocument();
  });

  it('uses one continuation while visible and stops observing at the end', async () => {
    let resolve: () => void = () => {};
    const next = vi.fn(
      () =>
        new Promise<void>(done => {
          resolve = done;
        })
    );
    const input = { ...props(), loading: false, hasMore: true, onLoadMore: next };
    const view = render(<SpaceExplorer {...input} />);
    enter();
    enter();
    expect(next).toHaveBeenCalledTimes(1);
    await act(async () => {
      view.rerender(<SpaceExplorer {...input} hasMore={false} />);
      resolve();
    });
    await waitFor(() => expect(disconnect).toHaveBeenCalled());
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('renders every card of a 500-item page at once, as legacy, without scrolling', () => {
    renderCard.mockClear();
    const spaces = Array.from({ length: 500 }, (_, i) => card(String(i)));
    render(<SpaceExplorer spaces={spaces} loading={false} hasMore={true} onLoadMore={vi.fn(async () => {})} />);
    const list = screen.getByRole('list', { name: 'spaces.spacesLabel' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(500);
    expect(new Set(renderCard.mock.calls.map(([id]) => id)).size).toBe(500);
    expect(renderCard.mock.calls.every(([, lazy]) => lazy === undefined)).toBe(true);
  });

  it('with the lazy-loading feature, mounts rows at the fold and asks the cards to load images lazily', () => {
    renderCard.mockClear();
    const spaces = Array.from({ length: 500 }, (_, i) => card(String(i)));
    render(
      <SpaceExplorer
        spaces={spaces}
        loading={false}
        hasMore={true}
        onLoadMore={vi.fn(async () => {})}
        lazyLoading={true}
      />
    );
    const list = screen.getByRole('list', { name: 'spaces.spacesLabel' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(renderCard).toHaveBeenLastCalledWith('0', true);
  });

  // Without a click handler a card is a plain link: the browser loads a new document and the whole app starts again.
  it.each([
    ['the plain grid', false],
    ['the lazy-loading grid', true],
  ])('hands the space click handler to the cards of %s', (_grid, lazyLoading) => {
    const onSpaceClick = vi.fn();
    const space = card('a');
    render(
      <SpaceExplorer
        spaces={[space]}
        loading={false}
        onLoadMore={vi.fn(async () => {})}
        onSpaceClick={onSpaceClick}
        lazyLoading={lazyLoading}
      />
    );
    fireEvent.click(screen.getByRole('link', { name: space.name }));
    expect(onSpaceClick).toHaveBeenCalledWith(space);
  });
});

const card = (id: string, isPrivate = false): SpaceCardData => ({
  id,
  name: `Space ${id}`,
  href: `/${id}`,
  description: '',
  initials: 'S',
  avatarColor: 'black',
  isPrivate,
  isPublicAudience: !isPrivate,
  tags: [],
  leads: [],
});

const renderFiltered = (overrides: Partial<Parameters<typeof SpaceExplorer>[0]> = {}) => {
  const input = {
    spaces: [card('a'), card('b', true)],
    loading: false,
    authenticated: true,
    onSearchTermsChange: vi.fn(),
    onMembershipFilterChange: vi.fn(),
    onLoadMore: vi.fn(async () => {}),
    ...overrides,
  };
  render(<SpaceExplorer {...input} />);
  return input;
};

const openFilters = () => {
  fireEvent.click(screen.getByRole('button', { name: /spaces.filters/ }));
  return screen.getByRole('menu');
};

const options = (menu: HTMLElement) =>
  within(menu)
    .getAllByRole('menuitemcheckbox')
    .map(item => item.textContent);

// Upstream 16f797efe (#10515 one Public filter and Spaces only by default, #10520 Membership counted with a chip,
// #10547 the search names its terms instead of a loaded-card count) on the native explorer's own client-side filters.
describe('explorer filters at the repinned legacy client', () => {
  it('offers Public once, under Privacy', () => {
    renderFiltered();
    expect(options(openFilters())).toEqual([
      'spaces.filterAll',
      'spaces.filterMember',
      'spaces.filterAll',
      'spaces.filterPublicOnly',
      'spaces.filterPrivateOnly',
      'spaces.filterAllTypes',
      'spaces.filterSpacesOnly',
      'spaces.filterSubspacesOnly',
    ]);
  });

  it('does not show the Membership section to guests', () => {
    renderFiltered({ authenticated: false });
    const menu = openFilters();
    expect(within(menu).queryByText('spaces.filterMembership')).not.toBeInTheDocument();
    expect(options(menu)).toEqual([
      'spaces.filterAll',
      'spaces.filterPublicOnly',
      'spaces.filterPrivateOnly',
      'spaces.filterAllTypes',
      'spaces.filterSpacesOnly',
      'spaces.filterSubspacesOnly',
    ]);
  });

  it('shows Spaces only while browsing and every type while searching', () => {
    renderFiltered();
    expect(screen.getByRole('button', { name: /spaces.filterSpacesOnly/ })).toBeInTheDocument();
    cleanup();
    renderFiltered({ searchTerms: ['energie'] });
    expect(screen.queryByRole('button', { name: /spaces.filterSpacesOnly/ })).not.toBeInTheDocument();
  });

  it('counts My Spaces like any other filter and removes it from its chip', () => {
    const input = renderFiltered({ membershipFilter: 'member' });
    expect(screen.getByRole('button', { name: /spaces.filters/ })).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: /spaces.filterMember/ }));
    expect(input.onMembershipFilterChange).toHaveBeenCalledWith('all');
  });

  it('clears every filter to All', () => {
    const input = renderFiltered({ membershipFilter: 'member' });
    fireEvent.click(within(openFilters()).getByRole('button', { name: /spaces.clearFilters/ }));
    expect(input.onMembershipFilterChange).toHaveBeenCalledWith('all');
    expect(screen.queryByRole('button', { name: /spaces.filterSpacesOnly/ })).not.toBeInTheDocument();
  });

  it('names the search terms only while searching, with no count of the loaded cards', () => {
    renderFiltered();
    expect(screen.queryByText('spaces.matchingTerms')).not.toBeInTheDocument();
    expect(screen.queryByText('spaces.showing')).not.toBeInTheDocument();
    cleanup();
    renderFiltered({ searchTerms: ['energie'] });
    expect(screen.getByText('spaces.matchingTerms')).toBeInTheDocument();
  });

  it('shows the empty state only once nothing more can be loaded', () => {
    renderFiltered({ spaces: [], hasMore: true });
    expect(screen.queryByText('spaces.emptyTitle')).not.toBeInTheDocument();
    cleanup();
    renderFiltered({ spaces: [], hasMore: false });
    expect(screen.getByText('spaces.emptyTitle')).toBeInTheDocument();
  });
});

// Upstream SpaceExplorer.test.tsx "results line" (#10547), with Type and Privacy filtered here.
describe('explorer search results line', () => {
  it('shows no results line without a search term, even with a total', () => {
    renderFiltered({ searchTotal: 42 });
    expect(screen.queryByText(/spaces.matchingTerms/)).not.toBeInTheDocument();
  });

  it('names the search terms, without a number when the total is unknown', () => {
    renderFiltered({ searchTerms: ['energie'] });
    expect(screen.getByText('spaces.matchingTerms')).toBeInTheDocument();
  });

  it("counts the search's total, not the loaded cards", () => {
    renderFiltered({ searchTerms: ['energie'], searchTotal: 42 });
    expect(screen.getByText('spaces.matchingTermsCount 42')).toBeInTheDocument();
  });

  it('counts a search with no results', () => {
    renderFiltered({ spaces: [], searchTerms: ['energie'], searchTotal: 0 });
    expect(screen.getByText('spaces.matchingTermsCount 0')).toBeInTheDocument();
  });

  it('counts a Spaces only search with the total the server counted for that Type (#10547)', () => {
    const input = renderFiltered({
      searchTerms: ['energie'],
      searchTotal: 7,
      searchTotalType: 'spaces',
      onTypeFilterChange: vi.fn(),
    });
    expect(screen.queryByText(/spaces.matchingTermsCount/)).not.toBeInTheDocument();
    fireEvent.click(within(openFilters()).getByRole('menuitemcheckbox', { name: 'spaces.filterSpacesOnly' }));
    expect(input.onTypeFilterChange).toHaveBeenLastCalledWith('spaces');
    expect(screen.getByText('spaces.matchingTermsCount 7')).toBeInTheDocument();
  });

  it('reports the default Type it shows, every type while searching', () => {
    const input = renderFiltered({ searchTerms: ['energie'], onTypeFilterChange: vi.fn() });
    expect(input.onTypeFilterChange).toHaveBeenLastCalledWith('all');
  });

  it('includes an inherit-mode child under a closed root when Public is selected', () => {
    renderFiltered({
      spaces: [card('root', true), { ...card('child', true), depth: 1, isPublicAudience: true }],
      searchTerms: ['space'],
    });
    fireEvent.click(within(openFilters()).getByRole('menuitemcheckbox', { name: 'spaces.filterPublicOnly' }));
    expect(screen.getByText('Space child')).toBeVisible();
    expect(screen.queryByText('Space root')).not.toBeInTheDocument();
  });

  it('drops the number while a Privacy filter applied here hides part of the total', () => {
    renderFiltered({ searchTerms: ['energie'], searchTotal: 42 });
    fireEvent.click(within(openFilters()).getByRole('menuitemcheckbox', { name: 'spaces.filterPublicOnly' }));
    expect(screen.getByText('spaces.matchingTerms')).toBeInTheDocument();
    expect(screen.queryByText(/spaces.matchingTermsCount/)).not.toBeInTheDocument();
  });
});
