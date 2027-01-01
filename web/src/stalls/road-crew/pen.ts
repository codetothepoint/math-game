// The colors and small helpers that the drawings of Road Crew share (specs/stalls/w04-road-crew.md).
import { box, INK, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Hue } from './geo.ts'

export interface Spot {
  readonly x: number
  readonly y: number
}
export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const n2 = (v: number): string => String(Math.round(v * 1000) / 1000)
/** Moved, sized and turned. */
export const at = (x: number, y: number, inner: string, k = 1, turn = 0, flip = false): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 && !flip ? '' : ` scale(${n2(flip ? -k : k)} ${n2(k)})`}">${inner}</g>`
export const see = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${n2(k)}">${inner}</g>`
export const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y)
export const mix = (a: Spot, b: Spot, t: number): Spot => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})
/** A straight stretch. */
export const stretch = (a: Spot, b: Spot): string => `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`

/** RC-02: each road's color, and its darker one. */
export const COLOR: Readonly<Record<Hue, string>> = {
  Red: '#ea5a41',
  Blue: '#3c8fd6',
  Yellow: '#ffc93c',
  Green: '#37a862',
  Purple: '#9a68d6',
  Bridge: '#d99a56',
}
export const DARK: Readonly<Record<Hue, string>> = {
  Red: '#8c2413',
  Blue: '#154c80',
  Yellow: '#8a5a06',
  Green: '#14582f',
  Purple: '#4c2a84',
  Bridge: '#6e3c17',
}
/** What a proper word is written in (EU-07). */
export const TERM = '#1463a8'
/** A rule that is kept. */
export const KEPT = '#2f9e44'
export const PALE = '#fffdf4'

/** A name on a small board, its middle at x, y. */
export function name(
  x: number,
  y: number,
  size: number,
  text: string,
  { edge = '#6e3c17', ink = '#3a2414', fill = '#fffaf0' } = {},
): string {
  const w = nameWide(text, size)
  return (
    box(x - w / 2, y - size * 0.66, w, size * 1.32, size * 0.42, { fill, ink: edge, w: 2.4 }) +
    word(x, y + size * 0.35, size, text, ink)
  )
}
export const nameWide = (text: string, size: number): number =>
  widthOf(text, size, 700) + size * 0.9
/** The tick of a rule that is kept (PT-04). */
export const tick = (x: number, y: number, r: number, t = 1): string =>
  see(
    Math.min(1, t * 2),
    at(
      x,
      y,
      `<circle r="10" fill="${KEPT}" stroke="#165a25" stroke-width="2.2"/>` +
        path('M-4.6 .4L-1.2 4L4.8 -3.4', { ink: '#fff', w: 3.1 }),
      (r / 10) * (0.5 + 0.5 * Math.min(1, t)),
    ),
  )
/** Where a tick will be. */
export const ring = (x: number, y: number, r: number): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fff" stroke="#b9a68a" stroke-width="2.2" stroke-dasharray="${n(r * 0.55)} ${n(r * 0.5)}"/>`
export { INK }
