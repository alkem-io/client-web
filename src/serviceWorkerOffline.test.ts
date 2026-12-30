import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Offline fallback and maintenance reload of `public/service-worker.js` (workspace#126).
 * The worker is shipped verbatim, so it is evaluated against stubs, as in serviceWorkerPush.test.ts.
 */
type SwEventListener = (event: unknown) => void;

type WindowClientStub = {
  url: string;
  postMessage: ReturnType<typeof vi.fn>;
};

const MAINTENANCE_CACHE = 'alkemio-maintenance';
const UNEXPECTED_PAGE = '/maintenance/unexpected.html';

let listeners: Record<string, SwEventListener>;
let fetchStub: ReturnType<typeof vi.fn>;
let skipWaiting: ReturnType<typeof vi.fn>;
let matchAll: ReturnType<typeof vi.fn>;
let navigatorStub: { onLine: boolean };
let put: ReturnType<typeof vi.fn>;
let cachesStub: { open: ReturnType<typeof vi.fn>; match: ReturnType<typeof vi.fn> };
let consoleError: ReturnType<typeof vi.spyOn>;
let registrationStub: { navigationPreload?: { enable: ReturnType<typeof vi.fn> } };

const loadServiceWorker = () => {
  listeners = {};
  fetchStub = vi.fn();
  skipWaiting = vi.fn();
  matchAll = vi.fn(() => Promise.resolve([] as WindowClientStub[]));
  navigatorStub = { onLine: true };
  put = vi.fn(() => Promise.resolve());
  cachesStub = {
    open: vi.fn(() => Promise.resolve({ put })),
    match: vi.fn(() => Promise.resolve(undefined)),
  };
  registrationStub = { navigationPreload: { enable: vi.fn(() => Promise.resolve()) } };

  const selfStub = {
    addEventListener: (type: string, handler: SwEventListener) => {
      listeners[type] = handler;
    },
    skipWaiting,
    navigator: navigatorStub,
    location: { origin: 'https://alkem.io' },
    clients: { matchAll, claim: vi.fn() },
    registration: registrationStub,
  };

  const source = readFileSync(resolve(process.cwd(), 'public/service-worker.js'), 'utf8');
  new Function('self', 'fetch', 'caches', source)(selfStub, fetchStub, cachesStub);
};

// `preload` is the browser's own request for the navigation (navigation preload); undefined when it made none.
const fireFetch = (mode: string, { method = 'GET', preload = Promise.resolve(undefined) as Promise<unknown> } = {}) => {
  const respondWith = vi.fn();
  listeners.fetch({ request: { mode, method, url: 'https://alkem.io/spaces' }, preloadResponse: preload, respondWith });
  return respondWith;
};

const respondedWith = (respondWith: ReturnType<typeof vi.fn>) => respondWith.mock.calls[0][0] as Promise<unknown>;

const fireInstall = () => {
  let pending: Promise<unknown> = Promise.resolve();
  listeners.install({
    waitUntil: (promise: Promise<unknown>) => {
      pending = promise;
    },
  });
  return pending;
};

// Resolves when the work the listener handed to `waitUntil` is done; at once if it handed over nothing.
const fireMessage = (type: string, version: string) => {
  let pending: Promise<unknown> = Promise.resolve();
  listeners.message({
    data: { type, version },
    waitUntil: (promise: Promise<unknown>) => {
      pending = promise;
    },
  });
  return pending;
};

const windowClient = (url: string): WindowClientStub => ({
  url,
  postMessage: vi.fn(),
});

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  loadServiceWorker();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const failed = () => Promise.reject(new TypeError('Failed to fetch'));

describe('service worker fetch — failed navigation (US4)', () => {
  it("answers a navigation the browser's own request failed for with the stored unexpected page", async () => {
    const page = new Response('<html data-alkemio-maintenance></html>');
    cachesStub.match.mockResolvedValue(page);

    const respondWith = fireFetch('navigate', { preload: failed() });

    await expect(respondedWith(respondWith)).resolves.toBe(page);
    expect(cachesStub.match).toHaveBeenCalledWith(UNEXPECTED_PAGE, { cacheName: MAINTENANCE_CACHE });
  });

  it('lets the navigation fail when the browser is offline', async () => {
    navigatorStub.onLine = false;
    cachesStub.match.mockResolvedValue(new Response('page'));

    await expect(respondedWith(fireFetch('navigate', { preload: failed() }))).rejects.toThrow('Failed to fetch');
  });

  it('lets the navigation fail when nothing is stored', async () => {
    await expect(respondedWith(fireFetch('navigate', { preload: failed() }))).rejects.toThrow('Failed to fetch');
  });

  it('passes a 503 answer through unchanged', async () => {
    const unavailable = new Response('planned', { status: 503 });

    await expect(respondedWith(fireFetch('navigate', { preload: Promise.resolve(unavailable) }))).resolves.toBe(
      unavailable
    );
    expect(cachesStub.match).not.toHaveBeenCalled();
  });

  it('leaves non-navigation requests alone', () => {
    expect(fireFetch('cors')).not.toHaveBeenCalled();
  });
});

describe("service worker fetch — the browser's own request (navigation preload)", () => {
  // Chrome 158 failed the worker's own fetch of a navigation that redirected to the Messenger's custom scheme;
  // the browser's request follows that redirect itself.
  it('answers with the response the browser fetched, without fetching the navigation again', async () => {
    const redirect = { type: 'opaqueredirect' };
    fetchStub.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(respondedWith(fireFetch('navigate', { preload: Promise.resolve(redirect) }))).resolves.toBe(redirect);
    expect(fetchStub).not.toHaveBeenCalled();
    expect(cachesStub.match).not.toHaveBeenCalled();
  });

  it('fetches the navigation itself only when the browser made no request for it', async () => {
    const page = new Response('app');
    fetchStub.mockResolvedValue(page);

    await expect(respondedWith(fireFetch('navigate'))).resolves.toBe(page);
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('leaves a form post alone', () => {
    expect(fireFetch('navigate', { method: 'POST' })).not.toHaveBeenCalled();
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('leaves navigations alone in a browser without navigation preload', () => {
    registrationStub.navigationPreload = undefined;

    expect(fireFetch('navigate')).not.toHaveBeenCalled();
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('turns navigation preload on when it activates', async () => {
    let pending: Promise<unknown> = Promise.resolve();
    listeners.activate({
      waitUntil: (promise: Promise<unknown>) => {
        pending = promise;
      },
    });

    await pending;
    expect(registrationStub.navigationPreload?.enable).toHaveBeenCalledTimes(1);
  });
});

describe('service worker install — stores the unexpected page', () => {
  it('stores the page when the answer carries the maintenance marker', async () => {
    fetchStub.mockResolvedValue(new Response('<html data-alkemio-maintenance lang="en"></html>'));

    await fireInstall();

    expect(fetchStub).toHaveBeenCalledWith(UNEXPECTED_PAGE, { cache: 'reload' });
    expect(cachesStub.open).toHaveBeenCalledWith(MAINTENANCE_CACHE);
    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith(UNEXPECTED_PAGE, expect.any(Response));
  });

  it("does not store the app's index.html that an older web pod returns", async () => {
    fetchStub.mockResolvedValue(new Response('<html lang="en"><div id="root"></div></html>'));

    await fireInstall();

    expect(put).not.toHaveBeenCalled();
  });

  it('does not store a non-ok answer', async () => {
    fetchStub.mockResolvedValue(new Response('<html data-alkemio-maintenance></html>', { status: 404 }));

    await fireInstall();

    expect(put).not.toHaveBeenCalled();
  });

  it('still installs when the page cannot be fetched', async () => {
    fetchStub.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(fireInstall()).resolves.toBeUndefined();
    expect(skipWaiting).toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });
});

describe('service worker version check — refills a store the install missed', () => {
  const sameVersion = { status: 200, json: () => Promise.resolve({ version: '1.1.0' }) };

  it('leaves a stored page alone', async () => {
    fetchStub.mockResolvedValue(sameVersion);
    cachesStub.match.mockResolvedValue(new Response('<html data-alkemio-maintenance></html>'));

    await fireMessage('CLIENT_VERSION', '1.1.0');
    await fireMessage('CHECK_VERSION', '1.1.0');

    expect(cachesStub.match).toHaveBeenCalledWith(UNEXPECTED_PAGE, { cacheName: MAINTENANCE_CACHE });
    expect(fetchStub).toHaveBeenCalledTimes(2);
    expect(fetchStub).not.toHaveBeenCalledWith(UNEXPECTED_PAGE, expect.anything());
    expect(cachesStub.open).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });

  it('stores the page when nothing is stored yet', async () => {
    fetchStub
      .mockResolvedValueOnce(sameVersion)
      .mockResolvedValueOnce(new Response('<html data-alkemio-maintenance lang="en"></html>'));

    await fireMessage('CHECK_VERSION', '1.1.0');

    expect(fetchStub).toHaveBeenLastCalledWith(UNEXPECTED_PAGE, { cache: 'reload' });
    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith(UNEXPECTED_PAGE, expect.any(Response));
  });
});

describe('service worker version check — planned maintenance (US5)', () => {
  const plannedPage = '<html data-alkemio-maintenance lang="en"><title>Planned maintenance</title></html>';

  it('asks every window to reload itself on the planned page, and does nothing else', async () => {
    const json = vi.fn();
    fetchStub.mockResolvedValue({ status: 503, json, text: () => Promise.resolve(plannedPage) });
    const spaces = windowClient('https://alkem.io/spaces');
    const home = windowClient('https://alkem.io/home');
    matchAll.mockResolvedValue([spaces, home]);

    // No flush and no polling: the listener must keep the worker alive until the windows are told.
    await fireMessage('CHECK_VERSION', '1.1.0');

    expect(matchAll).toHaveBeenCalledWith({ type: 'window' });
    expect(spaces.postMessage).toHaveBeenCalledTimes(1);
    expect(spaces.postMessage).toHaveBeenCalledWith({ type: 'MAINTENANCE' });
    expect(home.postMessage).toHaveBeenCalledTimes(1);
    expect(home.postMessage).toHaveBeenCalledWith({ type: 'MAINTENANCE' });
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(cachesStub.match).not.toHaveBeenCalled();
    expect(json).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('asks for no reload on a 503 that is not the planned page', async () => {
    const json = vi.fn();
    const proxyError = '<html><body><h1>503 Service Unavailable</h1></body></html>';
    fetchStub.mockResolvedValue({ status: 503, json, text: () => Promise.resolve(proxyError) });
    const client = windowClient('https://alkem.io/spaces');
    matchAll.mockResolvedValue([client]);

    await fireMessage('CHECK_VERSION', '1.1.0');

    expect(client.postMessage).not.toHaveBeenCalled();
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(cachesStub.match).not.toHaveBeenCalled();
    expect(json).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('still announces a new minor version on a 200 and asks for no reload', async () => {
    fetchStub.mockResolvedValue({ status: 200, json: () => Promise.resolve({ version: '1.2.0' }) });
    cachesStub.match.mockResolvedValue(new Response('<html data-alkemio-maintenance></html>'));
    const client = windowClient('https://alkem.io/spaces');
    matchAll.mockResolvedValue([client]);

    fireMessage('CHECK_VERSION', '1.1.0');
    await vi.waitFor(() => expect(client.postMessage).toHaveBeenCalled());

    expect(client.postMessage).toHaveBeenCalledTimes(1);
    expect(client.postMessage).toHaveBeenCalledWith({ type: 'NEW_VERSION_AVAILABLE', version: '1.2.0' });
  });
});
