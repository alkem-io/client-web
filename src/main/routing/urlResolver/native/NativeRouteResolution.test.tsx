import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import * as Sentry from '@sentry/react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Component, type PropsWithChildren, type ReactNode } from 'react';
import { CookiesProvider } from 'react-cookie';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { Error40XBoundary } from '@/core/40XErrorHandler/ErrorBoundary';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import * as sentryLog from '@/core/logging/sentry/log';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { useNativeSubspaces } from '@/domain/space/hooks/useNativeSubspaces';
import { CrdAwareErrorComponent } from '@/main/crdPages/error/CrdAwareErrorComponent';
import { UrlResolverProvider } from '../UrlResolverProvider';
import useUrlResolver from '../useUrlResolver';

vi.mock('@sentry/react', async importOriginal => ({
  ...(await importOriginal<typeof Sentry>()),
  captureEvent: vi.fn(),
}));
vi.mock('@/core/auth/authentication/routing/IdentityRoute', () => ({
  IdentityRoute: () => <Route path="/required" element={<SignInDestination />} />,
}));
// The shell owns the breadcrumb, banner and width providers the space pages publish into (as upstream's wrapper does).
vi.mock('@/main/ui/layout/CrdLayoutWrapper', async () => {
  const { BreadcrumbsProvider } = await import('@/main/ui/breadcrumbs/BreadcrumbsContext');
  const { BannerOverlayProvider } = await import('@/main/ui/layout/BannerOverlayContext');
  const { LayoutWidthProvider } = await import('@/main/ui/layout/LayoutWidthContext');
  return {
    CrdLayoutWrapper: ({ children }: PropsWithChildren) => (
      <BreadcrumbsProvider>
        <BannerOverlayProvider>
          <LayoutWidthProvider>{children}</LayoutWidthProvider>
        </BannerOverlayProvider>
      </BreadcrumbsProvider>
    ),
  };
});
vi.mock('@/main/crdPages/spaces/SpaceExplorerPage', () => ({ default: () => <main>Explorer</main> }));

class Boundary extends Component<PropsWithChildren, { error?: Error & { redirectUrl?: string } }> {
  state: { error?: Error & { redirectUrl?: string } } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <div role="alert">
        {this.state.error.message}
        {this.state.error.redirectUrl}
      </div>
    ) : (
      this.props.children
    );
  }
}
// root.tsx mounts these above TopLevelRoutes.
const Viewer = ({ children, authenticated = false }: PropsWithChildren<{ authenticated?: boolean }>) => (
  <NativeFoundationContext
    value={{
      data: authenticated ? memberFoundationTestData() : foundationTestData(),
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    }}
  >
    {children}
  </NativeFoundationContext>
);
const AppProviders = ({ children, authenticated }: { children: ReactNode; authenticated?: boolean }) => (
  <CookiesProvider>
    <GlobalStateProvider>
      <Viewer authenticated={authenticated}>{children}</Viewer>
    </GlobalStateProvider>
  </CookiesProvider>
);
function Probe() {
  return <output>{JSON.stringify(useUrlResolver())}</output>;
}

function SignInDestination() {
  const { pathname, search, hash } = useLocation();
  return <output>{decodeURIComponent(pathname + search + hash)}</output>;
}
const resolved = (id: string, path: string) => ({
  __typename: 'ResolveResult',
  state: 'OK',
  matchedPrefix: path,
  remainder: [],
  node: { __typename: 'Space', entityType: 'space', id, depth: 4, kind: 'SPACE' },
  ancestors: Array.from({ length: 4 }, (_, depth) => ({
    __typename: 'Space',
    entityType: 'space',
    id: `ancestor-${depth}`,
    depth,
    kind: 'SPACE',
  })),
  closestReadable: null,
  homepage: null,
  space: { __typename: 'Space', entityType: 'space', id, depth: 4, kind: 'SPACE' },
  spacePage: null,
  shellAncestors: [],
});

const topLevel = {
  __typename: 'Space',
  entityType: 'space',
  id: 'root',
  depth: 0,
  kind: 'SPACE',
  url: '/root',
  settings: {},
  stages: [],
};

// The route table calls the mocked IdentityRoute while the module loads.
const { TopLevelRoutes } = await import('../../TopLevelRoutes');

describe('native canonical routes', () => {
  beforeAll(async () => {
    // Finish evaluating the lazy route module before testing the requests made on a cold navigation.
    await import('@/main/crdPages/space/routing/CrdSpaceRoutes');
  }, 120_000);

  test('uses router navigation, sends the actual path and clears old identities while resolving', async () => {
    const requests: string[] = [];
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            requests.push(operation.variables.url);
            const path = new URL(operation.variables.url).pathname;
            const timer = setTimeout(() => {
              observer.next({ data: { resolve: resolved(path, path) } });
              observer.complete();
            }, 30);
            return () => clearTimeout(timer);
          })
      ),
    });
    render(
      <ApolloProvider client={client}>
        <Viewer>
          <MemoryRouter initialEntries={['/root']}>
            <Link to="/root/settings/about">next</Link>
            <UrlResolverProvider>
              <Probe />
            </UrlResolverProvider>
          </MemoryRouter>
        </Viewer>
      </ApolloProvider>
    );
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('"spaceId":"/root"'));
    fireEvent.click(screen.getByText('next'));
    expect(screen.getByRole('status')).not.toHaveTextContent('"spaceId":"/root"');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('"spaceId":"/root/settings/about"'));
    expect(requests.map(url => new URL(url).pathname)).toEqual(['/root', '/root/settings/about']);
  });

  test.each(['', '/about'])(
    'a cold top-level space%s sends the route resolution and one page request',
    async suffix => {
      const requests: string[] = [];
      const client = new ApolloClient({
        cache: createV2Cache(),
        link: new ApolloLink(
          operation =>
            new Observable(observer => {
              requests.push(operation.operationName);
              if (operation.operationName === 'NativeRouteResolution') {
                const space = {
                  __typename: 'Space',
                  entityType: 'space',
                  id: 'root',
                  depth: 0,
                  kind: 'SPACE',
                  url: '/root',
                  settings: {},
                  stages: [],
                };
                observer.next({
                  data: {
                    resolve: {
                      ...resolved('root', '/root'),
                      remainder: suffix ? ['about'] : [],
                      node: space,
                      ancestors: [],
                      space,
                    },
                  },
                });
                observer.complete();
              }
            })
        ),
      });
      render(
        <AppProviders>
          <ApolloProvider client={client}>
            <MemoryRouter initialEntries={[`/root${suffix}`]}>
              <TopLevelRoutes />
            </MemoryRouter>
          </ApolloProvider>
        </AppProviders>
      );
      await waitFor(() => expect(requests).toContain('SpacePage'));
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(requests).toEqual(['NativeRouteResolution', 'SpacePage']);
    }
  );

  test('propagates backend unavailability of the page request without rendering an empty page', async () => {
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            if (operation.operationName === 'NativeRouteResolution') {
              observer.next({
                data: { resolve: { ...resolved('root', '/root'), node: topLevel, ancestors: [], space: topLevel } },
              });
              observer.complete();
            } else observer.error(new Error('UNAVAILABLE native reader'));
          })
      ),
    });
    render(
      <AppProviders>
        <ApolloProvider client={client}>
          <MemoryRouter initialEntries={['/root']}>
            <Boundary>
              <TopLevelRoutes />
            </Boundary>
          </MemoryRouter>
        </ApolloProvider>
      </AppProviders>
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('UNAVAILABLE native reader');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  test.each([true, false])('renders an archived route as a redirect dialog (signed in: %s)', async isAuthenticated => {
    const requests: string[] = [];
    const consoleError = vi.spyOn(console, 'error');
    const log404 = vi.spyOn(sentryLog, 'log404NotFound');
    const captureEvent = vi.mocked(Sentry.captureEvent).mockClear();
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            requests.push(operation.operationName);
            observer.next({
              data: {
                resolve: {
                  ...resolved('root', '/archived'),
                  state: 'NOT_FOUND',
                  node: null,
                  space: null,
                  ancestors: [],
                },
              },
            });
            observer.complete();
          })
      ),
    });
    try {
      render(
        <AppProviders authenticated={isAuthenticated}>
          <ApolloProvider client={client}>
            <MemoryRouter initialEntries={['/archived/about?from=link#section']}>
              <Boundary>
                <TopLevelRoutes />
              </Boundary>
            </MemoryRouter>
          </ApolloProvider>
        </AppProviders>
      );
      // As legacy, a not-found route is not a sign-in prompt: both viewers get the 404 and the redirect home.
      // The modal dialog hides the page behind it from the accessibility tree.
      expect(
        await screen.findByRole('dialog', { name: /We are redirecting you|redirectDialog\.title/ })
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /page not found|notFound.title/, hidden: true })).toBeInTheDocument();
      expect(screen.queryByText(/^\/required/)).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(requests).toEqual(['NativeRouteResolution']);
      expect(consoleError).not.toHaveBeenCalled();
      expect(log404).toHaveBeenCalledExactlyOnceWith({ logToConsole: false });
      expect(captureEvent).toHaveBeenCalledTimes(1);
      expect(captureEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringMatching(/^404:/),
          extra: expect.objectContaining({ url: document.location.href, referrer: document.referrer }),
        })
      );
    } finally {
      consoleError.mockRestore();
      log404.mockRestore();
      captureEvent.mockClear();
      client.stop();
    }
  });

  test('logs a missing node thrown by a data hook through the 404 boundary', async () => {
    function Subspaces() {
      useNativeSubspaces('root');
      return null;
    }

    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        () =>
          new Observable(observer => {
            observer.next({
              data: {
                node: null,
                spaces: { edges: [], pageInfo: { hasNextPage: false, endCursor: null }, totalCount: 0 },
              },
            });
            observer.complete();
          })
      ),
    });
    const log404 = vi.spyOn(sentryLog, 'log404NotFound');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <ApolloProvider client={client}>
          <MemoryRouter>
            <Error40XBoundary errorComponent={errorState => <CrdAwareErrorComponent {...errorState} />}>
              <Subspaces />
            </Error40XBoundary>
          </MemoryRouter>
        </ApolloProvider>
      );
      expect(await screen.findByRole('heading', { name: /page not found|notFound.title/ })).toBeVisible();
      expect(log404).toHaveBeenCalledExactlyOnceWith();
    } finally {
      consoleError.mockRestore();
      log404.mockRestore();
      client.stop();
    }
  });

  const forbiddenSpace = (authenticated: boolean) => {
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        () =>
          new Observable(observer => {
            observer.next({ data: { resolve: { ...resolved('root', '/root'), state: 'FORBIDDEN' } } });
            observer.complete();
          })
      ),
    });
    render(
      <ApolloProvider client={client}>
        <Viewer authenticated={authenticated}>
          <MemoryRouter initialEntries={['/root']}>
            <Boundary>
              <Routes>
                <Route path="/required" element={<SignInDestination />} />
                <Route
                  path="*"
                  element={
                    <UrlResolverProvider>
                      <Probe />
                    </UrlResolverProvider>
                  }
                />
              </Routes>
            </Boundary>
          </MemoryRouter>
        </Viewer>
      </ApolloProvider>
    );
  };

  test('a signed-in viewer of a space they may see but not read gets the space resolved, as legacy (its About)', async () => {
    forbiddenSpace(true);
    await waitFor(() => expect(screen.getByRole('status', { hidden: true }).textContent).toContain('"spaceId":"root"'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('an anonymous visitor of a space they may not read is still sent to sign in', async () => {
    forbiddenSpace(false);
    expect(await screen.findByText(/^\/required/)).toBeVisible();
  });
});
