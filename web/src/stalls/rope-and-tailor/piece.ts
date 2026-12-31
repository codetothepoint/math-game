// The rope that an order has been given, as a button that puts it back on the roll (specs/stalls/w04-rope-and-tailor.md RO-17), and
// the arrow that says so.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, text, wide } from './ink.ts'
import { clamp, rect, right } from './plan.ts'
import type { Job } from './rounds.ts'
import { count, LABELS } from './words.ts'

/** A length that was cut, wound up. */
const coil = (unit: Job['unit']): string => {
  const [fill, edge] = unit === 'inch' ? ['#ecc184', '#6b4019'] : ['#ec5f92', '#7d1f45']
  return (
    path('M8 9Q16 15 15 5', { ink: edge, w: 7 }) +
    path('M8 9Q16 15 15 5', { ink: fill, w: 3.4 }) +
    oval(0, 0, 12.5, 11, { ink: edge, w: 9.6 }) +
    oval(0, 0, 12.5, 11, { ink: fill, w: 5.6 }) +
    `<ellipse rx="12.5" ry="11" fill="none" stroke="#b67c3c" stroke-width="5" stroke-dasharray="1.6 4.4"/>`
  )
}
const BACK = '#7a4a12'
/** An arrow that turns back: what a tap takes off again. On a dark round of its own where there is no word with it. */
export const undo = (alone: boolean): string =>
  (alone ? oval(0, 0, 10, 10, { fill: BACK, ink: '#fffaf0', w: 2 }) : '') +
  path('M-5.4 -2.4H1.6A3.7 3.7 0 0 1 1.6 5H-2.6M-2 -6L-5.6 -2.4L-2 1.2', {
    ink: alone ? '#fffaf0' : BACK,
    w: 2.5,
  })

/**
 * RO-17: the rope that an order has been given: a button that puts it back, and says so. `hot`: one of them has to be put back.
 * `order`: whose it is, where the button is all of the picture and has room for that.
 */
export function pieceSvg(
  all: Rect,
  piece: number,
  unit: Job['unit'],
  hot: boolean,
  order: string | null,
): string {
  // A finger has all of it, and it is drawn clear of the order over it.
  const by = hot ? 1 : 0
  const b = rect(all.x + by, all.y + 3 + by, all.w - 2 * by, all.h - 3 - 2 * by)
  const words = count(piece, unit)
  const mid = b.y + (b.h - 5) / 2
  const y = mid + (order ? 9 : 0)
  const least = Math.max(wide(words, 14), wide(LABELS.back, 14) + 17)
  // On a narrow one they are a little smaller, and the arrow is left out.
  const tight = least > b.w - 6
  const small = Math.min(14, (14 * (b.w - 12)) / Math.max(wide(words, 14), wide(LABELS.back, 14)))
  // The coil is there where it leaves room for the words.
  const spare = b.w - 14 - least
  const cs = spare < 38 ? 0 : clamp(spare / 48, 0.74, 1)
  const from = b.x + (cs ? 40 * cs + 12 : 7)
  const room = right(b) - 7 - from
  const size = clamp((18 * room) / wide(words, 18), 14, b.h > 52 ? 18 : 16)
  const x = cs ? from : b.x + (b.w - least) / 2
  return (
    box(b.x, b.y + 5, b.w, b.h - 5, 13, { fill: '#a8691c', w: 3 }) +
    box(b.x, b.y, b.w, b.h - 5, 13, { fill: hot ? '#ffcf33' : '#ffe39b', w: 3 }) +
    // A ring round it, in a color that nothing else there has.
    (hot ? box(b.x - 2.5, b.y - 2.5, b.w + 5, b.h + 5, 15, { ink: '#f2711c', w: 3.6 }) : '') +
    (order ? text(b.x + b.w / 2, mid - 18, 14, order, '#123c60') : '') +
    (cs ? at(b.x + 20 * cs + 3, y - 1, coil(unit), cs) : '') +
    (tight
      ? text(b.x + b.w / 2, y - 8.5, small, words, INK) +
        text(b.x + b.w / 2, y + 9, small, LABELS.back, BACK)
      : text(x, y - 8.5, size, words, INK, 'start') +
        at(x + 6, y + 9, undo(false)) +
        text(x + 17, y + 9, 14, LABELS.back, BACK, 'start'))
  )
}
