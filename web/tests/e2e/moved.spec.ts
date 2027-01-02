// The page at the game's old address (specs/platform/web/README.md "The old address"), against a
// stand-in for the old game with a worker and caches named as its were. To be removed with web/moved.
import { createServer, type Server } from 'node:http'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { expect, test, type Page } from '@playwright/test'

const OLD_WORKER = `
const cache = 'mg-harness-precache-v2-' + self.registration.scope
self.addEventListener('install', (e) => { e.waitUntil(caches.open(cache).then((c) => c.addAll(['index.html?__WB_REVISION__=1', 'old.js']))); self.skipWaiting() })
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  e.respondWith(e.request.mode === 'navigate'
    ? fetch(e.request.url, { cache: 'no-cache' }).catch(() => caches.open(cache).then((c) => c.match('index.html', { ignoreSearch: true })))
    : caches.match(e.request).then((r) => r ?? fetch(e.request)))
})`
const OLD_GAME: Record<string, string> = {
  'index.html': '<title>Old game</title><script src="./old.js"></script>',
  'old.js':
    "navigator.serviceWorker.register('./sw.js'); document.documentElement.dataset.old = 'on'",
  'sw.js': OLD_WORKER,
}
const TYPES: Record<string, string> = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  png: 'image/png',
}

let server: Server
let origin = ''
let served: 'old game' | 'moved' | 'nothing' | 'no answer' = 'old game'

test.beforeAll(async () => {
  server = createServer((req, res) => {
    void (async () => {
      const path = new URL(req.url ?? '/', 'http://x').pathname
      const file = path.replace(/^\/(?:math-game|countless-worlds)\/(?:dev\/)?/, '') || 'index.html'
      if (served === 'no answer') return
      let body: string | Buffer | undefined
      if (path === '/countless-worlds/') body = '<title>New game</title>'
      else if (path.startsWith('/math-game/') && served === 'old game') body = OLD_GAME[file]
      else if (path.startsWith('/math-game/') && served === 'moved')
        body = await readFile(`moved/${file}`).catch(() => undefined)
      const type = TYPES[file.split('.').pop() ?? ''] ?? 'text/plain'
      res.writeHead(body === undefined ? 404 : 200, {
        'content-type': body === undefined ? 'text/html' : type,
      })
      res.end(body ?? '<title>Not found</title>')
    })()
  })
  await new Promise<void>((done) => server.listen(0, done))
  origin = `http://localhost:${String((server.address() as AddressInfo).port)}`
})
test.afterAll(() => server.close())

const SAVE = '{"v":1,"where":{"place":"town"}}'
/** As an installed copy, which has no tab to go on in. */
const installed = (page: Page) =>
  page.addInitScript(() => {
    const ask = window.matchMedia.bind(window)
    window.matchMedia = (q) =>
      q.includes('standalone') ? ({ matches: true } as MediaQueryList) : ask(q)
  })
async function open(page: Page): Promise<string> {
  await page.goto('about:blank')
  await page.goto(`${origin}/math-game/`)
  return page.title()
}
const cached = (page: Page) =>
  page.evaluate(async () => {
    const all: string[] = []
    for (const name of await caches.keys())
      for (const { url } of await (await caches.open(name)).keys())
        all.push(`${name} ${new URL(url).pathname}`)
    return all
  })
/** A device that has played: the old worker in place, a saved game, tunes of both addresses. */
async function played(page: Page) {
  served = 'old game'
  expect(await open(page)).toBe('Old game')
  await page.evaluate(async (save) => {
    await navigator.serviceWorker.ready
    localStorage.setItem('mg-game', save)
    const music = await caches.open('mg-music')
    for (const url of ['/math-game/assets/tune-a.mp3', '/countless-worlds/assets/tune-a.mp3'])
      await music.put(url, new Response('tune'))
    await (
      await caches.open(`mg-harness-precache-v2-${location.origin}/countless-worlds/`)
    ).put('/countless-worlds/index.html', new Response('new'))
  }, SAVE)
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true)
}

test('an installed copy says so, also once nothing is served, and touches only what was its own @moved', async ({
  page,
}) => {
  await installed(page)
  await played(page)
  served = 'moved'
  expect(await open(page)).toBe('The game has moved')
  await expect
    .poll(async () =>
      (await cached(page)).filter((c) => /precache.*\/math-game\/|music \/math-game\//.test(c)),
    )
    .toEqual([])
  expect(await cached(page)).toEqual(
    expect.arrayContaining([
      expect.stringContaining('/countless-worlds/index.html'),
      'mg-music /countless-worlds/assets/tune-a.mp3',
    ]),
  )
  served = 'nothing'
  for (let i = 0; i < 2; i++) expect(await open(page)).toBe('The game has moved')
  expect(await page.evaluate(() => localStorage.getItem('mg-game'))).toBe(SAVE)
  await page.getByRole('link', { name: 'Open Countless Worlds' }).click()
  await expect(page).toHaveTitle('New game')
})

for (const [device, userAgent] of [
  ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'],
  ['iPad', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15'],
  ['Android phone', undefined],
] as const)
  test(`an installed copy on an ${device} gets that device’s own steps @moved`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ hasTouch: true, ...(userAgent && { userAgent }) })
    const page = await context.newPage()
    await installed(page)
    // as a screen for many fingers, which an iPad has and a Mac has not
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 })
    })
    served = 'moved'
    await open(page)
    const apple = userAgent !== undefined
    await expect(page.getByText('In Safari, open')).toBeVisible({ visible: apple })
    await expect(page.getByText('may not come along')).toBeVisible({ visible: apple })
    await expect(page.getByText('In Chrome, open')).toBeVisible({ visible: !apple })
    await expect(page.getByText('comes along by itself')).toBeVisible({ visible: !apple })
    await context.close()
  })

test('a tab goes on to the new address by itself, with the saved game @moved', async ({ page }) => {
  await played(page)
  served = 'moved'
  await page.goto('about:blank')
  await page.goto(`${origin}/math-game/#/about`)
  await expect(page).toHaveURL(`${origin}/countless-worlds/#/about`)
  expect(await page.evaluate(() => localStorage.getItem('mg-game'))).toBe(SAVE)
})

test('the developer build’s old address leads to its new one, and stays there when nothing is served @moved', async ({
  page,
}) => {
  await installed(page)
  served = 'moved'
  await page.goto(`${origin}/math-game/dev/`)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(async () => (await cached(page)).some((c) => c.endsWith('/seen'))).toBe(true)
  served = 'nothing'
  await page.goto('about:blank')
  await page.goto(`${origin}/math-game/dev/`)
  await expect(page).toHaveTitle('The game has moved')
  await expect(page.locator('.go')).toHaveCSS('border-radius', '999px') // its styles are there too
  await expect(page.getByRole('list').getByText('github.io/countless-worlds/dev/')).toBeVisible()
  await expect(page.locator('#go')).toHaveAttribute('href', '/countless-worlds/dev/')
})

test('a network that never answers still shows something within a few seconds @moved', async ({
  page,
}) => {
  await installed(page)
  await played(page)
  served = 'moved'
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    await registration?.update()
    while (!registration?.waiting) await new Promise((done) => setTimeout(done, 50))
  })
  await page.goto('about:blank')
  await page.waitForTimeout(500)
  served = 'no answer'
  expect(await open(page)).toBe('Old game')
})

test('updated behind its back, a copy opened offline is still the old game, and online says it moved @moved', async ({
  page,
  context,
}) => {
  await installed(page)
  await played(page)
  served = 'moved'
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    await registration?.update()
    while (!registration?.waiting) await new Promise((done) => setTimeout(done, 50))
  })
  await page.goto('about:blank')
  await page.waitForTimeout(500) // the old page is gone, so the new worker takes over by itself
  await context.setOffline(true)
  expect(await open(page)).toBe('Old game')
  await expect(page.locator('html')).toHaveAttribute('data-old', 'on')
  await context.setOffline(false)
  expect(await open(page)).toBe('The game has moved')
})
