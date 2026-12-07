import { fireEvent, render, screen } from '@testing-library/react';
import { Compass, Lightbulb } from 'lucide-react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import type { CrdPlatformNavigationItem } from '@/crd/layouts/types';
import { PlatformNavigationMenu } from './PlatformNavigationMenu';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const items: CrdPlatformNavigationItem[] = [
  { icon: <Lightbulb />, label: 'Template Library', href: '/innovation-library' },
  { icon: <Compass />, label: 'Explore Spaces', href: '/spaces' },
];

const Location = () => <output>{useLocation().pathname}</output>;

/**
 * The links navigate inside the app, so the page no longer reloads under the
 * menu. Left open, the menu covers the page it just opened and keeps that page
 * hidden from assistive technology.
 */
test('closes when one of its links navigates inside the app', () => {
  render(
    <MemoryRouter initialEntries={['/space-a']}>
      <PlatformNavigationMenu items={items} currentPath="/space-a" />
      <Location />
    </MemoryRouter>
  );
  const trigger = screen.getByRole('button', { name: 'header.platformNavigation' });

  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('link', { name: 'Explore Spaces' }));

  expect(screen.getByText('/spaces')).toBeInTheDocument();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('link', { name: 'Explore Spaces' })).toBeNull();
});
