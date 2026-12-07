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
