import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import NoIdentityRedirect from './NoIdentityRedirect';

const retry = vi.fn();
const refetch = vi.fn().mockResolvedValue({});
const probe = { unavailable: true, loading: false, retry };

vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ sessionProbe: probe }),
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({
    loading: true,
    error: { networkError: { statusCode: 500 } },
    refetch,
  }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: false, loading: false }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const Location = () => <output>{useLocation().pathname}</output>;

test('a session-probe outage keeps the protected route and retries both reads', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/user/me/settings/security']}>
      <NoIdentityRedirect>private settings</NoIdentityRedirect>
      <Location />
    </MemoryRouter>
  );
  expect(screen.getByText('/user/me/settings/security')).toBeInTheDocument();
  expect(screen.queryByText('private settings')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'apollo.errors.network.retry' }));
  expect(retry).toHaveBeenCalledOnce();
  expect(refetch).toHaveBeenCalledOnce();
});
