// Words and numbers that are made to fit, and the slip with the player's number while it is tried out
// (specs/stalls/w04-town-hall-errands.md §3).
import { widthOf, wrap } from '../bakery/view/writing.js'
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { fit, wantedPic } from './pictures.ts'
import type { Errand } from './rounds.ts'

/** Words on one row or two, as big as they fit, with their middle at x, y. */
export function said(
  x: number,
  y: number,
  w: number,
  text: string,
  size: number,
  fill = GIVEN,
  rows = 2,
): string {
  let s = size
  let lines = wrap(text, w / 1.08, s)
  while ((lines.length > rows || lines.some((l) => widthOf(l, s, 700) > w)) && s > size * 0.6) {
    s -= 0.5
    lines = wrap(text, w / 1.08, s)
  }
  // As narrow as it goes in as many rows, so that no row is a word by itself.
  for (let less = w / 1.08 - 6; lines.length > 1 && less > 30; less -= 6) {
    const tighter = wrap(text, less, s)
    if (tighter.length > lines.length) break
    lines = tighter
  }
  return lines
    .map((l, i) => sign(x, y + (i - (lines.length - 1) / 2) * s * 1.06, l, s, fill))
    .join('')
}
/** A number as big as fits. */
export const big = (
  x: number,
  y: number,
  w: number,
  text: string,
  size: number,
  fill = GIVEN,
): string =>
  sign(x, y, text, Math.min(size, (size * w) / Math.max(1, widthOf(text, size, 700))), fill)

/** What is wanted and the player's number, small, at the top right. */
export function slip(
  e: Errand,
  n: number,
  right: boolean,
  { play, view, shape }: Layout,
  show: number,
): string {
  if (show <= 0) return ''
  const w = 176
  // Beside the button at the top, where there is room there.
  const x =
    shape === 'tall'
      ? play.x + play.w - w - 2
      : view.right - view.safe.right * view.dp - 66 * view.dp - w
  const y = shape === 'tall' ? play.y + 4 : view.top + (view.safe.top + 6) * view.dp
  const h = 72
  const tick = right
    ? oval(x + 6, y + h - 4, 21, 21, { fill: '#2f9e44', ink: '#fff', w: 4 }) +
      path(`M${String(x - 3)} ${String(y + h - 3)}l7 7l13 -15`, { ink: '#fff', w: 6 })
    : ''
  return (
    box(x + 4, y + 5, w, h, 14, { fill: 'rgba(60,40,30,.25)', w: 0 }) +
    box(x, y, w, h, 14, { fill: '#fff3c4', ink: '#c98706', w: 5 }) +
    fit(wantedPic(e), x + 52, y + h / 2, 82, h - 20) +
    box(x + 100, y + 11, w - 112, h - 22, 10, { fill: '#e8f3ff', ink: MADE, w: 4 }) +
    big(x + 100 + (w - 112) / 2, y + h / 2, w - 124, comma(n), 44, MADE) +
    tick
  )
}
