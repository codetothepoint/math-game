// What the Kite Shop draws with: numbers, boxes, words and bubbles, as SVG text.
import { box, INK, path } from '../../town-games/draw.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import type { Point } from '../../town-games/stage.ts'

export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
/** How far along `t` is from a to b, from 0 to 1. */
export const part = (t: number, a: number, b: number): number => clamp((t - a) / (b - a), 0, 1)
export const ease = (t: number): number => t * t * (3 - 2 * t)
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const right = (r: Rect): number => r.x + r.w
export const foot = (r: Rect): number => r.y + r.h
export const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })
/** How far a point is from a box. */
export const from = (r: Rect, p: Point): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - right(r)), Math.max(r.y - p.y, 0, p.y - foot(r)))

export const PAPER = '#fffdf4'
export const WOOD = '#8a5426'
export const YES = '#2f9e44'
export const NO = '#d9652b'

export const wide = (words: string, size: number): number => widthOf(words, size, 700)
export const fitted = (words: string, most: number, w: number, least: number): number =>
  Math.max(least, Math.min(most, (most * w) / Math.max(1, wide(words, most))))
/** Words with their middle at the height y. */
export const text = (
  x: number,
  y: number,
  size: number,
  words: string,
  fill = INK,
  at: 'start' | 'middle' | 'end' = 'middle',
): string =>
  `<text x="${n(x)}" y="${n(y + size * 0.355)}" font-size="${n(size)}" text-anchor="${at}" fill="${fill}">${words}</text>`
/** As big as they go in so much room, in as many rows as it takes. */
export function rowsIn(
  words: string,
  w: number,
  h: number,
  most: number,
  least: number,
  rows = 9,
): { readonly size: number; readonly rows: readonly string[] } {
  let size = most
  let all = wrap(words, w, size)
  const over = (): boolean =>
    all.length > rows || all.length * size * 1.18 > h || all.some((t) => wide(t, size) > w)
  while (over() && size > least) {
    size = Math.max(least, size - 0.5)
    all = wrap(words, w, size)
  }
  // As even as so many rows can be, so that no row is a word by itself.
  for (let less = w - 6; less > 40; less -= 6) {
    const tighter = wrap(words, less, size)
    if (tighter.length > all.length || tighter.some((t) => wide(t, size) > w)) break
    all = tighter
  }
  return { size, rows: all }
}
export const block = (
  x: number,
  y: number,
  size: number,
  rows: readonly string[],
  fill = INK,
  at: 'start' | 'middle' = 'middle',
): string =>
  rows
    .map((t, i) => text(x, y + (i - (rows.length - 1) / 2) * size * 1.18, size, t, fill, at))
    .join('')

export const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${k.toFixed(2)}">${inner}</g>`
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`

/** A board or a card with its shadow. */
export const plate = (r: Rect, fill = PAPER, ink = WOOD, w = 3.4, round = 12): string =>
  box(r.x + 2, r.y + 5, r.w, r.h, round, { fill: 'rgba(50,30,20,.22)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, round, { fill, ink, w })
export const tick = (x: number, y: number, r: number): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${YES}" stroke="#155f27" stroke-width="2.2"/>` +
  path(`M${n(x - r * 0.45)} ${n(y)}l${n(r * 0.34)} ${n(r * 0.36)}l${n(r * 0.58)} ${n(-r * 0.72)}`, {
    ink: '#fff',
    w: r * 0.28,
  })
/** What somebody says, in a bubble as big as the words, with its tail to `to`: under it or at its left. */
export function bubble(r: Rect, to: Point, words: string, most: number, least: number): string {
  const pad = Math.max(7, most * 0.6)
  const set = rowsIn(words, r.w - 2 * pad, r.h - pad * 1.2, most, least)
  const w = Math.min(r.w, Math.max(...set.rows.map((t) => wide(t, set.size))) + 2 * pad + 2)
  const h = Math.min(r.h, set.rows.length * set.size * 1.18 + pad * 1.2)
  const under = to.y > foot(r) - 4
  const x = under ? clamp(to.x - w / 2, r.x, right(r) - w) : r.x
  const y = under ? foot(r) - h : r.y + (r.h - h) / 2
  const [tx, ty] = [clamp(to.x, x + 18, x + w - 18), clamp(to.y, y + 16, y + h - 16)]
  const tail = under
    ? `M${n(tx - 8)} ${n(y + h - 1.4)}L${n(tx + clamp(to.x - tx, -8, 8))} ${n(y + h + 11)}L${n(tx + 8)} ${n(y + h - 1.4)}`
    : `M${n(x + 1.4)} ${n(ty - 8)}L${n(x - 12)} ${n(ty + 2)}L${n(x + 1.4)} ${n(ty + 8)}`
  return (
    box(x, y, w, h, 12, { fill: '#e8f3fb', ink: '#2f6ea8', w: 2.6 }) +
    path(tail, { fill: '#e8f3fb', ink: '#2f6ea8', w: 2.6 }) +
    block(x + w / 2, y + h / 2, set.size, set.rows)
  )
}
