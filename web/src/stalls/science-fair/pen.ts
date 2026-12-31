// What Science Fair's drawings share: numbers of inches as a ruler names them, words set in rows, and its colors.
import { box, path, word } from '../../town-games/draw.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import type { Eighths } from './rounds.ts'
import { simplest } from './words.ts'
import type { Slot } from './work.ts'

export { GIVEN, MADE }
export const DARK = '#2b2230'
export const SOFT = '#6a5a62'
/** The string, and everything that marks where a tip stands. */
export const RED = '#d8362a'
/** What is waited for. */
export const GLOW = '#ffc93c'
export const TEAMS = [
  { fill: '#ffd6cf', ink: '#b3261a', deep: '#e2513f' },
  { fill: '#cfe4fb', ink: '#1a4f8f', deep: '#3d86d6' },
] as const

export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const at = (x: number, y: number, inner: string, k = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)})${k === 1 ? '' : ` scale(${String(Math.round(k * 1000) / 1000)})`}">${inner}</g>`
export const fade = (k: number, inner: string): string =>
  k >= 0.999 ? inner : k <= 0.001 ? '' : `<g opacity="${k.toFixed(2)}">${inner}</g>`
export const inside = (r: Rect, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by
/** How far a point is from a box. */
export const away = (r: Rect, p: Point): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
export const wide = (text: string, size: number): number => widthOf(text, size, 700)

/** A fraction whose two numbers stand as near its line as they can, so that they can be big in a low line of the ledger. */
export function part(
  x: number,
  y: number,
  top: number,
  bottom: number,
  size: number,
  ink = GIVEN,
): string {
  const gap = size * 0.07 + 1.2
  const w = size * (Math.max(String(top).length, String(bottom).length) * 0.3 + 0.16)
  return (
    word(x, y - gap, size, String(top), ink) +
    path(`M${n(x - w)} ${n(y)}h${n(2 * w)}`, { ink, w: Math.max(1.8, size * 0.1) }) +
    word(x, y + gap + size * 0.71, size, String(bottom), ink)
  )
}
/** So many of a part, with the wholes in front. */
function mixed(
  x: number,
  y: number,
  top: number,
  bottom: number,
  size: number,
  ink: string,
): string {
  const [w, p] = [Math.floor(top / bottom), top % bottom]
  if (p === 0) return sign(x, y, String(w), size * 1.35, ink)
  if (w === 0) return part(x, y, p, bottom, size, ink)
  return (
    sign(x - size * 0.52, y, String(w), size * 1.35, ink) +
    part(x + size * 0.5, y, p, bottom, size, ink)
  )
}
/** A height with its middle at x, y. */
export function inches(x: number, y: number, h: Eighths, size: number, ink = GIVEN): string {
  const [a, b] = simplest(h)
  return mixed(x, y, a, b, size, ink)
}
/** How wide that is. */
export function inchesWide(h: Eighths, size: number): number {
  const [a, b] = simplest(h)
  if (b === 1) return size * 0.8
  return a < b ? size * 0.96 : size * 1.96
}
/** The same in eighths: 2 2/8. */
export const inEighths = (x: number, y: number, h: Eighths, size: number, ink = GIVEN): string =>
  mixed(x, y, h, 8, size, ink)
/** The biggest letters whose fractions fit in a slot so high, with air over and under them. */
export const sizeIn = (high: number, most: number): number => Math.min(most, (high - 11) / 1.56)
/** What a slot says so far. */
export function slotSays(x: number, y: number, s: Slot | null, size: number, ink = MADE): string {
  if (!s || (s.w === null && s.p === null)) return ''
  if (s.p === null) return sign(x, y, String(s.w), size * 1.35, ink)
  // A 0 that was written stands there. None is needed, and without it nothing is missing.
  if (s.w === 0)
    return (
      sign(x - size * 0.52, y, '0', size * 1.35, ink) +
      part(x + size * 0.5, y, ...simplest(s.p), size, ink)
    )
  return inches(x, y, (s.w ?? 0) * 8 + s.p, size, ink)
}
/** Words in as few rows as fit in `w`, the block's middle at x, y. */
export function rows(
  x: number,
  y: number,
  w: number,
  size: number,
  text: string,
  ink = DARK,
  lead = 1.18,
): { readonly svg: string; readonly high: number; readonly many: number } {
  // `wrap` measures lighter letters than these.
  const all = wrap(text, w / 1.035, size)
  const top = y - ((all.length - 1) * size * lead) / 2
  return {
    svg: all.map((t, i) => word(x, top + i * size * lead + size * 0.355, size, t, ink)).join(''),
    high: all.length * size * lead,
    many: all.length,
  }
}
/** Words that begin, end or have their middle at x, with their middle at y. */
export const words = (
  x: number,
  y: number,
  size: number,
  text: string,
  ink = DARK,
  end: 'start' | 'middle' | 'end' = 'start',
): string =>
  `<text x="${n(x)}" y="${n(y + size * 0.355)}" font-size="${n(size)}" text-anchor="${end}" fill="${ink}">${text}</text>`

/** A card on the table. */
export const card = (r: Rect, fill = '#fffdf4', ink = '#8a5426', rx = 12): string =>
  box(r.x + 2, r.y + 4, r.w, r.h, rx, { fill: 'rgba(70,40,30,.2)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, rx, { fill, ink, w: 3 })
/** An empty place to write in, or one with something in it. `lit`: the buttons write here. */
export function slotBox(r: Rect, lit: boolean, pale = false): string {
  return (
    (lit
      ? box(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10, { fill: 'rgba(255,201,60,.55)', w: 0 })
      : '') +
    box(r.x, r.y, r.w, r.h, 7, {
      fill: pale ? 'rgba(255,255,255,.55)' : '#fff',
      ink: lit ? '#d58a00' : '#b9a58c',
      w: lit ? 3.4 : 2.4,
      ...(lit || pale ? {} : { more: 'stroke-dasharray="5 5"' }),
    })
  )
}
export const tickMark = (x: number, y: number, k = 1): string =>
  at(
    x,
    y,
    `<circle r="10" fill="#2f9e44" stroke="#145c26" stroke-width="2.4"/>` +
      path('M-4.6 0.4L-1.2 4L5 -3.6', { ink: '#fff', w: 3.4 }),
    k,
  )
/** A pencil that writes at 0, 0. */
export const pencil =
  path('M0 0L4 -9L24 -29L31 -22L11 -2Z', { fill: '#ffcf33', ink: '#7a4a08', w: 2.6 }) +
  path('M0 0L4 -9L11 -2Z', { fill: '#f6d9a8', ink: '#7a4a08', w: 2.2 }) +
  path('M24 -29L31 -22L35 -26Q36 -30 32 -33Q29 -34 28 -33Z', {
    fill: '#f27f93',
    ink: '#7a4a08',
    w: 2.4,
  })

/** Between two pieces of a drawing: as it changes, only those that are different are drawn again. */
export const CUT = '\u0001'
const kept = new WeakMap<Element, string[]>()
export function patch(g: SVGGElement, svg: string): void {
  const was = kept.get(g) ?? []
  const now = svg.split(CUT)
  while (g.childElementCount > now.length) g.lastElementChild?.remove()
  now.forEach((piece, i) => {
    let node = g.children[i]
    if (!node) {
      node = g.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g')
      g.append(node)
    } else if (was[i] === piece) return
    node.innerHTML = piece
  })
  kept.set(g, now)
}
