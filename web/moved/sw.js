// The worker of the game's old address (specs/platform/web/README.md "The old address"). It answers
// everything here from its own copy, whether or not anything is still served at this address. A copy of it
// serves the developer build's old address, dev/, and each keeps to its own caches.
const CACHE = `mg-moved-${self.registration.scope}`
const SEEN = './seen' // kept in CACHE once the page has been shown on this device
const FILES = ['./', '/math-game/moved.css', '/math-game/moved.js', '/math-game/icons/icon-192.png']
const here = self.registration.scope
const anyRevision = { ignoreSearch: true }

const oldCaches = async () =>
  (await caches.keys()).filter((n) => /^mg(dev)?-harness-precache-/.test(n) && n.endsWith(here))

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('message', (event) => {
  // The page is on the screen: this worker needn't wait for an old copy of the game to close.
  if (event.data === 'take over') void self.skipWaiting()
  // And the old game isn't needed offline any more. Saved games aren't in a cache, and nothing of
  // the new address is touched.
  if (event.data === 'seen') event.waitUntil(tidy())
})

async function tidy() {
  // A copy of the old game that is still open goes on needing its files: another time, then.
  const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (open.filter(({ url }) => url.startsWith(here)).length > 1) return
  await (await caches.open(CACHE)).put(SEEN, new Response('yes'))
  for (const name of await oldCaches()) await caches.delete(name)
  for (const name of ['mg-music', 'mgdev-music']) {
    if (!(await caches.has(name))) continue
    const music = await caches.open(name)
    for (const { url } of await music.keys()) if (url.startsWith(here)) await music.delete(url)
  }
}

/** The old game's own copy of a file, while the page hasn't been seen. */
async function oldGame(url) {
  for (const name of await oldCaches()) {
    const found = await (await caches.open(name)).match(url, anyRevision)
    if (found) return found
  }
  return undefined
}

async function page() {
  const cache = await caches.open(CACHE)
  if (!(await cache.match(SEEN))) {
    // Updated behind the old game's back: with no network, that game is still what opens.
    const online = await fetch(here, {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    }).then(
      () => true,
      () => false,
    )
    const game = online ? undefined : await oldGame(`${here}index.html`)
    if (game) return game
  }
  return (await cache.match(here)) ?? fetch(here)
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const { origin } = new URL(request.url)
  if (request.method !== 'GET' || origin !== self.location.origin) return
  if (request.mode === 'navigate' && !request.url.startsWith(here)) return
  event.respondWith(
    request.mode === 'navigate'
      ? page()
      : caches
          .open(CACHE)
          .then((cache) => cache.match(request.url, anyRevision))
          .then(async (own) => own ?? (await oldGame(request.url)) ?? fetch(request)),
  )
})
