import { freshState, serializeState } from '../../src/stalls/warehouse-floor/logic/index.ts'
const WF = serializeState({ ...freshState(), stars: 2 })
import { test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
mkdirSync('pics', { recursive: true })
const S = { land: { width: 924, height: 412 }, tall: { width: 412, height: 924 }, open: { width: 924, height: 891 } }
const save = (where: object, progress: object, stalls: object = {}) => JSON.stringify({ v: 1, where, stand: null, stalls, aside: {}, progress })
const P = (grade: number, more: object = {}) => ({ grade, well: [], opened: [], news: [], ...more })
test.use({ deviceScaleFactor: 2 })
test.setTimeout(240_000)
async function begin(page: Page, text: string | null) {
  await page.addInitScript((t) => { if (t && !localStorage.getItem('x')) { localStorage.setItem('x', '1'); localStorage.setItem('mg-game', t) } }, text)
  await page.goto('./')
  await page.waitForTimeout(700)
  await page.mouse.click(200, 200)
  await page.getByRole('button', { name: 'Explore' }).waitFor()
}
const shot = (page: Page, name: string) => page.screenshot({ path: `pics/${name}.png` })
for (const [way, size] of Object.entries(S)) {
  test(`grades ${way}`, async ({ page }) => {
    await page.setViewportSize(size)
    await begin(page, null)
    await page.getByRole('button', { name: 'New' }).click()
    await page.waitForTimeout(500)
    await shot(page, `grades-${way}`)
  })
  test(`chart ${way}`, async ({ page }) => {
    await page.setViewportSize(size)
    await begin(page, save({ place: 'stars' }, P(4)))
    await page.getByRole('button', { name: 'Resume' }).click()
    await page.locator('#up[aria-label="Back to the start menu"]').waitFor({ timeout: 60_000 })
    await page.waitForTimeout(1500)
    await shot(page, `chart-${way}`)
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.waitForTimeout(300)
    await shot(page, `menu-${way}`)
    await page.getByRole('button', { name: 'Change' }).click()
    await page.waitForTimeout(300)
    await shot(page, `change-${way}`)
    await page.getByRole('button', { name: /^Grade 9/ }).click()
    for (let i = 0; i < 5; i++) { await page.waitForTimeout(500); await shot(page, `trip-${way}-${i}`) }
    await page.getByRole('button', { name: 'Land here' }).waitFor({ timeout: 60_000 })
    await page.waitForTimeout(900)
    await shot(page, `there-${way}`)
  })
  test(`map ${way}`, async ({ page }) => {
    await page.setViewportSize(size)
    await begin(page, save({ place: 'valley', spot: 'spaceport' }, P(4, { well: ['loading-dock'] })))
    await page.getByRole('button', { name: 'Resume' }).click()
    await page.locator('#up[aria-label="Back to the star chart"]').waitFor({ timeout: 60_000 })
    await page.waitForTimeout(1200)
    await shot(page, `map-${way}`)
    await page.getByRole('button', { name: /^Fourfair/ }).click({ force: true })
    await page.waitForTimeout(1500)
    await shot(page, `card-${way}`)
  })
  test(`news ${way}`, async ({ page }) => {
    await page.setViewportSize(size)
    await begin(page, save({ place: 'town', town: 'port-ledger', stall: 'warehouse-floor' }, P(4, { well: ['loading-dock', 'harbor-board'] }), { 'warehouse-floor': WF }))
    await page.getByRole('button', { name: 'Resume' }).click()
    const out = page.locator('#up[aria-label="Back to town"]')
    await out.waitFor({ timeout: 60_000 })
    await page.waitForTimeout(600)
    await out.click()
    await page.waitForFunction(() => { const r = document.querySelector('.game')?.shadowRoot; return r && !r.getElementById('news')?.classList.contains('gone') }, null, { timeout: 30_000 })
    await page.waitForTimeout(700)
    await shot(page, `news-${way}`)
  })
}
