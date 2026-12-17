import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { Header } from './Header';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const hrefs = {} as Parameters<typeof Header>[0]['navigationHrefs'];
// Our header offers Messages once the signed-in viewer's identity is known.
const user = { name: 'Me', initials: 'M' };

it('shows the plain messages icon when nobody is calling', () => {
  render(<Header authenticated={true} user={user} navigationHrefs={hrefs} onMessagesClick={() => {}} />);
  expect(screen.getByRole('button', { name: 'header.messages' })).toBeInTheDocument();
  expect(screen.queryByTestId('header-call-ringing')).not.toBeInTheDocument();
});

it('turns the messages icon into a ringing phone named after the call', () => {
  render(
    <Header
      authenticated={true}
      user={user}
      navigationHrefs={hrefs}
      onMessagesClick={() => {}}
      incomingCallLabel="Maria is calling you"
    />
  );
  expect(screen.getByRole('button', { name: 'Maria is calling you. header.messages' })).toBeInTheDocument();
  expect(screen.getByTestId('header-call-ringing')).toBeInTheDocument();
});

it('preserves deep links while routing an ordinary header click in the same document', () => {
  const Location = () => <output>{useLocation().pathname}</output>;
  const links = {
    home: `${window.location.origin}/home`,
    spaces: '/spaces',
    admin: '/admin',
    login: '/api/auth/oidc/login?returnTo=%2F',
  };
  render(
    <MemoryRouter initialEntries={['/space-a']}>
      <Header authenticated={false} navigationHrefs={links} />
      <Location />
    </MemoryRouter>
  );
  const home = screen.getByRole('link', { name: 'header.home' });
  expect(home).toHaveAttribute('href', links.home);
  expect(screen.getByRole('link', { name: 'header.login' })).toHaveAttribute('href', links.login);
  document.addEventListener('click', event => event.preventDefault(), { once: true });
  fireEvent.click(home, { ctrlKey: true });
  expect(screen.getByText('/space-a')).toBeInTheDocument();
  fireEvent.click(home);
  expect(screen.getByText('/home')).toBeInTheDocument();
});

const homeHrefs = { home: '/home' } as Parameters<typeof Header>[0]['navigationHrefs'];
const homeLink = () => screen.getByRole('link', { name: 'header.home' });

it('the top bar logo is the three teal shapes without the square', () => {
  render(<Header navigationHrefs={homeHrefs} />);
  const svg = homeLink().querySelector('svg');
  const paths = svg?.querySelectorAll('path') ?? [];
  expect(paths).toHaveLength(3);
  for (const path of paths) expect(path).toHaveAttribute('fill', '#09BCD4');
  expect(svg).toHaveClass('scale-115');
});

it('there is no divider between the logo and the breadcrumbs', () => {
  render(<Header navigationHrefs={homeHrefs} breadcrumbs={<span>crumbs</span>} />);
  const next = homeLink().nextElementSibling;
  expect(next).toHaveTextContent('crumbs');
  expect(next).not.toHaveClass('w-px');
});

it('a seasonal logo replaces the standard logo and grows on hover and keyboard focus', () => {
  render(<Header navigationHrefs={homeHrefs} logoSrc="/logo-seasonal/halloween.svg" />);
  const link = homeLink();
  const img = link.querySelector('img');
  expect(img).toHaveAttribute('src', '/logo-seasonal/halloween.svg');
  expect(img).toHaveAttribute('alt', '');
  expect(link.querySelector('svg')).toBeNull();
  expect(link).toHaveClass('group');
  expect(img).toHaveClass(
    'motion-safe:group-hover:scale-150',
    'motion-safe:group-focus-visible:scale-150',
    'motion-safe:duration-200'
  );
});

it('the standard logo never grows', () => {
  render(<Header navigationHrefs={homeHrefs} />);
  expect(homeLink().querySelector('[class*="scale-150"]')).toBeNull();
});

it('lines the logo up with the content column on large screens', () => {
  const { rerender } = render(<Header navigationHrefs={homeHrefs} currentPath="/testspace" />);
  expect(homeLink().parentElement).toHaveClass('lg:-ml-6');
  rerender(<Header navigationHrefs={homeHrefs} currentPath="/home" />);
  expect(homeLink().parentElement).toHaveClass('lg:-ml-[17px]');
  expect(homeLink().parentElement).not.toHaveClass('lg:-ml-6');
});
