import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import CrdHomePage from './CrdHomePage';

const state = vi.hoisted(() => ({
  homepageId: null as string | null,
  foundationError: undefined as unknown,
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: () => {} }));
// The native host resolution: the foundation's resolve(site root).homepage on /home.
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () =>
    state.foundationError
      ? { data: undefined, loading: false, error: state.foundationError }
      : { data: { resolve: { homepage: state.homepageId ? { id: state.homepageId } : null } }, loading: false },
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeHubRibbonQuery: () => ({ data: undefined, loading: false }),
}));
vi.mock('@/main/ui/layout/CrdLayoutWrapper', () => ({
  CrdLayoutWrapper: ({ children }: PropsWithChildren) => children,
}));
vi.mock('@/main/crdPages/dashboard/DashboardPage', () => ({ default: () => <main>Dashboard</main> }));
vi.mock('@/main/crdPages/innovationHub/CrdInnovationHubHomePage', () => ({
  default: ({ innovationHubIdFromSubdomain }: { innovationHubIdFromSubdomain: string }) => (
    <main>Hub home {innovationHubIdFromSubdomain}</main>
  ),
}));

const renderHome = () =>
  render(
    <MemoryRouter initialEntries={['/home']}>
      <CrdHomePage />
    </MemoryRouter>
  );

describe('the /home dispatcher on the native host resolution', () => {
  it('shows the dashboard on the platform host without a homepage', async () => {
    Object.assign(state, { homepageId: null, foundationError: undefined });
    renderHome();
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a host-resolution refusal instead of the dashboard', async () => {
    const hostRefusal = new ApolloError({
      graphQLErrors: [{ message: 'unavailable', path: ['resolve'], extensions: { code: 'UNAVAILABLE' } }],
    });
    Object.assign(state, { homepageId: null, foundationError: hostRefusal });
    renderHome();
    expect(await screen.findByRole('alert')).toHaveTextContent('apollo.errors.userMessages.operations.notEnabled');
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('dispatches the native homepage id to the hub page', async () => {
    Object.assign(state, { homepageId: 'hub-1', foundationError: undefined });
    renderHome();
    expect(await screen.findByText('Hub home hub-1')).toBeInTheDocument();
  });
});
