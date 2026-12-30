/* LexGeoCat Service Worker — Offline Shell + Asset Cache (v1) */
const CACHE_NAME = 'lexgeocat-pwa-v1'
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/site.webmanifest',
  '/favicon.svg',
  '/android-chrome-192x192.png',
  '/isotipo.webp',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

function shouldBypass(url, request) {
  if (request.method !== 'GET') return true
  if (url.origin !== self.location.origin) return true
  if (url.pathname.startsWith('/admin')) return true
  return false
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (shouldBypass(url, event.request)) return

  // Navegaciones HTML: Network-First con respaldo offline al shell
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => undefined)
          }
          return res
        })
        .catch(() =>
          caches
            .match(event.request)
            .then((cached) => cached || caches.match('/index.html')),
        ),
    )
    return
  }

  // Assets estáticos hasheados y fuentes: Cache-First con actualización en segundo plano
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(?:woff2|webp|png|jpg|jpeg|svg|ico|css|js)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const netFetch = fetch(event.request)
          .then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              const copy = res.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => undefined)
            }
            return res
          })
          .catch(() => cached)
        return cached || netFetch
      }),
    )
  }
})
