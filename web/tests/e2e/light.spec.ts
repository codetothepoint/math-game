// Every place that is built opens, without an error, at its own door (specs/platform/web/README.md "Checks"): what a change to
// something shared could break anywhere. What each then does is in its own tests.
import { expect as plainExpect, type Page } from '@playwright/test'
import { builtTowns as TOWNS, opening, town as named, world } from '../names.ts'
import { straightIn, test } from './phone.ts'

const expect = plainExpect.configure({ timeout: 25_000 })
const SAVE = 'mg-game'
test.use({ deviceScaleFactor: 1 })
const ROUND = /^(?!Back |Menu$|Learn |For real|Submit$|Notepad$|Calculator$)./

/** Everything that went wrong in the page, a shader that doesn't compile among it. */
function problems(page: Page): string[] {
  const all: string[] = []
  page.on('pageerror', (e) => all.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('THREE.')) all.push(m.text())
  })
  return all
}
async function intoTown(page: Page, town: string): Promise<void> {
  const save = {
    v: 1,
    where: { place: 'town', town, stall: null },
    stand: null,
    stalls: {},
    aside: {},
  }
  await page.addInitScript(
    ([key, text]) => {
      if (location.protocol !== 'about:') localStorage.setItem(key as string, text as string)
    },
    [SAVE, JSON.stringify(save)],
  )
  await straightIn(page)
  await expect(page.locator('#up[aria-label="Back to the map"]')).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('#iris:visible')).toHaveCount(0)
}

for (const { id, name, stalls, games } of TOWNS) {
  test(`TS-25: ${id} opens, with a door for each of its stalls and everything else there is to do @light @once @${id}`, async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const wrong = problems(page)
    await intoTown(page, id)
    await expect(page.locator(`canvas[aria-label^="${name}"]`)).toHaveCount(1)
    for (const stall of stalls)
      await expect(
        page.locator('#doors').getByRole('button', { name: stall.name, exact: true }),
      ).toHaveCount(1)
    for (const game of games)
      await expect(page.getByRole('button', { name: game.name, exact: true })).toHaveCount(1)
    // one of the games that AST-3R leans into, and back out: they all go the same way
    const toy = games.find((g) => g.opening !== null)
    if (toy) {
      const door = page.getByRole('button', { name: toy.name, exact: true })
      await door.focus()
      await door.press('Enter')
      await expect(page.locator('#opening:not(.gone)')).toHaveText(opening(toy.id), {
        timeout: 60_000,
      })
      await expect(page.locator('#iris:visible')).toHaveCount(0)
      await page.locator('#up[aria-label="Back to town"]').tap()
      await expect(page.locator('#up[aria-label="Back to the map"]')).toBeVisible({
        timeout: 60_000,
      })
    }
    expect(wrong).toEqual([])
  })

  test(`GF-26, GF-28: each stall of ${id} opens, has a round laid out, and is left again @light @once @${id}`, async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const wrong = problems(page)
    for (const stall of stalls) {
      const before = wrong.length
      await page.goto(`./dev/#/worlds/${String(stall.world)}/towns/${id}/stalls/${stall.id}/play`)
      const how = page.getByRole('button', { name: 'Learn how', exact: true })
      await expect(how, stall.id).toBeVisible()
      // the round: something to work with besides what the frame of every stall has, whose own buttons are .real
      await expect(
        page
          .getByRole('button', { name: ROUND })
          .or(page.getByRole('slider', { name: ROUND }))
          .and(page.locator(':not(.real)'))
          .first(),
        stall.id,
      ).toBeVisible()
      await page.goBack()
      await expect(how, stall.id).toHaveCount(0)
      expect(wrong.slice(before), stall.id).toEqual([])
    }
  })
}

test.describe('painted', () => {
  // A small window, for painting takes its time without a graphics chip.
  test.use({ paints: true, viewport: { width: 320, height: 480 }, deviceScaleFactor: 1 })
  test('AD-10: the star chart, the map and a town are on the screen, and not a blank one @light @once', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const wrong = problems(page)
    /** A picture of one color comes to a few thousand bytes, and a place to some hundred thousand. */
    const seen = async (): Promise<number> => (await page.screenshot()).length
    await page.goto('./')
    await page.getByRole('button', { name: 'Explore' }).tap()
    await expect(page.locator('#up[aria-label="Back to the start menu"]')).toBeVisible({
      timeout: 60_000,
    })
    expect(await seen(), 'the star chart').toBeGreaterThan(30_000)
    const here = page.getByRole('button', { name: `World 4, ${world(4).name}, grade 4` })
    await here.focus()
    await here.press('Enter')
    await page.getByRole('button', { name: 'Land here' }).tap()
    await expect(page.locator('#up[aria-label="Back to the star chart"]')).toBeVisible({
      timeout: 90_000,
    })
    expect(await seen(), 'the map').toBeGreaterThan(30_000)
    const town = page.getByRole('button', { name: new RegExp(`^${named('hearthbake')}`) }).first()
    await town.focus()
    await town.press('Enter')
    await page.getByRole('button', { name: /^(Ride there|Go in)$/ }).tap()
    await expect(page.locator('#up[aria-label="Back to the map"]')).toBeVisible({
      timeout: 90_000,
    })
    expect(await seen(), 'a town').toBeGreaterThan(30_000)
    expect(wrong).toEqual([])
  })
})

test('GF-09, H-43: a saved game with work in it is the same after the game is updated @light @once', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000)
  const wrong = problems(page)
  // As an older build wrote it: no town in `where`, no `stands`, and a stall's own text, which the game never reads till it opens.
  const stalls = { bakery: '{"v":3,"level":4,"stars":2}', 'pizza-counter': 'whatever it keeps' }
  await page.addInitScript(
    ([key, text]) => {
      if (location.protocol === 'about:' || localStorage.getItem('e2e-set')) return
      localStorage.setItem('e2e-set', '1')
      localStorage.setItem(key as string, text as string)
    },
    [
      SAVE,
      JSON.stringify({
        v: 1,
        where: { place: 'town', stall: null },
        stand: { x: 2.7, z: 3.4, dir: -0.4 },
        stalls,
        aside: {},
      }),
    ],
  )
  await page.emulateMedia({ reducedMotion: 'reduce' }) // no intro
  const resume = page.getByRole('button', { name: 'Resume' })
  const kept = (): Promise<unknown> =>
    page.evaluate(
      (key) => (JSON.parse(localStorage.getItem(key) ?? '{}') as { stalls: unknown }).stalls,
      SAVE,
    )
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect(resume).toContainText(named('hearthbake'))
  expect(await kept()).toEqual(stalls)
  expect((await request.post('/__e2e/serve?build=next')).status()).toBe(204)
  try {
    await page.goto('about:blank')
    await page.goto('./')
    await expect(resume).toContainText(named('hearthbake'))
    await page.getByRole('button', { name: 'Menu' }).tap()
    await expect(page.getByRole('region', { name: 'About' })).toContainText('e2e-next')
    await page.goBack()
    await resume.tap()
    await expect(page.locator('#up[aria-label="Back to the map"]')).toBeVisible({
      timeout: 60_000,
    })
    expect(await kept()).toMatchObject(stalls)
  } finally {
    await request.post('/__e2e/serve?build=first')
  }
  expect(wrong).toEqual([])
})
