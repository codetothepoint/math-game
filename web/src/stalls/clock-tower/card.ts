// The card with the minutes on it (specs/stalls/w04-clock-tower.md CL-01, CL-10, CL-16): what was asked for, what rang under it,
// and why.
import { widthOf } from '../bakery/view/writing.js'
import { lerp } from '../../town-games/stage.ts'
import { box, line, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, plaque, sign, TERM, words } from '../shop/look.ts'
import type { Hue } from './face.ts'
import { bell } from './loft.ts'
import { BLANK, PAST, ROWS } from './words.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const fade = (k: number, inner: string): string =>
  k <= 0 || !inner ? '' : k >= 1 ? inner : `<g opacity="${k.toFixed(2)}">${inner}</g>`
export const at = (x: number, y: number, k: number, inner: string): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(3)})">${inner}</g>`

/** A little bell whose middle is at x, y. */
export const chime = (x: number, y: number, high: number, hue?: Hue): string =>
  at(x, y - high / 2, high / 60, bell(0, hue))
/** The green tick of PT-04. */
export const tick = (x: number, y: number, r: number): string =>
  at(
    x,
    y,
    r / 10,
    oval(0, 0, 10, 10, { fill: '#2f9e44', ink: '#fff', w: 1.8 }) +
      path('M-4.5 .5L-1 4L5 -3.5', { ink: '#fff', w: 2.6 }),
  )
/** Somebody has had wet hands on it. */
const blot = (x: number, y: number, s: number, i: number): string =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(i * 70)}) scale(${(s / 40).toFixed(3)})">` +
  path(
    'M-26 -4Q-30 -22 -12 -21Q-2 -32 11 -22Q29 -24 27 -5Q35 8 20 15Q13 29 -3 21Q-19 27 -23 13Q-34 6 -26 -4Z',
    {
      fill: '#7d8aa6',
      ink: '#55617d',
      w: 3,
    },
  ) +
  oval(30, -21, 4.6, 4.6, { fill: '#7d8aa6', ink: '#55617d', w: 2.6 }) +
  oval(-32, 19, 3.6, 3.6, { fill: '#7d8aa6', ink: '#55617d', w: 2.4 }) +
  path('M-14 -10Q-8 -15 -1 -14', { ink: '#b6c0d6', w: 4 }) +
  '</g>'

/** An arrow over the way from one number to the next, `up` over them or under them, with what was done on it. */
export function hop(
  x0: number,
  x1: number,
  y: number,
  high: number,
  text: string,
  size: number,
  ink: string,
): string {
  const top = y - high * 2
  const mid = (x0 + x1) / 2
  const back = Math.sign(high)
  const w = widthOf(text, size, 700) + size * 0.55
  const ly = y - high
  return (
    path(`M${n(x0)} ${n(y)}Q${n(mid)} ${n(top)} ${n(x1)} ${n(y)}`, { ink, w: 4.4 }) +
    path(
      line(
        [
          [x1 - 11, y - back * 6],
          [x1, y],
          [x1 + 3, y - back * 13],
        ],
        false,
      ),
      { ink, w: 4.4 },
    ) +
    box(mid - w / 2, ly - size * 0.66, w, size * 1.32, size * 0.5, { fill: '#fffaf0', ink, w: 3 }) +
    sign(mid, ly, text, size, ink)
  )
}

export interface Row {
  readonly want: readonly number[]
  readonly smudged: readonly number[]
  /** How far each smudge is wiped away. */
  readonly wiped: readonly number[]
  /** What rang so far, and how far each has come down. */
  readonly rang: readonly number[]
  readonly drop: readonly number[]
  /** How many of them came before the hand went past the top: the row ends there (CL-17). */
  readonly before: number
  /** The first place where they part, or -1. */
  readonly parts: number
  readonly names: readonly [asked: string, did: string]
  readonly note: string
  readonly z: number
  readonly why: number
}
/** Levels 1 to 3. */
export function minutes(r: Rect, c: Row, least: number): string {
  const many = c.want.length
  const right = c.parts < 0
  const end = 14
  // The rows' names stand at their left end, over the first number and under it: there is room for the longer one.
  const named = clamp(r.w * 0.034, least, 24)
  const long = widthOf(ROWS.asked, named, 700)
  const cw1 = (r.w - 42 - end) / many
  const pad = lerp(14, Math.max(42, long + 6 - cw1 / 2), c.z)
  const cw = (r.w - pad - end) / many
  const size = clamp(cw * lerp(0.54, 0.57, c.z), least, 60)
  const x = (i: number): number => r.x + pad + (i + 0.5) * cw
  const h = clamp(size * 0.8, 22, Math.min(46, r.h * 0.32))
  // While the player works: a bell over each number. Then two rows, with room for what was done over and under them.
  const y0 = r.y + r.h / 2 + h * 0.58
  const arc = clamp(size * 0.62, 20, (r.h - size * 4) / 3)
  // What was done has to go between two of the numbers.
  const label = clamp(Math.min(size * 0.66, cw * 0.33), least, 36)
  const gap = clamp((r.h - arc * 2) * 0.32, size * 1.3, size * 1.7)
  const two = arc * 2 + label * 0.9 + gap
  const top =
    r.y +
    Math.max(arc + label * 0.8, (r.h - two - size * 1.2) / 2 + arc + label * 0.5) +
    size * 0.62
  const y = lerp(y0, top, c.z)
  const below = y + gap
  let s = plaque(r.x, r.y, r.w, r.h, '#fffaf0', '#8a5426')
  c.want.forEach((v, i) => {
    const hidden = c.smudged.includes(i) ? 1 - (c.wiped[i] ?? 0) : 0
    s += fade(1 - c.z * 2, chime(x(i), y - size * 0.62 - h * 0.55, h))
    s += fade(1 - hidden, sign(x(i), y, String(v), size, GIVEN))
    s += fade(hidden, blot(x(i), y, size, i))
  })
  const name = (text: string, mid: number, ink: string): string =>
    fade(c.z, words(r.x + 12, mid + named * 0.35, named, text, ink))
  const pop = (t: number): number => 1 + 0.35 * Math.sin(Math.min(1, t) * Math.PI)
  const mine = right ? 1 - c.why : 1
  let under = ''
  c.rang.forEach((v, i) => {
    const t = c.drop[i] ?? 0
    if (t <= 0 || i > c.before) return
    if (i === c.before) {
      // A small word over a number, as high together as one of the others.
      const half = clamp(size * 0.56, least, 30)
      under += at(
        x(i),
        below - (1 - t) * size * 1.1,
        pop(t),
        fade(
          t * 2,
          sign(0, -half * 0.52, PAST[0], half, MADE) + sign(0, half * 0.52, PAST[1], half, MADE),
        ),
      )
      return
    }
    const ok = v === c.want[i]
    under += at(
      x(i),
      below - (1 - t) * size * 1.1,
      pop(t),
      fade(t * 2, sign(0, 0, String(v), size, MADE)),
    )
    if (ok && t > 0.5) under += tick(x(i) + size * 0.62, below - size * 0.5, size * 0.27)
  })
  // What is in the player's ink is what rang.
  if (under)
    under +=
      chime(r.x + 28, below, size * 0.62) +
      name(ROWS.asked, y - size * 0.6 - arc * 1.15, GIVEN) +
      name(ROWS.did, below + size * 0.6 + arc * 1.15, MADE)
  s += fade(mine, under)
  if (c.why > 0) {
    let why = ''
    for (let i = 1; i < many; i++) {
      why += hop(x(i - 1) + 7, x(i) - 7, y - size * 0.6, arc, c.names[0], label, '#5a4a3c')
      if (!right && i <= c.before)
        why += hop(x(i - 1) + 7, x(i) - 7, below + size * 0.6, -arc, c.names[1], label, MADE)
    }
    if (!right) {
      const w = Math.min(cw * 1.02, size * 1.7)
      why =
        box(x(c.parts) - w / 2, y - size * 0.72, w, gap + size * 1.44, size * 0.6, {
          fill: '#ffe9c9',
          ink: TERM,
          w: 5,
        }) +
        sign(x(c.parts), y, String(c.want[c.parts]), size, GIVEN) +
        sign(x(c.parts), below, String(c.rang[c.parts]), size, MADE) +
        why
    } else {
      const most = clamp((r.w - 40) / (widthOf(c.note, 1, 700) || 1), least, size * 0.78)
      why += sign(r.x + r.w / 2, below + size * 0.2, c.note, most, '#17703a')
    }
    s += fade(c.why, why)
  }
  return s
}

/** So many numbers of one size in a width: in lines that are about as long as each other. */
export function rowsOf(many: number, w: number, size: number): { cols: number; rows: number } {
  const rows = Math.ceil(many / Math.max(1, Math.floor(w / (size * 1.62))))
  return { rows, cols: Math.ceil(many / rows) }
}
/** A row of numbers a clock rang at, in as many lines as they need, from y on. Gives where it ends. */
export function list(
  r: Rect,
  y: number,
  all: readonly number[],
  size: number,
  ink: string,
  mark: { readonly at: number; readonly fill: string; readonly ink: string } | null,
  more = false,
): { readonly svg: string; readonly end: number } {
  const cell = size * 1.62
  const shown = all.length + (more ? 1 : 0)
  const { cols, rows } = rowsOf(shown, r.w, size)
  let svg = ''
  const from = r.x + (r.w - cols * cell) / 2
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / cols)
    const [x, ly] = [from + ((i % cols) + 0.5) * cell, y + (row + 0.5) * size * 1.45]
    const v = all[i]
    if (v === undefined) {
      svg += path(
        `M${n(x - size * 0.4)} ${n(ly + size * 0.2)}h.1M${n(x)} ${n(ly + size * 0.2)}h.1M${n(x + size * 0.4)} ${n(ly + size * 0.2)}h.1`,
        { ink, w: size * 0.19 },
      )
      continue
    }
    if (mark?.at === v)
      svg += oval(x, ly, size * 0.82, size * 0.7, { fill: mark.fill, ink: mark.ink, w: 4 })
    svg += sign(x, ly, String(v), size, ink)
  }
  return { svg, end: y + rows * size * 1.45 }
}

/** The board with the rule on it, on one line or two (CL-04). What isn't known yet is a line to be written on. */
export function board(
  r: Rect,
  [start, then]: readonly [start: string | null, then: string | null],
  /** Every cog there is adds, so that much of the rule is known. */
  adds: boolean,
  ink: string,
  least: number,
): string {
  // A number is how long a line is. What comes straight after it is a comma.
  type Piece = string | number
  const first: readonly Piece[] = start ? [`${start},`] : [BLANK.start, 1.35, ',']
  const second: readonly Piece[] = then ? [then] : adds ? [BLANK.add, 1.35] : [3]
  const GAP = 0.27
  const wide = (p: Piece): number => (typeof p === 'number' ? p : widthOf(p, 1, 700))
  const before = (p: Piece, i: number): number => (i && p !== ',' ? GAP : 0)
  const long = (all: readonly Piece[]): number =>
    all.reduce<number>((sum, p, i) => sum + before(p, i) + wide(p), 0)
  const [a, b] = [long(first), long(second)]
  const one = Math.min((r.w - 34) / (a + b + GAP), r.h * 0.54, 40)
  const two = Math.min((r.w - 26) / Math.max(a, b), r.h * 0.36, 34)
  const s = plaque(r.x, r.y, r.w, r.h, '#fffaf0', '#256b57')
  const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
  /** One half of it from its left end on. What is known is in its ink, and what waits is paler. */
  const half = (all: readonly Piece[], x: number, y: number, size: number): string => {
    let at = x
    return all
      .map((p, i) => {
        at += before(p, i) * size
        const w = wide(p) * size
        const from = at
        at += w
        return typeof p === 'number'
          ? path(`M${n(from)} ${n(y + size * 0.36)}h${n(w)}`, { ink: '#a595ad', w: size * 0.09 })
          : sign(from + w / 2, y, p, size, all.length > 1 ? '#6b5b68' : ink)
      })
      .join('')
  }
  if (one >= two || one >= least * 1.3) {
    if (start && then) return s + sign(cx, cy, `${start}, ${then}`, one, ink)
    const x = cx - ((a + b + GAP) * one) / 2
    return s + half(first, x, cy, one) + half(second, x + (a + GAP) * one, cy, one)
  }
  return (
    s +
    half(first, cx - (a * two) / 2, cy - two * 0.66, two) +
    half(second, cx - (b * two) / 2, cy + two * 0.66, two)
  )
}
