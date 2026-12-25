// Draws public/icons/ from art/icon.svg (specs/game-flow.md GF-01, specs/platform/web/README.md "Install").
// Usage: node scripts/icons.mjs   (needs Playwright's Chromium; the PNGs are committed, CI does not run this)
// The maskable icon keeps AST-3R inside the central safe zone (a circle of 80% of the width), so that a launcher can crop
// it to any shape, over the same sky.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync(new URL('../art/icon.svg', import.meta.url), 'utf8')
const from = svg.indexOf('<g class="lamp">')
const to = svg.lastIndexOf('</svg>')
if (from < 0 || to < 0) throw new Error('art/icon.svg has no lamp to start the drawing at')
const smaller = `${svg.slice(0, from)}<g transform="translate(256 268) scale(.76) translate(-256 -268)">${svg.slice(from, to)}</g></svg>`

const browser = await chromium.launch()
for (const [name, size, art] of [
  ['icon-192', 192, svg],
  ['icon-512', 512, svg],
  ['icon-maskable-512', 512, smaller],
  ['apple-touch-icon', 180, svg],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`,
  )
  await page.screenshot({ path: new URL(`../public/icons/${name}.png`, import.meta.url).pathname })
  await page.close()
}
await browser.close()
