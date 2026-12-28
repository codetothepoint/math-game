// What hangs on the string over Maryam's desk (specs/stalls/w04-town-hall-errands.md TE-01): a picture, a number and a word or
// two on every tag, and the order with its empty number.
import { widthOf, wrap } from '../bakery/view/writing.js'
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { fit, picture, ROOM, wantedPic } from './pictures.ts'
import { at } from './folk.ts'
import { TAG } from './plan.ts'
import type { Answer, Errand, Tag } from './rounds.ts'
import { orderOf, reads, tagWords } from './words.ts'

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

const card = (fill: string, ink: string): string =>
  box(3, 5, TAG.w, TAG.h, 18, { fill: 'rgba(60,40,30,.25)', w: 0 }) +
  box(0, 0, TAG.w, TAG.h, 18, { fill, ink, w: 5 })
/** A tag of the story, its corner at 0, 0. `away`: only what it leaves on the string while it is in the machine. */
export function tag(e: Errand, t: Tag, away = false): string {
  if (away)
    return (
      box(0, 0, TAG.w, TAG.h, 18, { fill: '#d9e4cf', ink: '#9fb08f', w: 5 }) +
      `<g opacity=".38">${face(e, t)}</g>`
    )
  return card('#fffaf0', '#8a5426') + face(e, t)
}
const faces = new WeakMap<Tag, string>()
/** Its number and its words over a picture of as many (TE-08). It is drawn once: a crowd is a lot to draw. */
function face(e: Errand, t: Tag): string {
  const kept = faces.get(t)
  if (kept !== undefined) return kept
  const text = comma(t.n)
  const size = text.length > 1 ? 47 : 58
  const wide = widthOf(text, size, 700)
  const from = 15 + wide + 7
  const w = TAG.w - 8 - from
  const drawn =
    big(15 + wide / 2, 32, wide + 1, text, size) +
    said(from + w / 2, 32, w, tagWords(e, t), 25) +
    fit(picture(e, t), TAG.w / 2, 99.5, ROOM.w, ROOM.h, 1.6)
  faces.set(t, drawn)
  return drawn
}
/** What holds a tag to its string: its middle at 0, 0 is on the tag's edge. */
export const peg = (x: number, y: number, k = 1): string =>
  at(
    x,
    y,
    box(-7, -28, 14, 33, 5, { fill: '#e2ac6c', ink: '#5d3312', w: 3.6 }) +
      path('M-5 -12h10', { ink: '#5d3312', w: 3 }),
    k,
  )
/**
 * An answer: only a number, in the player's ink, with what is left over beside it. It lies loose on the slot, a little askew,
 * with the peg that it will hang by: something to pick up.
 */
export function answerTag(a: Answer): string {
  const text = reads(a)
  const [w, h] = [TAG.w, TAG.h]
  return (
    `<g transform="rotate(-3 ${String(w / 2)} ${String(h / 2)})">` +
    box(5, 13, w, h, 18, { fill: 'rgba(8,30,28,.45)', w: 0 }) +
    box(0, 0, w, h, 18, { fill: '#e8f3ff', ink: MADE, w: 6 }) +
    path(`M16 ${String(h - 20)}H${String(w - 16)}`, { ink: '#a9cdf2', w: 5 }) +
    big(w / 2, h / 2 + 2, w - 26, text, 76, MADE) +
    peg(w / 2, 0, 1.25) +
    '</g>'
  )
}
/** Where a number goes: the same shape as a tag, with nothing in it. */
export const hole = (r: Rect, ink = '#b9a68a', fill = 'rgba(255,255,255,.55)'): string =>
  box(r.x, r.y, r.w, r.h, Math.min(18, r.h * 0.16), {
    fill,
    ink,
    w: 5,
    more: 'stroke-dasharray="11 11"',
  })

/** The order while it is tried out: its picture and the player's number, small, at the top right. */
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

/** The order's sheet, with its words and its picture. What stands in its number is drawn over it. */
export function sheet(e: Errand, r: Rect, picH: number): string {
  const { x, y, w, h } = r
  const size = Math.min(35, w * 0.135)
  const text = orderOf(e)
  const mid = x + w / 2
  return (
    box(x + 5, y + 8, w, h, 16, { fill: 'rgba(60,40,30,.28)', w: 0 }) +
    box(x, y, w, h, 16, { fill: '#fff3c4', ink: '#c98706', w: 6 }) +
    path(`M${String(x + 18)} ${String(y + 14)}H${String(x + w - 18)}`, { ink: '#fffbe9', w: 6 }) +
    oval(mid, y + 3, 11, 11, { fill: '#e4573d', w: 4 }) +
    oval(mid - 3, y - 1, 3, 3, { fill: '#ffb8a8', w: 0 }) +
    said(mid, y + 26 + size * 0.98, w - 26, text, size) +
    fit(wantedPic(e), mid, y + 34 + size * 2.1 + picH / 2, w - 44, picH, 1.7)
  )
}
