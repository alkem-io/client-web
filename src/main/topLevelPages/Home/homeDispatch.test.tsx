import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import CrdHomePage from './CrdHomePage';

const state = vi.hoisted(() => ({
  homepageId: null as string | null,
  foundationError: undefined as unknown,
  hub: undefined as { id: string } | undefined,
  hubError: undefined as unknown,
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
// Upstream's own hub read (kept): served, or refused by the native server.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useInnovationHubQuery: () => ({
    data: state.hub ? { platform: { innovationHub: state.hub } } : undefined,
    loading: false,
    error: state.hubError,
  }),
}));
vi.mock('@/main/ui/layout/CrdLayoutWrapper', () => ({
  CrdLayoutWrapper: ({ children }: PropsWithChildren) => children,
}));
vi.mock('@/main/crdPages/dashboard/DashboardPage', () => ({ default: () => <main>Dashboard</main> }));
vi.mock('@/main/crdPages/innovationHub/CrdInnovationHubHomePage', () => ({
  default: ({ innovationHubFromSubdomain }: { innovationHubFromSubdomain: { id: string } }) => (
    <main>Hub home {innovationHubFromSubdomain.id}</main>
  ),
}));

// The native server's schema refusal of an operation it does not serve (422 VALIDATION on no field path).
const notServed = new ApolloError({
  graphQLErrors: [{ message: 'not served', extensions: { code: 'VALIDATION' }, locations: [{ line: 1, column: 1 }] }],
});

const renderHome = () =>
  render(
    <MemoryRouter initialEntries={['/home']}>
      <CrdHomePage />
    </MemoryRouter>
  );

describe('the /home dispatcher on the native host resolution', () => {
  it('shows the dashboard on a host without a homepage, whatever the hub read answers', async () => {
    Object.assign(state, { homepageId: null, foundationError: undefined, hub: undefined, hubError: notServed });
    renderHome();
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it("shows a hub host's refused hub read instead of the dashboard", async () => {
    Object.assign(state, {
      homepageId: 'hub-homepage',
      foundationError: undefined,
      hub: undefined,
      hubError: notServed,
    });
    renderHome();
    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('shows the refusal on a declared hub host, where the pinned server refuses the host resolution itself', async () => {
    // The collector's answer on a declared hub host: resolve(url) is refused UNAVAILABLE (boot_resolve.go routeHandles),
    // so the foundation document fails and carries no homepage; upstream's hub read is refused too.
    const hostRefusal = new ApolloError({
      graphQLErrors: [{ message: 'unavailable', path: ['resolve'], extensions: { code: 'UNAVAILABLE' } }],
    });
    Object.assign(state, { homepageId: null, foundationError: hostRefusal, hub: undefined, hubError: notServed });
    renderHome();
    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('renders the upstream hub home page when the hub read is served', async () => {
    Object.assign(state, {
      homepageId: 'hub-homepage',
      foundationError: undefined,
      hub: { id: 'hub-1' },
      hubError: undefined,
    });
    renderHome();
    expect(await screen.findByText('Hub home hub-1')).toBeInTheDocument();
  });
});
