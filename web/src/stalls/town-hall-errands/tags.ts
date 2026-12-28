// What hangs on the string over Maryam's desk (specs/stalls/w04-town-hall-errands.md TE-01): a picture, a number and a word or
// two on every tag, and the order with its empty number.
import { widthOf, wrap } from '../bakery/view/writing.js'
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { at, goat, pig, villager } from './folk.ts'
import {
  apple,
  basket,
  boat,
  crate,
  flag,
  furrow,
  kite,
  note,
  pie,
  plate,
  pumpkin,
  table,
  wagon,
  type Holder,
} from './goods.ts'
import { TAG } from './plan.ts'
import type { Answer, Errand, Tag } from './rounds.ts'
import { unitOf } from './rounds.ts'
import { orderOf, reads, tagWords } from './words.ts'

/** A picture in a box: how wide and high it is, with its foot in the middle at 0, 0. */
interface Pic {
  readonly w: number
  readonly h: number
  readonly svg: string
}
const fit = (p: Pic, x: number, y: number, w: number, h: number, most = 2): string => {
  const k = Math.min(w / p.w, h / p.h, most)
  return at(x, y + (p.h * k) / 2, p.svg, k)
}
const filled = (h: Holder, what: (i: number) => string, from = 0): Pic => ({
  w: h.w + 6,
  h: h.h,
  svg: h.under + h.seats.map((s, i) => (i < from ? '' : at(s.x, s.y, what(i)))).join('') + h.over,
})
const side = (...all: readonly string[]): string => all.join('')

/** What stands beside a tag's number. */
export function picture(e: Errand, t: Tag): Pic {
  const unit = unitOf(e.kind)
  const crop = (i: number): string =>
    unit === 'pumpkins'
      ? pumpkin(false)
      : unit === 'apples'
        ? apple(false)
        : villager(i, { pose: 'sit' })
  switch (t.what) {
    case 'wagon':
      return filled(wagon(2, false), () => '')
    case 'boat':
      return { ...filled(boat(2), () => ''), h: 52 }
    case 'row':
      return {
        w: 118,
        h: 76,
        svg: side(at(-6, -34, filled(furrow(3), crop).svg), at(6, 0, filled(furrow(3), crop).svg)),
      }
    case 'basket':
      return { ...filled(basket(3), () => ''), h: 40 }
    case 'each':
      // One of what they come in, with some in it: a word beside it says whose number this is.
      if (e.come.way !== 'groups') return { w: 1, h: 1, svg: '' }
      switch (e.come.by) {
        case 'wagon':
          return filled(wagon(3, false, 0, false), (i) =>
            villager(i, { pose: 'sit', kid: i === 1 }),
          )
        case 'boat':
          return filled(boat(3), (i) => villager(i + 3, { pose: 'sit', kid: i === 1 }))
        case 'row':
          return filled(furrow(3), crop)
        case 'basket':
          return filled(basket(6), crop)
      }
      break
    case 'first':
      return unit === 'people'
        ? { w: 72, h: 66, svg: side(at(-19, 0, villager(8)), at(19, 0, villager(5))) }
        : { w: 34, h: 30, svg: unit === 'pumpkins' ? pumpkin(false) : apple(false) }
    case 'second':
      return unit === 'people'
        ? {
            w: 76,
            h: 56,
            svg: side(
              at(-20, 0, villager(2, { kid: true, pose: 'cheer' })),
              at(20, 0, villager(7, { kid: true })),
            ),
          }
        : { w: 34, h: 30, svg: unit === 'pumpkins' ? pumpkin(true) : apple(true) }
    case 'lot':
      return unit === 'people'
        ? {
            w: 100,
            h: 66,
            svg: side(
              at(-32, 0, villager(8)),
              at(32, 0, villager(3)),
              at(0, 3, villager(2, { kid: true })),
            ),
          }
        : {
            w: 82,
            h: 52,
            svg: side(
              at(-26, 0, crop(0)),
              at(26, 0, crop(1)),
              at(0, 0, crop(2)),
              at(-13, -19, crop(3)),
              at(13, -19, crop(4)),
            ),
          }
    case 'more':
      return unit === 'people'
        ? {
            w: 84,
            h: 68,
            svg: side(
              at(-20, -2, villager(3, { pose: 'walk' })),
              at(20, -2, villager(4, { pose: 'walk' })),
              path('M-42 -16h-9M-42 -28h-12M-42 -40h-9', { ink: '#a9997f', w: 3 }),
            ),
          }
        : { w: 78, h: 40, svg: side(at(-20, 0, crop(0)), at(20, 0, crop(1)), at(0, -2, crop(2))) }
    case 'fewer':
      return unit === 'people'
        ? home()
        : { w: 100, h: 82, svg: at(-12, 0, goat('glad', at(0, 8, crop(0), 0.9))) }
    case 'size':
      switch (e.kind) {
        case 'plates':
          return { w: 40, h: 26, svg: at(0, -10, plate(true, 18)) }
        case 'tables':
          return { ...filled(table(3), () => ''), h: 70 }
        case 'wagons':
          return filled(wagon(2, true), () => '')
        case 'crates':
          return filled(crate(6), crop, 6)
        case 'pies':
          return { ...filled(pie(6), () => ''), h: 34 }
      }
      break
    case 'songs':
      return {
        w: 76,
        h: 50,
        svg: side(
          note(-22, -24, '#e4573d', true),
          note(6, -32, '#fbc231'),
          note(26, -16, '#4b8fdc', true),
        ),
      }
    case 'flags':
      return {
        w: 84,
        h: 46,
        svg: side(flag(-34, 0, '#e4573d'), flag(-8, 0, '#fbc231'), flag(18, 0, '#4b8fdc')),
      }
    case 'kites':
      return { w: 76, h: 70, svg: side(kite(-16, -44, '#e8628f'), kite(20, -36, '#fbc231', -10)) }
  }
  return { w: 1, h: 1, svg: '' }
}
/** Two on their way home, under the moon. */
function home(): Pic {
  return {
    w: 104,
    h: 74,
    svg: side(
      path('M24 -2V-34L42 -50L60 -34V-2Z', { fill: '#f7d7b0', w: 3 }) +
        path('M18 -31L42 -53L66 -31', { ink: '#c8452f', w: 6 }) +
        path('M36 -2V-20H49V-2Z', { fill: '#8a5426', w: 2.6 }),
      path('M-34 -66a9 9 0 1 0 11 11a10 10 0 0 1 -11 -11Z', {
        fill: '#ffe07a',
        ink: '#c98706',
        w: 2.4,
      }),
      at(-26, 0, villager(8, { pose: 'wave' }), 0.86),
      at(4, 0, villager(3, { pose: 'walk' }), 0.86),
    ),
  }
}
/** What is on the order: the thing that is wanted. */
export function wantedPic(e: Errand): Pic {
  const unit = unitOf(e.kind)
  const crop = (): string => (unit === 'pumpkins' ? pumpkin() : apple())
  if (e.ask === 'left') return { w: 124, h: 54, svg: at(-20, 0, pig()) + at(44, 0, crop(), 1.15) }
  switch (e.kind) {
    case 'plates':
      return { w: 74, h: 40, svg: at(0, -16, plate(true, 34)) }
    case 'tables':
      return { ...filled(table(4), () => ''), h: 70 }
    case 'wagons':
      return filled(wagon(3, true), () => '')
    case 'crates':
      return filled(crate(6), crop)
    case 'pies':
      return filled(pie(6, true), crop)
  }
}

/** The same, in a box round x, y. */
export const wantedAt = (e: Errand, x: number, y: number, w: number, h: number): string =>
  fit(wantedPic(e), x, y, w, h)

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
function face(e: Errand, t: Tag): string {
  return (
    big(41, 50, 66, comma(t.n), 58) +
    fit(picture(e, t), 116, 49, 84, 72) +
    said(TAG.w / 2, 112, TAG.w - 14, tagWords(e, t), 26)
  )
}
/** An answer: only a number, in the player's ink, with what is left over beside it. */
export function answerTag(a: Answer): string {
  const text = reads(a)
  return (
    card('#e8f3ff', MADE) +
    path(`M14 ${String(TAG.h - 20)}H${String(TAG.w - 14)}`, { ink: '#a9cdf2', w: 5 }) +
    big(TAG.w / 2, TAG.h / 2 + 2, TAG.w - 26, text, 76, MADE)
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
