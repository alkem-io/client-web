import { ApolloError } from '@apollo/client';
import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { CookiesProvider } from 'react-cookie';
import { MemoryRouter, Outlet, Route, useLocation } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { preparedMatches } from '@/core/routing/RouteWorkProviders';

const viewer = vi.hoisted(() => ({ signedIn: false, outage: false, refetch: vi.fn(async () => undefined) }));
// root.tsx mounts the AuthenticationProvider above the routes; these tests stand in its context (no second-factor
// refusal) and the second-factor cases below set it, as upstream's tests do.
const auth = vi.hoisted(() => ({ secondFactorRequired: false }));
const routeToSecondFactor = vi.hoisted(() => vi.fn());
vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => auth,
}));
vi.mock('@/core/auth/authentication/routeToSecondFactor', () => ({ routeToSecondFactor }));
vi.mock('@/core/auth/authentication/hooks/useSignUpReturnRedirect', () => ({ useSignUpReturnRedirect: () => {} }));
vi.mock('@/domain/platform/config/useConfig', async importOriginal => {
  const { useConfig, ...module } = await importOriginal<typeof import('@/domain/platform/config/useConfig')>();
  return {
    ...module,
    useConfig: () => ({ ...useConfig(), authentication: { issuer: 'https://identity.example.test/' } }),
  };
});

// root.tsx mounts the foundation observation above TopLevelRoutes; these routing tests stand in an anonymous one.
vi.mock('@/core/foundation/NativeFoundationProvider', async () => {
  const { foundationTestData } = await import('@/core/foundation/foundationTestData');
  return {
    useNativeFoundation: () => ({
      data: viewer.outage ? undefined : foundationTestData(),
      loading: false,
      error: viewer.outage
        ? new ApolloError({
            networkError: Object.assign(new Error('session lookup failed'), {
              statusCode: 503,
              result: { errors: [{ extensions: { code: 'SESSION_STORE_UNAVAILABLE' } }] },
            }),
          })
        : undefined,
      refetch: viewer.refetch,
    }),
  };
});
vi.mock('@/core/auth/authentication/routing/IdentityRoute', () => ({
  IdentityRoute: () => (
    <>
      <Route path="/required" element={<main>Authentication required</main>} />
      <Route path="/recovery" element={<main>Recovery</main>} />
      <Route path="/settings" element={<main>Account settings</main>} />
    </>
  ),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({
    isAuthenticated: viewer.signedIn,
    loading: viewer.outage,
    loadingMe: viewer.outage,
    userModel: viewer.signedIn ? { id: 'self' } : undefined,
  }),
}));
vi.mock('@/main/ui/layout/CrdLayoutWrapper', () => ({
  CrdLayoutWrapper: ({ children }: PropsWithChildren) => children ?? <Outlet />,
}));
vi.mock('@/main/crdPages/topLevelPages/userPages/publicProfile/CrdUserProfilePage', () => ({
  default: () => <main>User profile</main>,
}));
vi.mock('@/main/crdPages/topLevelPages/userPages/settings/CrdUserSettingsRoutes', async () => {
  const { useSetBreadcrumbs } = await import('@/main/ui/breadcrumbs/BreadcrumbsContext');
  return {
    default: function SettingsRoute() {
      useSetBreadcrumbs([{ label: 'User settings' }]);
      return <main>User settings</main>;
    },
  };
});
vi.mock('@/main/crdPages/spaces/SpaceExplorerPage', () => ({
  default: () => <main>Explorer measurement is available</main>,
}));
vi.mock('@/core/ui/loading/Loading', () => ({ default: () => <div>Route fallback</div> }));
// The restored VC, innovation library, pack and hub pages read the URL resolver (upstream mounts them inside its
// provider; the forum reads its own native resolve(url), as c2-forum mounts it); each stands in as the resolver state it
// reads, and the native route resolution answers settled.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useNativeRouteResolutionQuery: () => ({ data: undefined, loading: false, error: undefined }),
}));
const resolverProbe = async (name: string) => {
  const { default: useUrlResolver } = await import('@/main/routing/urlResolver/useUrlResolver');
  return {
    default: function ResolverProbe() {
      const { providerPresent, loading } = useUrlResolver();
      return (
        <output>{`${name} resolver ${providerPresent ? 'mounted' : 'absent'}, ${loading ? 'loading' : 'settled'}`}</output>
      );
    },
  };
};
vi.mock('@/main/crdPages/topLevelPages/vcPages/CrdVCRoutes', () => resolverProbe('vc'));
vi.mock('@/main/crdPages/innovationLibrary/CrdInnovationLibraryPage', () => resolverProbe('library'));
vi.mock('@/domain/InnovationPack/InnovationPackRoute', () => resolverProbe('pack'));
vi.mock('@/main/crdPages/innovationHub/routing/CrdHubRoute', () => resolverProbe('hub'));
vi.mock('@/main/crdPages/topLevelPages/forum/CrdForumRoute', () => resolverProbe('forum'));
// App (its consent banner, user scope and language offer) has its own test; as upstream's routing tests do.
vi.mock('../ui/layout/topLevelWrappers/App', async () => {
  const { Outlet } = await import('react-router-dom');
  return { default: () => <Outlet /> };
});
vi.mock('@/domain/platform/routes/RedirectToLanding', () => ({ default: () => <main>Landing redirect</main> }));
vi.mock('@/main/crdPages/error/CrdRestrictedRoute', () => ({ CrdRestrictedRoute: () => <main>Restricted page</main> }));
vi.mock('@/main/crdPages/topLevelPages/documentation/CrdDocumentationPage', () => ({
  default: () => <main>Documentation page</main>,
}));

// The route table calls the mocked IdentityRoute while the module loads.
const { topLevelRoutes, TopLevelRoutes } = await import('./TopLevelRoutes');

it.each([
  ['/recovery', 'Recovery'],
  ['/settings', 'Account settings'],
])('keeps %s on the platform with a separate issuer', (pathname, view) => {
  const replace = vi.fn();
  vi.stubGlobal('location', { origin: 'https://platform.example.test', pathname, search: '?flow=fixture', replace });
  vi.stubEnv('MODE', 'production');
  try {
    render(
      <MemoryRouter initialEntries={[`${pathname}?flow=fixture`]}>
        <TopLevelRoutes />
      </MemoryRouter>,
      { wrapper: CookiesProvider }
    );
    expect(screen.getByText(view)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

describe('initial explorer route', () => {
  it('prepares the Explorer module and data read for a direct visit', async () => {
    const [route] = preparedMatches(topLevelRoutes, '/spaces');
    expect(route?.reads).toHaveLength(1);
    expect(await route?.load?.()).toMatchObject({ default: expect.any(Function) });
    render(
      <MemoryRouter initialEntries={['/spaces']}>
        <MockedProvider>
          <TopLevelRoutes />
        </MockedProvider>
      </MemoryRouter>,
      { wrapper: CookiesProvider }
    );

    expect(await screen.findByText('Explorer measurement is available')).toBeInTheDocument();
    expect(screen.queryByText('Route fallback')).not.toBeInTheDocument();
  });
});

describe('legacy static routes (71f8ddcf TopLevelRoutes.tsx)', () => {
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <TopLevelRoutes />
      </MemoryRouter>,
      { wrapper: CookiesProvider }
    );

  it('runs the landing redirect at the root', () => {
    at('/');
    expect(screen.getByText('Landing redirect')).toBeInTheDocument();
  });

  it.each(['/help', '/about', '/docs'])('shows the documentation at %s', async path => {
    at(path);
    expect(await screen.findByText('Documentation page')).toBeInTheDocument();
  });

  it('shows the restricted page', () => {
    at('/restricted');
    expect(screen.getByText('Restricted page')).toBeInTheDocument();
  });
});

// Upstream TopLevelRoutes.test.tsx (#10604), on our route table.
describe('TopLevelRoutes — session refused for a second factor', () => {
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <TopLevelRoutes />
      </MemoryRouter>,
      { wrapper: CookiesProvider }
    );

  beforeEach(() => {
    auth.secondFactorRequired = false;
    routeToSecondFactor.mockClear();
  });

  it('calls the helper once and renders nothing outside the auth routes', () => {
    auth.secondFactorRequired = true;

    const { container } = at('/');

    expect(routeToSecondFactor).toHaveBeenCalledTimes(1);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the auth routes without routing away', () => {
    auth.secondFactorRequired = true;

    at('/required');

    expect(routeToSecondFactor).not.toHaveBeenCalled();
    expect(screen.getByText('Authentication required')).toBeInTheDocument();
  });

  it('renders the routes for a served session', () => {
    at('/');

    expect(routeToSecondFactor).not.toHaveBeenCalled();
    expect(screen.getByText('Landing redirect')).toBeInTheDocument();
  });
});

const LocationProbe = () => {
  const { pathname, search, hash } = useLocation();
  return <output data-testid="location">{pathname + search + hash}</output>;
};

describe('legacy user routes', () => {
  // The user routes and their settings route are rendered lazily, one inside the other. Load both once up front so
  // the signed-in test's wait covers rendering them, not compiling their module graphs, which takes over a second
  // when the whole suite runs in parallel.
  beforeAll(async () => {
    await import('@/main/crdPages/topLevelPages/userPages/CrdUserRoutes');
    await import('@/main/crdPages/topLevelPages/userPages/settings/CrdUserSettingsRoutes');
  }, 60_000);

  const atSecurity = () =>
    render(
      <MemoryRouter initialEntries={['/user/me/settings/security?flow=test#passkeys']}>
        <MockedProvider>
          <TopLevelRoutes />
        </MockedProvider>
        <LocationProbe />
      </MemoryRouter>,
      { wrapper: CookiesProvider }
    );

  it('redirects a signed-out visitor with the legacy pathname-only return URL', () => {
    atSecurity();
    expect(screen.getByTestId('location').textContent).toBe(
      `/required?returnUrl=${window.location.origin}/user/me/settings/security`
    );
  });

  it('mounts the existing self settings route for a signed-in Viewer', async () => {
    viewer.signedIn = true;
    try {
      atSecurity();
      expect(await screen.findByText('User settings')).toBeInTheDocument();
    } finally {
      viewer.signedIn = false;
    }
  });

  it('keeps the settings URL and retries Foundation at the gate during an outage', () => {
    viewer.outage = true;
    try {
      atSecurity();
      expect(screen.getByTestId('location')).toHaveTextContent('/user/me/settings/security?flow=test#passkeys');
      fireEvent.click(within(screen.getByRole('alert')).getByRole('button'));
      expect(viewer.refetch).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Authentication required')).not.toBeInTheDocument();
    } finally {
      viewer.outage = false;
      viewer.refetch.mockClear();
    }
  });
});

describe('restored upstream branches under the URL resolver (round-3 finding 3)', () => {
  it.each([
    ['/vc/some-vc/settings', 'vc'],
    ['/innovation-library', 'library'],
    ['/innovation-packs/some-pack', 'pack'],
    ['/hub/some-hub', 'hub'],
  ])('%s mounts its page inside the resolver, which settles instead of staying in loading', async (path, name) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <MockedProvider>
          <TopLevelRoutes />
        </MockedProvider>
      </MemoryRouter>,
      { wrapper: CookiesProvider }
    );
    expect(await screen.findByText(`${name} resolver mounted, settled`)).toBeInTheDocument();
  });
});
