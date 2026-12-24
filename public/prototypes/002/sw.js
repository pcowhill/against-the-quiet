// Keep separate caches for games hosted on different paths of the same origin.
const prefix = 'quiet:' + self.registration.scope + ':'
const current = prefix + '57997349ce8df31f'
const files = ["./assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2","./assets/barlow-condensed-latin-900-italic-BRE8F-lA.woff2","./assets/barlow-latin-600-normal-DILqtrty.woff2","./assets/barlow-latin-800-normal-s1sAMnoV.woff2","./assets/index-8-6eL9nw.js","./assets/index-BrG7jDIu.css","./assets/three-DwyDdNHX.js","./bank/LICENSE.txt","./bank/clean.mp3","./bank/drive.mp3","./bank/drums.mp3","./bank/finger.mp3","./bank/piano.mp3","./bank/slap.mp3","./bank/steel.mp3","./bank/tines.mp3","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./music/cues.mp3","./rooftop.webp","./title.webp","./venues.webp"]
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
