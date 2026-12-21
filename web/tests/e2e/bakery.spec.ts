// specs/stalls/w04-bakery.md §16 and §17 (acceptance), specs/harness.md H-22 to H-25: the Bakery
// in a phone-sized Chromium, on the folded and unfolded Fold shapes (specs/platform/target-
// screens.md), whichever Playwright project runs it.
import { expect, test, type Page } from '@playwright/test'

const STALL = './#/worlds/4/towns/hearthbake/stalls/bakery'
const PLAY = `${STALL}/play`
const FOLDED = { width: 927, height: 400 }
const UNFOLDED = { width: 923, height: 867 }
const UPRIGHT = { width: 412, height: 839 }

const heading = (page: Page) => page.getByRole('heading', { level: 1 })

/** CSP violations show up as console errors; the game must cause none. */
function watchConsole(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

async function startOver(page: Page, level?: number): Promise<void> {
  await page.goto(STALL)
  await expect(heading(page)).toHaveText('Bakery')
  const over = page.getByTestId('builder-start-over')
  await over.click()
  await over.click()
  if (level !== undefined) await page.getByTestId(`builder-level-${String(level)}`).click()
}

async function noSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

async function trayFits(page: Page): Promise<void> {
  const tray = await page.getByTestId('tray').boundingBox()
  const width = page.viewportSize()?.width ?? 0
  expect(tray).not.toBeNull()
  expect((tray?.x ?? 0) + (tray?.width ?? 0)).toBeLessThanOrEqual(width + 0.5)
  const pieces = await page.locator('.bk-tray .bk-piece').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect()
      return { right: r.right, w: r.width, h: r.height }
    }),
  )
  for (const p of pieces) {
    expect(p.right).toBeLessThanOrEqual(width + 0.5)
    expect(p.w).toBeGreaterThanOrEqual(56) // tier-adventure §3.3
    expect(p.h).toBeGreaterThanOrEqual(56)
  }
  await noSidewaysScroll(page)
}

test('acceptance 1: Built stalls lists the Bakery; its Stall screen has Play and Builder', async ({
  page,
}) => {
  await page.goto('./#/built')
  await expect(page.getByRole('heading', { name: 'World 4: River Valley' })).toBeVisible()
  await page.getByRole('link', { name: /Bakery/ }).click()
  await expect(heading(page)).toHaveText('Bakery')
  await expect(page.getByRole('link', { name: 'Play' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Builder' })).toBeVisible()
  await expect(page.getByText('Not built yet')).toHaveCount(0)
})

for (const [name, size] of [
  ['folded', FOLDED],
  ['unfolded', UNFOLDED],
] as const) {
  test(`acceptance 2, 3, 5 (${name}): Play fills the window, a round reaches Next batch, Leave returns`, async ({
    page,
  }) => {
    const errors = watchConsole(page)
    await page.setViewportSize(size)
    await startOver(page)
    await page.getByRole('link', { name: 'Play' }).click()
    // H-24: the game fills the window; no harness bar or path.
    await expect(page.getByTestId('bakery')).toBeVisible()
    await expect(page.locator('.bar')).toHaveCount(0)
    const canvas = await page.locator('canvas.bk-canvas').boundingBox()
    expect(canvas?.width).toBeCloseTo(size.width, 0)
    expect(canvas?.height).toBeCloseTo(size.height, 0)
    // Ada gives the job with a caption.
    await expect(page.getByTestId('caption')).not.toBeEmpty()
    await trayFits(page)
    // CV-12, BK-76: the real caption and control rectangles clear the keeper and the result.
    await expect(page.getByTestId('bakery')).toHaveAttribute('data-keepout', 'clear')

    // Fill, undo, Into the bowl.
    const commit = page.getByTestId('commit')
    await expect(commit).toBeDisabled()
    await page.getByTestId('source').click()
    await page.getByTestId('source').click()
    await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(2)
    await page.locator('.bk-slot.bk-filled').first().click()
    await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(1)
    await commit.click()
    // The oven result, the jug, then Next batch.
    await expect(page.getByTestId('panel')).toBeVisible({ timeout: 15000 })
    await expect(page.getByTestId('next')).toBeVisible({ timeout: 15000 })
    await expect(page.locator('.bk-jug-line')).toHaveCount(1)
    await expect(page.getByTestId('bakery')).toHaveAttribute('data-keepout', 'clear')
    await page.getByTestId('next').click()
    await expect(page.getByTestId('panel')).toBeHidden()
    await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(0)
    await trayFits(page)

    // Leave mid-round goes back one step, to the Stall screen (H-24, BK-79).
    await page.getByTestId('source').click()
    await page.getByTestId('leave').click()
    await expect(heading(page)).toHaveText('Bakery')
    expect(page.url()).toMatch(/\/stalls\/bakery$/)
    await expect(page.getByTestId('bakery')).toHaveCount(0)
    expect(errors).toEqual([])
  })
}

test('the widest tray (level 3: 12 slots and the basket) fits folded without sideways scrolling', async ({
  page,
}) => {
  await page.setViewportSize(FOLDED)
  await startOver(page, 3)
  await page.getByRole('link', { name: 'Play' }).click()
  await expect(page.locator('[data-testid="slot"]')).toHaveCount(12)
  await expect(page.getByTestId('source')).toHaveAttribute('aria-label', 'The egg basket')
  await trayFits(page)
  await page.setViewportSize(UNFOLDED)
  await trayFits(page)
})

test('acceptance 6: started at level 5, a round offers two or three measures', async ({ page }) => {
  await page.setViewportSize(FOLDED)
  await startOver(page, 5)
  await page.getByRole('link', { name: 'Play' }).click()
  const measures = page.locator('.bk-measure')
  const n = await measures.count()
  expect(n).toBeGreaterThanOrEqual(2)
  expect(n).toBeLessThanOrEqual(3)
  await page.getByTestId('source').click()
  await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(0) // BK-31: pick a measure first
  await measures.first().click()
  await expect(measures.first()).toHaveAttribute('aria-pressed', 'true')
  await page.getByTestId('source').click()
  await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(1)
})

test('acceptance 5: Menu mid-bake goes Home in one tap', async ({ page }) => {
  await page.setViewportSize(FOLDED)
  await startOver(page)
  await page.getByRole('link', { name: 'Play' }).click()
  await page.getByTestId('source').click()
  await page.getByTestId('commit').click()
  await page.getByTestId('menu').click()
  await expect(heading(page)).toHaveText('Math Game')
  await expect(page.getByTestId('bakery')).toHaveCount(0)
})

test('H-24: opened on its own address, Leave turns the step into the Stall screen', async ({
  page,
}) => {
  await page.setViewportSize(FOLDED)
  await page.goto(PLAY)
  await expect(page.getByTestId('bakery')).toBeVisible()
  await page.getByTestId('leave').click()
  await expect(heading(page)).toHaveText('Bakery')
  expect(page.url()).toMatch(/\/stalls\/bakery$/)
  await page.goBack()
  expect(page.url()).not.toContain('/math-game/')
})

test('BK-74: held upright, the turn-sideways message with Menu, Leave and the caption', async ({
  page,
}) => {
  await page.setViewportSize(UPRIGHT)
  await startOver(page)
  await page.getByRole('link', { name: 'Play' }).click()
  await expect(page.getByText('Turn the phone sideways to play.')).toBeVisible()
  await expect(page.getByTestId('menu')).toBeVisible()
  await expect(page.getByTestId('leave')).toBeVisible()
  await expect(page.getByTestId('tray')).toBeHidden()
  await noSidewaysScroll(page)
  // No new round starts until the window turns.
  await page.setViewportSize(FOLDED)
  await expect(page.getByTestId('tray')).toBeVisible()
  await expect(page.getByText('Turn the phone sideways to play.')).toBeHidden()
  const caption = page.getByTestId('caption')
  await expect(caption).not.toBeEmpty()
  // Turned upright mid-line: the line Ada is saying stays readable.
  await page.setViewportSize(UPRIGHT)
  await expect(page.getByText('Turn the phone sideways to play.')).toBeVisible()
  await expect(caption).toBeVisible()
  await expect(caption).not.toBeEmpty()
  await page.setViewportSize(FOLDED)
  await page.getByTestId('leave').click()
  await expect(heading(page)).toHaveText('Bakery')
})

test('BK-74: turned upright mid-bake, the bake plays out behind the message; nothing new starts', async ({
  page,
}) => {
  await page.setViewportSize(FOLDED)
  await startOver(page)
  await page.getByRole('link', { name: 'Play' }).click()
  await page.getByTestId('source').click()
  await page.getByTestId('commit').click()
  await page.setViewportSize(UPRIGHT)
  await expect(page.getByText('Turn the phone sideways to play.')).toBeVisible()
  await expect(page.getByTestId('tray')).toBeHidden()
  await expect(page.getByTestId('panel')).toBeHidden()
  // The bake and the why step (about 5 s) run on behind the message.
  await page.waitForTimeout(9000)
  await page.setViewportSize(FOLDED)
  // Turned back: the why step is already done and the round waits for Next batch.
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 1000 })
  await expect(page.getByTestId('panel')).toBeVisible()
  await expect(page.locator('.bk-jug-line')).toHaveCount(1)
  await page.getByTestId('next').click()
  await expect(page.getByTestId('panel')).toBeHidden()
  await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(0)
})

test('BK-111: with reduced motion a round still reaches Next batch', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize(FOLDED)
  await startOver(page)
  await page.getByRole('link', { name: 'Play' }).click()
  await page.getByTestId('source').click()
  await page.getByTestId('commit').click()
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 3000 })
})

test('acceptance 7: offline, the installed app plays the Bakery', async ({ page, context }) => {
  await page.setViewportSize(FOLDED)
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
    await page.goto(PLAY)
    await page.reload()
    await expect(page.getByTestId('bakery')).toBeVisible()
    // The plate came from the precache: the scene's art loads offline.
    const loaded = await page.evaluate(async () => {
      const img = [...performance.getEntriesByType('resource')].some((e) =>
        e.name.includes('/assets/plate-'),
      )
      return img
    })
    expect(loaded).toBe(true)
    await page.getByTestId('source').click()
    await expect(page.locator('.bk-slot.bk-filled')).toHaveCount(1)
  } finally {
    await context.setOffline(false)
  }
})
