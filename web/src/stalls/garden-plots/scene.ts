// The things of Garden Plots as they stand in the scene (specs/stalls/w04-garden-plots.md §2, §4): a tray with its number and the
// player's math, a row along the fence, and the pictures on the shelf.
import { box, oval, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import { ease } from '../../town-games/stage.ts'
import { mole } from './critters.ts'
import { bedBox, hole, holeAt, type Grid } from './garden.ts'
import {
  at,
  bloom,
  crowd,
  planted,
  seedling,
  standIn,
  stands,
  trayBox,
  type Look,
  type Seat,
  type Stand,
} from './plants.ts'
import type { Plan } from './plan.ts'
import { holes, type Bed } from './rounds.ts'
import { FOUND, times } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
/** Letters as big as go in a width and a height. */
export const fit = (text: string, w: number, h: number, most = 200): number =>
  Math.min(most, h * 0.82, w / Math.max(0.1, widthOf(text, 100, 700) / 100))

/** How many seedlings a tray has: a board with one of them and the number. */
export function board(r: Rect, n: number, lit = false): string {
  const text = String(n)
  const icon = r.w < 100 ? 0 : Math.min(r.h * 0.84, r.w * 0.36)
  const gap = icon ? 6 : 0
  const size = fit(text, r.w - icon - gap - 14, r.h - 4, 72)
  const w = widthOf(text, size, 700)
  const x = r.x + (r.w - icon - w - gap) / 2
  return (
    box(r.x + 3, r.y + 5, r.w, r.h, 13, { fill: 'rgba(40,30,20,.24)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 13, { fill: '#fff3d0', ink: lit ? MADE : '#8a5426', w: lit ? 5 : 4 }) +
    (icon ? at(x + icon / 2, r.y + r.h / 2 + icon * 0.12, icon / 52, seedling(1)) : '') +
    sign(x + icon + gap + w / 2, r.y + r.h / 2, text, size, GIVEN)
  )
}
/** The player's bed as math, in their ink, beside one of its holes. */
export function math(r: Rect, text: string): string {
  const icon = r.w < 190 ? 0 : Math.min(r.h * 0.66, r.w * 0.22)
  const gap = icon ? 9 : 0
  const size = fit(text, r.w - icon - gap - 17, r.h - 6, 60)
  const w = widthOf(text, size, 700)
  const x = r.x + (r.w - icon - w - gap) / 2
  return (
    box(r.x + 3, r.y + 5, r.w, r.h, 13, { fill: 'rgba(40,30,20,.24)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 13, { fill: '#fffdf4', ink: MADE, w: 4 }) +
    (icon ? at(x + icon / 2, r.y + r.h / 2, icon / 40, hole) : '') +
    sign(x + icon + gap + w / 2, r.y + r.h / 2, text, size, MADE)
  )
}

export interface TrayLook {
  readonly lit?: boolean
  readonly gone?: number
  readonly look?: Look
  /** How high each of them is in the air. */
  readonly up?: (s: Seat) => number
}
/** A tray with who is still in it. The tray's own corner is where its rectangle's is. */
export const trayAt = (
  r: Rect,
  n: number,
  seed: number,
  { lit = false, gone = 0, look, up }: TrayLook = {},
): string =>
  `<g transform="translate(${f(r.x)} ${f(r.y)})">${trayBox(r.w, r.h, lit)}${crowd(standIn(n, r.w, r.h, seed), gone, look, up)}</g>`
/** GP-01: a tray with only its number to be seen, on its front. */
export const tagged = (r: Rect, n: number, lit = false): string =>
  `<g transform="translate(${f(r.x)} ${f(r.y)})">${trayBox(r.w, r.h, lit)}</g>` +
  board({ x: r.x + 10, y: r.y + 9, w: r.w - 20, h: r.h - 20 }, n, lit)
export const standOf = (r: Rect, n: number, seed: number): Stand => standIn(n, r.w, r.h, seed)

/** The row of squares along the fence: `n` of them, all of the strip's length but its ends. */
export function rowGrid(r: Rect, n: number, from = r.x + 14, to = r.x + r.w - 14): Grid {
  const c = Math.min((to - from) / n, r.h * 0.76)
  return { x: from + (to - from - c * n) / 2, y: r.y + (r.h - c) / 2, c, rows: 1, cols: n }
}

// ── the shelf (GP-19) ──
export const MOST = 6
/** Where the pictures stand on the shelf: room for six, in one row or two. */
export function cardsOn(r: Rect): Rect[] {
  const rows = r.w / r.h > 4.4 ? 1 : 2
  const each = MOST / rows
  const gap = 10
  const w = (r.w - 24 - gap * (each - 1)) / each
  const h = (r.h - 14 * rows - 8) / rows
  return Array.from({ length: MOST }, (_, i) => ({
    x: r.x + 12 + (i % each) * (w + gap),
    y: r.y + 4 + Math.floor(i / each) * (h + 14),
    w,
    h,
  }))
}
export const shelfBoard = (r: Rect): string => {
  const rows = r.w / r.h > 4.4 ? 1 : 2
  const h = (r.h - 14 * rows - 8) / rows
  let boards = ''
  for (let i = 0; i < rows; i++)
    boards += box(r.x - 4, r.y + 2 + i * (h + 14) + h, r.w + 8, 14, 5, {
      fill: '#f0b566',
      ink: '#6e3c17',
      w: 4,
    })
  return (
    box(r.x, r.y - 5, r.w, r.h - 2, 10, { fill: '#c98546', ink: '#6e3c17', w: 4 }) +
    path(
      Array.from(
        { length: Math.floor(r.w / 74) },
        (_, i) => `M${f(r.x + 60 + i * 74)} ${f(r.y)}V${f(r.y + r.h - 12)}`,
      ).join(''),
      { ink: '#a9682f', w: 3 },
    ) +
    boards
  )
}
/** GP-19: what the shelf is for, over the places that nothing is about to stand in, for as long as it fits there. */
export function shelfLabel(r: Rect, many: number, least: number): string {
  const [a, z] = [cardsOn(r)[Math.max(many + 1, MOST / 2)], cardsOn(r).at(-1)]
  if (!a || !z) return ''
  const w = z.x + z.w - a.x
  const size = fit(FOUND, w - 16, a.h * 0.6, 34)
  return size < least ? '' : sign(a.x + w / 2, a.y + a.h / 2, FOUND, size, '#4a2810')
}
/** A picture of a bed with its math. `turn` runs from 0 to 1 and turns it over once. */
export function card(r: Rect, bed: Bed, turn = 0, lit = false, ticked = false): string {
  const text = times(bed)
  const size = Math.min(r.h * 0.34, (r.w - 14) / (text.length * 0.56))
  const [pw, ph] = [r.w - 18, r.h - size * 1.24 - 12]
  const c = Math.min(pw / bed.cols, ph / bed.rows)
  const g: Grid = {
    ...bed,
    c,
    x: r.x + (r.w - c * bed.cols) / 2,
    y: r.y + 8 + (ph - c * bed.rows) / 2,
  }
  let dots = ''
  for (let i = 0; i < bed.rows; i++)
    for (let j = 0; j < bed.cols; j++)
      dots += `M${f(g.x + (j + 0.5) * c)} ${f(g.y + (i + 0.5) * c)}h.1`
  const k = Math.cos(turn * Math.PI * 2)
  const face =
    k >= 0
      ? box(g.x, g.y, c * bed.cols, c * bed.rows, 2, { fill: '#8f5b35', ink: '#6e3c17', w: 5 }) +
        box(g.x, g.y, c * bed.cols, c * bed.rows, 2, { ink: '#e8b368', w: 2 }) +
        path(dots, { ink: ticked ? '#8fe06a' : '#2b170b', w: Math.max(2, c * 0.46) }) +
        sign(r.x + r.w / 2, r.y + r.h - size * 0.68, text, size, MADE)
      : path(`M${f(r.x + 16)} ${f(r.y + r.h / 2)}H${f(r.x + r.w - 16)}`, { ink: '#e3d3ad', w: 6 })
  const mid = r.x + r.w / 2
  return (
    `<g transform="translate(${f(mid)} 0) scale(${Math.max(0.05, Math.abs(k)).toFixed(3)} 1) translate(${f(-mid)} 0)">` +
    box(r.x, r.y, r.w, r.h, 9, { fill: '#fffdf4', ink: lit ? MADE : '#8a5426', w: lit ? 5 : 3.6 }) +
    face +
    '</g>'
  )
}
/** Where the next picture will stand, or a tray stood. */
export const empty = (r: Rect, ink = '#fff3da'): string =>
  box(r.x + 2, r.y + 2, r.w - 4, r.h - 6, 9, {
    fill: 'rgba(255,253,244,.34)',
    ink,
    w: 3.4,
    more: 'stroke-dasharray="9 9"',
  })

/** What stands in the squares of a bed: sprouts, or once `open` is over 0, flowers. */
export function growing(g: Grid, many: number, open = 0, names = 0): string {
  let s = ''
  for (let i = 0; i < many; i++) {
    const x = g.x + ((i % g.cols) + 0.5) * g.c
    const y = g.y + (Math.floor(i / g.cols) + 0.5) * g.c
    s += at(x, y, g.c / 50, open > 0 ? bloom(i + names, open) : planted(i + names))
  }
  return s
}
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))
/** Something that moves by itself: `look` says what it is made from, so that it is only drawn when that is different. */
export interface Sprite {
  readonly id: string
  readonly look: string
  readonly svg: () => string
  /** Where it is, as SVG has it. */
  readonly at: string
}
export const drawn = (all: readonly Sprite[]): string =>
  all.map((o) => `<g transform="${o.at}">${o.svg()}</g>`).join('')
/** A mole in every hole of a bed that no seedling has, one after another. */
export function molesIn(p: Grid, n: number, b: Bed, up: number, seed: number): Sprite[] {
  const many = holes(b) - n
  return Array.from({ length: Math.max(0, many) }, (_, m) => {
    const i = n + m
    const late = (m / many) * 0.45
    const k = clamp01((up - late) / 0.3)
    // Up, a little too far, and then a polite hat.
    const out = Math.min(1, k < 1 ? ease(k) * (1 + 0.25 * Math.sin(k * Math.PI)) : 1)
    const tip = m % 3 === 0 ? Math.sin(clamp01((up - late - 0.3) / 0.25) * Math.PI) : 0
    return {
      id: `mole ${String(i)}`,
      look: [out.toFixed(2), tip.toFixed(2)].join(),
      svg: () => mole(i + seed, out, tip),
      at: stands(...holeAt(p, Math.floor(i / b.cols), i % b.cols), p.c / 47),
    }
  })
}
/** A small bed as it is drawn in a corner of something. */
export const smallBed = (g: Grid): string => bedBox(g, g.rows, g.cols)

/** A round green tick, for what went well (PT-04). */
export const tick = (x: number, y: number, r: number, pop = 1): string =>
  pop <= 0
    ? ''
    : `<g transform="translate(${f(x)} ${f(y)}) scale(${(Math.min(1, pop) * (1 + 0.5 * Math.sin(Math.min(1, pop) * Math.PI))).toFixed(2)})">` +
      oval(0, 0, r, r, { fill: '#2f9e44', ink: '#14532a', w: 3.4 }) +
      path(`M${f(-r * 0.45)} 0L${f(-r * 0.1)} ${f(r * 0.38)}L${f(r * 0.5)} ${f(-r * 0.36)}`, {
        ink: '#fff',
        w: r * 0.26,
      }) +
      '</g>'
/** GP-19: the bed that is there from the start is one of them, and counts already. */
export const doneTick = (q: Plan, sign: Rect): string =>
  tick(sign.x + sign.w - 3, sign.y + 4, 11 * Math.max(1, q.dp * 0.8))
