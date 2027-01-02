// The game from its icon to the Bakery and back (specs/game-flow.md), on a phone-sized Chromium held upright and sideways, on
// the production build. The 3D places are drawn in software here, so they are slow; nothing in these tests waits by the clock
// where it can wait for a screen.
import {
  expect as plainExpect,
  type BrowserContext,
  type CDPSession,
  type Locator,
  type Page,
} from '@playwright/test'
import { APP } from '../../src/app.ts'
import { straightIn, test } from './phone.ts'
import { freshState, serializeState } from '../../src/stalls/warehouse-floor/logic/index.ts'
import { opening, town, world } from '../names.ts'

const expect = plainExpect.configure({ timeout: 25_000 })
const SAVE = 'mg-game'
const DEV_SAVE = 'mgdev-game'
const TOWN = town('hearthbake')
const PORT_TOWN = town('port-ledger')
const HOLLOW = town('growth', 9)
const FOLDS = {
  'folded, sideways': { width: 927, height: 400 },
  'folded, upright': { width: 400, height: 927 },
  'unfolded, sideways': { width: 924, height: 891 },
  'unfolded, upright': { width: 891, height: 924 },
}

// One dot to the pixel: the places are drawn without a graphics chip here.
test.use({ deviceScaleFactor: 1 })

interface Saved {
  where: { place: string; town?: string; stall?: string | null; spot?: string; world?: number }
  stalls: Record<string, string>
  /** What is in the notepad and the calculator, for the stall the player is in. */
  tools?: { stall: string; text: string }
}
/** The saved game of the build that the page is: a stall is played on its own from the harness, which is the developer build's. */
const saved = (page: Page): Promise<Saved | null> =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Saved | null,
    page.url().includes('/dev/') ? DEV_SAVE : SAVE,
  )
/** What is written on the Bakery's board in the saved game, as the names of its measures. */
async function board(page: Page): Promise<(string | null)[] | undefined> {
  const text = (await saved(page))?.stalls['bakery']
  if (text === undefined) return undefined
  const { unfinished } = JSON.parse(text) as {
    unfinished: { terms: [string, string | null][] } | null
  }
  return unfinished?.terms.map(([, measure]) => measure)
}

/** Puts a saved game on the device before the app opens, once. */
async function withSave(
  page: Page,
  where: object,
  stalls: Record<string, string> = {},
  stand = { x: 2.7, z: 3.4, dir: -0.4 },
  /** The grade and what is open. Without it the game is one from before there were grades, with everything open. */
  progress?: object,
) {
  await page.addInitScript(
    ([text, ...keys]) => {
      if (localStorage.getItem('e2e-set')) return
      localStorage.setItem('e2e-set', '1')
      for (const key of keys) localStorage.setItem(key, text as string)
    },
    [JSON.stringify({ v: 1, where, stand, stalls, aside: {}, progress }), SAVE, DEV_SAVE],
  )
}
const BAKERY = { place: 'town', stall: 'bakery' }

const button = (page: Page, name: string | RegExp): Locator => page.getByRole('button', { name })
/** GF-33: one of the twelve that New asks about. */
const grade = (page: Page, n: number): Locator =>
  page.getByRole('dialog', { name: 'What grade are you in?' }).getByRole('button', {
    name: `Grade ${String(n)} - ${world(n).name}`,
  })
const chevron = (page: Page, to: string): Locator => page.locator(`#up[aria-label="${to}"]`)
/**
 * What can come out otherwise in another window, in every shape of the phone: upright on the folded phone and sideways on the
 * unfolded one in any run, the other two (@full) in the full check alone.
 */
const eachFold = (
  name: string,
  run: (args: { page: Page; context: BrowserContext }) => Promise<void>,
) => {
  for (const first of [true, false])
    test(
      first ? name : `${name.replace(/ @light\b/, '')} (the other fold) @full`,
      async ({ page, context }, info) => {
        test.setTimeout(240_000)
        const sideways = info.project.name.endsWith('landscape')
        const fold = sideways !== first ? 'folded' : 'unfolded'
        await page.setViewportSize(FOLDS[`${fold}, ${sideways ? 'sideways' : 'upright'}`])
        await run({ page, context })
      },
    )
}
/** GF-31: everything on the screen is big enough for a finger, and wholly on it. */
async function roomForAFinger(page: Page, what: string): Promise<void> {
  const bad = await page.evaluate(() => {
    const all: Element[] = []
    const look = (root: ParentNode): void => {
      for (const node of root.querySelectorAll('*')) {
        if (node.shadowRoot) look(node.shadowRoot)
        // A name on a map is thinner than a finger, but its touch area is not, and the place it names can be touched too.
        // So can a closed road's board, and the map may end in the middle of one.
        // The list of the town's doors is for the keyboard.
        if (
          node.matches('button:not(.tag, .sign, #doors *), a, input') &&
          node.checkVisibility({ visibilityProperty: true })
        )
          all.push(node)
      }
    }
    look(document)
    return all
      .map((b) => ({ b, r: b.getBoundingClientRect() }))
      .filter(
        ({ r }) =>
          r.width < 48 ||
          r.height < 48 ||
          r.left < -1 ||
          r.top < -1 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1,
      )
      .map(
        ({ b, r }) =>
          `${b.id} ${b.getAttribute('aria-label') ?? b.textContent ?? ''} ${JSON.stringify(r)}`,
      )
  })
  expect(bad, what).toEqual([])
}
/** By keyboard, as every door, card and space on a drawing can be reached (GF-31). */
async function press(target: Locator): Promise<void> {
  await target.focus()
  await target.press('Enter')
}
async function hurryUntil(page: Page, there: Locator): Promise<void> {
  await expect(async () => {
    if (await page.locator('#hurry').isVisible()) await page.locator('#hurry').tap({ force: true })
    await expect(there).toBeVisible({ timeout: 700 })
  }).toPass({ timeout: 90_000 })
}

async function touch(cdp: CDPSession, type: 'Start' | 'Move' | 'End', x = 0, y = 0) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: `touch${type}`,
    touchPoints: type === 'End' ? [] : [{ x, y }],
  })
}
async function middle(target: Locator): Promise<[number, number]> {
  const box = await target.boundingBox()
  if (!box) throw new Error('not on the screen')
  return [box.x + box.width / 2, box.y + box.height / 2]
}

test.beforeEach(({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text())
  })
  ;(page as unknown as { errors: string[] }).errors = errors
})
const noErrors = (page: Page): void => {
  expect((page as unknown as { errors: string[] }).errors).toEqual([])
}

test('GF-03, DB-02: the whole name is in the window, clear of the buttons, in both builds @once @travel', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' }) // no intro, and nothing on its way in
  await withSave(page, BAKERY) // Resume is highest with its place on it
  // width, height, and how much of the top, the sides and the bottom a camera or a gesture bar takes
  const WINDOWS: readonly (readonly [number, number, number?, number?, number?])[] = [
    ...Object.values(FOLDS).map((f) => [f.width, f.height] as const),
    [320, 568],
    [360, 740],
    [360, 560, 24],
    [393, 852, 59, 0, 34],
    [719, 900], // either side of where the name goes from two lines to one
    [721, 900],
    [800, 1280],
    [1280, 800],
    [740, 360],
    [740, 310],
    [568, 320],
    [844, 390, 0, 47, 21],
    [844, 340, 0, 47, 21],
    [923, 331, 0, 0, 24],
    [892, 360, 24, 0, 24],
  ]
  for (const at of ['./', './dev/']) {
    await page.goto(at)
    await expect(button(page, 'Resume')).toContainText('Bakery')
    const name = page.getByRole('heading', { level: 1 })
    await name.evaluate(() => document.fonts.ready)
    for (const [width, height, top = 0, side = 0, bottom = 0] of WINDOWS) {
      await page.setViewportSize({ width, height })
      const lines = await name.evaluate(
        (h1, [t, s, b]) => {
          const host = (h1.getRootNode() as ShadowRoot).host as HTMLElement
          for (const [edge, px] of Object.entries({ st: t, sl: s, sr: s, sb: b }))
            host.style.setProperty(`--${edge}`, `${String(px)}px`)
          const words = document.createRange()
          words.selectNodeContents(h1)
          const em = parseFloat(getComputedStyle(h1).fontSize)
          // a line's box is higher than its letters: what is drawn is 0.9 of an em, with the outline
          return [...words.getClientRects()].map((r) => ({
            left: r.left - em * 0.08,
            right: r.right + em * 0.08,
            top: (r.top + r.bottom) / 2 - em * 0.45,
            bottom: (r.top + r.bottom) / 2 + em * 0.45,
            em,
          }))
        },
        [top, side, bottom] as const,
      )
      const what = `${at} ${[width, height, top, side, bottom].join(' ')}`
      const shape = width / height
      expect(lines.length, what).toBe(shape > 0.8 && shape < 1.35 ? 1 : 2)
      const buttons = await Promise.all(
        ['New', 'Menu'].map(async (b) => {
          const box = await button(page, b).boundingBox()
          if (!box) throw new Error(`${b} isn't there`)
          return box
        }),
      )
      for (const l of lines) {
        expect(l.em, `${what}: the name is big`).toBeGreaterThan(25)
        expect(l.left, what).toBeGreaterThanOrEqual(0)
        expect(l.right, what).toBeLessThanOrEqual(width)
        expect(l.top, what).toBeGreaterThanOrEqual(top)
        for (const b of buttons)
          expect(
            l.right <= b.x || l.left >= b.x + b.width || l.bottom <= b.y || l.top >= b.y + b.height,
            `${what}: the name is over a button`,
          ).toBe(true)
      }
    }
  }
})

eachFold(
  'GF-01 to GF-04, GF-21: the whole trip, from the icon to the Bakery and back out @light @travel',
  async ({ page }) => {
    await page.goto('./')
    // GF-02: the intro, which a tap skips.
    await expect(page.getByRole('img', { name: /The game opens/ })).toBeVisible()
    await page.waitForTimeout(700)
    await page.touchscreen.tap(200, 200)
    await expect(button(page, 'New')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Countless Worlds')
    await expect(button(page, 'Resume')).toBeDisabled()

    // GF-04, GF-33: with nothing saved New only asks for the grade, and the game is saved as one is picked, at the star chart.
    // Nothing goes on from there until a world is picked.
    const [chart, port] = [
      { where: { place: 'stars' } },
      { where: { place: 'valley', spot: 'spaceport' } },
    ]
    await button(page, 'New').tap()
    await expect(grade(page, 5)).toBeDisabled()
    await roomForAFinger(page, 'the grades')
    expect(await saved(page)).toBeNull()
    await grade(page, 4).tap()
    await expect.poll(() => saved(page)).toMatchObject(chart)
    await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(1500)
    await expect(chevron(page, 'Back to the start menu')).toBeVisible()
    await expect(page.locator('#card')).toBeHidden()
    expect(await saved(page)).toMatchObject(chart)
    await press(button(page, `World 4, ${world(4).name}, grade 4`))
    await button(page, 'Land here').tap()
    await hurryUntil(page, chevron(page, 'Back to the star chart'))
    // There the player takes over: nothing goes anywhere by itself.
    await expect(page.getByText('Where to first? Tap a town')).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(chevron(page, 'Back to the star chart')).toBeVisible()
    expect(await saved(page)).toMatchObject(port)
    await button(page, TOWN).tap()
    await button(page, 'Ride there').tap()
    await hurryUntil(page, chevron(page, 'Back to the map'))
    await expect.poll(() => saved(page)).toMatchObject({ where: { place: 'town', stall: null } })

    await press(button(page, 'Bakery'))
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
    await expect(button(page, 'Learn how')).toBeVisible()
    await expect(button(page, 'Bakery')).toHaveCount(0) // the town is behind it

    // Out again by the back gesture, then by the chevron, one place at a time.
    await page.goBack()
    await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
    await still(page)
    await chevron(page, 'Back to the map').tap()
    await expect(chevron(page, 'Back to the star chart')).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Where to first? Tap a town')).toBeHidden()
    await page.goBack()
    await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 60_000 })
    await still(page)
    await chevron(page, 'Back to the start menu').tap()
    await expect(button(page, 'Resume')).toBeEnabled({ timeout: 30_000 })
    // GF-11: places passed on the way out don't move the saved game.
    await expect(button(page, 'Resume')).toContainText(TOWN)
    noErrors(page)
    // GF-21: the last step leaves the game.
    await page.waitForTimeout(300)
    await page.goBack()
    expect(page.url()).not.toContain(APP.basePath)
  },
)

eachFold(
  'GF-05, GF-10: Resume brings back a half-built round after the game was closed @light',
  async ({ page, context }) => {
    await withSave(page, BAKERY)
    await page.goto('./')
    await expect(button(page, 'Resume')).toContainText(`${TOWN}, Bakery`)
    await button(page, 'Resume').tap()
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
    await press(button(page, 'Card: one eighth of a cup'))
    await press(button(page, 'Empty space').first())
    await expect.poll(() => board(page)).toEqual(['1/8', null])
    await page.close() // the phone puts it away

    const again = await context.newPage()
    await again.goto('./')
    await expect(button(again, 'Resume')).toContainText(`${TOWN}, Bakery`)
    await button(again, 'Resume').tap()
    await expect(button(again, /^one eighth of a cup$/)).toBeVisible({ timeout: 60_000 })
    expect(await board(again)).toEqual(['1/8', null])
  },
)

test('BK §16: a round by touch: a card tapped into place, a card dragged, Submit, and the next batch @bakery', async ({
  page,
  context,
}) => {
  test.setTimeout(180_000)
  await page.goto('./dev/#/worlds/4/towns/hearthbake/stalls/bakery/play')
  const card = button(page, 'Card: one eighth of a cup')
  await expect(card).toBeVisible({ timeout: 30_000 })
  await expect(button(page, 'Submit')).toBeDisabled()
  await page.waitForTimeout(500)
  const cdp = await context.newCDPSession(page)
  // Tapped: the card, then the space.
  const [x, y] = await middle(card)
  await page.touchscreen.tap(x, y)
  const spaces = button(page, 'Empty space')
  await expect(spaces).toHaveCount(2)
  const [first, second] = [await middle(spaces.first()), await middle(spaces.last())]
  await page.touchscreen.tap(...first)
  await expect.poll(() => board(page)).toEqual(['1/8', null])
  // Dragged.
  await page.waitForTimeout(500)
  await touch(cdp, 'Start', x, y)
  for (let i = 1; i <= 8; i++) {
    await touch(cdp, 'Move', x + ((second[0] - x) * i) / 8, y + ((second[1] - y) * i) / 8)
    await page.waitForTimeout(30)
  }
  await touch(cdp, 'End')
  await expect.poll(() => board(page)).toEqual(['1/8', '1/8'])
  await expect(button(page, 'Submit')).toBeEnabled()
  await page.waitForTimeout(500)
  await page.touchscreen.tap(...(await middle(button(page, 'Submit'))))
  await expect.poll(() => board(page)).toBeUndefined() // submitted, and saved as finished
  const next = button(page, 'Next batch')
  await expect(next).toBeVisible({ timeout: 60_000 })
  await page.touchscreen.tap(...(await middle(next)))
  await expect(button(page, 'Submit')).toBeDisabled({ timeout: 30_000 })
  noErrors(page)
})

test('EQ-03, EQ-08, BK-36: a plus dragged in opens the equation, and Next batch comes with the result @bakery', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/hearthbake/stalls/bakery')
  await page.getByTestId('builder-level-2').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  const plus = button(page, 'Card: plus')
  await expect(plus).toBeVisible()
  await expect(button(page, /^The recipe needs/)).toBeVisible()
  await page.waitForTimeout(500)
  const card = button(page, /^Card: (?!plus)/).first()
  const empty = (): Promise<boolean[] | undefined> =>
    board(page).then((b) => b?.map((m) => m === null))
  await press(card)
  const written = await middle(button(page, 'Empty space'))
  await press(button(page, 'Empty space'))
  await expect.poll(empty).toEqual([false])
  // Held over the right side of what is written, a plus goes in there with a new space after it.
  const cdp = await context.newCDPSession(page)
  const [x, y] = await middle(plus)
  await touch(cdp, 'Start', x, y)
  for (let i = 1; i <= 8; i++) {
    await touch(cdp, 'Move', x + ((written[0] + 18 - x) * i) / 8, y + ((written[1] - y) * i) / 8)
    await page.waitForTimeout(40)
  }
  await touch(cdp, 'End')
  await expect.poll(empty).toEqual([false, true])
  // A lesson opened with a card lifted, and closed, leaves the round as it was (TS-34).
  await press(card)
  await press(button(page, 'Learn how'))
  await press(button(page, 'Close the lesson'))
  await expect.poll(empty).toEqual([false, true])
  if ((await button(page, 'Empty space').count()) === 0) await press(card)
  await press(button(page, 'Empty space'))
  await press(button(page, 'Submit'))
  // Next batch can cut short what is still to come.
  await press(button(page, 'Next batch'))
  await expect(button(page, 'Submit')).toBeDisabled()
  await expect.poll(async () => (await empty())?.every((m) => m)).toBe(true)
  noErrors(page)
})

/** The numbers written on Warehouse Floor's docket in the saved game. */
async function written(page: Page): Promise<number[] | undefined> {
  const text = (await saved(page))?.stalls['warehouse-floor']
  if (text === undefined) return undefined
  const { unfinished } = JSON.parse(text) as { unfinished: { numbers: number[] } | null }
  return unfinished?.numbers
}

test('WF-51: the first round at Warehouse Floor by taps: the wheels, Submit, and the next floor @warehouse-floor', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/warehouse-floor/play')
  await expect(button(page, 'Part 3 × 4: blank')).toBeVisible({ timeout: 30_000 })
  await expect(button(page, 'Submit')).toBeDisabled()
  await page.waitForTimeout(500)
  // Above a wheel's middle is one more.
  const upper = async (name: RegExp): Promise<[number, number]> => {
    const box = await button(page, name).boundingBox()
    if (!box) throw new Error('not on the screen')
    return [box.x + box.width / 2, box.y + box.height / 4]
  }
  await page.touchscreen.tap(...(await upper(/^tens, strips/)))
  await expect.poll(() => written(page)).toEqual([40, 10])
  await page.touchscreen.tap(...(await upper(/^ones, single tiles/)))
  await expect.poll(() => written(page)).toEqual([40, 11])
  await page.touchscreen.tap(...(await upper(/^ones, single tiles/)))
  await expect.poll(() => written(page)).toEqual([40, 12])
  await expect(button(page, 'Submit')).toBeEnabled()
  await page.touchscreen.tap(...(await middle(button(page, 'Submit'))))
  await expect.poll(() => written(page)).toBeUndefined() // submitted, and saved as finished
  const next = button(page, 'Next floor')
  await expect(next).toBeVisible({ timeout: 60_000 })
  await expect(button(page, 'Lay it again')).toBeVisible()
  await page.waitForTimeout(500) // WF-11: a tap in the result's first moment was meant for Submit
  await page.touchscreen.tap(...(await middle(next)))
  await expect.poll(() => written(page)).toEqual([0, 0])
  noErrors(page)
})

test('WF-05, CW-03: a level 2 round at Warehouse Floor by keyboard alone @once @warehouse-floor', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/warehouse-floor')
  await page.getByTestId('builder-level-2').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  await expect(button(page, 'Part 24 × 6: blank')).toBeVisible({ timeout: 30_000 })
  await press(button(page, 'Add a chalk line: 24 across'))
  const line = button(page, /^Chalk line at/)
  await expect(line).toBeFocused()
  await expect(line).toHaveAccessibleName('Chalk line at 20 across, between 20 and 4')
  await page.keyboard.press('ArrowRight')
  await expect(line).toHaveAccessibleName('Chalk line at 21 across, between 21 and 3')
  await page.keyboard.press('ArrowLeft')
  await expect(line).toHaveAccessibleName('Chalk line at 20 across, between 20 and 4')
  await button(page, /^hundreds, slabs/).press('1')
  await button(page, /^tens, strips/).press('2')
  await expect.poll(() => written(page)).toEqual([120, 0])
  await press(button(page, 'Part 4 × 6: blank'))
  await button(page, /^tens, strips/).press('ArrowUp')
  await button(page, /^tens, strips/).press('ArrowUp')
  await button(page, /^ones, single tiles/).press('4')
  await expect.poll(() => written(page)).toEqual([120, 24])
  // The lesson opens over it and leaves it as it was (TS-34).
  await press(button(page, 'Learn how'))
  await press(button(page, 'Close the lesson'))
  await expect.poll(() => written(page)).toEqual([120, 24])
  await press(button(page, 'Submit'))
  await expect(button(page, 'Next floor')).toBeFocused({ timeout: 60_000 })
  await page.waitForTimeout(500) // WF-11: so is a key
  await press(button(page, 'Next floor'))
  await expect.poll(() => written(page)).toEqual([0])
  noErrors(page)
})

test('WF-12: a level 4 round at Warehouse Floor: the parts by keyboard, then the total by touch @warehouse-floor', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/warehouse-floor')
  await page.getByTestId('builder-level-4').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  await expect(button(page, 'Part 36 × 25: blank')).toBeVisible({ timeout: 30_000 })
  await press(button(page, 'Add a chalk line: 36 across'))
  await press(button(page, 'Add a chalk line: 25 down'))
  const dial = async (hundreds: string, tens: string): Promise<void> => {
    await button(page, /^hundreds, slabs/).press(hundreds)
    await button(page, /^tens, strips/).press(tens)
  }
  for (const [part, hundreds, tens] of [
    ['30 × 20', '6', '0'],
    ['6 × 20', '1', '2'],
    ['30 × 5', '1', '5'],
    ['6 × 5', '0', '3'],
  ] as const) {
    await press(button(page, `Part ${part}: blank`))
    await dial(hundreds, tens)
  }
  await expect.poll(() => written(page)).toEqual([600, 120, 150, 30])
  // Every part has its number, and Submit still waits for the total.
  await expect(button(page, 'Submit')).toBeDisabled()
  await page.touchscreen.tap(...(await middle(button(page, 'The total: blank'))))
  await expect(button(page, 'The total: blank')).toHaveAttribute('aria-pressed', 'true')
  await dial('9', '0')
  await expect(button(page, 'The total: 900 tiles')).toBeVisible()
  await expect.poll(() => written(page)).toEqual([600, 120, 150, 30])
  await page.touchscreen.tap(...(await middle(button(page, 'Submit'))))
  await expect(button(page, 'Next floor')).toBeVisible({ timeout: 60_000 })
  await page.waitForTimeout(500) // WF-11
  await page.touchscreen.tap(...(await middle(button(page, 'Next floor'))))
  await expect(button(page, 'The total: blank')).toBeVisible()
  noErrors(page)
})

/** The good lifts, the wheels and the pulls that ran short at Loading Dock in the saved game. */
async function lifted(
  page: Page,
): Promise<{ lifts: number[]; set: number; over: number } | undefined> {
  const text = (await saved(page))?.stalls['loading-dock']
  if (text === undefined) return undefined
  const { unfinished: kept } = JSON.parse(text) as {
    unfinished: { lifts: number[]; set: number; over: number } | null
  }
  return kept ? { lifts: kept.lifts, set: kept.set, over: kept.over } : undefined
}

test('LD-51: the first round at Loading Dock by touch: the lever, the wheel that is open, the lever, and the next load @loading-dock', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/loading-dock/play')
  await expect(button(page, 'Lift 10 each')).toBeEnabled({ timeout: 30_000 })
  await page.touchscreen.tap(...(await middle(button(page, 'Lift 10 each'))))
  await expect.poll(() => lifted(page)).toEqual({ lifts: [10], set: 0, over: 0 })
  // LD-05: the crates are down, and 12 is a problem for the ones alone.
  await expect(button(page, 'tens, rows: shut')).toBeDisabled({ timeout: 30_000 })
  const ones = button(page, /^ones, single crates/)
  await expect(ones).toBeEnabled({ timeout: 30_000 })
  await expect(button(page, 'Lift')).toBeDisabled()
  // Above a wheel's middle is one more.
  const box = await ones.boundingBox()
  if (!box) throw new Error('not on the screen')
  for (let n = 1; n <= 3; n++) {
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 4)
    await expect.poll(() => lifted(page)).toEqual({ lifts: [10], set: n, over: 0 })
  }
  // This time the lever is pulled down, not tapped.
  await expect(button(page, 'Lift 3 each')).toBeEnabled({ timeout: 30_000 })
  const lever = await button(page, 'Lift 3 each').boundingBox()
  if (!lever) throw new Error('not on the screen')
  const [x, y] = [lever.x + lever.width / 2, lever.y + lever.height * 0.2]
  const cdp = await context.newCDPSession(page)
  await touch(cdp, 'Start', x, y)
  for (let i = 1; i <= 8; i++) await touch(cdp, 'Move', x, y + (i * lever.height * 0.55) / 8)
  await touch(cdp, 'End')
  // LD-07: nothing is left to share, so it ends by itself, and is saved as finished.
  const next = button(page, 'Next load')
  await expect(next).toBeVisible({ timeout: 30_000 })
  await expect(button(page, 'Load it again')).toBeVisible()
  await expect.poll(() => lifted(page)).toBeUndefined()
  // WF-11: a tap in the end's first moment was meant for the lever, and does nothing. So it is tapped until it counts.
  await expect(async () => {
    if (await next.isVisible()) await page.touchscreen.tap(...(await middle(next)))
    await expect(next).toHaveCount(0, { timeout: 1000 })
  }).toPass({ timeout: 30_000 })
  await expect.poll(() => lifted(page)).toEqual({ lifts: [], set: 0, over: 0 })
  noErrors(page)
})

test('LD-03, LD-05, LD-07: a level 3 round at Loading Dock by keyboard alone, with a lift too many @once @loading-dock', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/loading-dock')
  await page.getByTestId('builder-level-3').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  const tens = button(page, /^tens, rows/)
  await expect(tens).toBeEnabled({ timeout: 30_000 })
  await expect(button(page, 'hundreds, stacks: shut')).toBeDisabled()
  await tens.press('4')
  await expect(button(page, 'Lift 40 each')).toBeEnabled()
  await tens.press('Space')
  // Too many: nothing is lifted, the wheels stay, and the lever waits for another number.
  await expect.poll(() => lifted(page)).toEqual({ lifts: [], set: 40, over: 1 })
  await expect(tens).not.toHaveAttribute('aria-disabled', 'true', { timeout: 30_000 })
  await expect(button(page, 'Lift 40 each')).toBeDisabled()
  await expect(tens).toBeFocused()
  await tens.press('ArrowDown')
  await expect.poll(() => lifted(page)).toEqual({ lifts: [], set: 30, over: 1 })
  // The lesson opens over it and leaves it as it was (TS-34), and the focus goes in with it and comes back.
  await press(button(page, 'Learn how'))
  await expect(button(page, 'Next')).toBeFocused()
  await press(button(page, 'Close the lesson'))
  await expect(button(page, 'Learn how')).toBeFocused()
  await expect.poll(() => lifted(page)).toEqual({ lifts: [], set: 30, over: 1 })
  await press(button(page, 'Lift 30 each'))
  await expect.poll(() => lifted(page)).toEqual({ lifts: [30], set: 0, over: 1 })
  // 17 are left: only the ones are open, and the focus goes there.
  await expect(button(page, 'tens, rows: shut')).toBeDisabled({ timeout: 30_000 })
  const ones = button(page, /^ones, single crates/)
  await expect(ones).toBeFocused()
  await ones.press('4')
  await expect.poll(() => lifted(page)).toEqual({ lifts: [30], set: 4, over: 1 })
  await ones.press('Space')
  const next = button(page, 'Next load')
  await expect(next).toBeFocused({ timeout: 30_000 })
  await expect.poll(() => lifted(page)).toBeUndefined()
  await expect(async () => {
    if (await next.isVisible()) await next.press('Enter')
    await expect(next).toHaveCount(0, { timeout: 1000 })
  }).toPass({ timeout: 30_000 })
  await expect.poll(() => lifted(page)).toEqual({ lifts: [], set: 0, over: 0 })
  await expect(button(page, /^(hundreds, stacks|tens, rows): 0/).first()).toBeFocused()
  noErrors(page)
})

test('LD-15, LD-20: a level 4 round at Loading Dock by touch: the lifts, the plates, Send, and one sign for the leftovers @loading-dock', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/loading-dock')
  await page.getByTestId('builder-level-4').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  /** One more on a wheel: above its middle. */
  const more = async (name: RegExp): Promise<void> => {
    const box = await button(page, name).boundingBox()
    if (!box) throw new Error('not on the screen')
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 4)
  }
  // 415 for 4 trucks: 100 each, and then 3.
  await expect(button(page, /^hundreds, stacks/)).toBeEnabled({ timeout: 30_000 })
  await more(/^hundreds, stacks/)
  await expect(button(page, 'Lift 100 each')).toBeEnabled()
  await page.touchscreen.tap(...(await middle(button(page, 'Lift 100 each'))))
  await expect.poll(() => lifted(page)).toEqual({ lifts: [100], set: 0, over: 0 })
  await expect(button(page, 'hundreds, stacks: shut')).toBeDisabled({ timeout: 30_000 })
  for (let n = 1; n <= 3; n++) {
    await more(/^ones, single crates/)
    await expect.poll(() => lifted(page)).toEqual({ lifts: [100], set: n, over: 0 })
  }
  await page.touchscreen.tap(...(await middle(button(page, 'Lift 3 each'))))
  // No more can go round. It doesn't end yet: every wheel is open, and Send waits for what each truck got.
  await expect(button(page, 'Send')).toBeDisabled({ timeout: 30_000 })
  await expect(button(page, 'Next load')).toHaveCount(0)
  for (let n = 1; n <= 3; n++) {
    await more(/^ones, single crates/)
    await expect.poll(() => lifted(page)).toEqual({ lifts: [100, 3], set: n, over: 0 })
  }
  // 3 isn't it: nothing leaves, and Send waits for another number.
  await page.touchscreen.tap(...(await middle(button(page, 'Send the trucks with 3 each'))))
  await expect(button(page, 'Send the trucks with 3 each')).toBeDisabled()
  expect(await lifted(page)).toEqual({ lifts: [100, 3], set: 3, over: 0 })
  await more(/^hundreds, stacks/)
  const send = button(page, 'Send the trucks with 103 each')
  await expect(send).toBeEnabled()
  await page.touchscreen.tap(...(await middle(send)))
  const next = button(page, 'Next load')
  await expect(next).toBeVisible({ timeout: 30_000 })
  await expect.poll(() => lifted(page)).toBeUndefined()
  // The trucks are gone, and there are three signs for the 3 that are left. Whichever cargo it is, the one chosen goes.
  const trip = button(page, 'One more trip')
  await expect(trip).toBeVisible({ timeout: 30_000 })
  await expect(button(page, 'Next boat')).toBeVisible()
  await expect(button(page, 'Open and share')).toBeVisible()
  await page.waitForTimeout(700) // they come up
  await page.touchscreen.tap(...(await middle(trip)))
  await expect(trip).toHaveCount(0, { timeout: 30_000 })
  await expect(next).toBeEnabled()
  await expect(async () => {
    if (await next.isVisible()) await page.touchscreen.tap(...(await middle(next)))
    await expect(next).toHaveCount(0, { timeout: 1000 })
  }).toPass({ timeout: 30_000 })
  await expect.poll(() => lifted(page)).toEqual({ lifts: [], set: 0, over: 0 })
  noErrors(page)
})

/** TS-48: all twelve worlds' names on the star chart are on the screen, and none covers another. */
/** A world on the star chart: by its name, or as one that is still lost in the fog (TS-67). */
const globe = (page: Page, n: number): Locator =>
  button(page, new RegExp(`^(World ${String(n)}, |A world lost in the fog, grade ${String(n)}$)`))
async function everyName(page: Page, open: readonly number[]): Promise<void> {
  const tags = page.locator('.chart .tag:not(.off)')
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  // An upright window shows a part of the galaxy at a time, and the rest is to either side.
  const all = width > height * 0.8
  const names = Array.from({ length: 12 }, (_, i) =>
    open.includes(i + 1) ? world(i + 1).name : '',
  )
  if (all) await expect(tags).toHaveText(names)
  else await expect(tags.filter({ hasText: world(4).name })).toBeInViewport({ ratio: 1 })
  const boxes = await tags.evaluateAll((shown) =>
    shown.map((tag) => {
      const { left: l, top: t, right: r, bottom: b } = tag.getBoundingClientRect()
      return { l, t, r, b, name: tag.textContent }
    }),
  )
  for (const { l, t, r, b, name } of boxes) {
    if (!name) {
      // Its middle is on the screen, and a finger that misses it by a little still finds it.
      if (all) expect(Math.min(l + r, t + b) / 2).toBeGreaterThan(0)
      expect(Math.min(r - l, b - t)).toBeGreaterThanOrEqual(67)
      continue
    }
    expect(all ? Math.min(l, t) : t, name).toBeGreaterThanOrEqual(0)
    if (all) expect(r, name).toBeLessThanOrEqual(width)
    expect(b, name).toBeLessThanOrEqual(height)
    for (const o of boxes)
      if (o.name && o.name !== name)
        expect(l < o.r && o.l < r && t < o.b && o.t < b, `${name} is clear`).toBe(false)
  }
}

test('TS-48: two fingers bring the star chart closer, one moves it, from a name too, and only a tap picks a world @travel', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000)
  await page.goto('./')
  await button(page, 'Explore').tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
  const cdp = await context.newCDPSession(page)
  const fingers = async (type: 'touchStart' | 'touchMove' | 'touchEnd', at: [number, number][]) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at.map(([x, y], id) => ({ x, y, id })),
    })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)))
  }
  const name = (n: number) => middle(globe(page, n))
  // two that are in view as it opens, in every window
  const apart = async () => {
    const [a, b] = [await name(3), await name(4)]
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  const before = await apart()
  // both start on a name
  const [a, b] = [await name(3), await name(4)]
  await fingers('touchStart', [a])
  await fingers('touchStart', [a, b])
  for (let i = 1; i <= 5; i++) {
    const k = 0.12 * i
    await fingers('touchMove', [
      [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k],
      [b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k],
    ])
  }
  await fingers('touchEnd', [])
  await expect.poll(apart).toBeGreaterThan(before * 1.4)
  await expect(page.locator('#card')).toBeHidden()
  // closer now, so one finger moves it, and the world it started on isn't picked
  const at = await name(3)
  await fingers('touchStart', [at])
  for (let i = 1; i <= 5; i++) await fingers('touchMove', [[at[0] + 12 * i, at[1] + 12 * i]])
  const moved = await name(3)
  expect(moved[0] - at[0] + moved[1] - at[1]).toBeGreaterThan(30)
  await fingers('touchEnd', [])
  await expect(page.locator('#card')).toBeHidden()
  await page.waitForTimeout(1500)
  // a world off the screen comes into view by keyboard, and its name stays with it (GF-31)
  for (const n of [11, 8]) {
    await globe(page, n).focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(globe(page, n)).toBeInViewport({ ratio: 0.5 })
  }
  await page.waitForTimeout(1500)
  expect(await page.locator('.chart').evaluate((t) => [t.scrollLeft, t.scrollTop])).toEqual([0, 0])
  await page.touchscreen.tap(...(await name(8)))
  await expect(page.locator('#card')).toContainText('Lost in the fog')
  noErrors(page)
})

test('TS-48, GF-30: held upright, a finger slides along the galaxy to both ends, and turning the phone and back keeps the place @once @travel', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.setViewportSize(FOLDS['folded, upright'])
  await page.goto('./')
  await button(page, 'Explore').tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
  const inView = async (...all: number[]) => {
    // All of it, but for the browser's own rounding: a name that is wholly in view can come out as 0.99999994.
    // What a finger can touch of a world with no name is bigger than the world, and may reach over the edge.
    for (const n of all)
      await expect(globe(page, n)).toBeInViewport({ ratio: [4, 9].includes(n) ? 0.999 : 0.5 })
  }
  const turned = async () => {
    await page.setViewportSize(FOLDS['folded, sideways'])
    await inView(...Array.from({ length: 12 }, (_, i) => i + 1))
    await page.setViewportSize(FOLDS['folded, upright'])
  }
  const slide = async (by: number) => {
    await page.mouse.move(200 - by / 2, 760)
    await page.mouse.down()
    await page.mouse.move(200 + by / 2, 760, { steps: 8 })
    await page.mouse.up()
  }
  // it opens on the world AST-3R is at, and is there again after a turn
  await inView(4)
  await turned()
  await inView(4)
  // each end, with the worlds farthest out that way
  const ends = [
    { by: 340, worlds: [6, 7] },
    { by: -340, worlds: [10, 11] },
  ]
  for (const { by, worlds } of ends) {
    await slide(by)
    await slide(by)
    await inView(...worlds)
    await turned()
    await inView(...worlds)
  }
  await expect(page.locator('#card')).toBeHidden()
  noErrors(page)
})

eachFold(
  'GF-06: Explore opens on the star chart and never touches the saved game @travel',
  async ({ page }) => {
    await withSave(page, BAKERY)
    await page.goto('./')
    await expect(button(page, 'Explore')).toBeVisible()
    await expect(button(page, 'Resume')).toBeEnabled()
    const before = await page.evaluate((key) => localStorage.getItem(key), SAVE)
    await button(page, 'Explore').tap()
    await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
    await everyName(page, [4, 9])
    // GF-07: a world that isn't built yet says so, and has no way in.
    await press(globe(page, 3))
    await expect(page.locator('#card').getByText('Not built yet')).toBeVisible()
    await expect(page.locator('#card')).toContainText('Lost in the fog')
    await expect(page.locator('#card')).not.toContainText(world(3).name) // TS-67
    await expect(page.locator('#card').getByRole('button')).toHaveCount(0)
    await page.goBack() // closes the card, and goes nowhere
    await expect(page.locator('#card')).toBeHidden()
    await press(button(page, `World 4, ${world(4).name}, grade 4`))
    for (const words of ['Grade 4', world(4).name, world(4).about, `${TOWN}8 shops`])
      await expect(page.locator('#card')).toContainText(words) // TS-48
    await roomForAFinger(page, 'the star chart')
    await button(page, 'Land here').tap()
    await hurryUntil(page, chevron(page, 'Back to the star chart'))
    await press(button(page, new RegExp(`^${TOWN}`)))
    await roomForAFinger(page, 'the world map')
    await button(page, 'Ride there').tap()
    await hurryUntil(page, chevron(page, 'Back to the map'))
    await roomForAFinger(page, 'the town')
    await expect(page.locator(`canvas[aria-label^="${TOWN}, "]`)).toHaveCount(1)
    await press(button(page, 'Bakery'))
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
    await press(button(page, 'Card: one eighth of a cup'))
    await press(button(page, 'Empty space').first())
    await expect(button(page, /^one eighth of a cup$/)).toBeVisible()
    await page.waitForTimeout(2500) // past the next save, if there were one
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE)).toBe(before)
    noErrors(page)
  },
)

eachFold(
  'TS-24, GF-05, GF-21: the ride to the second town, into Warehouse Floor and back out, and Resume there @travel @port-ledger',
  async ({ page }) => {
    // GF-09: this is a game as it was saved when there was one town.
    await withSave(page, { place: 'town', stall: null })
    await page.goto('./')
    await expect(button(page, 'Resume')).toContainText(TOWN)
    await button(page, 'Resume').tap()
    const toMap = chevron(page, 'Back to the map')
    const toChart = chevron(page, 'Back to the star chart')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    // TS-55: back at the landing stage, aboard the steamer, and the map is there.
    await press(page.locator('#doors').getByRole('button', { name: 'Steamer, to the map' }))
    await expect(toChart).toBeVisible({ timeout: 60_000 })

    const card = page.locator('#card')
    await press(button(page, new RegExp(`^${PORT_TOWN}$`)))
    await expect(card).toContainText(PORT_TOWN)
    await expect(card.getByText('Not built yet')).toBeHidden()
    await roomForAFinger(page, 'the world map')
    await button(page, 'Ride there').tap()
    await hurryUntil(page, toMap)
    await expect(page.locator(`canvas[aria-label^="${PORT_TOWN}"]`)).toHaveCount(1)
    await roomForAFinger(page, 'the second town')
    await expect
      .poll(() => saved(page))
      .toMatchObject({ where: { place: 'town', town: 'port-ledger', stall: null } })

    await still(page)
    await press(page.locator('#doors').getByRole('button', { name: 'Warehouse Floor' }))
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
    await expect(button(page, 'Part 3 × 4: blank')).toBeVisible({ timeout: 30_000 })
    await expect
      .poll(() => saved(page))
      .toMatchObject({ where: { place: 'town', town: 'port-ledger', stall: 'warehouse-floor' } })
    await page.goBack()
    await expect(toMap).toBeVisible({ timeout: 60_000 })

    // The port's other stall opens too, out in the open.
    await still(page)
    await press(page.locator('#doors').getByRole('button', { name: 'Loading Dock' }))
    await expect(button(page, 'Lift 10 each')).toBeVisible({ timeout: 60_000 })
    await page.goBack()
    await expect(toMap).toBeVisible({ timeout: 60_000 })

    // On the map AST-3R is at this town now, so there is only its door.
    await still(page)
    await toMap.tap()
    await expect(toChart).toBeVisible({ timeout: 60_000 })
    await press(button(page, new RegExp(`^${PORT_TOWN}$`)))
    await expect(button(page, 'Go in')).toBeVisible()
    await page.goBack() // closes the card
    await expect(card).toBeHidden()
    await still(page)
    await toChart.tap()
    await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 60_000 })
    await still(page)
    await chevron(page, 'Back to the start menu').tap()

    await expect(button(page, 'Resume')).toBeEnabled({ timeout: 30_000 })
    await expect(button(page, 'Resume')).toContainText(PORT_TOWN)
    await button(page, 'Resume').tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    await expect(page.locator(`canvas[aria-label^="${PORT_TOWN}"]`)).toHaveCount(1)
    noErrors(page)
  },
)

eachFold(
  'TS-21, TS-24, TS-55, GF-05: from the star chart to World 9, by cable car to its town, into the Culture Room and out again @travel @growth',
  async ({ page }) => {
    await withSave(page, { place: 'valley', spot: 'spaceport' })
    await page.goto('./')
    await button(page, 'Resume').tap()
    const toMap = chevron(page, 'Back to the map')
    const toChart = chevron(page, 'Back to the star chart')
    await expect(toChart).toBeVisible({ timeout: 60_000 })
    await still(page)
    await toChart.tap()
    await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 60_000 })

    const card = page.locator('#card')
    await press(button(page, `World 9, ${world(9).name}, grade 9`))
    await expect(card).toContainText(world(9).about)
    await button(page, 'Land here').tap()
    await hurryUntil(page, toChart)
    await expect
      .poll(() => saved(page))
      .toMatchObject({ where: { place: 'valley', spot: 'spaceport', world: 9 } })
    await roomForAFinger(page, 'the second world’s map')
    // GF-07: its other towns are there to see.
    await press(button(page, new RegExp(`^${town('data', 9)}`)))
    await expect(card.getByText('Not built yet')).toBeVisible()
    await page.goBack()
    await press(button(page, new RegExp(`^${HOLLOW}$`)))
    await button(page, 'Ride there').tap()
    await hurryUntil(page, toMap)
    await expect(page.locator(`canvas[aria-label^="${HOLLOW}"]`)).toHaveCount(1)
    await roomForAFinger(page, 'its town')

    await still(page)
    await press(page.locator('#doors').getByRole('button', { name: 'Culture Room' }))
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 90_000 })
    await expect(page.getByRole('slider', { name: 'The flask' })).toHaveCount(1, {
      timeout: 30_000,
    })
    await expect
      .poll(() => saved(page))
      .toMatchObject({ where: { place: 'town', town: 'growth', stall: 'culture-room' } })
    await page.goBack()
    await expect(toMap).toBeVisible({ timeout: 60_000 })

    // Aboard the cable car, which waits at the town's stop on this world's map.
    await still(page)
    await press(page.locator('#doors').getByRole('button', { name: 'Cable car, to the map' }))
    await expect(toChart).toBeVisible({ timeout: 60_000 })
    await press(button(page, new RegExp(`^${HOLLOW}$`)))
    await expect(button(page, 'Go in')).toBeVisible()
    await page.goBack()
    await still(page)
    await toChart.tap()
    await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 60_000 })
    await still(page)
    await chevron(page, 'Back to the start menu').tap()
    await expect(button(page, 'Resume')).toContainText(HOLLOW, { timeout: 30_000 })
    await button(page, 'Resume').tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    await expect(page.locator(`canvas[aria-label^="${HOLLOW}"]`)).toHaveCount(1)
    noErrors(page)
  },
)

test('CR-02, CR-33, CR-61: the first round at the Culture Room by touch: the flask slid to its hour, a look at the real world, Submit, and the next @culture-room', async ({
  page,
  context,
}) => {
  test.setTimeout(150_000)
  await page.goto('./dev/#/worlds/9/towns/growth/stalls/culture-room/play')
  const flask = page.getByRole('slider', { name: 'The flask' })
  await expect(flask).toHaveCount(1, { timeout: 30_000 })
  await page.waitForTimeout(500)
  await expect(flask).toHaveAttribute('aria-valuetext', /^4:00/)
  const cdp = await context.newCDPSession(page)
  // It stands on the first notch, at the left end of what can be taken hold of.
  const [, y] = await middle(flask)
  const x = ((await flask.boundingBox())?.x ?? 0) + 24
  await touch(cdp, 'Start', x, y)
  let to = x
  await expect(async () => {
    to += 6
    await touch(cdp, 'Move', to, y)
    await expect(flask).toHaveAttribute('aria-valuetext', /^6:00/, { timeout: 120 })
  }).toPass({ timeout: 40_000, intervals: [0] })
  await touch(cdp, 'End')
  await expect(flask).toHaveAttribute('aria-valuetext', /^6:00/)
  // The page about the real world opens over it, and leaves the round as it was.
  await button(page, 'For real?').tap()
  await expect(button(page, /^Close$/)).toBeFocused()
  await press(button(page, /^Close$/))
  await expect(button(page, /^Close$/)).toBeHidden()
  await expect(flask).toHaveAttribute('aria-valuetext', /^6:00/)
  await press(button(page, 'Submit'))
  const next = button(page, /^Next/)
  await expect(next).toBeVisible({ timeout: 60_000 })
  await press(next)
  await expect(button(page, 'Submit')).toBeEnabled({ timeout: 30_000 })
  noErrors(page)
})

/** Halflife Hollow's other seven: a right first round of each, by its things' own names (specs/stalls/w09-*.md). */
const HOLLOW_SHOPS: Readonly<Record<string, (page: Page) => Promise<void>>> = {
  // GL-05: its plan opens at hour 4, and a cup that may lose 100° an hour is cool at hour 8.
  'glass-studio': async (page) => {
    await button(page, /^Cool enough to hold: hour 4,/).focus()
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight')
    await expect(button(page, /^Cool enough to hold: hour 8,/)).toBeVisible()
  },
  'fine-print': (page) => press(button(page, /^screen,/)),
  'savings-office': async (page) => {
    await page.getByRole('slider', { name: 'The rate each time' }).focus()
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
  },
  'timber-lab': async (page) => {
    for (const [start, place] of [
      [320, '1st'],
      [10, '2nd'],
      [200, '3rd'],
      [120, '4th'],
    ] as const) {
      await press(button(page, new RegExp(`^${String(start)} spots of mold today`)))
      await press(button(page, new RegExp(`^${place} place`)))
    }
  },
  'rumor-mill': async (page) => {
    for (const name of ['Bake sale', 'Movie night']) await press(button(page, new RegExp(name)))
    for (const name of ['Big game', 'Town fair'])
      for (let i = 0; i < 2; i++) await press(button(page, new RegExp(name)))
  },
  'seed-bank': async (page) => {
    await page.getByRole('slider', { name: 'Planted at the start' }).focus()
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    await press(button(page, /^Each plant turns into 2/))
  },
  luthier: async (page) => {
    await press(button(page, /^Piece, 2 minus root 2/))
    await press(button(page, /^Piece, 3 centimeters/))
  },
}
/** What the big button says and what the keeper says, where that isn't Submit and Yes. (SH-36, GL-10). The glass is always ready to cool. */
const OWN: Readonly<Record<string, { readonly submit: string; readonly right: RegExp }>> = {
  'glass-studio': { submit: 'Cool it', right: /Whole, and ready at hour\s8\./ },
}
for (const [id, play] of Object.entries(HOLLOW_SHOPS))
  test(`HS-01, HS-05, HS-10: the first round at the ${id}, with a look at the real world @${id}`, async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await page.goto(`./dev/#/worlds/9/towns/growth/stalls/${id}/play`)
    const own = OWN[id]
    const submit = button(page, own?.submit ?? 'Submit')
    await expect(submit).toBeVisible({ timeout: 30_000 })
    await (own ? expect(submit).toBeEnabled() : expect(submit).toBeDisabled())
    await roomForAFinger(page, id)
    await press(button(page, 'For real?'))
    await expect(button(page, /^Close$/)).toBeFocused()
    await press(button(page, /^Close$/))
    await play(page)
    await expect(submit).toBeEnabled()
    await press(submit)
    await expect(button(page, /^Next/)).toBeVisible({ timeout: 60_000 })
    await expect(page.locator('#say').filter({ hasText: own?.right ?? /Yes\./ })).toHaveCount(1)
    await press(button(page, /^Next/))
    await expect(submit).toBeVisible({ timeout: 30_000 })
    noErrors(page)
  })

test('TS-59, HS-22, HS-22b: the notepad hovers over the shop, and keeps what is drawn and typed until the player leaves it @light @tools', async ({
  page,
  context,
}) => {
  test.setTimeout(240_000)
  await withSave(page, { place: 'town', town: 'growth', stall: 'luthier' })
  await page.goto('./')
  await button(page, 'Resume').tap()
  const out = chevron(page, 'Back to town')
  await expect(out).toBeVisible({ timeout: 60_000 })
  const pad = button(page, /^Notepad$/)
  const close = button(page, 'Close the notepad')
  const notes = page.getByRole('textbox', { name: 'Notes' })
  const lines = page.locator('#lines path')
  // All that the shop has drawn, but for the hand that shows a new player the first move.
  const shop = (): Promise<string> =>
    page.locator('#art').evaluate((art) =>
      [...(art.getRootNode() as ShadowRoot).querySelectorAll('svg')]
        .map((svg) => {
          const all = svg.cloneNode(true) as SVGSVGElement
          all.querySelector('#ghost')?.remove()
          return all.innerHTML
        })
        .join(''),
    )
  await page.waitForTimeout(1000)
  const [was, at] = [await shop(), await pad.boundingBox()]
  await expect(pad).toHaveAttribute('aria-expanded', 'false')
  await pad.tap()
  await expect(pad).toHaveAttribute('aria-expanded', 'true')
  await roomForAFinger(page, 'over the notepad')
  expect(await shop()).toBe(was)
  expect(await pad.boundingBox()).toEqual(at)
  // Its page has most of the window, and none of it is under the game's own two buttons.
  const paper = await page.locator('#paper').boundingBox()
  const { width, height } = page.viewportSize() ?? { width: 1, height: 1 }
  expect(paper?.width).toBeGreaterThan(width * 0.9)
  expect(paper?.height).toBeGreaterThan(height * 0.5)
  for (const name of ['#up', '#menu']) {
    const round = await page.locator(name).boundingBox()
    expect((round?.y ?? 0) + (round?.height ?? 0)).toBeLessThanOrEqual(paper?.y ?? 0)
  }

  // It opens with the pencil. A line lies where the finger went.
  const cdp = await context.newCDPSession(page)
  const [x, y] = await middle(page.locator('#lines'))
  await touch(cdp, 'Start', x - 40, y)
  for (const [dx, dy] of [
    [-20, 20],
    [0, 30],
    [20, 20],
    [40, 0],
  ] as const)
    await touch(cdp, 'Move', x + dx, y + dy)
  await touch(cdp, 'End')
  await expect(lines).toHaveCount(1)
  const box = await lines.boundingBox()
  expect(Math.abs((box?.x ?? 0) + (box?.width ?? 0) / 2 - x)).toBeLessThan(4)
  // No finger is back within a tenth of a second. Chrome takes a tap that is, after a quick stroke, as the end of a fling.
  await page.waitForTimeout(300)
  await button(page, /^Type$/).tap()
  await expect(notes).toBeFocused()
  await page.keyboard.type('3 + 2')
  await expect(notes).toHaveValue('3 + 2')
  // Another page, and back: it is still there. Previous stops at the first.
  const back = button(page, 'Previous page')
  await expect(back).toHaveAttribute('aria-disabled', 'true')
  await button(page, 'Next page').tap()
  await expect(page.locator('#number')).toHaveText('Page 2')
  await expect(notes).toHaveValue('')
  await expect(lines).toHaveCount(0)
  await back.tap()
  await expect(page.locator('#number')).toHaveText('Page 1')
  await expect(notes).toHaveValue('3 + 2')
  await expect(lines).toHaveCount(1)

  // Put away and got back, by its cross and by back, which goes nowhere else (GF-22).
  await close.tap()
  await expect(notes).toBeHidden()
  await pad.tap()
  await expect(notes).toHaveValue('3 + 2')
  await expect(lines).toHaveCount(1)
  await page.goBack()
  await expect(notes).toBeHidden()
  await expect(out).toBeVisible()
  // The calculator takes its place, and the game is closed and opened again.
  await button(page, /^Calculator$/).tap()
  for (const key of [/^7$/, /^times$/, /^6$/, /^equals$/]) await button(page, key).tap()
  await expect(page.locator('#display')).toContainText('= 42')
  // The menu over it is a step back of its own.
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await button(page, 'Menu').tap()
  await expect(menu).toBeVisible()
  await page.goBack()
  await expect(menu).toBeHidden()
  await expect(page.locator('#display')).toBeVisible()
  await page.goBack()
  await expect(page.locator('#display')).toBeHidden()
  await expect(out).toBeVisible()
  await expect.poll(async () => (await saved(page))?.tools?.stall).toBe('luthier')
  await page.waitForTimeout(500)
  // GF-02: the page comes back where the player was.
  await page.reload()
  await expect(out).toBeVisible({ timeout: 60_000 })
  await button(page, /^Calculator$/).tap()
  await expect(page.locator('#display')).toContainText('= 42')
  await pad.tap()
  await expect(notes).toHaveValue('3 + 2')
  await expect(lines).toHaveCount(1)
  await close.tap()

  // Out of the shop, and in again: one page with nothing on it.
  await still(page)
  await out.tap()
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await expect.poll(async () => (await saved(page))?.tools).toBeUndefined()
  await still(page)
  await press(page.locator('#doors').getByRole('button', { name: 'Luthier' }))
  await expect(out).toBeVisible({ timeout: 90_000 })
  await pad.tap()
  await expect(notes).toHaveValue('')
  await expect(lines).toHaveCount(0)
  await button(page, /^Calculator$/).tap()
  await expect(page.locator('#display')).not.toContainText('42')
  noErrors(page)
})

test('TS-59, TS-60: World 4’s stalls have the notepad and no calculator, and it is put away by back @once @tools', async ({
  page,
}) => {
  test.setTimeout(240_000)
  const stalls = [
    ['hearthbake', 'bakery'],
    ['hearthbake', 'price-tags'],
    ['port-ledger', 'warehouse-floor'],
    ['port-ledger', 'loading-dock'],
    ['cogsworth', 'feed-barn'],
  ] as const
  for (const [town, stall] of stalls) {
    await page.goto(`./dev/#/worlds/4/towns/${town}/stalls/${stall}/play`)
    const pad = button(page, /^Notepad$/)
    const notes = page.getByRole('textbox', { name: 'Notes' })
    await expect(pad).toBeVisible({ timeout: 60_000 })
    await expect(button(page, /^Calculator$/)).toHaveCount(0)
    await pad.tap()
    await expect(notes).toBeVisible()
    await roomForAFinger(page, `${stall} under the notepad`)
    await pad.tap()
    await expect(notes).toBeHidden()
    // Putting it away takes a step back in the browser too (GF-24), which comes a moment later: it is this stall's, not the next one's.
    await page.waitForFunction(() => !(history.state as { mgIn?: number } | null)?.mgIn)
    expect(page.url()).toContain(`/stalls/${stall}/play`)
  }
  noErrors(page)
})

test('GF-22, GF-24: back closes what is open before it goes anywhere @light @once', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, BAKERY)
  await page.goto('./')
  // Over the start menu: the menu, and the question New asks.
  await button(page, 'Menu').tap()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  const about = page.getByRole('region', { name: 'About' })
  await expect(about).toBeVisible()
  await page.goBack()
  await expect(menu).toBeHidden()
  await button(page, 'New').tap()
  const ask = page.getByRole('dialog', { name: 'Start a new game?' })
  await expect(ask).toContainText('Your saved game will be gone.')
  await expect(button(page, 'Keep my game')).toBeFocused()
  await page.goBack()
  await expect(ask).toBeHidden()
  expect(await saved(page)).toMatchObject({ where: BAKERY })

  await button(page, 'Resume').tap()
  const out = chevron(page, 'Back to town')
  await expect(out).toBeVisible({ timeout: 60_000 })
  await button(page, 'Menu').tap()
  await expect(menu).toBeVisible()
  await expect(about).toBeHidden() // GF-24: on the start menu only
  await page.goBack()
  await expect(menu).toBeHidden()
  await button(page, 'Menu').tap()
  await still(page)
  await out.tap()
  await expect(menu).toBeHidden()
  await expect(out).toBeVisible()
  // A lesson covers the bar, and back closes it (GF-22).
  await press(button(page, 'Learn how'))
  await expect(out).toBeHidden()
  await page.goBack()
  await expect(out).toBeVisible()
  await expect(button(page, 'Learn how')).toBeVisible()
  noErrors(page)
})

/** The round wipe has finished, and the place takes a touch. */
const still = (page: Page): Promise<void> => expect(page.locator('#iris:visible')).toHaveCount(0)
/** By touch, on the drawing itself: a town game's buttons are for a keyboard, and lie where the finger goes (TG-24). */
async function finger(page: Page, name: string | RegExp): Promise<void> {
  await still(page)
  await page.touchscreen.tap(...(await middle(button(page, name))))
}
/** The opening line that shows (TG-27). */
const line = (page: Page): Locator => page.locator('#opening:not(.gone)')
/** What the town games keep on the device (TG-31). */
const kept = (page: Page, game: string, town = 'hearthbake'): Promise<string | null> =>
  page.evaluate(
    ([id, where]) => {
      const all = JSON.parse(localStorage.getItem('mg-towns') ?? 'null') as {
        games: Record<string, Record<string, string>>
      } | null
      return all?.games[where as string]?.[id as string] ?? null
    },
    [game, town],
  )

eachFold(
  'TG-20 to TG-31: the town’s toys and puzzles open beside AST-3R, keep what was done, and lean back out @hearthbake',
  async ({ page }) => {
    await withSave(page, { place: 'town', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    await press(button(page, 'Ringing stones')) // once round the square; it needs no place of its own
    await expect(toMap).toBeVisible()

    await still(page)
    await press(button(page, 'Cake tower'))
    await expect(toTown).toBeVisible({ timeout: 60_000 })
    await roomForAFinger(page, 'the cake tower')
    await expect(line(page)).toHaveText(opening('cake-tower'))
    await finger(page, /^Left stand: smallest/)
    await expect(line(page)).toHaveCount(0)
    await finger(page, /^Right stand: empty/)
    await expect(button(page, 'Right stand: smallest, from the top down')).toBeVisible()
    await expect.poll(() => kept(page, 'cake-tower')).toContain('[2,0,0]')
    // GF-11: the saved game is beside the game, not in it.
    expect(await saved(page)).toMatchObject({ where: { place: 'town', stall: null } })
    await page.goBack()
    await expect(toMap).toBeVisible({ timeout: 60_000 })

    await still(page)
    await press(button(page, 'Pigeon pizza'))
    await expect(toTown).toBeVisible({ timeout: 60_000 })
    await roomForAFinger(page, 'the pigeons’ pizza')
    await expect(line(page)).toHaveText(opening('pigeon-pizza'))
    // it goes with the game, and is there again the next time
    await still(page)
    await toTown.tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    await expect(line(page).filter({ hasText: opening('pigeon-pizza') })).toHaveCount(0)
    await still(page)
    await press(button(page, 'Pigeon pizza'))
    await expect(line(page)).toHaveText(opening('pigeon-pizza'), { timeout: 60_000 })
    await finger(page, 'Ring the dinner bell')
    await expect(page.locator('#say')).toContainText(/pigeon/i)
    await still(page)
    await toTown.tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })

    await still(page)
    await press(button(page, 'Drawing machine'))
    await expect(toTown).toBeVisible({ timeout: 60_000 })
    await roomForAFinger(page, 'the drawing machine')
    await finger(page, 'Small cog, 6 teeth')
    await finger(page, /^Turn the crank$/)
    await expect.poll(() => kept(page, 'drawing-machine'), { timeout: 60_000 }).toMatch(/"points"/)
    await still(page)
    await toTown.tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    noErrors(page)
  },
)

eachFold(
  'TG-20 to TG-31: the frog, the bottles and the peas open, keep what was done, and lean back out @hearthbake',
  async ({ page }) => {
    await withSave(page, { place: 'town', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      ['Penny frog', 'penny-frog', 'Toss a penny to the frog', '01'],
      ['Bottle band', 'bottle-band', 'Fill bottle 8 by one mark', '87654322'],
      ['Pea drop', 'pea-drop', 'Drop a pea', '"line":null'],
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      await finger(page, play)
      await expect(line(page)).toHaveCount(0)
      await expect.poll(() => kept(page, id)).toContain(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

eachFold(
  'TG-20 to TG-31: the quilt, the pots, the seesaw and the picture open, keep what was done, and lean back out @hearthbake',
  async ({ page }) => {
    await withSave(page, { place: 'town', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      ['Quilt animals', 'quilt-animals', [/^The pattern/], '"pattern":1'],
      ['Thirsty pots', 'thirsty-pots', [/^Jug of 3/, 'Rain barrel'], '"water":[3,0]'],
      ['Silly seesaw', 'silly-seesaw', ['Goat, waiting'], '"on":[false,false,false,true]'],
      ['Sliding picture', 'sliding-picture', [], '"mended":0'],
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      for (const key of play) await finger(page, key)
      await expect(line(page)).toHaveCount(play.length ? 0 : 1)
      await expect.poll(() => kept(page, id)).toContain(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

test('TG-14, TG-15, TG-30: tiny touches go off where they stand, by touch and by name, and are kept @hearthbake', async ({
  page,
}) => {
  test.setTimeout(180_000)
  // Beside the counting flowers, which are then just below the middle of the screen.
  await withSave(page, { place: 'town', stall: null }, {}, { x: -0.6, z: 9.2, dir: 3.9 })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  // Nothing says what they do: they just happen (TG-27). Turning the view sends the town’s own hint away, and then there is time
  // enough for a line to come.
  await page.keyboard.press('Shift+ArrowRight')
  await page.waitForTimeout(1500)
  await expect(line(page)).toHaveCount(0)
  await page.keyboard.press('Shift+ArrowLeft')
  await expect.poll(() => turned(page)).toBe(0)
  await drawn(page)
  // Someone strolling by in front of the flowers has the tap for their own name (TS-47), so it is tried again once they are past.
  await expect(async () => {
    if ((await kept(page, 'counting-flowers')) === null)
      await page.touchscreen.tap(width / 2 - 36, height / 2 + 58)
    await expect.poll(() => kept(page, 'counting-flowers'), { timeout: 4000 }).toBe('1')
  }).toPass({ timeout: 40_000 })
  await expect(line(page)).toHaveCount(0)
  await expect(page.locator('#heard')).toContainText('petals')

  await press(button(page, 'Duck shuffle'))
  await expect(page.locator('#heard')).toContainText('come up again')
  await expect.poll(() => kept(page, 'duck-shuffle')).toMatch(/^[1-5]:0[1-5]$/)
  await press(button(page, 'Orange pyramid'))
  await expect(page.locator('#heard')).toContainText('14 oranges')
  await press(button(page, 'Cart 1729'))
  await expect(page.locator('#heard')).toContainText('1729')
  await press(button(page, 'One-sided belt'))
  await expect(page.locator('#heard')).toContainText('other side')
  await press(button(page, 'Ringing stones'))
  await expect(page.locator('#heard')).toContainText('every stone rings')
  await expect.poll(() => kept(page, 'ringing-stones')).toBe('1')
  await page.reload()
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  await press(button(page, 'One-sided belt'))
  await expect(page.locator('#heard')).toContainText('back where it began')
  noErrors(page)
})

eachFold(
  'TG-20 to TG-31, PG-101 to PG-306: Port Myriad’s ropes, leftovers and boxed-in cat open, keep what was done, and lean back out @port-ledger',
  async ({ page }) => {
    await withSave(page, { place: 'town', town: 'port-ledger', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      ['Dock ropes', 'dock-ropes', [/^Row 1, column 1,/, /^Row 1, column 2$/], '[0,0,1,0]'],
      ['Leftovers for the cat', 'cat-leftovers', ['Call another gull'], '23:3:3'],
      ['Free the cat', 'free-cat', [/^Crate H,/], '0:0:0:.HH...'],
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      for (const key of play) await finger(page, key)
      await expect(line(page)).toHaveCount(0)
      await expect.poll(() => kept(page, id, 'port-ledger')).toContain(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

test('TG-14, TG-15, TG-30: Port Myriad’s surprises go off by name, and are kept @once @port-ledger', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, { place: 'town', town: 'port-ledger', stall: null })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  const heard = page.locator('#heard')
  await press(button(page, 'Crate octopus'))
  await expect(heard).toContainText('7 are left')
  await press(button(page, 'Fussy gulls'))
  await expect(heard).toContainText('3 rows of 4')
  await press(button(page, 'Ringing buoys'))
  await expect(heard).toContainText('a whale comes up')
  // AST-3R rolls over to the rooster before it pets it
  await press(button(page, "Napier's rooster"))
  await expect(heard).toContainText('covered in soot', { timeout: 60_000 })
  for (const [id, text] of [
    ['crate-octopus', '1'],
    ['fussy-gulls', '0'],
    ['ringing-buoys', '1'],
    ['napiers-rooster', '1'],
  ] as const)
    await expect.poll(() => kept(page, id, 'port-ledger')).toBe(text)
  noErrors(page)
})

eachFold(
  'TG-20 to TG-31, CG-201 to CG-306, CG-801 to CG-805: Evenwheel’s bee, doves and tables open, keep what was done, and lean back out @cogsworth',
  async ({ page }) => {
    await withSave(page, { place: 'town', town: 'cogsworth', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      ['Busy bee', 'busy-bee', [/^Flower 1,/], '0:0,1'],
      ['Dove rows', 'dove-rows', [/^5 doves in red scarves/, /^Row 1, 8 free holes/], '.-.-.-'],
      ['Party tables', 'party-tables', [/^Table 1,/, /^Row 4, square 1$/], ':03.'],
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      for (const key of play) await finger(page, key)
      await expect(line(page)).toHaveCount(0)
      await expect.poll(() => kept(page, id, 'cogsworth')).toContain(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

eachFold(
  'TG-20, CG-1001 to CG-1010: Evenwheel’s wall of numbers leans in with no line, lights what is tapped, and leans back out @cogsworth',
  async ({ page }) => {
    await withSave(page, { place: 'town', town: 'cogsworth', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    await still(page)
    await press(button(page, 'Number wall'))
    await expect(toTown).toBeVisible({ timeout: 60_000 })
    await expect(button(page, /^100$/)).toBeVisible({ timeout: 60_000 })
    await roomForAFinger(page, 'Number wall')
    await expect(line(page)).toHaveCount(0)
    for (const [n, says] of [
      ['7', '7, 14, 21 and on to 98'],
      ['53', '53, and no other'],
      ['100', '100, and no other'],
    ] as const) {
      await finger(page, new RegExp(`^${n}$`))
      await expect(page.getByText(says, { exact: true })).toHaveCount(1)
      await expect.poll(() => kept(page, 'number-wall', 'cogsworth')).toBe(n)
    }
    await still(page)
    await toTown.tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    noErrors(page)
  },
)

test('TG-14, TG-15, TG-30: Evenwheel’s surprises go off by name, and are kept @once @cogsworth', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, { place: 'town', town: 'cogsworth', stall: null })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  const heard = page.locator('#heard')
  for (const [name, says, id, text] of [
    ['Mouse and clock', 'strikes one', 'mouse-and-clock', '1'],
    ['Counting sheep', 'hop over the stile', 'counting-sheep', '1'],
    ['Cabbage caterpillar', '1 ring long', 'cabbage-caterpillar', '1'],
    ['Pump', 'a duckling comes', 'pump', '1'],
  ] as const) {
    await press(button(page, name))
    await expect(heard).toContainText(says)
    await expect.poll(() => kept(page, id, 'cogsworth')).toBe(text)
  }
  noErrors(page)
})

/** A town game as it was left: only the first time, as for the saved game. */
const withKept = (page: Page, town: string, kept: Record<string, string>): Promise<unknown> =>
  page.addInitScript(
    (text) => {
      if (!localStorage.getItem('mg-towns')) localStorage.setItem('mg-towns', text)
    },
    JSON.stringify({ v: 1, games: { [town]: kept }, aside: {} }),
  )

eachFold(
  'TG-20 to TG-31, FF-101 to FF-305: Fourfair’s tents, sticks and ropes open, keep what was done, and lean back out @fairgrounds',
  async ({ page }) => {
    await withSave(page, { place: 'town', town: 'fairgrounds', stall: null })
    // the pigs' first ring is picked by lot, so this one is as it was left
    await withKept(page, 'fairgrounds', { 'pig-pens': '0:42,94;152,219;198,21' })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      ['Four colors', 'four-colors', [/^Tent 1,/], '0:0-----'],
      ['Three sticks', 'three-sticks', [/^Stick of 3 feet,/], '0:+3'],
      // a post, and then the arrow beside it
      ['Pig pens', 'pig-pens', [/^The red rope’s first post,/, 'Slide it on round the rail'], '0:45,94;'], // prettier-ignore
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      for (const key of play) await finger(page, key)
      await expect(line(page)).toHaveCount(0)
      await expect.poll(() => kept(page, id, 'fairgrounds')).toContain(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

test('FF-303, FF-305: “More pigs” by touch brings in other pigs, and they are there after leaning out and in @fairgrounds', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, { place: 'town', town: 'fairgrounds', stall: null })
  // four pigs, and one step of the red rope's first post from all alone
  await withKept(page, 'fairgrounds', { 'pig-pens': '0:33,120;105,219;162,0' })
  await straightIn(page)
  const toMap = chevron(page, 'Back to the map')
  const toTown = chevron(page, 'Back to town')
  await expect(toMap).toBeVisible({ timeout: 60_000 })
  await still(page)
  await press(button(page, 'Pig pens'))
  await expect(toTown).toBeVisible({ timeout: 60_000 })
  const pigs = page.locator('#art [data-pig]')
  await expect(pigs).toHaveCount(4)
  await finger(page, /^The red rope’s first post,/)
  await finger(page, 'Slide it on round the rail')
  await expect(page.locator('#art')).toContainText('4 of 4')
  await expect(button(page, 'More pigs')).toBeVisible({ timeout: 60_000 })
  await finger(page, 'More pigs')
  await expect(pigs).toHaveCount(5)
  await expect(page.locator('#art')).toContainText('of 5')
  await still(page)
  await toTown.tap()
  await expect(toMap).toBeVisible({ timeout: 60_000 })
  await still(page)
  await press(button(page, 'Pig pens'))
  await expect(toTown).toBeVisible({ timeout: 60_000 })
  await expect(pigs).toHaveCount(5)
  noErrors(page)
})

test('TG-14, TG-15, TG-30: Fourfair’s surprises go off by name, and are kept @once @fairgrounds', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, { place: 'town', town: 'fairgrounds', stall: null })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  const heard = page.locator('#heard')
  // AST-3R rolls over to the mirrors before it looks in one, and there it is drawn a second time
  for (const [name, says, id] of [
    ['Ribbon goose', 'takes the ribbon of the pumpkin', 'ribbon-goose'],
    ['Inchworm', 'measures the pumpkin', 'inchworm'],
    ['High striker', 'a quarter of the way up', 'high-striker'],
    ['Funhouse mirrors', 'twice as tall', 'funhouse-mirrors'],
  ] as const) {
    await press(button(page, name))
    await expect(heard).toContainText(says, { timeout: 60_000 })
    await expect.poll(() => kept(page, id, 'fairgrounds')).toBe('1')
  }
  noErrors(page)
})

eachFold(
  'TG-20 to TG-31, CO-101 to CO-306: Eulerwick’s lanes, mirrors and paper open, keep what was done, and lean back out @compass-point',
  async ({ page }) => {
    await withSave(page, { place: 'town', town: 'compass-point', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      ['Lamplighter', 'lamplighter', [/^Circle 2, a lane from here/], '0:0:0'],
      // a mirror, and then a place for it
      ['Bouncing light', 'bouncing-light', [/^Mirror 1, in the tray/, /^Put it in row 1, place 1$/], '0:00b.-'], // prettier-ignore
      ['Fold and snip', 'fold-and-snip', [/^Row 1, place 1$/], '0:book:00'],
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      for (const key of play) await finger(page, key)
      await expect(line(page)).toHaveCount(0)
      await expect.poll(() => kept(page, id, 'compass-point')).toBe(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

test('CO-105, CO-203, CO-303: each of Eulerwick’s puzzles is done by touch, brings another, and it is there after leaning out and in @compass-point', async ({
  page,
}) => {
  test.setTimeout(300_000)
  const PUZZLES = [
    ['Lamplighter', 'lamplighter', '0:0:0.1.3.4.5', [/^Circle 1, a lane from here/], '6 of 6', 'More lanes', '1:3:', '0 of 12'], // prettier-ignore
    ['Bouncing light', 'bouncing-light', '0:51b.-', [/^Mirror 2, in the tray/, /^Put it in row 5, place 6$/], 'A mouse!', 'More caves', '1:-.-.-', 'the cave'], // prettier-ignore
    ['Fold and snip', 'fold-and-snip', '0:book:22.25', [/^Row 7, place 4$/, 'Open the paper'], 'Face!', 'Next picture', '1::', 'Make this: arrow'], // prettier-ignore
  ] as const
  await withSave(page, { place: 'town', town: 'compass-point', stall: null })
  await withKept(page, 'compass-point', Object.fromEntries(PUZZLES.map(([, id, was]) => [id, was])))
  await straightIn(page)
  const toMap = chevron(page, 'Back to the map')
  const toTown = chevron(page, 'Back to town')
  const art = page.locator('#art')
  await expect(toMap).toBeVisible({ timeout: 60_000 })
  for (const [name, id, , play, done, onward, next, shows] of PUZZLES) {
    await still(page)
    await press(button(page, name))
    await expect(toTown).toBeVisible({ timeout: 60_000 })
    for (const key of play) await finger(page, key)
    await expect(button(page, onward)).toBeVisible({ timeout: 60_000 })
    await expect(art).toContainText(done)
    await finger(page, onward)
    await expect(art).toContainText(shows)
    await expect.poll(() => kept(page, id, 'compass-point')).toBe(next)
    await still(page)
    await toTown.tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    await still(page)
    await press(button(page, name))
    await expect(toTown).toBeVisible({ timeout: 60_000 })
    await expect(art).toContainText(shows)
    await still(page)
    await toTown.tap()
    await expect(toMap).toBeVisible({ timeout: 60_000 })
  }
  noErrors(page)
})

test('TG-14, TG-15, TG-30: Eulerwick’s surprises go off by name, and are kept @once @compass-point', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, { place: 'town', town: 'compass-point', stall: null })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  const heard = page.locator('#heard')
  for (const [name, says, id] of [
    ['Cat and the light', 'sits down on it', 'lamp-cat'],
    ['Square crab', 'a perfect square in the sand', 'square-crab'],
    ['Cartwheeling starfish', 'cartwheels along the sand', 'starfish'],
    ['Weathervane gulls', 'one looks the wrong way', 'weathervane-gulls'],
  ] as const) {
    await press(button(page, name))
    await expect(heard).toContainText(says)
    await expect.poll(() => kept(page, id, 'compass-point')).toBe('1')
  }
  noErrors(page)
})

eachFold(
  'TG-20 to TG-31, GG-101 to GG-207: Halflife Hollow’s dish and bell open, keep what was done, and lean back out @growth',
  async ({ page }) => {
    await withSave(page, { place: 'town', town: 'growth', stall: null })
    await straightIn(page)
    const toMap = chevron(page, 'Back to the map')
    const toTown = chevron(page, 'Back to town')
    await expect(toMap).toBeVisible({ timeout: 60_000 })
    for (const [name, id, play, what] of [
      [
        'Amoeba dish',
        'amoeba-dish',
        [/^Split them all$/, /^Split them all$/, 'Lift one out'],
        '11:1:ssl',
      ],
      ['Ring the bell', 'ring-the-bell', ['Hold the ball higher'], '3:20:64'],
    ] as const) {
      await still(page)
      await press(button(page, name))
      await expect(toTown).toBeVisible({ timeout: 60_000 })
      await roomForAFinger(page, name)
      await expect(line(page)).toHaveText(opening(id))
      for (const key of play) await finger(page, key)
      await expect(line(page)).toHaveCount(0)
      await expect.poll(() => kept(page, id, 'growth')).toBe(what)
      await still(page)
      await toTown.tap()
      await expect(toMap).toBeVisible({ timeout: 60_000 })
    }
    noErrors(page)
  },
)

test('TG-14, TG-15, TG-30: Halflife Hollow’s surprises go off by name, and are kept @once @growth', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, { place: 'town', town: 'growth', stall: null })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  await still(page)
  const heard = page.locator('#heard')
  for (const [name, says, id, text] of [
    ['Doubling pond', 'The pond is full', 'doubling-pond', '32'],
    ['Echo mouse', 'a tiny mouse looks out', 'echo-mouse', '1'],
    ['The almost frog', 'It never quite gets there', 'almost-frog', 'pad'],
    ['Folding paper', '2 layers', 'folding-paper', '1'],
    ['Glowing mushrooms', 'It winks', 'glowing-mushrooms', '1'],
  ] as const) {
    await press(button(page, name))
    await expect(heard).toContainText(says)
    await expect.poll(() => kept(page, id, 'growth')).toBe(text)
  }
  noErrors(page)
})

test('TG-09, TG-31: in Explore a town’s games are asleep, say so, and are left as they were @once @travel', async ({
  page,
}) => {
  test.setTimeout(240_000)
  await withSave(page, BAKERY)
  const mine = JSON.stringify({
    v: 1,
    games: { hearthbake: { 'cake-tower': '{"v":1,"on":[1,0,0],"from":0}' } },
    aside: {},
  })
  await page.addInitScript((text) => {
    localStorage.setItem('mg-towns', text)
  }, mine)
  await page.goto('./')
  await button(page, 'Explore').tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
  await press(button(page, /^World 4/))
  await button(page, 'Land here').tap()
  await hurryUntil(page, chevron(page, 'Back to the star chart'))
  await press(button(page, new RegExp(`^${TOWN}`)))
  await button(page, 'Ride there').tap()
  const toMap = chevron(page, 'Back to the map')
  await hurryUntil(page, toMap)
  await still(page)
  // one that AST-3R would lean into, and one that goes off where it stands
  for (const name of ['Cake tower, asleep', 'Duck shuffle, asleep']) {
    await press(button(page, name))
    await expect(page.locator('#doze')).toHaveText(/Fast asleep! It wakes up in your own game\.$/)
    await expect(page.locator('#doze')).not.toHaveClass('gone')
    await expect(toMap).toBeVisible()
    await expect(page.locator('#doze')).toHaveClass('gone')
  }
  expect(await page.evaluate(() => localStorage.getItem('mg-towns'))).toBe(mine)
  expect(await saved(page)).toMatchObject({ where: BAKERY })
  noErrors(page)
})

test('GF-04, GF-21: no number of quick steps back closes the game in the middle of a move @once @travel', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await withSave(page, BAKERY)
  await page.goto('./')
  const quickly = async (n: number): Promise<void> => {
    for (let i = 0; i < n; i++) {
      await page.evaluate(() => {
        history.back()
      })
      await page.waitForTimeout(150)
    }
    expect(page.url()).toContain(APP.basePath)
  }
  // Into the Bakery: the steps come to one, back out to its door.
  await button(page, 'Resume').tap()
  await quickly(4)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  for (const to of ['Back to the star chart', 'Back to the start menu']) {
    await page.goBack()
    await expect(chevron(page, to)).toBeVisible({ timeout: 60_000 })
  }
  await page.goBack()
  // New, over a saved game: the steps come to one, and the new game is there to go back to.
  await button(page, 'New').tap()
  await button(page, 'Start new').tap()
  await grade(page, 4).tap()
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) {
      history.back()
      await new Promise((ok) => setTimeout(ok, 60))
    }
  })
  await expect(button(page, 'Resume')).toContainText('Star chart', { timeout: 30_000 })
  expect(page.url()).toContain(APP.basePath)
  await button(page, 'Resume').tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
  noErrors(page)
})

test('GF-04, GF-33: New over a saved game replaces it only once a grade is picked @light @once', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await withSave(page, BAKERY, { bakery: 'whatever was there' })
  await page.goto('./')
  await button(page, 'New').tap()
  await button(page, 'Keep my game').tap()
  expect((await saved(page))?.stalls).toEqual({ bakery: 'whatever was there' })
  await button(page, 'New').tap()
  await button(page, 'Start new').tap()
  await expect(grade(page, 4)).toBeFocused()
  await page.goBack() // from the grades to the start menu, with the old game still there
  await expect(grade(page, 4)).toBeHidden()
  expect((await saved(page))?.stalls).toEqual({ bakery: 'whatever was there' })
  await button(page, 'New').tap()
  await button(page, 'Start new').tap()
  await grade(page, 9).tap()
  await expect
    .poll(() => saved(page))
    .toMatchObject({ where: { place: 'stars', world: 9 }, stalls: {}, progress: { grade: 9 } })
  // GF-02: the phone puts the page away and brings it back, and the player is still there.
  const out = chevron(page, 'Back to the start menu')
  await expect(out).toBeVisible({ timeout: 30_000 })
  await page.reload()
  await expect(out).toBeVisible({ timeout: 30_000 })
  await expect(button(page, 'New')).toBeHidden()
})

/** How far the view of a town is turned from the usual one, in degrees, and where in the town it looks. */
async function looking(page: Page): Promise<{ turned: number; x: number; z: number }> {
  const [turned = 0, x = 0, z = 0] = ((await page.locator('#view').getAttribute('data-look')) ?? '')
    .split(',')
    .map(Number)
  return { turned, x, z }
}
const turned = async (page: Page): Promise<number> => (await looking(page)).turned
/** Two pictures later, so that what was just done shows. */
const drawn = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise((done) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            done()
          }),
        )
      }),
  )
/** Where AST-3R stands, saved just now. */
async function standing(page: Page): Promise<{ x: number; z: number }> {
  const at = await page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'))
    return (JSON.parse(localStorage.getItem(key) ?? '{}') as { stand?: { x: number; z: number } })
      .stand
  }, SAVE)
  if (!at) throw new Error('nothing is saved')
  return at
}
async function toTown(page: Page): Promise<void> {
  await withSave(page, { place: 'town', stall: null })
  await straightIn(page)
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
}

test('TS-52: the view in a town turns all the way round, and a drag never walks @travel', async ({
  page,
  context,
}) => {
  test.setTimeout(150_000)
  await toTown(page)
  const before = await standing(page)
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  const cdp = await context.newCDPSession(page)
  // from one side to the other, again and again: it has to look every way in turn
  const seen = new Set<number>()
  for (let i = 0; i < 8 && seen.size < 4; i++) {
    for (let k = 0; k <= 4; k++) {
      const x = width * (0.85 - 0.175 * k)
      await touch(cdp, k ? 'Move' : 'Start', x, height * 0.55)
      await page.waitForTimeout(60)
      seen.add(Math.floor(((await turned(page)) + 360) / 90) % 4)
    }
    await touch(cdp, 'End')
  }
  expect([...seen].sort()).toEqual([0, 1, 2, 3])
  await expect(button(page, 'Back to AST-3R')).toBeHidden() // it was only turned
  expect(await standing(page)).toMatchObject({ x: before.x, z: before.z })
  noErrors(page)
})

test('TS-52: two fingers turn the view, a third changes nothing, and under reduce motion it never runs on @once @travel', async ({
  page,
  context,
}) => {
  test.setTimeout(150_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await toTown(page)
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  const cdp = await context.newCDPSession(page)
  const r = Math.min(width, height) * 0.28
  /** Fingers at these angles, in degrees, round the middle of the screen. */
  const fingers = async (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    at: Record<number, number>,
  ) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: Object.entries(at).map(([id, deg]) => ({
        id: Number(id),
        x: width / 2 + r * Math.cos((deg * Math.PI) / 180),
        y: height / 2 + r * Math.sin((deg * Math.PI) / 180),
      })),
    })
    await drawn(page)
  }
  await fingers('touchStart', { 1: 0 })
  await fingers('touchStart', { 1: 0, 2: 180 })
  for (let deg = 15; deg <= 90; deg += 15) await fingers('touchMove', { 1: deg, 2: deg + 180 })
  await expect.poll(async () => Math.abs(await turned(page))).toBeGreaterThan(80)
  const quarter = await turned(page)
  expect(Math.abs(quarter)).toBeLessThan(100)
  await fingers('touchStart', { 1: 90, 2: 270, 3: 200 })
  await fingers('touchEnd', { 1: 90 }) // only the first is lifted
  await fingers('touchMove', { 2: 271, 3: 201 })
  expect(Math.abs((await turned(page)) - quarter)).toBeLessThan(5)
  await touch(cdp, 'End')
  // a quick swipe stops where the finger leaves it
  const t = Date.now() / 1000
  for (let k = 0; k <= 5; k++)
    await cdp.send('Input.dispatchTouchEvent', {
      type: k === 5 ? 'touchEnd' : k ? 'touchMove' : 'touchStart',
      touchPoints: k === 5 ? [] : [{ x: width * (0.75 - 0.05 * k), y: height * 0.6 }],
      timestamp: t + k * 0.02, // as fast as a hand, however slow the machine
    })
  await drawn(page)
  const left = await turned(page)
  await page.waitForTimeout(500)
  await drawn(page)
  expect(await turned(page)).toBe(left)
  noErrors(page)
})

eachFold(
  'TS-54: two fingers move the view while AST-3R stays, it turns round what is in the middle, and a button brings it back @travel',
  async ({ page, context }) => {
    await toTown(page)
    await still(page)
    const back = button(page, 'Back to AST-3R')
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
    await expect.poll(async () => (await looking(page)).x).not.toBe(0)
    await expect(back).toBeHidden()
    const stood = await standing(page)
    const cdp = await context.newCDPSession(page)
    const swipe = async (dx: number, dy: number): Promise<void> => {
      for (let k = 0; k <= 9; k++) {
        const [x, y] = [width * 0.45 + (dx * k) / 8, height * 0.5 + (dy * k) / 8]
        await cdp.send('Input.dispatchTouchEvent', {
          type: k === 9 ? 'touchEnd' : k ? 'touchMove' : 'touchStart',
          touchPoints:
            k === 9
              ? []
              : [
                  { id: 1, x, y },
                  { id: 2, x: x + 80, y: y + 10 },
                ],
        })
        await page.waitForTimeout(k === 8 ? 300 : 40) // held still before they are lifted
      }
      await drawn(page)
    }
    const from = await looking(page)
    await swipe(-width * 0.35, -height * 0.25)
    const there = await looking(page)
    expect(Math.hypot(there.x - from.x, there.z - from.z)).toBeGreaterThan(2)
    expect(there.turned).toBe(from.turned)
    await expect(back).toBeVisible()
    await roomForAFinger(page, 'Back to AST-3R')
    // one finger turns it here, and what is in the middle stays there
    await touch(cdp, 'Start', width * 0.75, height * 0.5)
    for (let k = 1; k <= 6; k++) {
      await touch(cdp, 'Move', width * (0.75 - 0.08 * k), height * 0.5)
      await page.waitForTimeout(40)
    }
    await touch(cdp, 'End')
    await expect.poll(async () => Math.abs(await turned(page))).toBeGreaterThan(20)
    const spun = await looking(page)
    expect([spun.x, spun.z]).toEqual([there.x, there.z])
    expect(await standing(page)).toEqual(stood)
    await back.tap()
    await expect(back).toBeHidden({ timeout: 20_000 })
    await expect
      .poll(async () => {
        const now = await looking(page)
        return Math.hypot(now.x - from.x, now.z - from.z)
      })
      .toBeLessThan(0.5)
    expect(await standing(page)).toEqual(stood)
    noErrors(page)
  },
)

test('TS-52, TS-54: turned from the keyboard, arrows walk as the screen shows, and a door that faces away comes round @once @travel', async ({
  page,
}) => {
  test.setTimeout(150_000)
  await toTown(page)
  const back = button(page, 'Back to AST-3R')
  for (let i = 0; i < 8; i++) await page.keyboard.press('Shift+ArrowRight')
  await expect
    .poll(async () => Math.abs(await turned(page)), { timeout: 20_000 })
    .toBeGreaterThan(178)
  // up the screen is now towards where the usual view looks from
  const from = await standing(page)
  await page.keyboard.down('ArrowUp')
  const gone = async () => {
    const to = await standing(page)
    return to.x + to.z - from.x - from.z
  }
  await expect.poll(gone, { timeout: 20_000 }).toBeGreaterThan(0.3)
  await page.keyboard.up('ArrowUp')
  // with Shift, up and down look further
  await page.keyboard.press('Shift+ArrowUp')
  await expect(back).toBeVisible()
  await press(button(page, 'Bakery'))
  await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
  await expect(button(page, 'Learn how')).toBeVisible()
  await expect(back).toBeHidden() // it belongs to the town
  await page.goBack()
  await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
  expect(Math.abs(await turned(page))).toBeLessThan(150)
  // Enter on the button, even held, brings the view back and nothing else, though AST-3R stands at the Bakery's door
  await still(page)
  let was = NaN
  await expect
    .poll(async () => {
      const { x } = await standing(page)
      const rests = x === was
      was = x
      await page.waitForTimeout(700)
      return rests
    })
    .toBe(true) // it has rolled off the doorstep
  await page.keyboard.press('Shift+ArrowDown')
  await expect(back).toBeVisible()
  await back.focus()
  await page.keyboard.down('Enter')
  await expect(back).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('#view')).toBeFocused()
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await page.waitForTimeout(5000)
  await expect(chevron(page, 'Back to the map')).toBeVisible()
  noErrors(page)
})

test('GF-13: what was played before the start menu becomes the saved game @light @once', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await page.addInitScript(() => {
    localStorage.setItem('mg-stall-w04-bakery', '{"v":3,"level":4,"stars":2}')
  })
  await page.goto('./')
  await expect(button(page, 'Explore')).toBeVisible()
  expect(await saved(page)).toMatchObject({
    where: { place: 'town', stall: null },
    stalls: { bakery: '{"v":3,"level":4,"stars":2}' },
  })
  await page.goto('./')
  await expect(button(page, 'Resume')).toBeEnabled()
  await expect(button(page, 'Resume')).toContainText(TOWN)
})

eachFold(
  'TS-05, TS-62 to TS-64: a town that is closed says what opens it, and opens once three shops next door go well @travel',
  async ({ page }) => {
    const done = serializeState({ ...freshState(), stars: 2 })
    await withSave(
      page,
      { place: 'valley', spot: 'port-ledger' },
      { 'warehouse-floor': done },
      undefined,
      { grade: 4, well: ['loading-dock', 'harbor-board'], opened: ['world-4'], news: [] },
    )
    await page.goto('./')
    await button(page, 'Resume').tap()
    const [card, toChart] = [page.locator('section#card'), chevron(page, 'Back to the star chart')]
    await expect(toChart).toBeVisible({ timeout: 60_000 })
    const [next, far] = [town('compass-point'), town('fairgrounds')]
    await press(button(page, `${far}, in the fog`))
    await expect(card).toContainText(`Open ${town('cogsworth')} or ${next} first.`)
    await page.goBack()
    const closed = button(page, new RegExp(`^${next}`))
    await expect(closed).toHaveAccessibleName(`${next}, in the fog`)
    const sign = button(page, new RegExp(`^The road to ${next}`))
    await expect(sign).toHaveAccessibleName(`The road to ${next}: too foggy. Lanterns lit: 2 of 3`)
    await press(sign)
    for (const words of [
      `The road to ${next}`,
      '2 of 3 lanterns lit',
      'Harbor Board',
      'Loading Dock',
    ])
      await expect(card).toContainText(words)
    await roomForAFinger(page, 'the closed road')
    await expect(card.getByRole('button')).toHaveText([`Go in to ${PORT_TOWN}`])
    await page.goBack()
    await press(button(page, new RegExp(`^${PORT_TOWN}`)))
    await button(page, 'Go in').tap()
    await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
    // The same road is closed at the town's edge, and its sign says the same (TS-63).
    await press(button(page, new RegExp(`^The road to ${next}`)))
    await expect(card).toContainText('2 of 3 lanterns lit')
    await roomForAFinger(page, 'the sign in the town')
    await page.goBack()
    await expect(card).toBeHidden()
    await expect(chevron(page, 'Back to the map')).toBeVisible()
    // The third: that shop has its second star already, and says so as it opens.
    await press(button(page, 'Warehouse Floor'))
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
    await expect
      .poll(async () => ((await saved(page)) as unknown as { progress: object }).progress)
      .toMatchObject({ opened: expect.arrayContaining(['compass-point']) as unknown })
    await still(page)
    await chevron(page, 'Back to town').tap()
    await expect(page.locator('#news')).toContainText(`${next} is open!`)
    await expect(page.locator('#news')).toBeVisible()
    await expect(chevron(page, 'Back to the map')).toBeVisible({ timeout: 60_000 })
    await still(page)
    await chevron(page, 'Back to the map').tap()
    await expect(toChart).toBeVisible({ timeout: 60_000 })
    await expect(closed).toHaveAccessibleName(next)
    await expect(sign).toHaveCount(0) // the fog has gone, before their eyes (TS-64)
    await press(closed)
    await expect(button(page, 'Ride there')).toBeVisible()
    noErrors(page)
  },
)

test('GF-34, TS-66: another grade, from the star chart’s menu, sends the ship to its world along the route @once @travel', async ({
  page,
}) => {
  test.setTimeout(150_000)
  await withSave(page, { place: 'stars' }, {}, undefined, {
    ...{ grade: 4, well: [], opened: [], news: [] },
  })
  await page.goto('./')
  await button(page, 'Resume').tap()
  await expect(chevron(page, 'Back to the start menu')).toBeVisible({ timeout: 30_000 })
  const nine = globe(page, 9)
  await expect(nine).toHaveAccessibleName('A world lost in the fog, grade 9')
  await page.locator('#menu').tap()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toContainText(`Grade 4 - ${world(4).name}`)
  await roomForAFinger(page, 'the menu')
  await menu.getByRole('button', { name: 'Change' }).tap()
  await expect(grade(page, 4)).toHaveAttribute('aria-current', 'true')
  await expect(page.getByText('all you’ve earned stays open')).toBeVisible()
  await grade(page, 9).tap()
  // the phone is unfolded on the way: the ship is there, and nothing waits for it
  await page.setViewportSize({ width: 924, height: 891 })
  await expect(page.locator('#card')).toContainText(world(9).name, { timeout: 30_000 })
  await expect(button(page, 'Land here')).toBeVisible()
  await expect
    .poll(() => saved(page))
    .toMatchObject({ where: { place: 'stars', world: 9 }, progress: { grade: 9 } })
  await page.goBack()
  await expect(nine).toHaveAccessibleName(`World 9, ${world(9).name}, grade 9`)
  // what only the grade had opened has gone back into the fog, and its card says what opens it (TS-65)
  const four = globe(page, 4)
  await expect(four).toHaveAccessibleName('A world lost in the fog, grade 4')
  await press(four)
  await expect(page.locator('#card')).toContainText(`Any shop on ${world(9).name}`)
  await roomForAFinger(page, 'a younger world’s card')
  noErrors(page)
})

test('GF-05: Resume names the world for a game left on its map @once @travel', async ({ page }) => {
  await withSave(page, { place: 'valley', spot: 'spaceport' })
  await page.goto('./')
  await expect(button(page, 'Resume')).toBeEnabled()
  await expect(button(page, 'Resume')).toContainText(world(4).name)
})

test.describe('without the installed copy', () => {
  test.use({ serviceWorkers: 'block' }) // it would answer in place of the network

  test('GF-26: a part that does not load says so, with Try again and a way back @once @travel', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await withSave(page, BAKERY)
    await page.route('**/hearthbake-*.js', (route) => route.abort())
    await page.goto('./')
    await button(page, 'Resume').tap()
    const sorry = page.getByRole('alertdialog', { name: "This part didn't load" })
    await expect(sorry).toBeVisible({ timeout: 30_000 })
    await expect(button(page, 'Try again')).toBeFocused()
    await button(page, 'Back to the menu').tap()
    await expect(button(page, 'Explore')).toBeVisible({ timeout: 30_000 })
    await page.unroute('**/hearthbake-*.js')
    await button(page, 'Resume').tap()
    // A browser may remember a part that failed; then Try again opens the game afresh, and the game is where it was.
    await expect(async () => {
      if (await sorry.isVisible()) await button(page, 'Try again').tap()
      await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 8000 })
    }).toPass({ timeout: 80_000 })
  })

  test('GF-06, GF-26: a part that keeps failing opens a saved game afresh, and never cuts Explore short @once @travel', async ({
    page,
  }) => {
    test.setTimeout(150_000)
    await withSave(page, { place: 'valley', spot: 'spaceport' })
    const sorry = page.getByRole('alertdialog', { name: "This part didn't load" })
    const again = async (): Promise<void> => {
      await expect(sorry).toBeVisible({ timeout: 30_000 })
      await button(page, 'Try again').tap()
      await expect(sorry).toBeHidden()
    }
    const mark = (): Promise<unknown> =>
      page.evaluate(() => {
        const was = document.title
        document.title = 'the same page'
        return was === 'the same page'
      })
    await page.route('**/river-valley-*.js', (route) => route.abort())
    await page.goto('./')
    await button(page, 'Explore').tap()
    await button(page, /World 4/).tap()
    await mark()
    await button(page, 'Land here').tap()
    for (let i = 0; i < 3; i++) await again()
    await expect(sorry).toBeVisible({ timeout: 30_000 })
    expect(await mark()).toBe(true)
    await button(page, 'Back to the menu').tap()
    await expect(button(page, 'Resume')).toBeVisible({ timeout: 30_000 })
    expect(await mark()).toBe(false)
    await button(page, 'Resume').tap()
    await again()
    await expect(sorry).toBeVisible({ timeout: 30_000 })
    await page.unroute('**/river-valley-*.js')
    await button(page, 'Try again').tap()
    await expect(chevron(page, 'Back to the star chart')).toBeVisible({ timeout: 60_000 })
    expect(await mark()).toBe(false)
  })
})

test('GF-02: under reduce motion there is no intro @once @travel', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(button(page, 'Explore')).toBeVisible()
  await expect(page.getByRole('img', { name: /The game opens/ })).toHaveCount(0)
})

test('GF-32: offline after one visit, the game opens and goes all the way in @light @once', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000)
  await withSave(page, BAKERY)
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true)
  await context.setOffline(true)
  try {
    await page.goto('./')
    await button(page, 'Resume').tap()
    await expect(chevron(page, 'Back to town')).toBeVisible({ timeout: 60_000 })
    await expect(button(page, 'Card: one eighth of a cup')).toBeVisible()
  } finally {
    await context.setOffline(false)
  }
})

test('GF-30, GF-31: every shape of the phone, with room for a finger on everything @once @travel', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./')
  await expect(button(page, 'Explore')).toBeVisible()
  for (const [name, size] of Object.entries(FOLDS)) {
    await page.setViewportSize(size)
    await page.waitForTimeout(400)
    await roomForAFinger(page, `the start menu, ${name}`)
    await button(page, 'Menu').tap()
    await roomForAFinger(page, `the menu, ${name}`)
    await button(page, 'Menu').tap()
    await button(page, 'New').tap()
    await roomForAFinger(page, `the grades, ${name}`)
    await still(page)
    await chevron(page, 'Back to the start menu').tap()
  }
  await page.goto('./dev/#/worlds/4/towns/hearthbake/stalls/bakery/play')
  await expect(button(page, 'Card: one eighth of a cup')).toBeVisible()
  for (const [name, size] of Object.entries(FOLDS)) {
    await page.setViewportSize(size)
    await page.waitForTimeout(400)
    await roomForAFinger(page, `the Bakery, ${name}`)
  }
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/warehouse-floor')
  await page.getByTestId('builder-level-3').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  await press(button(page, 'Add a chalk line: 23 across'))
  await expect(button(page, /^Chalk line at 20 across/)).toBeVisible()
  for (const [name, size] of Object.entries(FOLDS)) {
    await page.setViewportSize(size)
    await page.waitForTimeout(400)
    await roomForAFinger(page, `Warehouse Floor, ${name}`)
  }
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/loading-dock')
  await page.getByTestId('builder-level-3').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  await button(page, /^tens, rows/).press('3')
  await expect(button(page, 'Lift 30 each')).toBeVisible()
  for (const [name, size] of Object.entries(FOLDS)) {
    await page.setViewportSize(size)
    await page.waitForTimeout(400)
    await roomForAFinger(page, `Loading Dock, ${name}`)
  }
  // Level 5 has four wheels, and on the narrowest phone they have a row to themselves.
  await page.goto('./dev/#/worlds/4/towns/port-ledger/stalls/loading-dock')
  await page.getByTestId('builder-level-5').tap()
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  await expect(button(page, 'thousands, blocks: shut')).toBeVisible()
  for (const [name, size] of Object.entries(FOLDS)) {
    await page.setViewportSize(size)
    await page.waitForTimeout(400)
    await roomForAFinger(page, `Loading Dock, level 5, ${name}`)
  }
})

test('H-01, H-24: into the harness from the start menu, a stall played from it, and back to the game @once @harness @developer', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await page.goto('./dev/')
  await button(page, 'Menu').tap()
  await page.getByRole('link', { name: 'Build harness' }).tap()
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText('Build harness')
  await page.getByRole('link', { name: 'Built stalls' }).tap()
  await page.getByRole('link', { name: /Bakery/ }).tap()
  await page.getByTestId('builder-level-4').tap() // H-25: on the saved game's own state
  await expect(page.getByTestId('builder-status')).toContainText('level 4')
  expect(await saved(page)).toMatchObject({ where: { place: 'town', stall: null } })
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  const out = chevron(page, 'Back to the Stall screen')
  await expect(out).toBeVisible({ timeout: 30_000 })
  await expect(button(page, 'Learn how')).toBeVisible()
  // Back closes the menu, then goes to the Stall screen; the chevron does the same.
  await button(page, 'Menu').tap()
  await page.goBack()
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  await expect(out).toBeVisible()
  await page.goBack()
  await expect(heading).toHaveText('Bakery')
  await page.getByRole('link', { name: 'Play', exact: true }).tap()
  await expect(out).toBeVisible({ timeout: 30_000 })
  await still(page)
  await out.tap()
  await expect(heading).toHaveText('Bakery')
  expect(await saved(page)).toMatchObject({ where: { place: 'town', stall: null } })
  await page.getByTestId('menu').click()
  await expect(heading).toHaveText('Build harness')
  await page.getByRole('link', { name: 'Back to the game' }).tap()
  await expect(button(page, 'Resume')).toContainText(TOWN)
  await page.waitForTimeout(300)
  await page.goBack()
  expect(page.url()).not.toContain(APP.basePath)
  noErrors(page)
})

// Every shop but the Bakery stands on one frame (specs/stalls/w04-octus-shops.md §9). Its own play is in the unit tests; here
// a round goes through on a real screen, with room for a finger in each shape.
/** `town` is Octus Valley where it isn't said. */
/** `submit`: what the big button says, where a shop has better words for it (SH-36). */
const SHOPS: readonly {
  id: string
  town?: string
  submit?: string
  made: (page: Page) => Promise<void>
}[] = [
  {
    id: 'pizza-counter',
    made: async (page) => {
      const waiting = button(page, /^Pizza, .* waiting$/)
      for (let left = await waiting.count(); left > 0; left--) {
        await press(waiting.first())
        await press(button(page, /no pizza yet$/).first())
        await expect(waiting).toHaveCount(left - 1)
      }
    },
  },
  {
    id: 'fabric-shop',
    made: async (page) => {
      await press(button(page, 'Sew on 2 quarters'))
      await press(button(page, 'Sew on 1 quarter').first())
    },
  },
  {
    id: 'juice-stand',
    made: (page) => press(button(page, 'Pour one part from the measuring cup')),
  },
  {
    id: 'coin-counter',
    made: (page) => press(button(page, 'Put a dime in')),
  },
  {
    id: 'price-tags',
    made: async (page) => {
      const tags = button(page, /^Tag on/)
      await press(tags.first())
      await press(tags.last())
    },
  },
  {
    id: 'produce-scale',
    made: async (page) => {
      await press(button(page, /^Take the 0\.8 pound crate/))
      await press(button(page, /^Put the 0\.8 pound crate at the bottom/))
    },
  },
  {
    id: 'bulk-bins',
    made: (page) => press(button(page, 'Gate on one mark')),
  },
  {
    id: 'counting-house',
    town: 'port-ledger',
    made: async (page) => {
      await press(button(page, 'Lift a layer of 100'))
      await press(button(page, 'Lift a row of 10'))
    },
  },
  {
    id: 'ledger-office',
    town: 'port-ledger',
    made: async (page) => {
      await press(button(page, /^Rope one more of the hundreds/))
      for (const wheel of ['hundreds', 'tens', 'ones'])
        await press(button(page, new RegExp(`^The page’s ${wheel}, one up`)))
    },
  },
  {
    id: 'weigh-station',
    town: 'port-ledger',
    made: async (page) => {
      const waiting = button(page, /^Tow truck for .* not sent yet$/)
      for (let left = await waiting.count(); left > 0; left--) {
        await press(waiting.first())
        await press(button(page, /^Send it to/).first())
        await expect(waiting).toHaveCount(left - 1)
      }
    },
  },
  {
    id: 'harbor-board',
    town: 'port-ledger',
    made: async (page) => {
      const cans = button(page, /^Can of paint, /)
      for (let left = await cans.count(); left > 0; left--) {
        await press(cans.first())
        await press(button(page, /^Paint \d in the (hundreds|tens|ones)/).nth(3 - left))
        await expect(cans).toHaveCount(left - 1)
      }
    },
  },
  {
    id: 'feed-barn',
    town: 'cogsworth',
    made: async (page) => {
      await press(button(page, /^A bundle of 5 bales/))
      await press(button(page, /^Put it in the horse/))
    },
  },
  {
    id: 'garden-plots',
    town: 'cogsworth',
    made: (page) => press(button(page, /^One more row/)),
  },
  {
    id: 'clock-tower',
    town: 'cogsworth',
    made: async (page) => {
      await press(button(page, 'Turn the hand on 1'))
      await press(button(page, /^Put on the gear with 4 teeth/))
    },
  },
  {
    id: 'town-hall-errands',
    town: 'cogsworth',
    made: async (page) => {
      // Twice 8 seats for 14 guests.
      await press(button(page, /^Buy a table with 8 seats/))
      await press(button(page, /^Buy a table with 8 seats/))
    },
  },
  {
    id: 'paddock-builder',
    town: 'fairgrounds',
    made: async (page) => {
      // from 2 by 2 to 5 by 5: all 20 yards of fence, and room for the 6 goats
      for (const way of ['wider', 'deeper'])
        for (let i = 0; i < 3; i++) await press(button(page, `One yard ${way}`))
    },
  },
  {
    id: 'rope-and-tailor',
    town: 'fairgrounds',
    made: async (page) => {
      for (let i = 0; i < 3; i++) await press(button(page, '10 inches more'))
      for (let i = 0; i < 6; i++) await press(button(page, '1 inch more'))
    },
  },
  {
    id: 'science-fair',
    town: 'fairgrounds',
    made: async (page) => {
      for (const [plant, whole, part] of [
        ['A', '1 whole inch', '1 half of an inch'],
        ['B', '2 whole inches', '1 quarter of an inch'],
        ['C', '1 whole inch', '3 quarters of an inch'],
      ] as const) {
        await press(button(page, `Bring plant ${plant} to the ruler`))
        await press(button(page, whole))
        await press(button(page, part))
      }
      await press(button(page, /^Blue ribbon/))
      await press(button(page, 'Give the blue ribbon to plant B'))
    },
  },
  {
    id: 'festival-planner',
    town: 'fairgrounds',
    made: async (page) => {
      await press(button(page, /^Put on: Goose dance/))
      await press(button(page, /^Put on: Brass band/))
    },
  },
  {
    id: 'lighthouse',
    town: 'compass-point',
    submit: 'Flash the lamp',
    made: async (page) => {
      // 1/4, 1/2 and 3/4 of the way round: the first two are flashed here, and the third by the big button
      for (const thirties of [3, 6, 9]) {
        for (let i = 0; i < thirties; i++) await press(button(page, 'Turn the lamp on 30 degrees'))
        if (thirties < 9) await press(button(page, 'Flash the lamp'))
      }
    },
  },
  {
    id: 'surveyors-tent',
    town: 'compass-point',
    submit: 'Dig',
    made: async (page) => {
      // the oak's string to 60°, and the well's the short way round to 300°
      for (let i = 0; i < 2; i++) await press(button(page, 'Turn the oak string on 30°'))
      for (let i = 0; i < 2; i++) await press(button(page, 'Turn the well string back 30°'))
    },
  },
  {
    id: 'slide-repair',
    town: 'compass-point',
    submit: 'Put it in',
    made: async (page) => {
      // the corner is 140 degrees wide: the red dot on it, START on the flat part, and the piece with that number
      await press(button(page, 'Protractor to the broken corner'))
      await press(button(page, 'Turn START to the next side'))
      await press(button(page, 'The 140° piece'))
    },
  },
  {
    id: 'skate-ramp',
    town: 'compass-point',
    submit: 'Try the jump',
    made: async (page) => {
      // 30 and 20 make the 50 degrees that the jump needs
      for (const angle of [30, 20])
        await press(button(page, `Put the ${String(angle)} degree wedge on the ramp`))
    },
  },
  {
    id: 'road-crew',
    town: 'compass-point',
    submit: 'Open the roads',
    made: async (page) => {
      // Where the field lies on its side (RC-01) its rows run down the screen, and the keys go by the screen.
      const [one, two] = await Promise.all([1, 2].map((i) => middle(button(page, `Pick up Blue’s grip ${String(i)}`)))) as [[number, number], [number, number]] // prettier-ignore
      const turned = Math.abs(two[1] - one[1]) > Math.abs(two[0] - one[0])
      const way = turned ? { up: 'right', right: 'down', left: 'up' } : { up: 'up', right: 'right', left: 'left' } // prettier-ignore
      const move = (to: keyof typeof way): Promise<void> =>
        press(button(page, `Move it ${way[to]}`))
      // Blue beside Red, along the row with two houses: from (2, 3), (5, 2) to (2, 1), (5, 1).
      await press(button(page, 'Pick up Blue’s grip 2'))
      await move('up')
      await press(button(page, 'Pick up Blue’s grip 1'))
      await move('up')
      await move('up')
      // Yellow across Red, down the column with the other two: from (7, 4), (11, 2) to (9, 4), (9, 2).
      await press(button(page, 'Pick up Yellow’s grip 1'))
      for (let i = 0; i < 2; i++) await move('right')
      await press(button(page, 'Pick up Yellow’s grip 2'))
      for (let i = 0; i < 2; i++) await move('left')
    },
  },
  {
    id: 'kite-shop',
    town: 'compass-point',
    submit: 'Hand it over',
    made: async (page) => {
      // the house is the lost one: it has parallel sides, a square corner and a wide one
      for (const asks of ['Any parallel sides?', 'Any square corners?', 'Any wide corners?'])
        await press(button(page, `Ask: ${asks}`))
      for (const kite of [
        '1: four sides, four square corners, two pairs of parallel sides, all sides equal',
        '2: three sides, three narrow corners, no pairs of parallel sides, two sides equal',
        '3: four sides, two narrow corners and two wide corners, two pairs of parallel sides, two sides equal and two sides equal',
        '4: three sides, one square corner and two narrow corners, no pairs of parallel sides, no sides equal',
      ])
        await press(button(page, `Turn over kite ${kite}`))
    },
  },
  {
    id: 'stained-glass',
    town: 'compass-point',
    submit: 'Let the sun in',
    made: async (page) => {
      // the butterfly: each pane as far from the line as its match, on the same row
      for (const [piece, place] of [
        ['Pick an orange piece', 'row 6, column 2'],
        ['Pick a blue piece', 'row 5, column 4'],
        ['Pick a pink piece', 'row 2, column 1'],
        ['Pick a pink piece', 'row 2, column 4'],
      ] as const) {
        await press(button(page, piece).first())
        await press(button(page, `Put it in ${place}`))
      }
    },
  },
]
for (const { id, town = 'hearthbake', submit: big = 'Submit', made } of SHOPS)
  eachFold(`SH §9: a round of the ${id}, played, and the next one @${id}`, async ({ page }) => {
    await page.goto(`./dev/#/worlds/4/towns/${town}/stalls/${id}/play`)
    const submit = button(page, big)
    // By its whole name: a place in a tag can be the next to stamp.
    const next = page.getByRole('button', { name: 'Next', exact: true })
    await expect(submit).toBeDisabled({ timeout: 30_000 })
    await roomForAFinger(page, `${id}, a new round`)
    await button(page, 'Learn how').tap()
    await expect(next).toBeVisible()
    await roomForAFinger(page, `${id}, its lesson`)
    // The lesson's own step in the history comes a moment after it. A step back before that would leave the page.
    await page.waitForFunction(() => (history.state as { mgIn?: number } | null)?.mgIn === 1)
    await page.goBack()
    await expect(submit).toBeVisible()
    await made(page)
    await expect(submit).toBeEnabled()
    await submit.tap()
    await expect(next).toBeVisible({ timeout: 60_000 })
    await roomForAFinger(page, `${id}, its result`)
    await button(page, 'Again').tap()
    await expect(submit).toBeDisabled()
    noErrors(page)
  })
