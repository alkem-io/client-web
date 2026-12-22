import { ApolloProvider } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type PropsWithChildren, type ReactNode, useContext } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Error40XBoundary } from '@/core/40XErrorHandler/ErrorBoundary';
import { createV2ApolloLifetime } from '@/core/apollo/v2/createV2ApolloClient';
import { V2ApolloProvider } from '@/core/apollo/v2/V2ApolloProvider';
import { KratosPublicUrlContext } from '@/core/auth/authentication/hooks/KratosPublicUrlContext';
import '@/core/i18n/config';
import usePlatformOrigin from '@/domain/platform/routes/usePlatformOrigin';
import { useConfig } from '../useConfig';
import { NativeConfigProvider } from './NativeConfigProvider';

function Probe() {
  const { locations, language, isFeatureEnabled, serverMetadata, authentication } = useConfig();
  const origin = usePlatformOrigin();
  const kratos = useContext(KratosPublicUrlContext);
  return (
    <pre data-testid="config">
      {JSON.stringify({
        domain: locations?.domain,
        landing: locations?.landing,
        language,
        origin,
        issuer: authentication?.issuer,
        kratos,
        enabled: isFeatureEnabled('LANDING_PAGE'),
        services: serverMetadata.services,
      })}
    </pre>
  );
}
const config = {
  __typename: 'Config',
  platformId: '00000000-0000-0000-0000-000000000001',
  matrix: { __typename: 'ConfigMatrix', sessionBaseUrl: '/', serverName: 'matrix.example.test' },
  activityKinds: [],
  visualConstraints: [],
  languages: ['en', 'nl'],
  defaultLanguage: 'en',
  authProviders: ['ory'],
  vapidPublicKey: null,
  pointers: { __typename: 'ConfigPointers', forumSpace: null, releasesCategory: null, licensing: 'licensing' },
  storage: { __typename: 'StorageLimits', maxFileSize: 5_000_000, allowedMime: ['image/png'] },
  features: { 'landing-page': true },
  authentication: {
    __typename: 'ConfigAuthentication',
    kratosPublicUrl: 'https://platform.example.test/ory/kratos/public',
    issuer: 'https://identity.example.test/hydra/',
  },
  links: [
    { __typename: 'ConfigLink', key: 'domain', url: 'https://platform.example.test' },
    { __typename: 'ConfigLink', key: 'landing', url: 'https://public.example.test/start/' },
  ],
  iframeAllowlist: [],
  logo: '',
  telemetry: null,
  geo: null,
  versions: { __typename: 'ConfigVersions', server: 'pinned-version' },
};
const admitted = {
  requester: '00000000-0000-0000-0000-000000000008',
  effective: '00000000-0000-0000-0000-000000000008',
  anonymous: true,
};
const viewer = {
  __typename: 'Viewer',
  id: '00000000-0000-0000-0000-000000000000',
  actor: null,
  session: { __typename: 'SessionInfo', authenticated: false, issuedAt: null, fresh: false, authMethods: [] },
  settings: null,
  language: null,
  homeSpace: null,
};
const spaces = { __typename: 'SpaceConnection', edges: [], pageInfo: { __typename: 'PageInfo', hasNextPage: false } };
const reply = () =>
  new Response(
    JSON.stringify({
      data: { config, viewer, spaces, resolve: { __typename: 'ResolveResult', homepage: null } },
      extensions: { requestContext: admitted },
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );
const clients: Array<ReturnType<ReturnType<typeof createV2ApolloLifetime>['getSnapshot']>['client']> = [];
function setup(matrixSession?: (url: string) => ReactNode) {
  const client = createV2ApolloLifetime('/api/private/graphql').getSnapshot().client;
  clients.push(client);
  const Wrapper = ({ children }: PropsWithChildren) => (
    <ApolloProvider client={client}>
      <MemoryRouter>
        <Error40XBoundary errorComponent={({ error }) => <p role="alert">{error?.message}</p>}>
          <NativeConfigProvider matrixSession={matrixSession}>{children}</NativeConfigProvider>
        </Error40XBoundary>
      </MemoryRouter>
    </ApolloProvider>
  );
  return Wrapper;
}

afterEach(() => {
  for (const client of clients) client.stop();
  clients.length = 0;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('foundation configuration through the existing context', () => {
  test.each([
    ['hub.platform.example.test', false],
    ['platform.example.test', true],
  ])('controls Matrix session startup on %s', async (hostname, startsMatrix) => {
    vi.stubEnv('MODE', 'production');
    vi.stubGlobal('location', { ...window.location, hostname });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => reply())
    );
    const matrixSession = vi.fn(() => null);
    render(<Probe />, { wrapper: setup(matrixSession) });

    await screen.findByTestId('config');
    if (startsMatrix) expect(matrixSession).toHaveBeenCalledWith('/');
    else expect(matrixSession).not.toHaveBeenCalled();
  });

  test.each([
    ['/logout', 401, 'served'],
    ['/home', 401, 'sign-in'],
    ['/logout/extra', 401, 'sign-in'],
    ['/logout', 403, 'error'],
  ] as const)('keeps management reachability precise at %s with HTTP %s', async (path, status, outcome) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const replace = vi.fn();
    vi.stubGlobal('location', { ...window.location, replace });
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ errors: [{ message: 'Admission refused' }] }), {
            status,
            headers: { 'Content-Type': 'application/json' },
          })
      )
    );
    render(
      <MemoryRouter initialEntries={[path]}>
        <V2ApolloProvider uri="/api/private/graphql">
          <Error40XBoundary errorComponent={({ error }) => <p role="alert">{error?.message}</p>}>
            <NativeConfigProvider>
              <p>Existing management consumer</p>
            </NativeConfigProvider>
          </Error40XBoundary>
        </V2ApolloProvider>
      </MemoryRouter>
    );
    if (outcome === 'served') expect(await screen.findByText('Existing management consumer')).toBeVisible();
    else if (outcome === 'error') await screen.findByRole('alert');
    else await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    if (outcome !== 'served') expect(screen.queryByText('Existing management consumer')).not.toBeInTheDocument();
    if (outcome !== 'sign-in') expect(replace).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('takes a member whose session ended to the sign-in, with the page to come back to, instead of an error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const replace = vi.fn();
    vi.stubGlobal('location', { ...window.location, replace });
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ errors: [{ message: 'Unauthenticated', extensions: { code: 'UNAUTHENTICATED' } }] }),
            { status: 401, headers: { 'Content-Type': 'application/json' } }
          )
      )
    );
    render(
      <MemoryRouter initialEntries={['/user/me/settings/profile?tab=about#bio']}>
        <V2ApolloProvider uri="/api/private/graphql">
          <Error40XBoundary errorComponent={({ error }) => <p role="alert">{error?.message}</p>}>
            <NativeConfigProvider>
              <p>Existing management consumer</p>
            </NativeConfigProvider>
          </Error40XBoundary>
        </V2ApolloProvider>
      </MemoryRouter>
    );
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        '/logout?signInAgain=true&returnUrl=%2Fuser%2Fme%2Fsettings%2Fprofile%3Ftab%3Dabout%23bio'
      )
    );
    expect(replace).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Existing management consumer')).not.toBeInTheDocument();
  });

  test('uses one anonymous public configuration request and reuses its cache on revisit', async () => {
    let respond!: (response: Response) => void;
    const fetch = vi.fn(
      (_url: RequestInfo | URL, _options?: RequestInit) =>
        new Promise<Response>(resolve => {
          respond = resolve;
        })
    );
    vi.stubGlobal('fetch', fetch);
    const Wrapper = setup();
    const first = render(<Probe />, { wrapper: Wrapper });
    expect(screen.getByText('Loading configuration ...')).toBeVisible();
    expect(screen.queryByTestId('config')).not.toBeInTheDocument();
    await act(async () => respond(reply()));
    await screen.findByTestId('config');
    expect(JSON.parse(screen.getByTestId('config').textContent ?? '{}')).toEqual({
      domain: 'platform.example.test',
      landing: 'https://public.example.test/start/',
      origin: 'https://platform.example.test',
      issuer: 'https://identity.example.test/hydra/',
      kratos: 'https://platform.example.test/ory/kratos/public',
      language: { eligible: ['en', 'nl'], default: 'en' },
      enabled: true,
      services: [{ version: 'pinned-version' }],
    });
    const options = fetch.mock.calls[0][1];
    const body = JSON.parse(String(options?.body));
    expect(options?.credentials).toBe('omit');
    expect(body.operationName).toBe('NativeConfiguration');
    expect(body.query).toMatch(/\bmatrix\s*\{\s*sessionBaseUrl\b/);
    expect(body.query).toMatch(/\bvapidPublicKey\b/);
    expect(body.query).toMatch(/\bpointers\s*\{\s*forumSpace\s+releasesCategory\s+licensing\b/);
    expect(body.query).toMatch(/\bstorage\s*\{\s*maxFileSize\s+allowedMime\b/);
    expect(body.query).not.toMatch(/\b(?:assistantCapabilities|notificationKinds)\b/);
    first.unmount();
    render(<Probe />, { wrapper: Wrapper });
    await screen.findByTestId('config');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('a failed configuration does not render children with disabled flags or an anonymous default', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              errors: [{ message: 'Public configuration unavailable', extensions: { code: 'UNAVAILABLE' } }],
              extensions: { requestContext: admitted },
            }),
            { headers: { 'Content-Type': 'application/json' } }
          )
      )
    );
    render(<Probe />, { wrapper: setup() });
    expect(await screen.findByRole('alert')).toHaveTextContent('Public configuration unavailable');
    expect(screen.queryByTestId('config')).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('a session-store outage remains unavailable until an actual successful retry', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            errors: [{ message: 'Session store unavailable', extensions: { code: 'SESSION_STORE_UNAVAILABLE' } }],
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
    );
    vi.stubGlobal('fetch', fetch);
    render(<Probe />, { wrapper: setup() });
    await act(() => vi.runAllTimersAsync());
    expect(fetch).toHaveBeenCalledTimes(5);
    expect(screen.queryByTestId('config')).not.toBeInTheDocument();
    expect(screen.getByText('Loading configuration ...')).toBeVisible();
    fetch.mockImplementation(async () => reply());
    fireEvent.click(screen.getByRole('button'));
    await act(() => vi.runAllTimersAsync());
    vi.useRealTimers();
    await waitFor(() => expect(screen.getByTestId('config')).toHaveTextContent('platform.example.test'));
    expect(fetch).toHaveBeenCalledTimes(6);
  });
});

describe('an unreachable server (legacy ConfigProvider #10720: 8 s an attempt, one retry after 2 s, then maintenance)', () => {
  test('retries once, then shows the unexpected-maintenance page and re-checks every 30 s until the configuration loads', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let reachable = false;
    const timeout = () => Promise.reject(new DOMException('The operation timed out.', 'TimeoutError'));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => (reachable ? reply() : timeout()))
    );
    const Wrapper = setup();
    const { container } = render(
      <Wrapper>
        <Probe />
      </Wrapper>
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.queryByTestId('config')).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(container.querySelector('iframe')).not.toBeNull());
    expect(container.querySelector('iframe')?.getAttribute('src')).toMatch(/\/maintenance\/unexpected\.html$/);

    reachable = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30 * 1000);
    });
    expect(await screen.findByTestId('config')).toBeVisible();
    expect(container.querySelector('iframe')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  test('a deliberate refusal is not unreachability: it still reaches the error boundary, with no maintenance page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ errors: [{ message: 'Admission refused' }] }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' },
          })
      )
    );
    const Wrapper = setup();
    const { container } = render(
      <Wrapper>
        <Probe />
      </Wrapper>
    );
    await screen.findByRole('alert');
    expect(container.querySelector('iframe')).toBeNull();
  });
});
