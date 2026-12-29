// Served at identity.<domain>/service-worker.js, never registered by the app. The identity host once served the app,
// whose worker is still registered there in some browsers: an update installs this script, which removes it.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.registration.unregister()));
