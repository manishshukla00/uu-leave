// ==========================================================
// SERVICE WORKER (runs in the background of the browser)
//   1. Makes the app installable (like a normal phone app)
//   2. Keeps a copy of the app files, so it opens fast
//   3. Shows notifications and opens the app when one is tapped
// Data (leaves etc.) is NEVER cached here: it always comes fresh from the server / Firebase.
// ==========================================================
const CACHE = 'uu-leave-v2' // change the number to clear old copies on every phone

self.addEventListener('install', function () {
  self.skipWaiting()
})

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
    }).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', function (event) {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.includes('/api/') || url.pathname.endsWith('app-config.js')) return

  // Pages: try the network first (to get updates), use the saved copy when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(request, copy))
        return response
      }).catch(() => caches.match(request).then((saved) => saved || caches.match('./'))),
    )
    return
  }

  // Files WITHOUT a hash in the name (assistant.js, rules.js, fb-supabase.js …) change in place:
  // always try the network first, so everybody gets the new version at once
  const hashed = /-[A-Za-z0-9_-]{8}\.(js|css)$/.test(url.pathname)
  if (!hashed && /\.(js|css|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' }).then(function (response) {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      }).catch(() => caches.match(request)),
    )
    return
  }

  // Hashed files (js, css) and icons never change: use the saved copy, refresh in the background
  event.respondWith(
    caches.match(request).then(function (saved) {
      const fresh = fetch(request).then(function (response) {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      }).catch(() => saved)
      return saved || fresh
    }),
  )
})

// Tapping a notification opens (or focuses) the app on the Notifications page
self.addEventListener('notificationclick', function (event) {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (const client of list) {
        if ('focus' in client) {
          client.navigate(client.url.split('#')[0] + '#/notifications')
          return client.focus()
        }
      }
      return self.clients.openWindow('./#/notifications')
    }),
  )
})
