// Science Fair's ledger and the buttons that write in it (specs/stalls/w04-science-fair.md SN-03).
import { box, path, word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { button, type Hue } from './ribbon.ts'
import {
  CUT,
  DARK,
  GIVEN,
  GLOW,
  inches,
  MADE,
  n,
  part,
  inchesWide,
  pencil,
  at,
  sizeIn,
  slotBox,
  slotSays,
  SOFT,
  tickMark,
  wide,
  words,
} from './pen.ts'
import type { Book, Line, Plan, Tray } from './plan.ts'
import { LETTERS, type Eighths, type Fair } from './rounds.ts'
import { simplest, SIGN, unitOf } from './words.ts'
import { valueOf, type Slot } from './work.ts'

export interface LineLook {
  readonly slot: Slot | null
  /** What somebody else wrote. */
  readonly given: Eighths | null
  readonly lit: boolean
  readonly ribbon: Hue | null
  readonly ticked: boolean
  /** Something in hand can be let go here. */
  readonly hot: boolean
}
/** A letter's tile, its middle at 0, 0. */
export const tile = (
  r: { readonly w: number; readonly h: number },
  letter: string,
  { fill, ink, text }: { readonly fill: string; readonly ink: string; readonly text: string },
): string => {
  const size = Math.min(r.w * 1.02, r.h * 0.82)
  return (
    box(-r.w / 2, -r.h / 2, r.w, r.h, Math.min(9, r.w * 0.26), { fill, ink, w: 2.6 }) +
    word(0, size * 0.355, size, letter, text)
  )
}
/** A letter that can be moved, and one that stays where it is. */
export const MOVES = { fill: '#2f7fd0', ink: '#123f76', text: '#fff' } as const
export const STAYS = { fill: '#fffaea', ink: '#7a6a5a', text: DARK } as const

/** Where the letter of "Plant A" ends. */
const LETTER = 56

function line(l: Line, i: number, look: LineLook, strips: boolean): string {
  const { all: r, slot, pin } = l
  const mid = r.y + r.h / 2
  const name = LETTERS[i] ?? ''
  const sx = slot.x + slot.w / 2
  const size = look.given !== null && strips ? Math.min(19, (r.h - 4) / 1.56) : sizeIn(slot.h, 21)
  return (
    (look.hot || look.lit
      ? box(r.x, r.y + 0.5, r.w, r.h - 1, 9, {
          fill: look.lit ? '#ffe89a' : '#fff3c9',
          ink: look.lit ? '#d58a00' : '#e0b040',
          w: 2.4,
        })
      : '') +
    (strips
      ? word(r.x + 24, mid + 7, 20, name, DARK)
      : // The ribbon has the place of the word before the letter.
        (look.ribbon ? '' : words(r.x + 6, mid, 14.5, SIGN.plant, DARK)) +
        words(r.x + LETTER, mid, 14.5, name, DARK, 'end')) +
    (look.given === null
      ? slotBox(slot, look.lit) + slotSays(sx, mid, look.slot, size)
      : inches(sx, mid, look.given, size, GIVEN)) +
    (strips
      ? ''
      : words(
          r.x + r.w - 6 - wide(SIGN.inches, 14),
          mid,
          14,
          unitOf(look.given ?? valueOf(look.slot)),
          DARK,
        )) +
    (look.lit && !look.slot ? at(slot.x + slot.w * 0.32, mid + 11, pencil, 0.86) : '') +
    (look.ribbon ? button(pin.x, pin.y, look.ribbon, strips ? 0.42 : 0.52) : '') +
    (look.ticked
      ? tickMark(strips && look.given !== null ? r.x + r.w - 7 : slot.x + slot.w, slot.y + 3, 0.72)
      : '')
  )
}
export function bookArt(b: Book, f: Fair, looks: readonly LineLook[]): string {
  const { all: r, heads } = b
  const mid = r.x + r.w / 2
  const page = (s: -1 | 1): string => {
    const [a, c] = [mid, s < 0 ? r.x + 4 : r.x + r.w - 4]
    return path(
      `M${n(a)} ${n(r.y + 8)}Q${n(a + s * 14)} ${n(r.y + 1)} ${n(a + s * 34)} ${n(r.y + 2)}H${n(c)}V${n(r.y + r.h - 5)}H${n(a + s * 34)}Q${n(a + s * 14)} ${n(r.y + r.h - 6)} ${n(a)} ${n(r.y + r.h - 1)}Z`,
      { fill: '#fffaea', ink: '#6e3c17', w: 2.6 },
    )
  }
  // Two pages with a line for each, or one with a row for those who are measured and a row for those who aren't.
  const paper = heads
    ? box(r.x + 4, r.y + 2, r.w - 8, r.h - 6, 5, { fill: '#fffaea', ink: '#6e3c17', w: 2.6 }) +
      path(`M${n(r.x + 12)} ${n(heads[1] - 12)}H${n(r.x + r.w - 12)}`, { ink: '#dccaa8', w: 2.2 }) +
      [SIGN.done, SIGN.yours]
        .map((name, k) => words(r.x + 12, heads[k as 0 | 1], 14.5, name, SOFT))
        .join('') +
      [f.given - 1, f.heights.length - 1]
        .map((i) => {
          const last = b.lines[i]?.all
          return last ? words(last.x + last.w + 5, last.y + last.h / 2, 14, SIGN.inches, DARK) : ''
        })
        .join('')
    : page(-1) +
      page(1) +
      path(`M${n(mid)} ${n(r.y + 9)}V${n(r.y + r.h - 4)}`, { ink: '#cdb890', w: 3 })
  return (
    box(r.x + 2, r.y + 5, r.w, r.h, 9, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(r.x - 1, r.y - 2, r.w + 2, r.h + 4, 9, { fill: '#b5402e', ink: '#5e170d', w: 3 }) +
    paper +
    box(mid - 34, r.y - 5, 68, 23, 7, { fill: '#b5402e', ink: '#5e170d', w: 2.6 }) +
    word(mid, r.y + 11.5, 15, SIGN.ledger, '#fff3d6') +
    CUT +
    b.lines.map((l, i) => (looks[i] ? line(l, i, looks[i], heads !== null) : '')).join(CUT)
  )
}

export interface CellLook {
  readonly height: Eighths | null
  /** Its letter is on the plot, or in hand, or waits here. */
  readonly where: 'plot' | 'hand' | 'here'
  readonly picked: boolean
}
/** SN-16: the letters with their heights: those that are still to go to the plot, and paler, those that are there. */
export function trayArt(t: Tray, looks: readonly CellLook[]): string {
  const { all: r, head } = t
  const mid = r.x + r.w / 2
  const placed = looks.every((l, i) => l.where === 'plot' || !t.cells[i])
  return (
    box(r.x + 2, r.y + 5, r.w, r.h + 2, 12, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(r.x - 1, r.y - 3, r.w + 2, r.h + 7, 12, { fill: '#e6b87a', ink: '#6e3c17', w: 3 }) +
    box(r.x + 6, r.y + head - 3, r.w - 12, r.h - head - 1, 8, {
      fill: '#fff6dd',
      ink: '#b98a52',
      w: 2.4,
    }) +
    words(mid, r.y + head / 2 - 2, 19, placed ? SIGN.placed : SIGN.tray, DARK, 'middle') +
    CUT +
    t.cells
      .map((c, i) => {
        const look = looks[i]
        if (!c || !look) return ''
        const { all: q, tile: a } = c
        const [x, y] = [a.x + a.w / 2, a.y + a.h / 2]
        const name = LETTERS[i] ?? ''
        const hole = box(a.x, a.y, a.w, a.h, 12, {
          fill: 'rgba(255,255,255,.6)',
          ink: '#c4a67c',
          w: 2.4,
          more: 'stroke-dasharray="6 6"',
        })
        const from = a.x + a.w + (a.w > 52 ? 14 : 8)
        if (look.height === null)
          return (
            hole +
            word(x, y + 11, 30, name, DARK) +
            SIGN.unknown.map((said, k) => words(from, y + (k ? 9 : -9), 14.5, said, SOFT)).join('')
          )
        const size = Math.min(a.w > 52 ? 28 : 22, q.h * 0.33)
        const long = inchesWide(look.height, size)
        const there = look.where === 'plot'
        const ink = there ? PALE.text : GIVEN
        const height =
          inches(from + long / 2 + (long < size ? 2 : 0), y, look.height, size, ink) +
          words(
            from + long + (a.w > 52 ? 10 : 6),
            y,
            a.w > 52 ? 20 : 14.5,
            unitOf(look.height),
            there ? PALE.text : DARK,
          )
        if (look.where === 'hand') return hole + height
        if (there)
          return at(x, y, bigTile(a.w, name, PALE)) + check(a.x + a.w - 5, a.y + 6) + height
        return (
          (look.picked ? box(a.x - 5, a.y - 5, a.w + 10, a.h + 10, 15, { fill: GLOW, w: 0 }) : '') +
          box(a.x, a.y + 4, a.w, a.h, 12, { fill: '#0d2c52', w: 0 }) +
          at(x, y, bigTile(a.w, name, MOVES)) +
          height
        )
      })
      .join(CUT)
  )
}
/** One whose letter has gone. */
const PALE = { fill: '#dfe9f0', ink: '#a3b6c6', text: '#66788a' } as const
const bigTile = (w: number, name: string, hue: typeof MOVES | typeof PALE): string =>
  box(-w / 2, -w / 2, w, w, 12, { fill: hue.fill, ink: hue.ink, w: 3 }) +
  word(0, w * 0.225, w * 0.64, name, hue.text)
/** It is done. Not the judge's own tick, which says that it is right. */
const check = (x: number, y: number): string =>
  [
    { ink: '#fff6dd', w: 10 },
    { ink: '#5d7387', w: 4.6 },
  ]
    .map((hue) => path(`M${n(x - 8)} ${n(y)}l6 6l11 -13`, hue))
    .join('')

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
          // Beside its row where that is short, and over it where it isn't.
          (list.length < 7
            ? words((list[0]?.x ?? 0) - 10, top + 22, 16, name, '#ffffff', 'end')
            : words(pad.x + 4, top - 9, 14.5, name, '#ffffff')) +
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
