// specs/developer-build.md: the developer build beside the players', on a phone-sized Chromium held upright and sideways.
import { expect as plainExpect, type Locator, type Page } from '@playwright/test'
import { test } from './phone.ts'
import { APPS } from '../../src/app.ts'
import { town, world } from '../names.ts'

const expect = plainExpect.configure({ timeout: 25_000 })
const DEV = APPS.developer.basePath
const KEY = `${APPS.developer.storagePrefix}game`
test.use({ deviceScaleFactor: 1 })

const button = (page: Page, name: string | RegExp): Locator => page.getByRole('button', { name })
const chevron = (page: Page, to: string): Locator => page.locator(`#up[aria-label="${to}"]`)
/** A saved game and the switches, before the page opens. */
async function begin(page: Page, where: object, switches: object, grade = 4): Promise<void> {
  const save = {
    ...{ v: 1, where, stand: null, stalls: {}, aside: {} },
    progress: { grade, well: [], opened: [], been: [], news: [] },
  }
  await page.addInitScript(
    ([key, text, now]) => {
      if (localStorage.getItem('e2e-set')) return
      localStorage.setItem('e2e-set', '1')
      localStorage.setItem(key as string, text as string)
      localStorage.setItem('mgdev-switches', now as string)
    },
    [KEY, JSON.stringify(save), JSON.stringify(switches)],
  )
  await page.goto(DEV)
  await button(page, 'Resume').tap()
}
/** By keyboard, as everything that is drawn can be reached (GF-31). */
async function press(target: Locator): Promise<void> {
  await target.focus()
  await target.press('Enter')
}
/** Opens a build and waits until its own worker answers for its page: the players' is there for both until then. */
async function worker(page: Page, at: string): Promise<void> {
  await page.goto(at)
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const own = await navigator.serviceWorker.getRegistration()
        return own?.active ? own.scope : ''
      }),
    )
    .toMatch(new RegExp(`${at}$`))
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL ?? ''))
    .toMatch(new RegExp(`${at}sw\\.js$`))
}

test.beforeEach(async ({ request }) => {
  expect((await request.post('/__e2e/serve?build=first')).status()).toBe(204)
})

test('DB-01: it says what it is, and the players’ game has none of it @light @once @developer', async ({
  page,
}) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(APPS.players.name)
  await button(page, 'Menu').tap()
  await expect(page.getByRole('region', { name: 'About' })).toBeVisible()
  await expect(page.getByText('Developer build')).toHaveCount(0)
  // whatever address a player tries
  await page.goto('./#/build')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(APPS.players.name)
  await page.goto(DEV)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(APPS.developer.name)
  await expect(page.locator('.dev-tag')).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const href = (await page.locator('link[rel="manifest"]').getAttribute('href')) ?? ''
  const manifest = (await (await page.request.get(href)).json()) as Record<string, unknown>
  expect(manifest).toMatchObject({
    id: DEV,
    start_url: DEV,
    scope: DEV,
    name: 'Countless Worlds Dev',
    short_name: 'Worlds Dev',
  })
})

test('DB-03: neither game touches the other’s save, caches or page, with and without a network @light @once @developer', async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(120_000)
  const base = APPS.players.basePath
  await worker(page, base)
  await worker(page, DEV)
  const caches = () => page.evaluate(() => window.caches.keys())
  const both = await caches()
  expect(both.filter((n) => n.startsWith('mgdev-'))).not.toEqual([])
  expect(both.filter((n) => n.startsWith('mg-'))).not.toEqual([])

  // a game begun in one is not in the other
  await button(page, 'New').tap()
  await button(page, `Grade 4 - ${world(4).name}`).tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 60_000 })
  expect(
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mg-'))),
  ).toEqual([])
  await page.goto(base)
  await expect(button(page, 'Resume')).toBeDisabled()

  /** Which index.html the players' worker keeps: its address in the cache has the file's own number in it. */
  const pageKept = () =>
    page.evaluate(async () => {
      const name = (await window.caches.keys()).find((n) => n.startsWith('mg-harness-'))
      const files = name ? await (await window.caches.open(name)).keys() : []
      return files
        .filter((f) => f.url.includes('index.html'))
        .map((f) => f.url)
        .join()
    })
  const before = await pageKept()
  expect(before).not.toBe('')
  // the players' game gets a new version, and clears its own old files alone
  try {
    expect((await request.post('/__e2e/serve?build=next')).status()).toBe(204)
    // the browser may look for a new version by itself as well, so what counts is that the new files are there
    await expect
      .poll(
        async () => {
          await page.evaluate(async () => {
            await (await navigator.serviceWorker.getRegistration())?.update()
          })
          return pageKept()
        },
        { timeout: 60_000 },
      )
      .not.toBe(before)
    await expect.poll(async () => (await caches()).sort()).toEqual([...both].sort())
  } finally {
    await request.post('/__e2e/serve?build=first')
  }

  await context.setOffline(true)
  try {
    await page.goto('about:blank')
    await page.goto(DEV)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(APPS.developer.name)
    await page.goto('about:blank')
    await page.goto(base)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(APPS.players.name)
  } finally {
    await context.setOffline(false)
  }
})

test('DB-10, TS-64: a switch on the map closes the towns, and the last lantern clears the fog @once @developer', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await begin(page, { place: 'valley', spot: 'hearthbake' }, { open: 'all', lanterns: 2 })
  await expect(chevron(page, 'Back to the star chart')).toBeVisible({ timeout: 60_000 })
  const wheel = town('cogsworth')
  await expect(button(page, wheel).first()).toBeAttached()
  await expect(button(page, `${wheel}, in the fog`)).toHaveCount(0)
  await button(page, 'Menu').tap()
  await page.getByRole('radio', { name: 'Starting towns' }).tap()
  await expect(button(page, `${wheel}, in the fog`)).toBeAttached({ timeout: 60_000 })
  await expect(
    button(page, new RegExp(`^The road to ${wheel}: too foggy. Lanterns lit: 2 of 3`)),
  ).toBeAttached()
  await expect(button(page, 'Menu')).toBeVisible({ timeout: 60_000 })
  await button(page, 'Menu').tap()
  await button(page, 'Lit lanterns: one more').tap()
  await expect(button(page, `${wheel}, in the fog`)).toHaveCount(0, { timeout: 90_000 })
})

test('TS-53: a closed shop’s door and its sign each open its card, all on the screen and clear of the sign @developer', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await begin(
    page,
    { place: 'town', town: 'hearthbake', stall: null },
    { open: 'all', closedShop: true },
  )
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  const card = page.locator('section#card')
  const got = button(page, 'Got it')
  const size = page.viewportSize() ?? { width: 0, height: 0 }
  const closed = button(page, /closed/i).first()
  for (let i = 0; i < 2; i++) {
    await closed.focus()
    await closed.press('Enter')
    // AST-3R comes up to the door first
    await expect(card).toBeVisible({ timeout: 60_000 })
    await expect(card.getByRole('heading')).toHaveText(/ is closed$/)
    // it slides up into its place
    await expect
      .poll(async () => {
        const box = await card.boundingBox()
        return (
          !!box &&
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= size.width &&
          box.y + box.height <= size.height
        )
      })
      .toBe(true)
    await got.tap()
    await expect(card).toBeHidden()
  }
})

test('DB-12: what there is to play with is awake in Explore @once @developer', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto(DEV)
  await button(page, 'Explore').tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 60_000 })
  await press(button(page, world(4).name))
  await button(page, 'Land here').tap()
  await expect(chevron(page, 'Back to the star chart')).toBeVisible({ timeout: 90_000 })
  await press(button(page, town('hearthbake')).first())
  await button(page, /^(Ride there|Go in)$/).tap()
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 90_000 })
  await expect(button(page, 'Cake tower')).toHaveText('Cake tower') // and not ", asleep"
})
