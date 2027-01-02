// Draws public/icons/ from art/icon.svg (specs/game-flow.md GF-01, specs/platform/web/README.md "Install"), and the developer
// build's in developer/icons/: the same robot in an orange evening, over a band that says DEV.
// Usage: node scripts/icons.mjs   (needs Playwright's Chromium; the PNGs are committed, CI does not run this)
// The maskable icon keeps AST-3R inside the central safe zone (a circle of 80% of the width), so that a launcher can crop
// it to any shape, over the same sky.
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync(new URL('../art/icon.svg', import.meta.url), 'utf8')
if (!svg.includes('<g class="lamp">'))
  throw new Error('art/icon.svg has no lamp to start the drawing at')
const shrunk = (svg) =>
  `${svg.slice(0, svg.indexOf('<g class="lamp">'))}<g transform="translate(256 268) scale(.76) translate(-256 -268)">${svg.slice(svg.indexOf('<g class="lamp">'), svg.lastIndexOf('</svg>'))}</g></svg>`
const BAND = `<path d="M-200 400H712v96H-200z" fill="#ffb02e" stroke="#13212c" stroke-width="12"/><g transform="translate(150 417)" fill="none" stroke="#13212c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0v62h18a31 31 0 0 0 0-62z"/><path d="M124 0H84v62h40M84 31h32"/><path d="M160 0l26 62L212 0"/></g>`
const developer = ['#1b2650>#8a3a12', '#24325f>#a44a17', '#31407a>#c0601f']
  .map((pair) => pair.split('>'))
  .reduce((all, [night, evening]) => all.replaceAll(night, evening), svg)
  .replace(/<\/svg>\s*$/, `${BAND}</svg>`)

const browser = await chromium.launch()
const sizes = (art) => [
  ['icon-192', 192, art],
  ['icon-512', 512, art],
  ['icon-maskable-512', 512, shrunk(art)],
  ['apple-touch-icon', 180, art],
]
mkdirSync(new URL('../developer/icons/', import.meta.url), { recursive: true })
for (const [folder, name, size, art] of [
  ...sizes(svg).map((icon) => ['public/icons', ...icon]),
  ...sizes(developer).map((icon) => ['developer/icons', ...icon]),
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`,
  )
  await page.screenshot({ path: new URL(`../${folder}/${name}.png`, import.meta.url).pathname })
  await page.close()
}
await browser.close()
