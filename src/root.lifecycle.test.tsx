import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anonymousContext, foundationTestData } from '@/core/foundation/foundationTestData';
import { getNavigationHistory } from '@/core/routing/NavigationHistory';

// The default instance is read by the restored language resolution (App's LanguageOfferProvider); without it the root
// re-renders without end and the worker runs out of heap (as root.test.tsx mocks it).
vi.mock('@/core/i18n/config', () => ({
  supportedLngs: ['en', 'nl'],
  default: { language: 'en', changeLanguage: vi.fn(async () => undefined) },
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}));

import Root from './root';

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  window.history.replaceState({}, '', '/spaces?view=all#cards');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
      // The restored identity gateway reads (a GET, such as the OIDC id-token hint) answer a visitor without a session.
      if (!options?.body) return new Response(null, { status: 401 });
      const body = JSON.parse(String(options.body));
      const data =
        body.operationName === 'NativeConfiguration'
          ? { config: foundationTestData().config }
          : body.operationName === 'V2Foundation'
            ? foundationTestData()
            : {
                spaces: {
                  __typename: 'SpaceConnection',
                  edges: [],
                  pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
                },
              };
      return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
        headers: { 'Content-Type': 'application/json' },
      });
    })
  );
});

// Every request the page sent: a GraphQL document by its operation name, any other request (the restored identity
// gateway reads) by its URL.
const traffic = () =>
  vi
    .mocked(fetch)
    .mock.calls.map(([url, options]) =>
      options?.body ? `POST ${JSON.parse(String(options.body)).operationName}` : `GET ${String(url)}`
    );
// The startup traffic: the three native documents and the restored OIDC session status read.
const STARTUP = [
  'GET /api/auth/oidc/id-token-hint',
  'POST ExplorerRootSpaces',
  'POST NativeConfiguration',
  'POST V2Foundation',
];
// Exactly these, once each.
const startupSettled = () => waitFor(() => expect([...traffic()].sort()).toEqual(STARTUP));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('browser lifecycle mounted by the application root', () => {
  it('records the complete URL and restores scroll on ordinary navigation', async () => {
    render(<Root />);
    await screen.findByRole('banner');
    expect(getNavigationHistory().slice(-1)).toEqual(['/spaces?view=all#cards']);
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
    window.history.pushState({}, '', '/spaces?view=updated#latest');
    fireEvent.popState(window);
    expect(getNavigationHistory().slice(-1)).toEqual(['/spaces?view=updated#latest']);
    const scrollCalls = vi.mocked(window.scrollTo).mock.calls.length;
    window.history.pushState({ usr: { keepScroll: true } }, '', '/spaces?view=updated#kept');
    fireEvent.popState(window);
    expect(window.scrollTo).toHaveBeenCalledTimes(scrollCalls);
    expect(getNavigationHistory().slice(-1)).toEqual(['/spaces?view=updated#kept']);
  });

  it('shows the retained offline and restored notices without starting another API operation', async () => {
    render(<Root />);
    await screen.findByRole('banner');
    await startupSettled();
    const startup = traffic();
    vi.useFakeTimers();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    fireEvent.offline(window);
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByText('onlineStatus.offline')).toBeVisible();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    fireEvent.online(window);
    expect(screen.getByText('onlineStatus.restored')).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(screen.queryByText('onlineStatus.restored')).not.toBeInTheDocument();
    // Going offline and back starts no request of any kind.
    expect(traffic()).toEqual(startup);
  });

  it('reloads the complete current URL after a version message and removes its listener on unmount', async () => {
    // A registered service worker as the browser exposes it: VersionHandling's syncClientVersion (src/serviceWorker.ts)
    // waits on `ready` and reads `controller` when a build version is set (pnpm test sets VITE_VERSION).
    const worker = Object.assign(new EventTarget(), { ready: new Promise<never>(() => {}), controller: null });
    const remove = vi.spyOn(worker, 'removeEventListener');
    const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: worker });
    const view = render(<Root />);
    let startup: string[] = [];
    try {
      await screen.findByRole('banner');
      await startupSettled();
      startup = traffic();
      act(() =>
        worker.dispatchEvent(
          new MessageEvent('message', {
            data: { type: 'NEW_VERSION_AVAILABLE', version: 'newer-deployed-build' },
          })
        )
      );
      expect(screen.getByText('appVersion.message')).toBeVisible();
      const replace = vi.fn();
      vi.stubGlobal('location', { ...window.location, replace });
      fireEvent.click(screen.getByRole('button', { name: 'appVersion.reload' }));
      expect(replace).toHaveBeenCalledExactlyOnceWith('/spaces?view=all#cards');
    } finally {
      view.unmount();
      if (original) Object.defineProperty(navigator, 'serviceWorker', original);
      else Reflect.deleteProperty(navigator, 'serviceWorker');
    }
    expect(remove).toHaveBeenCalledWith('message', expect.any(Function));
    // The version message and the reload start no request of any kind.
    expect(traffic()).toEqual(startup);
  });
});
