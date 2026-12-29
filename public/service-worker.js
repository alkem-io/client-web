const VERSION_URL = '/meta.json';
const MAINTENANCE_CACHE = 'alkemio-maintenance';
const UNEXPECTED_PAGE = '/maintenance/unexpected.html';
const PAGE_MARKER = 'data-alkemio-maintenance';

// in sync with serviceWorker.ts
const EventTypes = {
  CLIENT_VERSION: 'CLIENT_VERSION',
  NEW_VERSION_AVAILABLE: 'NEW_VERSION_AVAILABLE',
  CHECK_VERSION: 'CHECK_VERSION',
  MAINTENANCE: 'MAINTENANCE',
};

function isMajorOrMinorChanged(oldV, newV) {
  if (!oldV || !newV) return false;
  const [oMaj, oMin] = oldV.split('.');
  const [nMaj, nMin] = newV.split('.');
  return oMaj !== nMaj || oMin !== nMin;
}

function notifyClientsAboutUpdate(newVersion) {
  self.clients.matchAll().then(clients => {
    clients.forEach(client => {
      client.postMessage({ type: EventTypes.NEW_VERSION_AVAILABLE, version: newVersion });
    });
  });
}

async function checkVersion(currentVersion) {
  if (!currentVersion) {
    return;
  }

  try {
    const response = await fetch(`${VERSION_URL}?${Date.now()}`, { cache: 'no-store' });
    if (response.status === 503) {
      // Planned maintenance answers with our own page. Any other 503 (a proxy's) is no reason to
      // reload a tab and lose what was typed in it.
      if (!(await response.text()).includes(PAGE_MARKER)) return;
      // Each page reloads itself: only the page knows its address after client-side navigation
      // (a client's url here is the one its document was loaded with).
      const windows = await self.clients.matchAll({ type: 'window' });
      windows.forEach(client => client.postMessage({ type: EventTypes.MAINTENANCE }));
      return;
    }
    const data = await response.json();
    const newVersion = data.version;

    if (newVersion !== currentVersion && isMajorOrMinorChanged(currentVersion, newVersion)) {
      console.log('[SW] Different version detected: ', currentVersion, newVersion);
      notifyClientsAboutUpdate(newVersion);
    }

    // The platform answers: store the unexpected page now if the install could not.
    if (!(await caches.match(UNEXPECTED_PAGE, { cacheName: MAINTENANCE_CACHE }))) {
      await storeUnexpectedPage();
    }
  } catch (error) {
    console.error('[SW] Version check failed: ', error);
  }
}

// Stores the unexpected page, and only that page: a web pod older than this feature
// answers the path with the app's index.html and 200 (workspace#126).
const storeUnexpectedPage = async () => {
  try {
    const response = await fetch(UNEXPECTED_PAGE, { cache: 'reload' });
    if (!response.ok) return;
    const body = await response.clone().text();
    if (!body.includes(PAGE_MARKER)) return;
    const cache = await caches.open(MAINTENANCE_CACHE);
    await cache.put(UNEXPECTED_PAGE, response);
  } catch {
    // nothing stored: a failed navigation then gets the browser's own error, as today
  }
};

self.addEventListener('install', event => {
  console.log('[SW] Install');
  self.skipWaiting();
  event.waitUntil(storeUnexpectedPage());
});

self.addEventListener('activate', event => {
  console.log('[SW] Activated');
  self.clients.claim();
  event.waitUntil(self.registration.navigationPreload?.enable());
});

self.addEventListener('message', event => {
  if (event.data?.type === EventTypes.CLIENT_VERSION && event.data.version) {
    console.log('[SW] CLIENT_VERSION: ', event.data.version);
    event.waitUntil(checkVersion(event.data.version));
  }

  if (event.data?.type === EventTypes.CHECK_VERSION && event.data.version) {
    console.log('[SW] CHECK_VERSION: ', event.data.version);
    event.waitUntil(checkVersion(event.data.version));
  }
});

// --- Push Notification Handlers ---

self.addEventListener('push', event => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    console.error('[SW] Failed to parse push payload');
    return;
  }

  const { title, body, url, eventType, tag } = payload;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-72.png',
      data: { url },
      // A payload-supplied tag lets a newer digest REPLACE the previous
      // unattended one for the same track instead of stacking a toast per
      // dispatch (FR-024). Senders that supply no tag keep the legacy
      // unique-per-delivery construction, so non-messaging pushes are
      // unaffected and still stack.
      tag: tag || `${eventType}-${Date.now()}`,
      // Replacing a notification that carries an existing tag is SILENT by
      // default — no sound, no vibration, no re-banner. Without this, a user
      // who left the first digest sitting in the tray was never alerted again
      // for that track: the text just quietly mutated on a notification they
      // had already looked past. Only set when the sender supplied the tag;
      // the legacy unique-tag path never replaces anything, and `renotify`
      // without a `tag` throws a TypeError.
      renotify: Boolean(tag),
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const url = event.notification.data?.url || '/';
  // Resolve relative URLs to absolute
  const absoluteUrl = new URL(url, self.location.origin).href;

  const handleClick = async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const sameOriginClients = allClients.filter(
      client => client.url && new URL(client.url).origin === self.location.origin
    );

    // Prefer the window the user is actually looking at. Taking the first
    // same-origin client would navigate an arbitrary BACKGROUND tab away from
    // whatever it was showing.
    const existingClient =
      sameOriginClients.find(client => client.focused) ||
      sameOriginClients.find(client => client.visibilityState === 'visible') ||
      sameOriginClients[0];

    if (existingClient) {
      await existingClient.focus();
      // Navigate directly if the client supports it, otherwise use postMessage
      if ('navigate' in existingClient) {
        await existingClient.navigate(absoluteUrl);
      } else {
        existingClient.postMessage({ type: 'PUSH_NOTIFICATION_CLICK', url });
      }
    } else {
      await self.clients.openWindow(absoluteUrl);
    }
  };

  event.waitUntil(handleClick());
});

self.addEventListener('pushsubscriptionchange', event => {
  const resubscribe = async () => {
    try {
      // Try to get the VAPID key from the old subscription's options
      const oldSubscription = event.oldSubscription;
      const applicationServerKey = oldSubscription?.options?.applicationServerKey;

      if (!applicationServerKey) {
        console.error('[SW] No application server key available for re-subscription');
        return;
      }

      const newSubscription = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });

      // Notify the client about the subscription change
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) {
        client.postMessage({
          type: 'PUSH_SUBSCRIPTION_CHANGED',
          subscription: newSubscription.toJSON(),
        });
      }
    } catch (error) {
      console.error('[SW] Failed to re-subscribe after pushsubscriptionchange:', error);
    }
  };

  event.waitUntil(resubscribe());
});

// A navigation is answered with the browser's own request for it (navigation preload), not fetched again here: a
// fetch from the worker follows the fetch layer's redirect rules, not the browser's, and Chrome 158 failed one on
// Hydra's redirect to the Messenger's custom scheme, which the fallback below then answered with the offline page.
// A form post has no preload, and a browser without navigation preload keeps its navigations: both stay the browser's.
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET' || !self.registration.navigationPreload) return;
  event.respondWith(
    (async () => (await event.preloadResponse) ?? fetch(request))().catch(async error => {
      if (!self.navigator.onLine) throw error;
      const page = await caches.match(UNEXPECTED_PAGE, { cacheName: MAINTENANCE_CACHE });
      if (page) return page;
      throw error;
    })
  );
});
