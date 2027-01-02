/// <reference lib="webworker" />
// The service worker (specs/platform/web/README.md, "Offline and updates"; specs/harness.md
// H-41 to H-43). Written by hand so the page's behaviour is exact:
//   * Every load of this build's page goes to the network first, bypassing the HTTP cache, which
//     GitHub Pages fills for 10 minutes. This route is registered before the precache's, so the
//     precache never answers a navigation, not even for the address of index.html itself.
//   * With no network, no answer in 4 seconds, or a server error, the page is this worker's precached
//     index.html, whose scripts are in the same precache, so an offline start always matches.
//   * A new worker takes over at once and drops old caches; it never reloads an open page.
import { cacheNames, clientsClaim, setCacheNameDetails } from 'workbox-core'
import { matchPrecache, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { APP } from '../src/app.ts'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: (string | { url: string; revision: string | null })[]
}

const NETWORK_TIMEOUT_MS = 4000

setCacheNameDetails({ prefix: `${APP.storagePrefix}harness` }) // every cache of this build starts with its prefix

async function page(request: Request): Promise<Response> {
  const abort = new AbortController()
  const timer = setTimeout(() => {
    abort.abort()
  }, NETWORK_TIMEOUT_MS)
  try {
    const response = await fetch(request.url, {
      cache: 'no-cache',
      credentials: 'same-origin',
      signal: abort.signal,
    })
    // A server error (a GitHub Pages outage) is no answer: the offline copy is better (H-42).
    if (response.status >= 500) {
      const offline = await matchPrecache('index.html')
      if (offline) return offline
    }
    // A followed redirect cannot answer a navigation as is; copy it into a plain response.
    return response.redirected
      ? new Response(response.body, { status: response.status, headers: response.headers })
      : response
  } catch {
    return (await matchPrecache('index.html')) ?? Response.error()
  } finally {
    clearTimeout(timer)
  }
}

// Its own page and no other: the developer build's stands in a folder of the players' scope (ADR 0011).
registerRoute(
  ({ request, url, sameOrigin }) =>
    request.mode === 'navigate' &&
    sameOrigin &&
    [APP.basePath, `${APP.basePath}index.html`].includes(url.pathname),
  ({ request }) => page(request),
)
// '' turns the directory index off: workbox only appends it when the value is truthy.
precacheAndRoute(self.__WB_MANIFEST, { directoryIndex: '' })
// Workbox's own clearing takes every cache with this worker's scope in its name, and the developer build's scope begins with the
// players'. Each build's caches start with a prefix of its own; and one build may stand at two addresses (ADR 0006), so a
// cache also has to end with this very address.
self.addEventListener('activate', (event) => {
  const old = async (): Promise<void> => {
    const mine = `${APP.storagePrefix}harness-`
    for (const name of await caches.keys())
      if (
        name.startsWith(mine) &&
        name.endsWith(self.registration.scope) &&
        name !== cacheNames.precache
      )
        await caches.delete(name)
  }
  event.waitUntil(old())
})

void self.skipWaiting()
clientsClaim()
