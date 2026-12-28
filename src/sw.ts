/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

declare let self: ServiceWorkerGlobalScope;

// Workbox precaching (injected by VitePWA at build time)
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Skip waiting and claim clients immediately
self.skipWaiting();
clientsClaim();

// SPA navigation fallback - serves index.html for all navigation requests
// This prevents 404 errors when navigating to app routes
const navigationHandler = createHandlerBoundToURL('/index.html');
const navigationRoute = new NavigationRoute(navigationHandler, {
  denylist: [/^\/~oauth/, /^\/api\//],
});
registerRoute(navigationRoute);

// Cache Unsplash images
registerRoute(
  /^https:\/\/images\.unsplash\.com\/.*/i,
  new CacheFirst({
    cacheName: 'unsplash-images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  })
);

// Google Fonts, so the app keeps its typeface offline
registerRoute(
  /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts',
    plugins: [new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 })],
  })
);

// ===== NOTIFICATIONS =====

const openWindows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

const openApp = async (url: string) => {
  const target = new URL(url, self.location.origin);
  const [client] = await openWindows();
  if (!client) return self.clients.openWindow(target.href);
  await client.focus();
  // The app moves itself to the page: a full navigation would reload it mid-workout.
  client.postMessage({ type: 'NAVIGATE', url: target.pathname });
};

// Reminders sent by the server while the app is closed
self.addEventListener('push', (event) => {
  let payload: { title?: string; body?: string; tag?: string; data?: { url?: string } } = {};
  try {
    payload = event.data?.json() ?? {};
  } catch {
    payload = { body: event.data?.text() };
  }
  const tag = payload.tag || 'leantrack-notification';
  event.waitUntil(
    self.registration.getNotifications({ tag }).then((showing) =>
      self.registration.showNotification(payload.title || 'LeanTrack', {
        body: payload.body || 'You have a new notification',
        icon: '/pwa-192x192.png',
        badge: '/badge-96x96.png',
        tag,
        requireInteraction: true,
        data: payload.data ?? { url: '/' },
        // The open app may have shown this reminder already; replace it without a second buzz.
        silent: showing.length > 0,
      })
    )
      .then(openWindows)
      .then((clients) => clients.forEach((c) => c.postMessage({ type: 'PUSH_SHOWN', tag })))
  );
});

const LIVE_ACTIONS = ['pause', 'resume', 'finish'];

self.addEventListener('notificationclick', (event) => {
  const { action, notification } = event;
  const url = notification.data?.url || '/';

  if (LIVE_ACTIONS.includes(action)) {
    event.waitUntil(
      openWindows().then((clients) => {
        // The app was closed: open it, and it picks the workout up from storage.
        if (clients.length === 0) return self.clients.openWindow(`${url}?action=${action}`);
        // One window is enough; the others follow through shared storage.
        clients[0].postMessage({ type: 'LIVE_ACTION', action });
      })
    );
    return;
  }

  notification.close();
  if (action !== 'dismiss') event.waitUntil(openApp(url));
});

// Only fires when the user swipes a notification away
self.addEventListener('notificationclose', (event) => {
  const kind = event.notification.data?.kind;
  if (!kind) return;
  event.waitUntil(
    openWindows().then((clients) => clients.forEach((c) => c.postMessage({ type: 'LIVE_DISMISSED', kind })))
  );
});
