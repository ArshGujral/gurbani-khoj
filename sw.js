/*
 * Service worker for the Gurbani Khoj website (copied to dist/sw.js by finalize-web.ts).
 * - Files whose names carry a content hash (app code, fonts, icons, search index) never change, so
 *   they are served from the phone's cache first: later visits open without waiting for the network.
 * - The page itself and *.json files are fetched fresh when online; offline, the saved copy is used.
 * - Database reads (HTTP range requests) are left to the browser.
 */
const BASE = '/gurbani-khoj';
const CACHE = 'gurbani-khoj-v2';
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

/** Fresh from the network; the cached copy only when offline. */
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
}

const APP_PAGE = `${BASE}/`;

/**
 * Pages: always the network when online. Offline, every address of the app opens the saved app page
 * (GitHub Pages serves the app for links like /shabad/... with a 404 status, so only the start page
 * is saved, and only when it is a real 200 HTML answer).
 */
async function navigate(request) {
  try {
    const response = await fetch(request);
    const url = new URL(request.url);
    const isAppPage = url.pathname === APP_PAGE || url.pathname === `${BASE}/index.html`;
    if (isAppPage && response.ok && (response.headers.get('content-type') ?? '').includes('text/html')) {
      const cache = await caches.open(CACHE);
      cache.put(APP_PAGE, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(APP_PAGE);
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
    event.respondWith(navigate(request));
  } else if (path.endsWith('.json')) {
    event.respondWith(networkFirst(request));
  } else if (HASHED.test(path) || path.startsWith('_expo/')) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
// version 1797058939494
