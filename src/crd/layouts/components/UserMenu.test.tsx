import { fireEvent, render, screen, within } from '@testing-library/react';
import { Compass, Lightbulb } from 'lucide-react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Header } from '@/crd/layouts/Header';
import type { CrdAppearance, CrdNavigationHrefs, CrdPlatformNavigationItem } from '@/crd/layouts/types';

const viewport = vi.hoisted(() => ({ isDesktop: false }));

vi.mock('@/crd/hooks/useMediaQuery', async importOriginal => ({
  ...(await importOriginal<typeof import('@/crd/hooks/useMediaQuery')>()),
  useMediaQuery: () => viewport.isDesktop,
}));

const navigationHrefs: CrdNavigationHrefs = {
  home: '/home',
  spaces: '/spaces',
  messages: '/messages',
  notifications: '/notifications',
  profile: '/profile',
  account: '/account',
  admin: '/admin',
  login: '/login',
};

const platformNavigationItems: CrdPlatformNavigationItem[] = [
  { icon: <Lightbulb />, label: 'Template Library', href: '/innovation-library' },
  { icon: <Compass />, label: 'Explore Spaces', href: '/spaces' },
];

const renderHeader = (items?: CrdPlatformNavigationItem[]) =>
  render(
    <Header
      authenticated={true}
      user={{ name: 'Ada Lovelace', initials: 'AL' }}
      navigationHrefs={navigationHrefs}
      platformNavigationItems={items}
      onHelpClick={() => undefined}
      onLogout={() => undefined}
    />
  );

const openProfileMenu = () => {
  fireEvent.click(screen.getByRole('button', { name: 'AL' }));
  return screen.getByRole('menu');
};

/**
 * On phones the profile menu is the one place a thumb can reach every personal
 * and platform destination, so it also lists the apps (grid) menu items. Larger
 * screens keep the two menus separate, and the items are not rendered at all
 * there: a CSS-hidden row would stay in Radix's typeahead list and swallow keys.
 */
describe('UserMenu apps items', () => {
  beforeEach(() => {
    viewport.isDesktop = false;
  });

  test('lists the items the header gives the apps menu, as links', () => {
    renderHeader(platformNavigationItems);

    const menu = openProfileMenu();

    expect(within(menu).getByRole('menuitem', { name: 'Template Library' })).toHaveAttribute(
      'href',
      '/innovation-library'
    );
    expect(within(menu).getByRole('menuitem', { name: 'Explore Spaces' })).toHaveAttribute('href', '/spaces');
  });

  test('does not render them from the md breakpoint up', () => {
    viewport.isDesktop = true;
    renderHeader(platformNavigationItems);

    const menu = openProfileMenu();

    expect(within(menu).queryByRole('menuitem', { name: 'Template Library' })).toBeNull();
    expect(within(menu).queryByRole('menuitem', { name: 'Explore Spaces' })).toBeNull();
  });

  test('keeps Log out as the last row, below the apps items', () => {
    renderHeader(platformNavigationItems);

    const rows = within(openProfileMenu()).getAllByRole('menuitem');

    expect(rows.at(-1)).toHaveTextContent('header.logout');
    expect(rows.at(-2)).toHaveTextContent('Explore Spaces');
  });

  test('adds no empty section when there are no apps items', () => {
    const { unmount } = renderHeader(platformNavigationItems);
    const separatorsWithItems = within(openProfileMenu()).getAllByRole('separator').length;
    unmount();

    renderHeader([]);

    const menu = openProfileMenu();

    expect(within(menu).getAllByRole('menuitem').at(-1)).toHaveTextContent('header.logout');
    expect(within(menu).getAllByRole('separator')).toHaveLength(separatorsWithItems - 1);
  });

  describe('apps (grid) icon', () => {
    const gridIcon = () => screen.queryByRole('button', { name: 'header.platformNavigation' });

    test('is gone on phones when signed in, since the profile menu carries the items', () => {
      renderHeader(platformNavigationItems);

      expect(gridIcon()).toBeNull();
    });

    test('stays from the md breakpoint up', () => {
      viewport.isDesktop = true;
      renderHeader(platformNavigationItems);

      expect(gridIcon()).toBeInTheDocument();
    });

    test('stays on phones when signed out, since there is no profile menu', () => {
      render(
        <Header
          authenticated={false}
          navigationHrefs={navigationHrefs}
          platformNavigationItems={platformNavigationItems}
        />
      );

      expect(gridIcon()).toBeInTheDocument();
    });
  });
});

/** The single-pointer alternative to pull to refresh; the layout passes the callback only in the store app. */
describe('UserMenu refresh item', () => {
  const renderWithRefresh = (onRefreshClick?: () => void) =>
    render(
      <Header
        authenticated={true}
        user={{ name: 'Ada Lovelace', initials: 'AL' }}
        navigationHrefs={navigationHrefs}
        onRefreshClick={onRefreshClick}
        onLogout={() => undefined}
      />
    );

  test('is absent without a refresh callback', () => {
    renderWithRefresh();

    expect(within(openProfileMenu()).queryByRole('menuitem', { name: /refresh/i })).not.toBeInTheDocument();
  });

  test('calls the callback when chosen', () => {
    const onRefreshClick = vi.fn();
    renderWithRefresh(onRefreshClick);

    fireEvent.click(within(openProfileMenu()).getByRole('menuitem', { name: /refresh/i }));

    expect(onRefreshClick).toHaveBeenCalledTimes(1);
  });
});

describe('UserMenu appearance item', () => {
  const renderWithAppearance = (onAppearanceChange?: (appearance: CrdAppearance) => void) =>
    render(
      <Header
        authenticated={true}
        user={{ name: 'Ada Lovelace', initials: 'AL' }}
        navigationHrefs={navigationHrefs}
        appearance="dark"
        onAppearanceChange={onAppearanceChange}
        onLogout={() => undefined}
      />
    );

  test('offers Light, Dark and System and marks the current one', () => {
    const onAppearanceChange = vi.fn();
    renderWithAppearance(onAppearanceChange);

    fireEvent.click(within(openProfileMenu()).getByRole('menuitem', { name: /header\.appearance/ }));

    const options = screen.getAllByRole('menuitemradio');
    expect(options.map(option => [option.textContent, option.getAttribute('aria-checked')])).toEqual([
      ['header.appearanceLight', 'false'],
      ['header.appearanceDark', 'true'],
      ['header.appearanceSystem', 'false'],
    ]);

    fireEvent.click(options[2]);
    expect(onAppearanceChange).toHaveBeenCalledWith('system');
  });

  test('is absent without a callback', () => {
    renderWithAppearance();

    expect(within(openProfileMenu()).queryByRole('menuitem', { name: /header\.appearance/ })).not.toBeInTheDocument();
  });
});
