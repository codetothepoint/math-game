// Where everything on Radhanath's list is while the player works (specs/stalls/w04-surveyors-tent.md SV-05, SV-17 to SV-19), on a
// card of any size. It draws nothing: that is card.ts.
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { rect } from './plan.ts'
import { writes, type Find } from './rounds.ts'
import { CARD, small as says } from './words.ts'

export interface Row {
  readonly mark: number
  readonly box: Rect
  /** What it says: the directions to dig by, one that has to be written, one that is there already, or none because of the barn. */
  readonly what: 'dig' | 'write' | 'given' | 'shut'
  readonly less?: Rect
  readonly num?: Rect
  readonly more?: Rect
  /** Where the landmark is named: at the left, over the buttons, or between them, over its number. */
  readonly named?: 'left' | 'over' | 'between'
}
interface Head {
  readonly text: string
  readonly x: number
  readonly y: number
  readonly size: number
}
/** What stands at a card's foot: how to count, and what the small marks are; or the marks alone. */
export interface Foot {
  readonly box: Rect
  readonly rows: readonly string[]
}
export interface Sheet {
  readonly heads: readonly Head[]
  readonly rows: readonly Row[]
  /** Where the numbers of each chest end, at the right. */
  readonly cols: readonly number[]
  /** The middles of the chests over them, and where they stand. */
  readonly tops: readonly number[]
  readonly colY: number
  readonly foot: Foot | null
  readonly rule: readonly [x: number, y: number, w: number] | null
  readonly size: number
}
export const KEY = 48
export const PAD = 10
/** Room for one line of the foot. */
const LINE = 20
export const fitted = (text: string, most: number, least: number, w: number): number =>
  Math.max(least, Math.min(most, (most * w) / widthOf(text, most, 700)))
/** The widest number there is. */
export const wide = (size: number): number => widthOf('300°', size, 700)

/** One row with − and +. */
function stepper(mark: number, b: Rect, named: 'left' | 'over' | 'between'): Row {
  const y = named === 'over' ? b.y + b.h - KEY - 4 : b.y + (b.h - KEY) / 2
  const room = named === 'left' ? Math.min(b.w - 60, 232) : b.w - 16
  const x = b.x + b.w - room - 7
  return {
    mark,
    box: b,
    what: 'write',
    named,
    less: rect(x, y, KEY, KEY),
    num: rect(x + KEY + 3, y, room - KEY * 2 - 6, KEY),
    more: rect(x + room - KEY, y, KEY, KEY),
  }
}

/** Where everything on the card is while the player works. */
export function sheet(c: Rect, f: Find, tall: boolean, small: boolean): Sheet {
  const [x, w] = [c.x + PAD, c.w - PAD * 2]
  const end = c.y + c.h - 6
  const least = small ? 11 : 14
  const marks = says(f.level === 5 ? 5 : 10)
  const empty = { cols: [], tops: [], colY: 0, foot: null, rule: null }
  const head = (text: string, y: number, room = w, from = x): Head => ({
    text,
    x: from,
    y,
    size: fitted(text, tall ? 16 : Math.min(21, c.w * 0.07), least, room),
  })
  /** Held upright, what the marks are stands at the right of the heading. */
  const pair = (text: string): Head[] => {
    const size = Math.min(16, (16 * (w - 14)) / (widthOf(text, 16, 700) + widthOf(marks, 14, 700)))
    const s = Math.max(least, size)
    const m = Math.min(14.5, Math.max(least, s * 0.9))
    return [
      { text, x, y: c.y + 21, size: s },
      { text: marks, x: x + w - widthOf(marks, m, 700), y: c.y + 21, size: m },
    ]
  }
  const list = f.marks.map((_, i) => i)
  const reads = (i: number, y: number, high: number): Row => ({
    mark: i,
    what: 'dig',
    box: rect(x - 4, y, w + 8, high),
  })
  /** All of the foot, or the marks alone, or nothing, by the room there is. */
  const footIn = (free: number, top: number): Foot | null => {
    const all = free >= 58
    if (free < (small ? 15 : LINE)) return null
    const h = all ? Math.min(free, 84) : LINE
    const y = top + (free - h) * 0.6
    return { box: rect(x, y, w, h), rows: all ? [...CARD.foot, marks] : [marks] }
  }
  if (f.job === 'dig') {
    if (tall) {
      const foot = c.h > 112 ? 30 : 0
      const top = c.y + (c.h > 96 ? 29 : 26)
      const high = (end - foot - top) / 2
      return {
        ...empty,
        heads: pair(CARD.point),
        rows: list.map((i) => reads(i, top + i * high, high)),
        foot: foot ? { box: rect(x, end - foot + 3, w, foot), rows: [CARD.foot.join(' ')] } : null,
        size: Math.min(28, high * 0.72),
      }
    }
    const top = c.y + 34
    const foot = c.h < 200 ? LINE - 2 : Math.max(60, c.h * 0.26)
    const high = Math.min(96, (end - foot - top) / 2)
    return {
      ...empty,
      heads: [head(CARD.point, c.y + 25)],
      rows: list.map((i) => reads(i, top + i * high, high)),
      foot: footIn(end - top - high * 2, top + high * 2),
      size: Math.min(42, high * 0.56, w * 0.155),
    }
  }
  if (f.job === 'both') {
    const own = !tall && c.h > 250
    const chests = Math.min(48, Math.max(32, c.h * 0.17))
    const colY = c.y + (own ? 32 : 2) + chests
    const top = colY + 5
    const gap = tall ? Math.min(104, w * 0.31) : w * 0.3
    const size = Math.min(34, gap * 0.38, (end - top) * 0.2)
    const foot = end - top > 96 ? (c.h > 290 ? Math.min(80, c.h * 0.24) : LINE) : 0
    const high = Math.min(70, (end - foot - top) / 3)
    const mids = [x + w - gap * 1.5, x + w - gap * 0.5]
    const beside = w - gap * 2
    return {
      ...empty,
      heads: own
        ? [head(CARD.both, c.y + 26)]
        : [head(beside > 128 ? CARD.both : CARD.way, colY - chests * 0.28, beside - 2)],
      rows: list.map((i) => reads(i, top + i * high, high)),
      cols: mids.map((m) => m + wide(size) / 2),
      tops: mids,
      colY,
      foot: footIn(end - top - high * 3, top + high * 3),
      size,
    }
  }
  /** In a narrow card the number has the room between its buttons, and the name over it. */
  const named1 = !tall && w < 196 ? 'between' : 'left'
  if (f.job === 'write') {
    const free = c.h - 12
    const one = Math.min(74, Math.max(51, Math.min(56, free * 0.3)), tall ? 54 : 99)
    const shut1 = Math.min(40, Math.max(22, free - one * 2 - (tall ? 24 : 46)))
    const named = free >= one * 2 + shut1 + 22
    const top = c.y + (named ? 29 : 5)
    const left = end - top - one * 2 - shut1
    const foot = tall || left < 16 ? 0 : left > 74 ? 62 : LINE
    const gap = Math.max(0, Math.min(14, (left - foot) / 3))
    let y = top
    const rows = list.map((i): Row => {
      const mine = writes(f, i)
      const b = rect(x - 4, y, w + 8, mine ? one : shut1)
      y += b.h + gap
      return mine ? stepper(i, b, named1) : { mark: i, what: 'shut', box: b }
    })
    return {
      ...empty,
      heads: named ? (tall ? pair(CARD.write) : [head(CARD.write, c.y + 23)]) : [],
      rows,
      foot: tall ? null : footIn(end - y, y),
      size: 22,
    }
  }
  // Level 5: a part for each chest. Of the second, one direction is there already.
  if (tall) {
    const mine = Math.max(160, w * 0.5)
    const split = x + w - mine
    const top = c.y + 28
    const low = end - LINE + 2
    const line = Math.min(42, (low - top) / 2)
    const known = Math.min(26, end - KEY - 24 - top)
    return {
      ...empty,
      heads: [head(CARD.buried, c.y + 20, split - x - 14), head(CARD.mole, c.y + 20, mine, split)],
      rows: [
        ...[0, 1].map((i): Row => ({
          ...reads(i, top + i * line, line),
          box: rect(x - 4, top + i * line, split - x - 8, line),
        })),
        { mark: 0, what: 'given', box: rect(split - 4, top - 2, mine + 8, known) },
        stepper(2, rect(split - 4, top + known, mine + 8, end - top - known + 2), 'over'),
      ],
      foot: { box: rect(x, low, split - x - 14, LINE), rows: [marks] },
      rule: [split - 10, c.y + 8, c.h - 16],
      size: Math.min(22, (split - x) * 0.132),
    }
  }
  const free = Math.max(0, c.h - 196)
  const named = c.h > 186
  const one = 52 + Math.min(18, free * 0.1)
  const known = Math.min(36, 22 + free * 0.12)
  const h1 = named ? 25 + Math.min(8, free * 0.05) : 4
  const h2 = named ? 23 + Math.min(16, free * 0.1) : 3
  const line = Math.min(60, (c.h - 12 - h1 - h2 - known - one - (named ? LINE : 15)) / 2)
  const second = c.y + h1 + Math.max(24, line) * 2 + h2
  const last = second + known
  const tight = Math.min(one, end - last)
  return {
    ...empty,
    heads: named ? [head(CARD.buried, c.y + h1 - 6), head(CARD.mole, second - 5)] : [],
    rows: [
      ...[0, 1].map((i) => reads(i, c.y + h1 + i * Math.max(24, line), Math.max(24, line))),
      { mark: 0, what: 'given', box: rect(x - 4, second, w + 8, known) },
      stepper(2, rect(x - 4, last, w + 8, tight), named1),
    ],
    foot: footIn(end - last - tight, last + tight),
    size: Math.min(34, Math.max(24, line) * 0.74),
  }
}
