// Radhanath's list (specs/stalls/w04-surveyors-tent.md SV-05, SV-11, SV-17 to SV-19): which way each chest is from each landmark, what has to be
// written, and, in a result, what the player's own were.
import { box, INK, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { MADE, words } from '../shop/look.ts'
import { little } from './compass.ts'
import { chest } from './finds.ts'
import { icon, TITLE } from './landmarks.ts'
import { at, n, PALE, STRING, STRING_DARK, tick } from './pen.ts'
import { rect } from './plan.ts'
import { pulls, seenChest, writes, type Find, type Verdict, type Work } from './rounds.ts'
import { CARD } from './words.ts'

export interface Row {
  readonly mark: number
  readonly box: Rect
  /** What it says: the directions to dig by, one that has to be written, one that is there already, or none because of the barn. */
  readonly what: 'dig' | 'write' | 'given' | 'shut'
  readonly less?: Rect
  readonly num?: Rect
  readonly more?: Rect
}
interface Head {
  readonly text: string
  readonly x: number
  readonly y: number
  readonly size: number
}
export interface Sheet {
  readonly heads: readonly Head[]
  readonly rows: readonly Row[]
  /** The middles of the chests' columns. */
  readonly cols: readonly number[]
  readonly colY: number
  readonly foot: Rect | null
  readonly rule: readonly [x: number, y: number, w: number] | null
  readonly size: number
}
const KEY = 48
const PAD = 10
const fitted = (text: string, most: number, least: number, w: number): number =>
  Math.max(least, Math.min(most, (most * w) / widthOf(text, most, 700)))

/** One row with − and +, the landmark at its left, or over them where it is too narrow for that. */
function stepper(mark: number, b: Rect, over: boolean): Row {
  const y = over ? b.y + b.h - KEY : b.y + (b.h - KEY) / 2
  const room = over ? b.w : Math.min(b.w - 46, 210)
  const x = b.x + b.w - room
  const wide = room - KEY * 2 - 6
  return {
    mark,
    box: b,
    what: 'write',
    less: rect(x, y, KEY, KEY),
    num: rect(x + KEY + 3, y, wide, KEY),
    more: rect(x + room - KEY, y, KEY, KEY),
  }
}

/** Where everything on the card is while the player works. */
export function sheet(c: Rect, f: Find, tall: boolean, small: boolean): Sheet {
  const [x, w] = [c.x + PAD, c.w - PAD * 2]
  const end = c.y + c.h
  const least = small ? 11 : 14
  const empty = { cols: [], colY: 0, foot: null, rule: null }
  const head = (text: string, y: number, wide = w, from = x): Head => ({
    text,
    x: from,
    y,
    size: fitted(text, tall ? 16 : Math.min(18, c.w * 0.066), least, wide),
  })
  const list = f.marks.map((_, i) => i)
  if (f.job === 'dig') {
    if (tall) {
      const foot = c.h > 112 ? 30 : 0
      const top = c.y + (c.h > 96 ? 29 : 26)
      const high = (end - 5 - foot - top) / 2
      return {
        ...empty,
        heads: [head(CARD.point, c.y + 21)],
        rows: list.map((i) => ({
          mark: i,
          what: 'dig',
          box: rect(x - 4, top + i * high, w + 8, high),
        })),
        foot: foot ? rect(x, end - foot - 1, w, foot) : null,
        size: Math.min(27, high * 0.72),
      }
    }
    const foot = c.h < 168 ? 0 : 48
    const named = c.h > 130
    const top = c.y + (named ? 34 : 6)
    const high = Math.min(Math.max(60, c.h * 0.24), (end - 6 - foot - top) / 2)
    return {
      ...empty,
      heads: named ? [head(CARD.point, c.y + 25)] : [],
      rows: list.map((i) => ({
        mark: i,
        what: 'dig',
        box: rect(x - 4, top + i * high, w + 8, high),
      })),
      foot: foot ? rect(x, Math.min(end - foot - 4, top + high * 2 + 14), w, foot) : null,
      size: Math.min(32, high * 0.62, w * 0.145),
    }
  }
  if (f.job === 'both') {
    const own = !tall && c.h > 196
    const foot = !tall && c.h > 240 ? 52 : 0
    const colY = own ? c.y + 60 : c.y + (tall ? 30 : 32)
    const top = colY + 5
    const high = Math.min(50, (end - 6 - foot - top) / 3)
    const gap = tall ? 74 : w * 0.29
    const cols = [x + w - gap * 1.5, x + w - gap * 0.5]
    const beside = w - gap * 2 - 4
    return {
      ...empty,
      heads: own ? [head(CARD.both, c.y + 24)] : tall ? [head(CARD.both, c.y + 22, beside)] : [],
      rows: list.map((i) => ({
        mark: i,
        what: 'dig',
        box: rect(x - 4, top + i * high, w + 8, high),
      })),
      cols,
      colY,
      foot: foot ? rect(x, end - foot - 4, w, foot) : null,
      size: Math.min(27, high * 0.66, gap * 0.37),
    }
  }
  const over = !tall && w < 200
  const one = over ? (c.h > 230 ? 78 : 65) : 52
  if (f.job === 'write') {
    const shut = 26
    const named = c.h >= one * 2 + shut + 32
    const top = c.y + (named ? 28 : 5)
    const foot = !tall && c.h > 250 ? 52 : 0
    const free = Math.max(0, end - 5 - foot - top - one * 2 - shut)
    const gap = Math.min(12, free / 3)
    let y = top + (free - gap * 2 > 30 ? 8 : 0)
    const rows = list.map((i): Row => {
      const mine = writes(f, i)
      const b = rect(x - 4, y, w + 8, mine ? one : shut)
      y += b.h + gap
      return mine ? stepper(i, rect(x, b.y, w, one), over) : { mark: i, what: 'shut', box: b }
    })
    return {
      ...empty,
      heads: named ? [head(CARD.write, c.y + 21)] : [],
      rows,
      foot: foot ? rect(x, end - foot - 4, w, foot) : null,
      size: 22,
    }
  }
  // Level 5: a part for each chest.
  const given = 0
  if (tall) {
    const mine = Math.max(166, w * 0.5)
    const split = x + w - mine
    const line = Math.min(34, (c.h - 34) / 2)
    const top = c.y + 26
    const mine1 = end - 5 - top
    return {
      ...empty,
      heads: [head(CARD.buried, c.y + 20, split - x - 10), head(CARD.mole, c.y + 20, mine, split)],
      rows: [
        ...[0, 1].map((i): Row => ({
          mark: i,
          what: 'dig',
          box: rect(x - 4, c.y + 28 + i * line, split - x - 6, line),
        })),
        { mark: given, what: 'given', box: rect(split - 2, top, mine + 2, (mine1 - KEY) / 2) },
        stepper(
          2,
          rect(split + 2, top + (mine1 - KEY) / 2, mine - 2, KEY + (mine1 - KEY) / 2),
          true,
        ),
      ],
      rule: [split - 9, c.y + 8, c.h - 16],
      size: Math.min(20, (split - x) * 0.135),
    }
  }
  const free = Math.max(0, c.h - 140 - one)
  const line = Math.min(40, 26 + free / 5)
  const named = c.h > 168
  const h1 = named ? 24 : 4
  const h2 = named ? 22 + free / 12 : 5
  const second = c.y + h1 + line * 2 + h2
  const tight = over ? Math.min(one, end - 4 - second - line) : one
  return {
    ...empty,
    heads: named ? [head(CARD.buried, c.y + 19), head(CARD.mole, second - 5)] : [],
    rows: [
      ...[0, 1].map((i): Row => ({
        mark: i,
        what: 'dig',
        box: rect(x - 4, c.y + h1 + i * line, w + 8, line),
      })),
      { mark: given, what: 'given', box: rect(x - 4, second, w + 8, line) },
      stepper(2, rect(x, second + line, w, tight), over),
    ],
    foot: free > 88 ? rect(x, end - 52, w, 46) : null,
    size: Math.min(25, line * 0.74),
  }
}

export const paper = (r: Rect): string =>
  box(r.x + 2, r.y + 5, r.w, r.h, 12, { fill: 'rgba(60,40,20,.24)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, 12, { fill: '#fffaf0', ink: '#8a5426', w: 3.4 })
/** − or +, like everything in this shop that can be pressed. */
const keyCap = (r: Rect, more: boolean): string =>
  box(r.x + 1, r.y + 5, r.w - 2, r.h - 6, 11, { fill: '#2a6ba3', w: 0 }) +
  box(r.x + 1, r.y + 1, r.w - 2, r.h - 6, 11, { fill: '#bfe0f7', ink: '#1a568c', w: 2.6 }) +
  path(
    `M${n(r.x + r.w / 2 - 9)} ${n(r.y + r.h / 2 - 2)}h18${more ? `M${n(r.x + r.w / 2)} ${n(r.y + r.h / 2 - 11)}v18` : ''}`,
    { ink: '#123f68', w: 5 },
  )
/** The number between them, on a wheel that can be turned. `roll`: how far it is between two. */
function wheel(r: Rect, value: number | null, roll: number): string {
  const text = value === null ? CARD.blank : `${String(value)}°`
  const size = Math.min(26, (r.w - 8) / 2.5)
  const id = `svw${n(r.x)}-${n(r.y)}`.replace(/\./g, '_')
  const ribs = [0.07, 0.15, 0.85, 0.93]
    .map((k) => `M${n(r.x + 7)} ${n(r.y + 2 + (r.h - 6) * k)}h${n(r.w - 14)}`)
    .join('')
  return (
    box(r.x, r.y + 1, r.w, r.h - 6, 9, {
      fill: '#fff',
      ink: value === null ? '#b3341c' : '#1a568c',
      w: 2.8,
    }) +
    path(ribs, { ink: '#d5dfe8', w: 2.4 }) +
    `<clipPath id="${id}"><rect x="${n(r.x + 2)}" y="${n(r.y + 4)}" width="${n(r.w - 4)}" height="${n(r.h - 12)}"/></clipPath><g clip-path="url(#${id})">` +
    `<text x="${n(r.x + r.w / 2 + (value === null ? 0 : size * 0.1))}" y="${n(r.y + r.h / 2 - 2 + size * 0.35 + roll)}" font-size="${n(size)}" text-anchor="middle" fill="${value === null ? '#b3341c' : MADE}">${text}</text></g>`
  )
}
const LETTERS = '#3a2c3f'
/** A landmark's picture and name at the left of a row. Gives where they end. */
function who(
  f: Find,
  r: Row,
  size: number,
  over = false,
  room = 20,
  /** Where its name has to end. */
  ends = Infinity,
): { readonly svg: string; readonly end: number } {
  const { box: b, mark: i } = r
  const kind = f.marks[i]?.kind ?? 'oak'
  if (r.what === 'write' && !over && (r.less?.x ?? 0) - b.x < 104) {
    const k = Math.min(0.78, b.h / 74)
    return {
      svg:
        icon(kind, b.x + 25, b.y + 16, k) +
        words(
          b.x + 25 - widthOf(TITLE[kind], 14, 700) / 2,
          b.y + b.h - 5,
          14,
          TITLE[kind],
          LETTERS,
        ),
      end: b.x + 46,
    }
  }
  const high = over ? b.h - KEY : b.h
  const k = Math.min(room < 15 ? 0.66 : 0.9, (high - 2) / 42)
  const [x, y] = [b.x + 10 + 20 * k, b.y + high / 2]
  const s = fitted(TITLE[kind], Math.min(size * 0.86, room, 20), 10, ends - x - 24 * k - 3)
  return {
    svg: icon(kind, x, y, k) + words(x + 24 * k + 3, y + s * 0.36, s, TITLE[kind], LETTERS),
    end: x + 24 * k + 3 + widthOf(TITLE[kind], s, 700),
  }
}
const number = (x: number, y: number, size: number, text: string, fill = '#2b2230'): string =>
  `<text x="${n(x)}" y="${n(y + size * 0.355)}" font-size="${n(size)}" text-anchor="middle" fill="${fill}">${text}</text>`
/** Its string's color down the side of a row, and all of it lit when the compass is on it. */
const strip = (b: Rect, i: number, lit: boolean): string =>
  (lit
    ? box(b.x, b.y + 1.5, b.w, b.h - 3, 8, {
        fill: PALE[i] ?? '',
        ink: STRING_DARK[i] ?? INK,
        w: 2.2,
      })
    : '') +
  box(b.x + 1, b.y + (b.h - Math.min(b.h - 8, 30)) / 2, 5, Math.min(b.h - 8, 30), 2.5, {
    fill: STRING[i] ?? '',
    w: 0,
  })
const note = (r: Rect, rows: readonly string[], small: boolean): string => {
  const text = r.h < 40 ? [rows.join(' ')] : rows
  const size = Math.max(
    small ? 11 : 14,
    Math.min(17, (17 * (r.w - 42)) / Math.max(...text.map((t) => widthOf(t, 17, 700)))),
  )
  const y = r.y + r.h / 2
  return (
    little(r.x + 17, y + r.h * 0.09, Math.min(15, r.h * 0.3)) +
    text
      .map((t, i) =>
        words(
          r.x + 41,
          y + (i - (text.length - 1) / 2) * size * 1.2 + size * 0.36,
          size,
          t,
          '#6e3c17',
        ),
      )
      .join('')
  )
}

/** How big the names may be: smaller where a card is narrow for what stands beside them. */
const nameRoom = (c: Rect, f: Find): number =>
  c.w < 200 || (f.job === 'both' && c.w < 215) || (f.job === 'mixed' && c.w > 290 && c.w < 330)
    ? 14
    : f.job === 'both' && c.w < 300
      ? 16
      : 20

export interface Shown {
  readonly work: Work
  readonly active: number
  /** The number that is being turned, and how far it is between two. */
  readonly roll: { readonly mark: number; readonly by: number } | null
}
/** The card while the player works. */
export function list(
  c: Rect,
  s: Sheet,
  f: Find,
  small: boolean,
  { work, active, roll }: Shown,
): string {
  const seen = seenChest(f)
  let out = paper(c)
  for (const h of s.heads) out += words(h.x, h.y, h.size, h.text, '#6e3c17')
  s.cols.forEach(
    (x, i) =>
      (out += at(x, s.colY, chest(0, String(i + 1)), s.size > 22 && s.heads.length ? 0.82 : 0.72)),
  )
  if (s.rule)
    out += path(`M${n(s.rule[0])} ${n(s.rule[1])}v${n(s.rule[2])}`, { ink: '#e0cfb0', w: 2.6 })
  for (const r of s.rows) {
    const { box: b, mark: i } = r
    const lit = i === active && r.what !== 'given' && r.what !== 'shut'
    const over = r.what === 'write' && r.less !== undefined && r.less.x < b.x + 40
    out += strip(b, i, lit)
    // A long name is smaller where a number of three digits stands close to it.
    const ends = r.what === 'dig' && !s.cols.length ? b.x + b.w - s.size * 2.7 : Infinity
    const { svg, end } = who(f, r, s.size, over, nameRoom(c, f), ends)
    out += svg
    const y = b.y + b.h / 2
    if (r.what === 'dig') {
      const to = f.marks[i]?.to ?? []
      const cols = s.cols.length ? s.cols : [b.x + b.w - s.size * 1.42]
      cols.forEach((x, c1) => {
        const d = to[c1]
        if (c1 === seen && !s.cols.length) return
        out +=
          typeof d === 'number'
            ? number(x, y, s.size, `${String(d)}°`)
            : s.cols.length
              ? number(x, y, Math.min(17, s.size * 0.78), CARD.barn, '#b3341c')
              : ''
      })
    } else if (r.what === 'given')
      out += number(b.x + b.w - s.size * 1.42, y, s.size, `${String(f.marks[i]?.to[1] ?? 0)}°`)
    else if (r.what === 'shut') {
      const size = Math.min(16, fitted(CARD.shut, 16, small ? 11 : 14, b.x + b.w - end - 12))
      out += words(
        b.x + b.w - 6 - widthOf(CARD.shut, size, 700),
        y + size * 0.36,
        size,
        CARD.shut,
        '#b3341c',
      )
    } else if (r.less && r.num && r.more)
      out +=
        keyCap(r.less, false) +
        wheel(r.num, work.wrote[i] ?? null, roll?.mark === i ? roll.by : 0) +
        keyCap(r.more, true)
  }
  if (s.foot) out += note(s.foot, CARD.foot, small)
  return out
}

/** SV-11: the card beside a result. `shown`: how far each row's tick is, and last the words at its foot. */
export function result(
  c: Rect,
  f: Find,
  work: Work,
  v: Verdict,
  shown: readonly number[],
  small: boolean,
): string {
  const x = c.x + PAD
  const w = c.w - PAD * 2
  const two = f.job === 'both'
  const rows = f.marks.map((_, i) => i).filter((i) => pulls(f, i) || writes(f, i))
  // Which columns there are: what the list said, where it did, and the player's own.
  const said = f.job === 'dig' || f.job === 'mixed' ? 1 : two && w > 170 ? 2 : 0
  // With three of them a narrow card has the names alone.
  const bare = two && w < 250 && said > 0
  const named = bare ? 52 : w < 240 ? 82 : 104
  const gap = Math.min(78, (w - named - 24) / (said + 1))
  const cols = Array.from({ length: said + 1 }, (_, i) => x + w - 22 - gap * (said - i + 0.5))
  const note = v.right && c.h > 30 + rows.length * 30 + 26 ? 30 : 0
  const high = Math.min(56, (c.h - 34 - 6 - note) / rows.length)
  const top = c.y + 32 + Math.max(0, (c.h - 38 - note - high * rows.length) / 3)
  const size = Math.min(26, high * 0.66, gap / 2.3)
  const titles = Math.max(small ? 11 : 14, Math.min(17, gap / 2.6))
  let out = paper(c)
  const yours = cols[said] ?? x
  out += number(yours, top - 10, titles, CARD.yours, MADE)
  for (let i = 0; i < said; i++)
    out += two
      ? at(
          cols[i] ?? x,
          top - 1,
          chest(v.found[i] ? 1 : 0, String(i + 1)),
          v.found[i] ? 0.56 : 0.68,
        )
      : number(cols[i] ?? x, top - 10, titles, CARD.list, '#6e3c17')
  rows.forEach((i, k) => {
    const b = rect(x - 4, top + k * high, w + 8, high)
    const bad = !v.right && v.mark === i
    out += strip(b, i, bad)
    out += bare
      ? words(b.x + 12, b.y + b.h / 2 + 5, 14, TITLE[f.marks[i]?.kind ?? 'oak'], LETTERS)
      : who(
          f,
          { mark: i, box: b, what: 'dig' },
          22,
          false,
          w < 170 ? 14 : w < 240 ? 16 : 19,
          (cols[0] ?? yours) - size * 0.95,
        ).svg
    const y = b.y + b.h / 2
    for (let q = 0; q < said; q++) {
      const d = f.marks[i]?.to[q]
      if (f.job === 'mixed' && writes(f, i)) continue
      out +=
        typeof d === 'number'
          ? number(cols[q] ?? x, y, size, `${String(d)}°`)
          : number(cols[q] ?? x, y, size * 0.78, CARD.barn, '#b3341c')
    }
    const got = work.at[i] ?? work.wrote[i]
    out += number(
      yours,
      y,
      size,
      typeof got === 'number' ? `${String(got)}°` : '–',
      bad ? '#b3341c' : MADE,
    )
    if (v.good[i]) out += tick(b.x + b.w - 14, y, Math.min(10, high * 0.3), shown[k] ?? 1)
  })
  const t = shown[rows.length] ?? 1
  if (note && t > 0) {
    const s = fitted(CARD.spot, 17, small ? 11 : 14, w)
    out += `<g opacity="${n(t)}"><text x="${n(c.x + c.w / 2)}" y="${n(top + high * rows.length + 20)}" font-size="${n(s)}" text-anchor="middle" fill="#6e3c17">${CARD.spot}</text></g>`
  }
  return out
}
