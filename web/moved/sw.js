// The worker of the game's old address (specs/platform/web/README.md "The old address"). It answers
// everything here from its own copy, whether or not anything is still served at this address.
const CACHE = 'mg-moved'
const FILES = ['./', './moved.css', './moved.js', './icons/icon-192.png']
const here = self.registration.scope

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'take over') void self.skipWaiting()
})

// Makes room: the old game's files and its copies of the tunes. Saved games aren't in a cache, and
// nothing of the new address is touched.
async function tidy() {
  for (const name of await caches.keys())
    if (name.startsWith('mg-harness-precache-') && name.endsWith(here)) await caches.delete(name)
  if (!(await caches.has('mg-music'))) return
  const music = await caches.open('mg-music')
  for (const { url } of await music.keys()) if (url.startsWith(here)) await music.delete(url)
}

self.addEventListener('activate', (event) => {
  event.waitUntil(tidy().then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(here)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = request.mode === 'navigate' ? here : request.url
      return (await cache.match(page, { ignoreSearch: true })) ?? fetch(request)
    })(),
  )
})
