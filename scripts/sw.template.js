// Keep separate caches for games hosted on different paths of the same origin.
const prefix = 'quiet:' + self.registration.scope + ':'
const current = prefix + '__HASH__'
const files = __FILES__
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(current).then((cache) => cache.addAll(files)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== current) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.url.startsWith(self.registration.scope + 'prototypes/')) return
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      const asset = req.mode === 'navigate' ? './index.html' : req
      return (await cache.match(asset, { ignoreVary: true })) ?? fetch(req)
    })(),
  )
})
