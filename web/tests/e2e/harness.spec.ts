// specs/harness.md §7 acceptance, run against the production builds on a phone-sized Chromium: the harness itself is the
// developer build's, and §5 (install, offline, updates) is checked on the players'.
import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { test } from './phone.ts'
import { APP, APPS } from '../../src/app.ts'
import { town, world } from '../names.ts'

const DEV = APPS.developer.basePath

// tests/e2e/serve.mjs publishes dist ("first") or dist-next ("next", commit e2e-next).
async function publish(request: APIRequestContext, build: 'first' | 'next'): Promise<void> {
  expect((await request.post(`/__e2e/serve?build=${build}`)).status()).toBe(204)
}

async function installServiceWorker(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // no intro
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true)
}
/** The version that the page is, from its menu. */
async function version(page: Page): Promise<string> {
  test.setTimeout(90_000) // the start menu is drawn without a graphics chip here
  const menu = page.getByRole('button', { name: 'Menu' })
  await expect(page.getByRole('button', { name: 'Explore' })).toBeVisible({ timeout: 30_000 })
  await menu.tap()
  const about = (await page.getByRole('region', { name: 'About' }).textContent()) ?? ''
  await menu.tap()
  return about
}

async function delayPages(request: APIRequestContext, ms: number): Promise<void> {
  expect((await request.post(`/__e2e/delay?ms=${String(ms)}`)).status()).toBe(204)
}

test.beforeEach(async ({ request }) => {
  await publish(request, 'first')
  await delayPages(request, 0)
})

const heading = (page: Page) => page.getByRole('heading', { level: 1 })

async function noSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

async function tapTargetsAreBigEnough(page: Page): Promise<void> {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('a')]
      .map((a) => ({ text: a.textContent, box: a.getBoundingClientRect() }))
      .filter(({ box }) => box.height < 48 || box.width < 48)
      .map(({ text, box }) => `${text ?? ''} ${String(box.width)}x${String(box.height)}`),
  )
  expect(small).toEqual([])
}

test('Home opens with its four entries, no Menu control, and the boot message gone @light @once @harness', async ({
  page,
}) => {
  await page.goto(`${DEV}#/build`)
  await expect(heading(page)).toHaveText('Build harness')
  await expect(page.locator('#boot')).toHaveCount(0)
  await expect(page.getByTestId('menu')).toHaveCount(0)
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1)
  await noSidewaysScroll(page)
  await tapTargetsAreBigEnough(page)
})

test('acceptance 2-3: four taps to the Bakery, Menu home in one, back walks back @once @harness', async ({
  page,
}) => {
  await page.goto(`${DEV}#/build`)
  await page.getByRole('link', { name: 'Worlds' }).click()
  await page.getByRole('link', { name: /World 4: Grade 4/ }).click()
  await page
    .getByRole('link', { name: town('hearthbake') })
    .first()
    .click()
  await page.getByRole('link', { name: /Bakery/ }).click()
  await expect(heading(page)).toHaveText('Bakery')
  await expect(
    page.getByText('The recipe needs 3/4 cup. The only scoop left is 1/8 cup.'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Play' })).toBeVisible() // H-22: built
  await noSidewaysScroll(page)
  await tapTargetsAreBigEnough(page)

  await page.goBack()
  await expect(heading(page)).toHaveText(town('hearthbake'))
  await page.goBack()
  await expect(heading(page)).toHaveText(`World 4: ${world(4).name}`)
  await page.goForward()
  await page.goForward()
  await expect(heading(page)).toHaveText('Bakery')

  await page.getByTestId('menu').click()
  await expect(heading(page)).toHaveText('Build harness')
  await page.goBack()
  expect(page.url()).not.toContain(APP.basePath)
})

test('acceptance 4-5: World 4 and World 3 summaries, Built stalls lists the Bakery @once @harness', async ({
  page,
}) => {
  await page.goto(`${DEV}#/worlds/4`)
  await expect(page.getByText('5 towns · 29 stalls · 9 open on arrival')).toBeVisible()
  await expect(page.locator('.roads li')).toHaveCount(4)
  await tapTargetsAreBigEnough(page)
  await page.goto(`${DEV}#/worlds/3`)
  await expect(page.getByText('No map drafted yet.')).toBeVisible()
  await expect(page.getByRole('heading', { name: '28 skills' })).toBeVisible()
  await page.goto(`${DEV}#/built`)
  await expect(page.getByRole('heading', { name: `World 4: ${world(4).name}` })).toBeVisible()
  await expect(page.getByRole('link', { name: /Bakery/ })).toBeVisible()
  await expect(page.getByText('No stalls built yet.')).toHaveCount(0)
})

test('H-13, H-14: deep links open directly and survive a reload; unknown ones are not found @once @harness', async ({
  page,
}) => {
  await page.goto(`${DEV}#/worlds/4/towns/compass-point/stalls/stained-glass`)
  await expect(heading(page)).toHaveText('Stained Glass')
  await page.reload()
  await expect(heading(page)).toHaveText('Stained Glass')
  await page.goto(`${DEV}#/worlds/4/towns/compass-point/stalls/bakery`)
  await expect(heading(page)).toHaveText('Not found')
  await expect(page.getByTestId('menu')).toBeVisible()
})

test('acceptance 6: after one visit, the app works offline, including a fresh load @light @once @harness', async ({
  page,
  context,
}) => {
  await installServiceWorker(page)
  const cacheNames = await page.evaluate(() => caches.keys())
  expect(cacheNames.length).toBeGreaterThan(0)
  for (const name of cacheNames) expect(name).toMatch(/^mg-/) // the Pages origin is shared

  await context.setOffline(true)
  try {
    await page.reload() // a real page load with no network: the service worker must serve it
    await expect(page.getByRole('button', { name: 'Explore' })).toBeVisible({ timeout: 30_000 })
  } finally {
    await context.setOffline(false)
  }
})

test('H-07, H-41: the harness says when it is ready to work offline, and then does @once @harness', async ({
  page,
  context,
}) => {
  await page.goto(DEV)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await page.goto(`${DEV}#/about`)
  await expect(page.getByText('Ready to work offline')).toBeVisible()
  await context.setOffline(true)
  try {
    await page.goto(`${DEV}#/worlds/4/towns/port-ledger/stalls/warehouse-floor`)
    await page.reload()
    await expect(heading(page)).toHaveText('Warehouse Floor')
    await page.getByTestId('menu').click()
    await page.getByRole('link', { name: 'Worlds' }).click()
    await expect(page.locator('.cards li')).toHaveCount(12)
  } finally {
    await context.setOffline(false)
  }
})

test('acceptance 7: a newly published version shows on the next open (page is network first) @light @once @harness', async ({
  page,
  request,
}) => {
  await installServiceWorker(page)
  expect(await version(page)).not.toContain('e2e-next')
  await publish(request, 'next')
  // Open the app afresh, as from its icon: a normal navigation (not a reload, which would skip
  // the HTTP cache by itself). The old worker still controls the page, and the server says
  // max-age=600, so only a network-first, no-cache page fetch shows the new version.
  await page.goto('about:blank')
  await page.goto('./')
  expect(await version(page)).toContain('e2e-next')
  // Not even an address that names index.html may come from the precache.
  await page.goto('about:blank')
  await page.goto('./index.html')
  expect(await version(page)).toContain('e2e-next')
})

test('H-42: with no answer within 4 seconds, the installed app opens its offline copy @light @once @harness', async ({
  page,
  request,
}) => {
  await installServiceWorker(page)
  await publish(request, 'next')
  await delayPages(request, 8000)
  await page.goto('about:blank') // so that the next one is a page load, not a step within the page
  const started = Date.now()
  await page.goto('./')
  expect(Date.now() - started).toBeLessThan(7000)
  expect(await version(page)).not.toContain('e2e-next') // the precached (first) version
})

test('H-43: an update taking over never reloads the open page @light @once @harness', async ({
  page,
  request,
}) => {
  await installServiceWorker(page)
  await page.evaluate(() => {
    ;(window as unknown as { mgMarker: string }).mgMarker = 'still here'
  })
  await publish(request, 'next')
  const takeover = page.evaluate(
    () =>
      new Promise<void>((done) => {
        navigator.serviceWorker.addEventListener('controllerchange', () => done(), { once: true })
      }),
  )
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())?.update()
  })
  await takeover
  await page.waitForTimeout(1500)
  expect(await page.evaluate(() => (window as unknown as { mgMarker?: string }).mgMarker)).toBe(
    'still here',
  )
})

test('H-12: Back from Home leaves the app, also after Menu @once @harness', async ({ page }) => {
  await page.goto(`${DEV}#/build`)
  await page.getByRole('link', { name: 'Worlds' }).click()
  await page.getByRole('link', { name: /World 4: Grade 4/ }).click()
  await page
    .getByRole('link', { name: town('hearthbake') })
    .first()
    .click()
  await page.getByTestId('menu').click()
  await expect(heading(page)).toHaveText('Build harness')
  await page.goBack()
  expect(page.url()).not.toContain(APP.basePath)
})

test('H-12: Menu from a deep link lands on Home, and Back then leaves the app @once @harness', async ({
  page,
}) => {
  await page.goto(`${DEV}#/worlds/4/towns/cogsworth`)
  await page.getByRole('link', { name: /Feed Barn/ }).click()
  await expect(heading(page)).toHaveText('Feed Barn')
  await page.getByTestId('menu').click()
  await expect(heading(page)).toHaveText('Build harness')
  await page.goBack()
  expect(page.url()).not.toContain(APP.basePath)
})

test('H-11: the Home crumb also goes back home @once @harness', async ({ page }) => {
  await page.goto(`${DEV}#/build`)
  await page.getByRole('link', { name: 'Worlds' }).click()
  await page.getByRole('link', { name: /World 2/ }).click()
  await page.getByRole('navigation', { name: 'Path' }).getByRole('link', { name: 'Home' }).click()
  await expect(heading(page)).toHaveText('Build harness')
  await page.goBack()
  expect(page.url()).not.toContain(APP.basePath)
})

test('H-12: Menu after a reload mid-stack still lands on Home @once @harness', async ({ page }) => {
  await page.goto(`${DEV}#/worlds/4/towns/hearthbake`)
  await page.getByRole('link', { name: /Bakery/ }).click()
  await page.reload()
  await expect(heading(page)).toHaveText('Bakery')
  await page.getByTestId('menu').click()
  await expect(heading(page)).toHaveText('Build harness')
  await page.goBack()
  expect(page.url()).not.toContain(APP.basePath)
})

test('H-10: tapping Menu twice quickly stays on Home @once @harness', async ({ page }) => {
  await page.goto(`${DEV}#/build`)
  await page.getByRole('link', { name: 'Worlds' }).click()
  await page.getByRole('link', { name: /World 4: Grade 4/ }).click()
  await page.getByTestId('menu').evaluate((menu) => {
    ;(menu as HTMLElement).click()
    ;(menu as HTMLElement).click()
  })
  await expect(heading(page)).toHaveText('Build harness')
  await page.waitForTimeout(500)
  expect(page.url()).toContain(APP.basePath)
  await expect(heading(page)).toHaveText('Build harness')
})

test('the manifest is installable @light @once @harness', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe(`${APP.basePath}manifest.webmanifest`)
  const manifest = (await (await request.get(href ?? '')).json()) as Record<string, unknown>
  expect(manifest).toMatchObject({
    id: APP.basePath,
    start_url: APP.basePath,
    scope: APP.basePath,
    display: 'standalone',
    name: 'Countless Worlds',
    short_name: 'Countless',
  })
  for (const icon of manifest['icons'] as { src: string }[]) {
    const res = await request.get(`${APP.basePath}${icon.src}`)
    expect(res.ok(), icon.src).toBe(true)
    expect(res.headers()['content-type']).toContain('image/png')
  }
})
