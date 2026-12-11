import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { MyMembershipsPanel } from './MyMembershipsPanel';
import type { MembershipItem, MembershipRole } from './types';

const item = (id: string, roles: MembershipRole[], children?: MembershipItem[]): MembershipItem => ({
  id,
  name: `Space ${id}`,
  href: `/space/${id}`,
  isPrivate: false,
  roles,
  initials: id.toUpperCase(),
  color: '#42a5f5',
  children,
});

describe('MyMembershipsPanel', () => {
  const base = {
    onClose: vi.fn(),
    onNavigate: vi.fn(),
    browseAllHref: '/spaces',
  };

  // Regression: the restrictToRoles path derived a fresh array each render and the
  // auto-expand effect depended on it → "Maximum update depth exceeded". Rendering
  // it here would blow the update-depth limit if the loop returned.
  it('renders a role-scoped nested tree without looping (restrictToRoles)', () => {
    const items = [
      item('p1', ['lead', 'admin'], [item('s1', ['lead']), item('s2', ['admin'])]),
      item('p2', ['member']), // filtered out by the role scope
    ];

    render(
      <MyMembershipsPanel
        {...base}
        open={true}
        items={items}
        title="I Lead & Administer"
        restrictToRoles={['admin', 'lead']}
      />
    );

    expect(screen.getByText('Space p1')).toBeInTheDocument();
    expect(screen.getByText('Space s1')).toBeInTheDocument(); // nested child rendered
    expect(screen.queryByText('Space p2')).not.toBeInTheDocument(); // member-only scoped out
  });

  it('renders a flat unscoped list (host-style reuse)', () => {
    render(<MyMembershipsPanel {...base} open={true} items={[item('h1', []), item('h2', [])]} title="I Host" />);
    expect(screen.getByText('Space h1')).toBeInTheDocument();
    expect(screen.getByText('Space h2')).toBeInTheDocument();
  });

  it('retains and expands metadata-only memberships without navigating', () => {
    const onNavigate = vi.fn();
    const child = { ...item('child', ['member']), href: undefined };
    const parent = { ...item('parent', ['member'], [child]), href: undefined };
    render(<MyMembershipsPanel {...base} onNavigate={onNavigate} open={true} items={[parent]} />);

    for (const name of ['Space parent', 'Space child']) {
      const label = screen.getByText(name);
      expect(label.closest('a')).not.toHaveAttribute('href');
      fireEvent.click(label);
    }
    expect(onNavigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'myMembershipsPanel.collapse' }));
    expect(screen.queryByText('Space child')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'myMembershipsPanel.expand' }));
    expect(screen.getByText('Space child')).toBeInTheDocument();
  });

  it('navigates to the exact supplied membership URL', () => {
    const onNavigate = vi.fn();
    const membership = { ...item('linked', ['member']), href: '/space/real?view=about#details' };
    render(<MyMembershipsPanel {...base} onNavigate={onNavigate} open={true} items={[membership]} />);

    expect(screen.getByText('Space linked').closest('a')).toHaveAttribute('href', membership.href);
    fireEvent.click(screen.getByText('Space linked'));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(membership.href);
  });

  describe('toolbar on a phone', () => {
    const renderPanel = () => render(<MyMembershipsPanel {...base} open={true} items={[item('a', ['member'])]} />);
    const searchInput = () => screen.getByRole('textbox', { name: 'myMembershipsPanel.searchPlaceholder' });
    const roleFilter = () => screen.getByRole('combobox', { name: 'myMembershipsPanel.filter.role.label' });
    const visibilityFilter = () => screen.getByRole('combobox', { name: 'myMembershipsPanel.filter.visibility.label' });
    const classesOf = (element: Element | null) => (element?.className ?? '').split(/\s+/);

    it('wraps, giving the search box a row of its own and the filters the next one', () => {
      renderPanel();
      const searchBox = searchInput().parentElement;
      const toolbar = searchBox?.parentElement;

      expect(classesOf(toolbar ?? null)).toContain('flex-wrap');
      // Full width below sm; from sm up it shares the single row as before.
      expect(classesOf(searchBox)).toEqual(expect.arrayContaining(['w-full', 'sm:w-auto', 'sm:flex-1']));
      expect(classesOf(searchBox)).not.toContain('flex-1');
    });

    it.each([
      ['role', roleFilter, 'sm:w-[130px]', 'w-[130px]'],
      ['visibility', visibilityFilter, 'sm:w-[120px]', 'w-[120px]'],
    ])('lets the %s filter share the row below sm and pins its width from sm up', (_name, filter, pinned, unpinned) => {
      renderPanel();

      expect(classesOf(filter())).toEqual(expect.arrayContaining(['flex-1', 'min-w-0', 'sm:flex-none', pinned]));
      expect(classesOf(filter())).not.toContain(unpinned);
    });
  });

  describe('focus on open', () => {
    const realMatchMedia = window.matchMedia;
    const setCoarsePointer = (coarse: boolean) => {
      window.matchMedia = (query: string) => ({
        ...realMatchMedia(query),
        matches: coarse && query === '(pointer: coarse)',
      });
    };
    afterEach(() => {
      window.matchMedia = realMatchMedia;
    });
    const renderPanel = () => render(<MyMembershipsPanel {...base} open={true} items={[item('a', ['member'])]} />);
    const searchInput = () => screen.getByRole('textbox', { name: 'myMembershipsPanel.searchPlaceholder' });

    it('focuses the dialog itself on a touch device, so the on-screen keyboard stays down', async () => {
      setCoarsePointer(true);
      renderPanel();

      const dialog = screen.getByRole('dialog');
      await waitFor(() => expect(dialog).toHaveFocus());
      expect(searchInput()).not.toHaveFocus();
    });

    it('still focuses the search box with a mouse or trackpad', async () => {
      setCoarsePointer(false);
      renderPanel();

      await waitFor(() => expect(searchInput()).toHaveFocus());
    });
  });
});
