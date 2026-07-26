/* VocabMaxx service worker: web-push display + click-through, offline shell. */

// Bump on any change to the caching rules below — `activate` deletes every
// cache that isn't in this version, which is how clients pick up new logic.
const VERSION = 'v1'
const STATIC_CACHE = `vocabmaxx-static-${VERSION}`
const OFFLINE_URL = '/offline'

/* Cached at install so the fallback is guaranteed to be there the first time
   the network drops, rather than depending on the user having visited it. */
const PRECACHE_URLS = [OFFLINE_URL, '/icons/icon-192.png', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      // Individually, so one 404 can't fail the whole install and leave the
      // worker permanently stuck on the previous version.
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== STATIC_CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

/**
 * Only content-hashed build output is safe to serve from cache. Everything
 * else on this origin is either user data or auth-dependent HTML: caching it
 * would risk showing one account's words to the next person signed in on the
 * device, and would serve stale pages after sign-out.
 */
function isImmutableAsset(url) {
  return url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Build assets are immutable under their hashed names — cache-first, and
  // populate the cache on first use so a later offline launch has them.
  if (isImmutableAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  // Page loads: always go to the network so auth and data stay correct, and
  // fall back to the offline screen only when the network genuinely fails.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL)
        return (
          cached ??
          new Response('You are offline.', {
            status: 503,
            headers: { 'content-type': 'text/plain; charset=utf-8' },
          })
        )
      }),
    )
  }

  // Everything else (API calls, RSC payloads) is left to the network on
  // purpose — stale user data is worse than a visible failure.
})

/* Sign-out clears the cache: the next account on this device must not inherit
   the previous one's cached build assets or offline page. */
self.addEventListener('message', (event) => {
  if (event.data?.type === 'CLEAR_CACHES') {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))))
  }
})

self.addEventListener('push', (event) => {
  let payload = { title: 'VocabMaxx', body: 'You have words due for review.', url: '/review' }
  try {
    if (event.data) payload = { ...payload, ...event.data.json() }
  } catch {
    /* keep defaults on malformed payload */
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/logo.png',
      badge: '/logo.png',
      tag: 'vocabmaxx-due',
      data: { url: payload.url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/review'

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
