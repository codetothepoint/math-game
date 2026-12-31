// Science Fair's ledger and the buttons that write in it (specs/stalls/w04-science-fair.md SN-03).
import { box, path, word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { button, buttonAt, type Hue } from './ribbon.ts'
import {
  CUT,
  DARK,
  GIVEN,
  GLOW,
  inches,
  MADE,
  n,
  part,
  pencil,
  at,
  sizeIn,
  slotBox,
  slotSays,
  SOFT,
  tickMark,
  words,
} from './pen.ts'
import type { Book, Line, Plan } from './plan.ts'
import { LETTERS, type Eighths, type Fair } from './rounds.ts'
import { simplest, SIGN } from './words.ts'
import type { Slot } from './work.ts'

export interface LineLook {
  readonly slot: Slot | null
  /** What somebody else wrote. */
  readonly given: Eighths | null
  readonly lit: boolean
  /** Its letter is a tile that goes to the plot: still here, or gone there. */
  readonly tile: 'none' | 'here' | 'gone' | 'waits'
  readonly ribbon: Hue | null
  readonly ticked: boolean
  /** Something in hand can be let go here. */
  readonly hot: boolean
}
/** A letter's tile, its middle at 0, 0. */
export const tile = (
  r: { readonly w: number; readonly h: number },
  letter: string,
  fill = '#fff',
  ink = '#1463a8',
): string =>
  box(-r.w / 2, -r.h / 2, r.w, r.h, 6, { fill, ink, w: 2.8 }) +
  word(0, Math.min(r.w, r.h) * 0.31, Math.min(r.w * 0.86, r.h * 0.74), letter, ink)

function line(l: Line, i: number, look: LineLook): string {
  const { all: r, letter, slot } = l
  const mid = r.y + r.h / 2
  const name = LETTERS[i] ?? ''
  const [lx, sx] = [letter.x + letter.w / 2, slot.x + slot.w / 2]
  const size = sizeIn(slot.h, 20)
  return (
    (look.hot || look.lit
      ? box(r.x - 3, r.y + 1.5, r.w + 6, r.h - 3, 8, {
          fill: look.lit ? '#ffe89a' : '#fff3c9',
          ink: look.lit ? '#d58a00' : '#e0b040',
          w: 2.6,
        })
      : '') +
    path(`M${n(r.x)} ${n(r.y + r.h)}h${n(r.w)}`, { ink: '#dccaa8', w: 1.6 }) +
    words(r.x + 2, mid, 14.5, SIGN.plant, DARK) +
    (look.tile === 'none'
      ? word(lx, mid + 6.4, 18, name, DARK)
      : look.tile === 'gone' || look.tile === 'waits'
        ? `<g opacity="${look.tile === 'gone' ? '.35' : '.75'}">${at(lx, mid, tile(letter, name, '#f3ead6', '#7a6a5a'))}</g>`
        : at(lx, mid, tile(letter, name))) +
    (look.given === null
      ? slotBox(slot, look.lit) + slotSays(sx, mid, look.slot, size)
      : inches(sx, mid, look.given, size, GIVEN)) +
    words(r.x + r.w - 2, mid, 14, SIGN.inches, DARK, 'end') +
    (look.lit && !look.slot ? at(slot.x + slot.w * 0.36, mid + 9, pencil, 0.8) : '') +
    (look.ribbon ? button(buttonAt(r).x, buttonAt(r).y, look.ribbon) : '') +
    (look.ticked ? tickMark(slot.x + slot.w + 4, r.y + 7, 0.72) : '')
  )
}
export function bookArt(b: Book, f: Fair, looks: readonly LineLook[]): string {
  const { all: r, head } = b
  const mid = r.x + r.w / 2
  const y = r.y + head / 2 + 1.5
  const pages = (s: -1 | 1): string => {
    const [a, c] = [mid, s < 0 ? r.x + 4 : r.x + r.w - 4]
    return path(
      `M${n(a)} ${n(r.y + 8)}Q${n(a + s * 14)} ${n(r.y + 1)} ${n(a + s * 34)} ${n(r.y + 2)}H${n(c)}V${n(r.y + r.h - 5)}H${n(a + s * 34)}Q${n(a + s * 14)} ${n(r.y + r.h - 6)} ${n(a)} ${n(r.y + r.h - 1)}Z`,
      { fill: '#fffaea', ink: '#6e3c17', w: 2.6 },
    )
  }
  const split = f.given > 0
  return (
    box(r.x + 2, r.y + 5, r.w, r.h, 9, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(r.x - 1, r.y - 2, r.w + 2, r.h + 4, 9, { fill: '#b5402e', ink: '#5e170d', w: 3 }) +
    pages(-1) +
    pages(1) +
    path(`M${n(mid)} ${n(r.y + 9)}V${n(r.y + r.h - 4)}`, { ink: '#cdb890', w: 3 }) +
    (split
      ? words(r.x + 10, y, 14, SIGN.done, SOFT) +
        words(r.x + r.w - 10, y, 14, SIGN.still, SOFT, 'end')
      : '') +
    box(mid - 33, r.y - 6, 66, 24, 7, { fill: '#b5402e', ink: '#5e170d', w: 2.6 }) +
    word(mid, r.y + 11, 15, SIGN.ledger, '#fff3d6') +
    CUT +
    b.lines.map((l, i) => (looks[i] ? line(l, i, looks[i]) : '')).join(CUT)
  )
}

const key = (r: Rect, on: boolean, live: boolean, inner: string): string =>
  '<g>' +
  box(r.x, r.y + 4, r.w, r.h - 4, 10, {
    fill: on ? '#8a5a00' : live ? '#1c3c5a' : '#54708a',
    w: 0,
  }) +
  box(r.x, r.y + (on ? 2 : 0), r.w, r.h - 5, 10, {
    fill: on ? GLOW : live ? '#ffffff' : '#a9c0d3',
    ink: on ? '#8a5a00' : '#345d80',
    w: 2.8,
  }) +
  inner +
  '</g>'
export function padArt({ keys, frame }: Plan, now: Slot, live: boolean): string {
  const { pad } = frame
  const board =
    box(pad.x - 5, pad.y - 1, pad.w + 10, pad.h + 9, 13, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(pad.x - 5, pad.y - 4, pad.w + 10, pad.h + 8, 13, { fill: '#3f719c', ink: '#1c3c5a', w: 3 })
  return (
    board +
    CUT +
    [SIGN.whole, SIGN.parts]
      .map((name, k) => {
        const list = keys[k] ?? []
        const top = list[0]?.y ?? pad.y
        return (
          words(pad.x + 3, top - 9, 14, name, '#ffffff') +
          CUT +
          list
            .map((r, i) => {
              const on = live && (k === 0 ? now.w === i : now.p === i + 1)
              const mid = r.y + (r.h - 5) / 2 + (on ? 2 : 0)
              const ink = live ? MADE : '#54708a'
              const [a, b] = simplest(i + 1)
              return key(
                r,
                on,
                live,
                k === 0
                  ? word(r.x + r.w / 2, mid + 8.8, 25, String(i), ink)
                  : part(r.x + r.w / 2, mid, a, b, 18.5, ink),
              )
            })
            .join(CUT)
        )
      })
      .join(CUT)
  )
}
