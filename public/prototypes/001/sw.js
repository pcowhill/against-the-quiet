// Keep separate caches for games hosted on different paths of the same origin.
const prefix = 'quiet:' + self.registration.scope + ':'
const current = prefix + '0b55ba2d2d5e4ac4'
const files = ["./assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2","./assets/barlow-condensed-latin-900-italic-BRE8F-lA.woff2","./assets/barlow-latin-600-normal-DILqtrty.woff2","./assets/barlow-latin-800-normal-s1sAMnoV.woff2","./assets/index-BJIx35VN.js","./assets/index-lNj4lWox.css","./assets/three-DB9SvGNs.js","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./music/cues.mp3","./music/hours-bass.mp3","./music/hours-drums.mp3","./music/hours-guitar.mp3","./music/hours-keys.mp3","./music/sidewalk-bass.mp3","./music/sidewalk-drums.mp3","./music/sidewalk-guitar.mp3","./music/sidewalk-keys.mp3","./rooftop.webp","./title.webp"]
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
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      const asset = req.mode === 'navigate' ? './index.html' : req
      return (await cache.match(asset, { ignoreVary: true })) ?? fetch(req)
    })(),
  )
})
