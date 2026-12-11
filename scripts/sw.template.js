/*
 * Service worker for the Gurbani Khoj website (copied to dist/sw.js by finalize-web.ts).
 * - Files whose names carry a content hash (app code, fonts, icons, search index) never change, so
 *   they are served from the phone's cache first: later visits open without waiting for the network.
 * - The page itself and *.json settings files are fetched fresh when online, from the cache offline.
 * - Database reads (HTTP range requests) are left to the browser.
 */
const BASE = '__BASE__';
const CACHE = 'gurbani-khoj-v1';
const OLD_CACHE_PREFIX = 'gurbani-khoj-';
const HASHED = /[.-][a-f0-9]{12,}\.[a-z0-9]+$/;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(OLD_CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request, fallbackUrl) {
  try {
    const response = await fetch(request);
    // GitHub Pages answers links into the app (e.g. /shabad/...) with 404.html, which is the app itself
    if (response.ok || (request.mode === 'navigate' && response.status === 404)) {
      const cache = await caches.open(CACHE);
      cache.put(fallbackUrl ?? request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(fallbackUrl ?? request);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached ?? fresh;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE}/`)) return;
  const path = url.pathname.slice(BASE.length + 1);
  if (path.startsWith('db/') && !path.endsWith('.json')) return; // database chunks: range reads

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, `${BASE}/index.html`));
  } else if (path.endsWith('.json')) {
    event.respondWith(networkFirst(request));
  } else if (HASHED.test(path) || path.startsWith('_expo/')) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
// version __VERSION__
