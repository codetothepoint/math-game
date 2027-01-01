// The colors and small helpers that the drawings of Surveyor's Tent share (specs/stalls/w04-surveyors-tent.md).
import { box, INK, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'

export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const n2 = (v: number): string => String(Math.round(v * 1000) / 1000)
/** Moved, sized and turned. */
export const at = (x: number, y: number, inner: string, k = 1, turn = 0, flip = false): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 && !flip ? '' : ` scale(${n2(flip ? -k : k)} ${n2(k)})`}">${inner}</g>`
export const see = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${n2(k)}">${inner}</g>`
/** SV-01: each landmark's string, and its darker edge. */
export const STRING = ['#e4573d', '#2f7ec4', '#8d63c9'] as const
export const STRING_DARK = ['#8c2413', '#154c80', '#4c2a84'] as const
export const PALE = ['#fde3da', '#dcebf8', '#eadff8'] as const
/** What a turn is drawn in (EU-05). */
export const SLICE = { fill: 'rgba(104, 182, 236, .46)', edge: '#1f78b8' } as const
export const WOOD = '#8a5426'
/** A name on a small board, its middle at x, y. */
export function name(x: number, y: number, size: number, text: string, edge = '#6e3c17'): string {
  const w = widthOf(text, size, 700) + size * 0.72
  return (
    box(x - w / 2, y - size * 0.62, w, size * 1.24, size * 0.42, {
      fill: '#fffaf0',
      ink: edge,
      w: 2.2,
    }) + word(x, y + size * 0.35, size, text, '#3a2414')
  )
}
/** The tick of a part that went well (PT-04). */
export const tick = (x: number, y: number, r: number, t = 1): string =>
  see(
    Math.min(1, t * 2),
    at(
      x,
      y,
      `<circle r="10" fill="#2f9e44" stroke="#165a25" stroke-width="2.4"/>` +
        path('M-4.6 .4L-1.2 4L4.8 -3.4', { ink: '#fff', w: 3.1 }),
      (r / 10) * (0.5 + 0.5 * Math.min(1, t)),
    ),
  )
export { INK }
