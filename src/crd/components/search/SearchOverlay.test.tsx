import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAppBack } from '@/core/appMode/appBack';
import { SearchOverlay } from './SearchOverlay';
import type { SearchScopeData } from './SearchTagInput';

const screenSize = { isSmallScreen: false, isMediumScreen: false, isLargeScreen: true };
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useScreenSize: () => screenSize }));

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
        disclaimer=""
        noResultsTerms="ggg"
        unavailableMessage="Search is not available yet."
      />
    );
    // typography.css capitalises every `.text-control` element; a stylesheet is not applied in this test.
    expect(screen.getByText('ggg', { selector: 'li' })).not.toHaveClass('text-control');
  });
});

describe('SearchOverlay category tabs', () => {
  const category = (id: 'posts' | 'users' | 'organizations', label: string) => ({
    id,
    label,
    icon: () => null,
    count: 2,
    activeFilter: 'all',
    onFilterChange: () => {},
    hasMore: false,
    onLoadMore: () => {},
    children: <li>{label} result</li>,
  });

  // jsdom lays nothing out: every section sits at offset 0, so the scroll position alone picks the last section.
  it('keeps the clicked tab current while its own scroll runs, and follows the scroll once the user scrolls (#10871)', () => {
    Element.prototype.scrollIntoView = vi.fn();
    render(
      <SearchOverlay
        isOpen={true}
        onClose={() => {}}
        state="results"
        tags={['seed']}
        inputValue=""
        onInputChange={() => {}}
        onTagAdd={() => {}}
        onTagRemove={() => {}}
        maxTags={5}
        categories={[
          category('posts', 'Posts'),
          category('users', 'Users'),
          category('organizations', 'Organisations'),
        ]}
        disclaimer=""
        noResultsTerms=""
      />
    );
    const pane = screen.getByLabelText('search.a11y.searchResults');
    const tab = (name: RegExp) => screen.getAllByRole('button', { name })[0];

    fireEvent.click(tab(/Users/));
    fireEvent.scroll(pane);
    expect(tab(/Users/)).toHaveAttribute('aria-current', 'true');

    fireEvent.wheel(pane);
    fireEvent.scroll(pane);
    expect(tab(/Organisations/)).toHaveAttribute('aria-current', 'true');
    expect(tab(/Users/)).not.toHaveAttribute('aria-current');
  });
});
