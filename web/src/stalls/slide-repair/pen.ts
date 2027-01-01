// What Slide Repair's drawings share: its inks, boxes with words in them, and how far things are from each other.
import { box, INK, path, word } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE } from '../shop/look.ts'

export { GIVEN, INK, MADE }
/** The dashed sides of a corner, and what is still broken. */
export const RED = '#d8362a'
export const GREEN = '#2f9e44'
export const GOLD = '#ffc93c'
export const BLUE = '#3f8fdc'
export const SLICE = 'rgba(95,178,240,.5)'
/** Each piece on the cart has one: what it is made of, its darker side, and what is written in it. */
export const TINTS = [
  ['#f59a3c', '#c96d12', '#8a4300'],
  ['#3fb6a8', '#1f857a', '#0b544c'],
  ['#f0788f', '#c04562', '#8c1d3a'],
  ['#a685e2', '#7553b8', '#4d2e92'],
  ['#8cc63f', '#5f9420', '#3a6409'],
  ['#f2c230', '#c08d0c', '#7a5500'],
] as const
/** What the player bends on the bench. */
export const OWN = ['#e4573d', '#a8341f', '#8a2312'] as const

export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const pt = (p: Point): string => `${n(p.x)} ${n(p.y)}`
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 ? '' : ` scale(${String(Math.round(k * 1000) / 1000)})`}">${inner}</g>`
export const fade = (k: number, inner: string): string =>
  k >= 0.999 ? inner : k <= 0.001 ? '' : `<g opacity="${k.toFixed(2)}">${inner}</g>`
export const inside = (r: Rect, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by
export const away = (r: Rect, p: Point): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
export const wide = (text: string, size: number): number => widthOf(text, size, 700)
/** How far a point is from a line between two others. */
export function offLine(p: Point, a: Point, b: Point): number {
  const [x, y] = [b.x - a.x, b.y - a.y]
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)))
  return Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t)
}

/** A name on a small board: how big the board is, and the board. */
export const tagSize = (text: string, size: number): readonly [w: number, h: number] => [
  wide(text, size) + size * 1.1,
  size * 1.62,
]
export function tag(
  x: number,
  y: number,
  text: string,
  size: number,
  {
    fill = '#fffaf0',
    edge = '#8a5426',
    ink = INK,
  }: { fill?: string; edge?: string; ink?: string } = {},
): string {
  const [w, h] = tagSize(text, size)
  return (
    box(x - w / 2, y - h / 2, w, h, h * 0.32, { fill, ink: edge, w: 2.8 }) +
    word(x, y + size * 0.355, size, text, ink)
  )
}
/** Words in as few rows as they go in, in the middle of a box, as big as they can be. */
export function note(r: Rect, text: string, most: number, least = 12, ink = INK): string {
  let size = most
  let rows = wrap(text, r.w, size)
  const over = (): boolean =>
    rows.length * size * 1.2 > r.h || rows.some((t) => wide(t, size) > r.w)
  while (over() && size > least) {
    size = Math.max(least, size - 0.5)
    rows = wrap(text, r.w, size)
  }
  // No word alone in the last row, where it can be helped.
  for (let w = r.w - 8; w > r.w * 0.5; w -= 8) {
    const tight = wrap(text, w, size)
    if (tight.length > rows.length) break
    rows = tight
  }
  const top = r.y + (r.h - rows.length * size * 1.2) / 2
  return rows
    .map((t, i) => word(r.x + r.w / 2, top + size * (0.94 + i * 1.2), size, t, ink))
    .join('')
}
/** A tick that says a part is right. */
export const tick = (x: number, y: number, r: number): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${GREEN}" stroke="#12521f" stroke-width="${n(r * 0.2)}"/>` +
  path(
    `M${n(x - r * 0.45)} ${n(y + r * 0.04)}l${n(r * 0.32)} ${n(r * 0.36)}l${n(r * 0.6)} ${n(-r * 0.74)}`,
    {
      ink: '#fff',
      w: r * 0.28,
    },
  )
/** Replaces what is in a group only when it is something else. */
const was = new WeakMap<Element, string>()
export function patch(g: Element, inner: string): void {
  if (was.get(g) === inner) return
  was.set(g, inner)
  g.innerHTML = inner
}
