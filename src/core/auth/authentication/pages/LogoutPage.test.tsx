import { ApolloClient, ApolloError, gql, useApolloClient } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode, useLayoutEffect } from 'react';
import { Cookies, CookiesProvider } from 'react-cookie';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { V2ApolloProvider } from '@/core/apollo/v2/V2ApolloProvider';
import {
  OIDC_RECOVERY_ATTEMPTED_KEY,
  STORAGE_KEY_RETURN_URL,
  STORAGE_KEY_SIGNUP_RETURN_ARMED,
} from '@/core/auth/authentication/constants/authentication.constants';
import { PlatformOriginContext } from '@/domain/platform/routes/PlatformOriginContext';
import {
  DEVICE_PUSH_SUBSCRIPTION_ID_KEY,
  DEVICE_PUSH_TOKEN_KEY,
  PUSH_SUBSCRIPTION_ID_KEY,
} from '@/main/pushNotifications/constants';
import { MESSAGING_DRAFTS_STORAGE_KEY } from '@/main/userMessaging/messagingDrafts';
import LogoutPage from './LogoutPage';

const { getFlow, endKratosSsoSession, foundation } = vi.hoisted(() => ({
  getFlow: vi.fn(),
  endKratosSsoSession: vi.fn(),
  foundation: {
    data: { viewer: { session: { authenticated: false } } } as
      | { viewer: { session: { authenticated: boolean } } }
      | undefined,
    loading: false,
    error: undefined as ApolloError | undefined,
    refetch: vi.fn(),
  },
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({ useNativeFoundation: () => foundation }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/main/crdPages/auth/AuthShellWrapper', () => ({
  AuthShellWrapper: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/core/auth/authentication/hooks/useKratosLogout', () => ({
  useKratosLogout: () => ({ getKratosLogoutUrl: getFlow, endKratosSsoSession }),
}));

const fetchLogout = vi.fn<typeof fetch>();
// The BFF logout answers queue here, so the restored push mutations and id-token-hint read (other URLs) never take one.
const logoutAnswers: Response[] = [];
const queueLogout = (response: Response) => logoutAnswers.push(response);
// The native unbind (V2UnsubscribePush, by registration id); the fake server refuses it unless a test serves it.
const PUSH_MUTATIONS = new Set(['V2UnsubscribePush']);
const refusal = () =>
  new Response(JSON.stringify({ errors: [{ message: 'Cannot query field', extensions: { code: 'VALIDATION' } }] }), {
    status: 422,
    headers: { 'Content-Type': 'application/json' },
  });
const nonPushCalls = () =>
  fetchLogout.mock.calls
    .filter(([input, init]) => {
      if (String(input) !== '/unserved-graphql') return String(input) !== '/api/auth/oidc/id-token-hint';
      return !PUSH_MUTATIONS.has(JSON.parse(String(init?.body ?? '{}')).operationName);
    })
    .map(([input]) => String(input));
const replace = vi.fn();
const originalLocation = window.location;
const cacheQuery = gql`query PrivateCacheFixture { privateText }`;
const publicQuery = gql`query AvailableAfterLogout { config { platformId } }`;
const publicConfig = { config: { __typename: 'Config', platformId: '11111111-1111-1111-1111-111111111111' } };
const publicResponse = () =>
  new Response(
    JSON.stringify({
      data: publicConfig,
      extensions: {
        requestContext: {
          requester: '10000000-0000-0000-0000-000000000001',
          effective: '10000000-0000-0000-0000-000000000001',
          anonymous: true,
        },
      },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
let clients: ApolloClient<object>[];
let client: ApolloClient<object>;
const logoutPath = `/api/auth/oidc/logout?${new URLSearchParams({ post_logout_redirect_uri: `${window.location.origin}/logout` })}`;

beforeEach(() => {
  clients = [];
  logoutAnswers.length = 0;
  fetchLogout.mockReset().mockImplementation(async (input, init) => {
    if (String(input) === '/unserved-graphql') {
      // By default the unbind is refused, so a binding stays reported unless a test serves it.
      return PUSH_MUTATIONS.has(JSON.parse(String(init?.body ?? '{}')).operationName) ? refusal() : publicResponse();
    }
    if (String(input).startsWith('/api/auth/oidc/logout')) {
      const answer = logoutAnswers.shift();
      if (answer) return answer;
    }
    throw new Error(`Unexpected request: ${String(input)}`);
  });
  window.history.replaceState({}, '', '/logout');
  replace.mockReset();
  getFlow.mockReset().mockResolvedValue({ kind: 'no-session' });
  endKratosSsoSession.mockReset().mockResolvedValue('ended');
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal('fetch', fetchLogout);
  vi.stubGlobal('location', {
    get origin() {
      return originalLocation.origin;
    },
    get pathname() {
      return originalLocation.pathname;
    },
    get search() {
      return originalLocation.search;
    },
    get hash() {
      return originalLocation.hash;
    },
    replace,
  });
  foundation.data = { viewer: { session: { authenticated: false } } };
  foundation.loading = false;
  foundation.error = undefined;
  foundation.refetch.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  client.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function CacheFixture({ children }: { children: ReactNode }) {
  const currentClient = useApolloClient();
  useLayoutEffect(() => {
    client = currentClient;
    clients.push(currentClient);
    if (clients.length === 1)
      currentClient.writeQuery({ query: cacheQuery, data: { privateText: 'Stored private content' } });
  }, [currentClient]);
  return children;
}

const logoutTree = (platformOrigin?: string) => (
  <V2ApolloProvider uri="/unserved-graphql">
    <CacheFixture>
      <BrowserRouter>
        <CookiesProvider>
          <Routes>
            <Route
              path="/logout"
              element={
                <PlatformOriginContext value={platformOrigin}>
                  <LogoutPage />
                </PlatformOriginContext>
              }
            />
            <Route path="/home" element={<output>Usable home</output>} />
          </Routes>
        </CookiesProvider>
      </BrowserRouter>
    </CacheFixture>
  </V2ApolloProvider>
);

const renderLogout = (platformOrigin?: string) => render(logoutTree(platformOrigin));

const setHubLogoutLocation = () => {
  vi.stubEnv('MODE', 'production');
  window.history.replaceState({}, '', '/logout?signInAgain=true');
  vi.stubGlobal('location', {
    origin: 'https://hub.platform.test',
    protocol: 'https:',
    hostname: 'hub.platform.test',
    pathname: '/logout',
    search: '?signInAgain=true',
    replace,
  });
};

describe('current logout consumer and retained notification cleanup obligation', () => {
  it.each([
    { serverResult: 'released', browserReleased: true },
    { serverResult: 'released', browserReleased: false },
    { serverResult: 'failed', browserReleased: true },
    { serverResult: 'not found', browserReleased: true },
  ])('cleans up hub push before provider logout (%j)', async ({ serverResult, browserReleased }) => {
    setHubLogoutLocation();
    localStorage.setItem(PUSH_SUBSCRIPTION_ID_KEY, 'saved-browser-subscription');
    if (serverResult !== 'failed') {
      fetchLogout.mockResolvedValue(
        Response.json({
          ...(serverResult === 'not found'
            ? {
                data: null,
                errors: [{ message: 'not found', path: ['unsubscribePush'], extensions: { code: 'NOT_FOUND' } }],
              }
            : { data: { unsubscribePush: true } }),
          extensions: {
            requestContext: {
              requester: '10000000-0000-0000-0000-000000000001',
              effective: '10000000-0000-0000-0000-000000000001',
              anonymous: false,
            },
          },
        })
      );
    }
    let finish: (value: boolean) => void = () => {};
    const unsubscribe = vi.fn(
      () =>
        new Promise<boolean>(resolve => {
          finish = resolve;
        })
    );
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: vi.fn().mockResolvedValue({
          pushManager: { getSubscription: vi.fn().mockResolvedValue({ unsubscribe }) },
        }),
      },
    });
    foundation.data = { viewer: { session: { authenticated: true } } };
    renderLogout('https://platform.test');

    await waitFor(() => expect(unsubscribe).toHaveBeenCalledTimes(1));
    expect(replace).not.toHaveBeenCalled();
    finish(browserReleased);
    const cleanupComplete = serverResult !== 'failed' && browserReleased;
    if (!cleanupComplete) {
      expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.pushCleanupBeforeSignOut');
      expect(replace).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'pages.logout.continue' }));
    }
    await waitFor(() =>
      expect(replace).toHaveBeenCalledExactlyOnceWith('https://platform.test/logout?signInAgain=true')
    );
    if (cleanupComplete) expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchLogout.mock.calls.map(([url]) => url)).toEqual(['/unserved-graphql']);
    expect(JSON.parse(String(fetchLogout.mock.calls[0][1]?.body))).toMatchObject({
      operationName: 'V2UnsubscribePush',
      variables: { id: 'saved-browser-subscription' },
    });
    expect(localStorage.getItem(PUSH_SUBSCRIPTION_ID_KEY)).toBe(cleanupComplete ? null : 'saved-browser-subscription');
    expect(getFlow).not.toHaveBeenCalled();
    expect(endKratosSsoSession).not.toHaveBeenCalled();
  });

  it('lets hub sign-out continue when browser push cleanup stalls', async () => {
    vi.useFakeTimers();
    setHubLogoutLocation();
    let finish: (value: boolean) => void = () => {};
    const unsubscribe = vi.fn(
      () =>
        new Promise<boolean>(resolve => {
          finish = resolve;
        })
    );
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: vi.fn().mockResolvedValue({
          pushManager: { getSubscription: vi.fn().mockResolvedValue({ unsubscribe }) },
        }),
      },
    });
    renderLogout('https://platform.test');

    await act(() => vi.advanceTimersByTimeAsync(4_999));
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByRole('alert')).toHaveTextContent('pages.logout.pushCleanupBeforeSignOut');
    await act(async () => finish(true));
    expect(replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'pages.logout.continue' }));
    expect(replace).toHaveBeenCalledExactlyOnceWith('https://platform.test/logout?signInAgain=true');
    expect(fetchLogout).not.toHaveBeenCalled();
    expect(getFlow).not.toHaveBeenCalled();
  });

  it('clears the real Apollo cache before starting the registered RP/Hydra return', async () => {
    const cookies = new Cookies();
    cookies.set(STORAGE_KEY_RETURN_URL, '/private', { path: '/' });
    cookies.set(STORAGE_KEY_SIGNUP_RETURN_ARMED, '1', { path: '/' });
    sessionStorage.setItem(STORAGE_KEY_RETURN_URL, '/private');
    sessionStorage.setItem(OIDC_RECOVERY_ATTEMPTED_KEY, '1');
    localStorage.setItem(
      MESSAGING_DRAFTS_STORAGE_KEY,
      JSON.stringify({ 'prior-user': { conversation: 'Private draft' } })
    );
    foundation.data = { viewer: { session: { authenticated: true } } };
    renderLogout();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(logoutPath));
    expect(client.cache.extract()).toEqual({});
    expect(nonPushCalls()).toEqual([]);
    expect(getFlow).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain(`${STORAGE_KEY_RETURN_URL}=`);
    expect(document.cookie).not.toContain(`${STORAGE_KEY_SIGNUP_RETURN_ARMED}=`);
    expect(sessionStorage.getItem(STORAGE_KEY_RETURN_URL)).toBeNull();
    expect(sessionStorage.getItem(OIDC_RECOVERY_ATTEMPTED_KEY)).toBeNull();
    expect(localStorage.getItem(MESSAGING_DRAFTS_STORAGE_KEY)).toBeNull();
  });

  it('shows a BFF failure and retries only after the explicit user action', async () => {
    queueLogout(new Response(null, { status: 503 }));
    renderLogout();
    const current = client;
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.unavailable');
    expect(replace).not.toHaveBeenCalled();
    expect(clients).toHaveLength(1);
    expect((await current.query({ query: publicQuery })).data).toEqual(publicConfig);
    expect(client).toBe(current);
    queueLogout(new Response(null, { status: 204 }));
    fireEvent.click(screen.getByRole('button', { name: 'apollo.errors.network.retry' }));
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect(nonPushCalls()).toHaveLength(3);
    expect(clients).toHaveLength(1);
    expect(getFlow).toHaveBeenCalledTimes(1);
  });

  it('lands on the sign-in instead of Home when the logout was asked to sign in again', async () => {
    window.history.replaceState({}, '', '/logout?signInAgain=true');
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/login'));
    expect(endKratosSsoSession).toHaveBeenCalledTimes(1);
    expect(getFlow).not.toHaveBeenCalled();
  });

  it('starts the RP logout for a live session restricted to second-factor setup', async () => {
    window.history.replaceState({}, '', '/logout?signInAgain=true&returnUrl=%2Fspaces');
    foundation.data = undefined;
    foundation.error = new ApolloError({
      networkError: Object.assign(new Error('Forbidden'), {
        statusCode: 403,
        result: { errors: [{ extensions: { code: 'SECOND_FACTOR_REQUIRED' } }] },
      }),
    });
    renderLogout();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(logoutPath));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the original full-document Home completion and retires only for that confirmed navigation', async () => {
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    const previous = client;
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect(nonPushCalls()).toHaveLength(1);
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(clients).toHaveLength(1);
    expect(client).toBe(previous);
    expect(previous.cache.extract()).toEqual({});
    expect(client.cache.extract()).toEqual({});
    expect(client.cache.readQuery({ query: cacheQuery })).toBeNull();
    const oldResult = await previous.query({ query: publicQuery }).catch(error => error);
    expect(oldResult.message).toContain('context changed');
    expect(nonPushCalls()).toHaveLength(1);
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('navigates the live provider-issued logout URL instead of replacing its configured return', async () => {
    queueLogout(new Response(null, { status: 204 }));
    getFlow.mockResolvedValue({ kind: 'redirect', url: 'https://identity.test/actual-logout-flow' });
    renderLogout();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('https://identity.test/actual-logout-flow'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(client.cache.extract()).toEqual({});
    expect(clients).toHaveLength(1);
    const retired = await client.query({ query: publicQuery }).catch(error => error);
    expect(retired.message).toContain('context changed');
    expect(nonPushCalls()).toHaveLength(1);
  });

  it('keeps the same usable lifetime and local error state when Kratos logout is unavailable', async () => {
    queueLogout(new Response(null, { status: 204 }));
    getFlow.mockResolvedValue({ kind: 'failed' });
    renderLogout();
    const current = client;
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.unavailable');
    expect(replace).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe('/logout');
    expect(clients).toHaveLength(1);
    expect((await current.query({ query: publicQuery })).data).toEqual(publicConfig);
    expect(client).toBe(current);
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(nonPushCalls()).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'apollo.errors.network.retry' })).toBeVisible();
  });

  const unbinds = () =>
    fetchLogout.mock.calls.filter(
      ([input, init]) =>
        String(input) === '/unserved-graphql' &&
        JSON.parse(String(init?.body ?? '{}')).operationName === 'V2UnsubscribePush'
    );

  it('ends the provider sessions but preserves and exposes a native binding the server refused to release', async () => {
    localStorage.setItem(DEVICE_PUSH_TOKEN_KEY, 'saved-native-token');
    localStorage.setItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY, 'device-registration-1');
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.pushCleanupUnavailable');
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY)).toBe('device-registration-1');
    expect(document.body).not.toHaveTextContent('saved-native-token');
    expect(client.cache.extract()).toEqual({});
    expect(replace).not.toHaveBeenCalled();
    // The native unbind went out by registration id; the server refused it, so the binding stays reported.
    expect(unbinds().map(([, init]) => JSON.parse(String(init?.body)).variables)).toEqual([
      { id: 'device-registration-1' },
    ]);
  });

  it('keeps a token with no registration id reported: it cannot be released by id', async () => {
    localStorage.setItem(DEVICE_PUSH_TOKEN_KEY, 'saved-native-token');
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.pushCleanupUnavailable');
    expect(localStorage.getItem(DEVICE_PUSH_TOKEN_KEY)).toBe('saved-native-token');
    expect(unbinds()).toEqual([]);
  });

  it('offers Continue, not a retry of the unbind, when only notification cleanup is incomplete', async () => {
    localStorage.setItem(DEVICE_PUSH_TOKEN_KEY, 'saved-native-token');
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.pushCleanupUnavailable');
    expect(screen.queryByRole('button', { name: 'apollo.errors.network.retry' })).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    const current = client;
    fireEvent.click(screen.getByRole('button', { name: 'pages.logout.continue' }));
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect((await current.query({ query: publicQuery }).catch(error => error)).message).toContain('context changed');
    expect(localStorage.getItem(DEVICE_PUSH_TOKEN_KEY)).toBe('saved-native-token');
    expect(getFlow).toHaveBeenCalledTimes(1);
  });

  it('continues to the sign-in when the logout was asked to sign in again', async () => {
    window.history.replaceState({}, '', '/logout?signInAgain=true&returnUrl=%2Fspaces');
    localStorage.setItem(DEVICE_PUSH_TOKEN_KEY, 'saved-native-token');
    localStorage.setItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY, 'device-registration-1');
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.pushCleanupUnavailable');
    fireEvent.click(screen.getByRole('button', { name: 'pages.logout.continue' }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledExactlyOnceWith(`/login?${new URLSearchParams({ returnUrl: '/spaces' })}`)
    );
    expect(localStorage.getItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY)).toBe('device-registration-1');
  });

  it('signs out cleanly when the service-worker registration has no push manager', async () => {
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue({}) } });
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('unbinds a saved native binding through the server and logs out without a notice when it is released', async () => {
    localStorage.setItem(DEVICE_PUSH_TOKEN_KEY, 'saved-native-token');
    localStorage.setItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY, 'device-registration-1');
    fetchLogout.mockImplementation(async (input, init) => {
      if (String(input) === '/unserved-graphql') {
        const { operationName } = JSON.parse(String(init?.body ?? '{}'));
        return operationName === 'V2UnsubscribePush'
          ? Response.json({
              data: { unsubscribePush: true },
              extensions: {
                requestContext: {
                  requester: '10000000-0000-0000-0000-000000000001',
                  effective: '10000000-0000-0000-0000-000000000001',
                  anonymous: true,
                },
              },
            })
          : publicResponse();
      }
      if (String(input).startsWith('/api/auth/oidc/logout')) return new Response(null, { status: 204 });
      throw new Error(`Unexpected request: ${String(input)}`);
    });
    renderLogout();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect(localStorage.getItem(DEVICE_PUSH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY)).toBeNull();
  });

  it('waits for local browser unsubscribe before starting the provider navigation', async () => {
    localStorage.setItem(PUSH_SUBSCRIPTION_ID_KEY, 'saved-browser-subscription');
    let finish: (value: boolean) => void = () => {};
    const unsubscribe = vi.fn(
      () =>
        new Promise<boolean>(resolve => {
          finish = resolve;
        })
    );
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: vi
          .fn()
          .mockResolvedValue({ pushManager: { getSubscription: vi.fn().mockResolvedValue({ unsubscribe }) } }),
      },
    });
    foundation.data = { viewer: { session: { authenticated: true } } };
    renderLogout();
    await waitFor(() => expect(unsubscribe).toHaveBeenCalledTimes(1));
    expect(nonPushCalls()).toEqual([]);
    finish(true);
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(logoutPath));
    expect(localStorage.getItem(PUSH_SUBSCRIPTION_ID_KEY)).toBeNull();
  });

  it('retains an unsuccessful browser unsubscribe and still attempts both session terminations', async () => {
    localStorage.setItem(PUSH_SUBSCRIPTION_ID_KEY, 'saved-browser-subscription');
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: vi.fn().mockResolvedValue({
          pushManager: {
            getSubscription: vi.fn().mockResolvedValue({ unsubscribe: vi.fn().mockResolvedValue(false) }),
          },
        }),
      },
    });
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.pushCleanupUnavailable');
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(PUSH_SUBSCRIPTION_ID_KEY)).toBe('saved-browser-subscription');
    expect(replace).not.toHaveBeenCalled();
  });

  it('waits for the shared observation without probing another session endpoint', async () => {
    foundation.data = undefined;
    foundation.loading = true;
    const view = renderLogout();
    expect(nonPushCalls()).toEqual([]);
    expect(getFlow).not.toHaveBeenCalled();
    expect(client.cache.readQuery({ query: cacheQuery })).toEqual({ privateText: 'Stored private content' });
    foundation.data = { viewer: { session: { authenticated: false } } };
    foundation.loading = false;
    queueLogout(new Response(null, { status: 204 }));
    view.rerender(logoutTree());
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect(nonPushCalls()).toEqual([logoutPath]);
    expect(client.cache.extract()).toEqual({});
  });

  it('retries the single unavailable foundation before attempting either provider', async () => {
    foundation.error = new ApolloError({ networkError: new Error('Dependency unavailable') });
    const view = renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.unavailable');
    expect(nonPushCalls()).toEqual([]);
    expect(getFlow).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'apollo.errors.network.retry' }));
    expect(foundation.refetch).toHaveBeenCalledTimes(1);
    foundation.error = undefined;
    queueLogout(new Response(null, { status: 204 }));
    view.rerender(logoutTree());
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    expect(nonPushCalls()).toHaveLength(1);
    expect(getFlow).toHaveBeenCalledTimes(1);
  });

  it('does not claim local cleanup succeeded when the real cache cannot be cleared', async () => {
    const clear = vi.spyOn(ApolloClient.prototype, 'clearStore').mockRejectedValue(new Error('Cache unavailable'));
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.cleanupUnavailable');
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'apollo.errors.network.retry' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'pages.logout.continue' }));
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/home'));
    clear.mockRestore();
  });

  it('allows positive admission401 management204, then one fresh document observation without an action loop', async () => {
    foundation.data = undefined;
    foundation.error = new ApolloError({
      networkError: Object.assign(new Error('Admission refused'), { statusCode: 401 }),
    });
    queueLogout(new Response(null, { status: 204 }));
    const firstDocument = renderLogout();
    const previous = client;
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/logout'));
    expect(nonPushCalls()).toEqual([logoutPath]);
    expect(getFlow).not.toHaveBeenCalled();
    expect(foundation.refetch).not.toHaveBeenCalled();
    expect(previous.cache.extract()).toEqual({});
    expect((await previous.query({ query: publicQuery }).catch(error => error)).message).toContain('context changed');

    firstDocument.unmount();
    foundation.error = undefined;
    foundation.data = { viewer: { session: { authenticated: false } } };
    queueLogout(new Response(null, { status: 204 }));
    renderLogout();
    await waitFor(() => expect(replace.mock.calls).toEqual([['/logout'], ['/home']]));
    expect(nonPushCalls()).toHaveLength(2);
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(foundation.refetch).not.toHaveBeenCalled();
    expect(clients).toHaveLength(2);
    expect(client).not.toBe(previous);
    expect(client.cache.readQuery({ query: cacheQuery })).toBeNull();
  });

  it('keeps a consumed opaque redirect unknown without navigation, foundation retry or management replay', async () => {
    foundation.data = undefined;
    foundation.error = new ApolloError({
      networkError: Object.assign(new Error('Admission refused'), { statusCode: 401 }),
    });
    const redirect = new Response(null, { status: 302 });
    Object.defineProperty(redirect, 'type', { value: 'opaqueredirect' });
    Object.defineProperty(redirect, 'status', { value: 0 });
    queueLogout(redirect);
    for (let i = 0; i < 5; i++) queueLogout(new Response(null, { status: 204 }));
    const page = renderLogout();
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.unknown');
    expect(replace).not.toHaveBeenCalled();
    expect(getFlow).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'apollo.errors.network.retry' })).not.toBeInTheDocument();
    page.rerender(logoutTree());
    expect(screen.getByRole('alert')).toHaveTextContent('pages.logout.unknown');
    expect(nonPushCalls()).toHaveLength(1);
    expect(foundation.refetch).not.toHaveBeenCalled();
  });

  it('keeps management dependency failures unavailable and retries the action rather than private foundation', async () => {
    foundation.data = undefined;
    foundation.error = new ApolloError({
      networkError: Object.assign(new Error('Admission refused'), { statusCode: 401 }),
    });
    queueLogout(new Response(null, { status: 503 }));
    renderLogout();
    const current = client;
    expect(await screen.findByRole('alert')).toHaveTextContent('pages.logout.unavailable');
    expect(replace).not.toHaveBeenCalled();
    expect(client).toBe(current);
    expect((await current.query({ query: publicQuery })).data).toEqual(publicConfig);
    queueLogout(new Response(null, { status: 204 }));
    fireEvent.click(screen.getByRole('button', { name: 'apollo.errors.network.retry' }));
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/logout'));
    expect(getFlow).not.toHaveBeenCalled();
    expect(foundation.refetch).not.toHaveBeenCalled();
  });
});
