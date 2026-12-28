// What stands in the Culture Room, as SVG text (specs/stalls/w09-culture-room.md §5): the glass, the flask with its tag, the
// brass rail with the minutes on it, and the equation. Where they go is plan.ts, and what they show is view.ts.
import { C } from '../../places/world-09/colors.js'
import { CHALK, widthOf } from '../bakery/view/writing.js'
import {
  chip,
  CHIP,
  chipWide,
  goalChip,
  rowAt,
  rowsOf,
  widest,
  type Bit,
  type Chip,
  type Row,
} from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import type { Glass } from './plan.ts'
import { RAIL, TAG, tagHigh } from './plan.ts'
import { written } from './growth.ts'
import { SIGN } from './words.ts'
import {
  BLUE,
  DOUBLE,
  GOLD,
  GOLDEN,
  INK,
  MINUTES,
  MISS,
  PALE,
  PAPER,
  ROSE,
  START,
  WAKE,
} from './skin.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const f = (v: number): string => String(Math.round(v * 10) / 10)
const f2 = (v: number): string => String(Math.round(v * 100) / 100)

// ── pen ──
interface Line {
  readonly fill?: string
  readonly ink?: string
  readonly w?: number
  readonly more?: string
}
const look = ({ fill = 'none', ink, w = 2.4, more = '' }: Line): string =>
  `fill="${fill}"${ink ? ` stroke="${ink}" stroke-width="${f2(w)}" stroke-linejoin="round" stroke-linecap="round"` : ''}${more ? ` ${more}` : ''}`
export const path = (d: string, l: Line = {}): string => `<path d="${d}" ${look(l)}/>`
export const oval = (x: number, y: number, rx: number, ry: number, l: Line = {}): string =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" ${look(l)}/>`
export const dot = (x: number, y: number, r: number, l: Line = {}): string => oval(x, y, r, r, l)
export const box = (x: number, y: number, w: number, h: number, r: number, l: Line = {}): string =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" rx="${f(r)}" ${look(l)}/>`
export const see = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${f2(k)}">${inner}</g>`
export const put = (x: number, y: number, k: number, inner: string, turn = 0): string =>
  `<g transform="translate(${f(x)} ${f(y)})${turn ? ` rotate(${f(turn)})` : ''}${k === 1 ? '' : ` scale(${f2(k)})`}">${inner}</g>`
interface Words {
  readonly fill?: string
  readonly at?: 'start' | 'middle' | 'end'
  readonly hand?: boolean
  /** An edge round the letters, where they stand on something busy. */
  readonly halo?: string
}
/** Words with their middle at the height y. */
export function text(
  x: number,
  y: number,
  size: number,
  words: string,
  { fill = INK, at = 'middle', hand = false, halo }: Words = {},
): string {
  const place = `x="${f(x)}" y="${f(y + size * (hand ? 0.33 : 0.35))}" font-size="${f(size)}" text-anchor="${at}"${hand ? ` font-family='${CHALK}'` : ''}`
  return (
    (halo
      ? `<text ${place} fill="${halo}" stroke="${halo}" stroke-width="${f(size * 0.26)}" stroke-linejoin="round" aria-hidden="true">${words}</text>`
      : '') + `<text ${place} fill="${fill}">${words}</text>`
  )
}
export const wide = (words: string, size: number, hand = false): number =>
  widthOf(words, size, 700, hand ? CHALK : undefined)
/** The size at which words fit, from `most` down to `least`. */
export const fitted = (words: readonly string[], most: number, least: number, w: number): number =>
  Math.max(least, Math.min(most, ...words.map((s) => (most * w) / Math.max(1, wide(s, most)))))

const mix = (a: readonly number[], b: readonly number[], t: number): string =>
  `rgb(${a.map((v, i) => String(Math.round(v + ((b[i] ?? v) - v) * t))).join(' ')})`

// ── the flask ──
const FLASK = 'M-9 -78V-46L-33 -8Q-37 2 -26 2H26Q37 2 33 -8L9 -46V-78z'
export const FLASK_HIGH = 92
/** Its foot at 0, 0. The liquid is thicker and browner the more there is in it: `thick` runs from 0 to 1. */
export function flask(thick: number, id: string, letter = '', tint = PAPER): string {
  const liquid = mix([247, 226, 160], [214, 178, 112], thick)
  let bits = ''
  for (let i = 0; i < 2 + 14 * thick; i++)
    bits += dot(-24 + ((i * 37) % 50), -20 + ((i * 23) % 20), 2.4, { fill: '#fffaf0' })
  return (
    path(FLASK, { fill: 'rgba(225,243,240,.55)' }) +
    `<clipPath id="${id}"><path d="${FLASK}"/></clipPath><g clip-path="url(#${id})">` +
    path('M-40 -28Q-14 -33 6 -27T40 -29V6H-40z', { fill: liquid }) +
    `<g opacity="${f2(0.25 + 0.5 * thick)}">${bits}</g>` +
    path('M-40 -28Q-14 -33 6 -27T40 -29', { ink: 'rgba(255,255,255,.8)', w: 1.6 }) +
    '</g>' +
    path('M-21 -12L-6 -40', { ink: 'rgba(255,255,255,.85)', w: 3 }) +
    path(FLASK, { ink: INK, w: 3 }) +
    path('M16 -20h7M13 -28h7', { ink: INK, w: 1.4 }) +
    path('M-12 -92q12 -7 24 0l2 16q-14 5 -28 0z', { fill: '#d5dbe4', ink: INK, w: 2.4 }) +
    path('M-6 -90l-1 13M1 -92v15M7 -90l1 13', { ink: C.steel, w: 1.4 }) +
    (letter ? dot(0, -17, 21, { fill: tint, ink: INK, w: 3 }) + text(0, -16.5, 35, letter) : '')
  )
}

// ── the glass ──
export const LOOKS = [
  { ink: BLUE, dash: '' },
  { ink: ROSE, dash: '11 7' },
] as const
/** The numbers up the side: what is needed, half of it, and nothing. */
export const sideOf = (
  g: Glass,
): { words: string; size: number; spot: readonly [number, number, number, number] }[] =>
  [0, 0.5, 1].map((k) => {
    const words = written(g.need * k)
    const size = k === 1 ? g.size + 2 : g.size
    const [w, h] = [wide(words, size), size * 0.76]
    return { words, size, spot: [g.left - 10 - w, g.y(g.need * k) - h / 2, w, h] }
  })
/** How much room what is needed keeps to either side of its dot. */
export const armOf = (g: Glass): number => Math.max(10, Math.min(15, g.box.h / 18))
/** The dark glass with its graph: the hours along the bottom are under the rail (`rails`). */
export function glass(g: Glass, dueAt: number, hour: number): string {
  const { need } = g
  const { x, y, w, h } = g.box
  const [l, r] = [g.left, g.right]
  let faint = ''
  let clear = `M${f(l)} ${f(g.y(need / 2))}H${f(r)}`
  let names = ''
  for (const { words, size, spot } of sideOf(g))
    names += text(l - 10, spot[1] + spot[3] / 2 + 0.5, size, words, {
      fill: size > g.size ? GOLD : PALE,
      at: 'end',
    })
  for (let k = 0; k < dueAt; k++) {
    const up = `M${f(g.x(k))} ${f(g.axis)}V${f(g.y(g.max))}`
    if ((dueAt - k) % hour) faint += up
    else clear += up
  }
  const high = g.y((need * 9) / 8)
  let hatch = ''
  for (let i = -20; i < (r - l) / 22 + 4; i++) hatch += `M${f(l + i * 22)} ${f(high)}l300 -300`
  const gold = g.y(need)
  return (
    '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f5463"/><stop offset="1" stop-color="#263f55"/></linearGradient>' +
    `<clipPath id="pane"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="12"/></clipPath>` +
    `<clipPath id="rich"><rect x="${f(l)}" y="${f(g.y(g.max))}" width="${f(r - l)}" height="${f(high - g.y(g.max))}"/></clipPath>` +
    box(x + 4, y + 7, w, h, 12, { fill: 'rgba(40,25,50,.24)' }) +
    box(x, y, w, h, 12, { fill: 'url(#glass)', ink: INK, w: 3 }) +
    `<g clip-path="url(#pane)">${path(`M${f(x + w * 0.55)} ${f(y)}h${f(w * 0.13)}l${f(-w * 0.2)} ${f(h)}h${f(-w * 0.13)}z`, { fill: 'rgba(255,255,255,.05)' })}</g>` +
    path(faint, { ink: 'rgba(239,230,212,.1)', w: 1.1 }) +
    path(clear, { ink: 'rgba(239,230,212,.22)', w: 1.1 }) +
    `<g clip-path="url(#rich)">${path(hatch, { ink: 'rgba(217,130,91,.26)', w: 5 })}</g>` +
    path(`M${f(l)} ${f(g.y(g.max) - 4)}V${f(g.axis)}H${f(r)}`, { ink: PALE, w: 2.2 }) +
    names +
    (g.y(g.max) + 10 < gold - 22 && wide(SIGN.unit, 14) + 12 < l - x
      ? text(l - 10, g.y(g.max) + 4, 14, SIGN.unit, { fill: '#c9d5d2', at: 'end' })
      : '') +
    path(`M${f(l)} ${f(gold)}H${f(r)}`, { ink: GOLD, w: 2.4, more: 'stroke-dasharray="1 8"' }) +
    path(`M${f(r)} ${f(g.y(g.max))}V${f(g.axis)}`, { ink: GOLD, w: 2.2 })
  )
}
/** The words on the hatching, as many as fit between the graph's two lines. */
export const richWords = (g: Glass): string =>
  SIGN.rich.find((t) => wide(t, 14) <= g.right - g.left - 12) ?? ''
export const rich = (g: Glass): string =>
  text(g.left + 6, g.y(g.max) + 13, 14, richWords(g), { fill: '#e9a98a', at: 'start' })
/** The brass rails with a notch to every step. `hour`: so many notches from one time to the next. */
export function rails(g: Glass, dueAt: number, hour: number): string {
  const [a, b] = [g.left - 20, g.right + 18]
  let s = ''
  g.rails.forEach((y) => {
    s +=
      box(a, y + 4, b - a, RAIL, 7, { fill: 'rgba(40,25,50,.25)' }) +
      box(a, y, b - a, RAIL, 7, { fill: C.gold, ink: C.goldI, w: 2.4 }) +
      path(`M${f(a + 8)} ${f(y + 4)}H${f(b - 8)}`, { ink: '#fbe3a6', w: 2 })
    let ticks = ''
    for (let k = 0; k <= dueAt; k++)
      ticks += `M${f(g.x(k))} ${f(y + 3)}v${(dueAt - k) % hour ? '6' : '9'}`
    s += path(ticks, { ink: C.goldI, w: 2 })
  })
  return s
}
/** The times under the rail. `own`: where the flask's own time is and how wide, over any that it covers. */
export function times(
  g: Glass,
  dueAt: number,
  hour: number,
  time: (notch: number) => string,
  own: readonly [at: number, w: number],
): string {
  const [at, w] = own
  const size = g.size + 1
  // Every other one, where two next to each other would touch. The last, when they are due, is always there.
  const most = Math.max(...Array.from({ length: dueAt + 1 }, (_, k) => wide(time(k), size + 1.5)))
  const every = g.x(hour) - g.x(0) < most + 5 ? hour * 2 : hour
  let s = ''
  for (let k = 0; k <= dueAt; k++) {
    if ((dueAt - k) % every) continue
    const last = k === dueAt
    const words = time(k)
    if (Math.abs(g.x(k) - at) < (w + wide(words, size)) / 2 + 2) continue
    s += text(g.x(k), g.times, size + (last ? 1.5 : 0), words, last ? { fill: GOLDEN } : {})
  }
  return s
}
export const pillWide = (words: string, size: number): number => wide(words, size) + size * 0.95
/** The time a flask stands at, over the times on the wall. */
export const pill = (
  x: number,
  y: number,
  words: string,
  size: number,
  ink: string = GOLD,
): string => {
  const w = pillWide(words, size)
  return (
    box(x - w / 2, y - size * 0.72, w, size * 1.44, size * 0.5, {
      fill: '#2f3d52',
      ink: INK,
      w: 2,
    }) + text(x, y, size, words, { fill: ink })
  )
}

// ── what there is to know about a flask (CR-50) ──
/** A tag beside a flask, on whichever side has the room. `x`, `y`: the flask's middle and its foot. */
export function tag(
  g: Glass,
  x: number,
  y: number,
  lines: readonly (readonly Bit[])[],
): { svg: string; spot: readonly [number, number, number, number] } {
  const rows = lines.flatMap((bits) => rowsOf(bits, 1e4, TAG))
  const [w, h] = [widest(rows) + 18, tagHigh(rows.length)]
  const near = 34 * g.flask + 12
  // Never over the numbers up the side, where the other side has the room.
  const side = x - near - w > g.left + 4 || x + near + w > g.box.x + g.box.w - 4 ? -1 : 1
  const left = side < 0 ? x - near - w : x + near
  const top = y - 6 - h
  const each = (h - 6) / rows.length
  let svg =
    path(
      `M${f(x + side * (near + 1))} ${f(top + h * 0.55 - 5)}L${f(x + side * (near - 9))} ${f(top + h * 0.55 + 4)}L${f(x + side * (near + 1))} ${f(top + h * 0.55 + 7)}z`,
      { fill: PAPER, ink: INK, w: 2 },
    ) + box(left, top, w, h, 8, { fill: PAPER, ink: INK, w: 2 })
  svg += path(
    `M${f(x + side * (near + 2))} ${f(top + h * 0.55 - 3.4)}V${f(top + h * 0.55 + 5.6)}`,
    { ink: PAPER, w: 2.6 },
  )
  rows.forEach((row, i) => {
    svg += rowAt(row, left + 9, top + 3 + each * (i + 0.5), TAG, { ink: INK, edge: INK })
  })
  return { svg, spot: [left, top, w, h] }
}
/** The minutes from a flask to when they are due, on its rail: as many words as there is room for. */
export function bar(
  g: Glass,
  x: number,
  y: number,
  ways: readonly string[],
  room: { readonly from: number; readonly to: number },
): string {
  const size = g.size > 14 ? 15.5 : 14
  const h = RAIL + 3
  const [a, b] = [x, g.right]
  const s = b - a > 1 ? box(a, y, b - a, RAIL, 3, { fill: MINUTES, ink: INK, w: 2 }) : ''
  const half = 34 * g.flask + 3
  const inside = b - a - half
  const found = ways.find((t) => chipWide(t, size) <= inside - 2)
  const words = found ?? ways.at(-2) ?? ''
  const w = chipWide(words, size)
  // In the middle of what can be seen of the bar; and where that is short, past its end, or before the flask.
  const past = a + half
  const left = found
    ? a + half + (inside - w) / 2
    : past + w <= room.to
      ? past
      : Math.max(room.from, a - half - w)
  return (
    s +
    box(left, y + RAIL / 2 - h / 2, w, h, 6, { fill: MINUTES, ink: INK, w: 2 }) +
    text(left + w / 2, y + RAIL / 2, size, words, { fill: '#fff' })
  )
}

// ── the equation (CR-04) ──
export interface Sum {
  readonly start: string
  /** Under the start: whose it is. */
  readonly holds: string
  /** Minutes until they are due, minutes to wake up, and minutes to double. */
  readonly minutes: string
  readonly wait: string | null
  readonly double: string
  /** When they are due. */
  readonly at: string
  readonly need: string
  /** What it comes to, once a miss has shown that: nothing else than what is needed stands there before. */
  readonly comes: { readonly text: string; readonly about: boolean; readonly seen: number } | null
  /** How far the goal has turned from dashes to gold: it is right. */
  readonly got: number
  /** CR-38: it hadn't woken, so there is nothing that the rule comes to. */
  readonly not: boolean
  /** What really happened, where that is not what the rule says. */
  readonly but: readonly string[] | null
  readonly letter: string
  readonly tint: string
}
/** As much of it as says how wide it is. */
export type Wide = Pick<Sum, 'start' | 'minutes' | 'wait' | 'double' | 'holds' | 'need'>
const LABEL = 14
/** As it is laid out for letters of a size: how wide each part is. All of it is in parts of the size of the "2". */
interface Parts {
  readonly s: number
  readonly start: number
  readonly times: number
  readonly two: number
  readonly round: number
  readonly over: number
  readonly power: number
  /** As much room as the exponent gets: where nothing is beside it, no less than its names need. */
  readonly slot: number
  readonly equals: number
  readonly need: number
}
const MAIN = 0.68
const SMALL = 0.46
const small = (s: number): number => Math.max(LABEL, s * SMALL)
const main = (s: number): number => Math.max(LABEL, s * MAIN)
function partsOf(s: number, all: readonly Wide[], names: number): Parts {
  const most = (how: (w: Wide) => number): number => Math.max(...all.map(how))
  const over = most(
    (w) =>
      chipWide(w.minutes, small(s)) +
      (w.wait === null ? 0 : chipWide(w.wait, small(s)) + small(s) * 1.1),
  )
  const power =
    Math.max(
      over,
      most((w) => chipWide(w.double, small(s))),
    ) +
    6 +
    2 * s * 0.2
  return {
    s,
    start: most((w) => chipWide(w.start, main(s))),
    times: s * 0.72,
    two: s * 0.62,
    round: s * 0.2,
    over,
    power,
    slot: Math.max(power, names),
    equals: s * 0.86,
    need: most((w) => chipWide(w.need, main(s))),
  }
}
/** How high the exponent is: its two numbers with the line between them, and a little over and under. */
const powerHigh = (s: number): number => 2 * small(s) * CHIP + 13
/** How much is over the middle of the "2". */
const aboveOf = (s: number, names: boolean, waits: boolean): number =>
  powerHigh(s) + s * RAISED + (names ? (waits ? 38 : 20) : 2)
/** The "2" is never smaller. */
const LEAST = 30
/** One more row under the equation. */
const MORE = 21
/** The round brackets end this far over the middle of the "2". */
const RAISED = 0.19
export interface Type {
  readonly parts: Parts
  readonly tall: boolean
  /** Whether "million at 8:00" is beside what is needed, and how much of it. */
  readonly names: 'all' | 'unit' | null
  /** Whether the names of the exponent's numbers are over it and under it. In a small window they are on the rail and in the facts. */
  readonly over: boolean
  readonly under: boolean
  /** Whether there is a row to spare, beside the glass, for what is needed under what the food did. */
  readonly extra: boolean
}
/** CR-04: settled once for the widest rule a round can come to, so that nothing jumps while the flask moves. */
export function typeOf(
  r: Rect & { readonly tall: boolean },
  all: readonly Wide[],
  at: string,
): Type {
  const { tall } = r
  const waits = all.some((w) => w.wait !== null)
  const [w, h] = [r.w - 20, r.h - 16]
  const slot = (under: boolean): number => (tall && under ? wide(SIGN.toDouble, LABEL) + 8 : 0)
  const fits = (s: number, over: boolean, under: boolean, more = 0): boolean => {
    const p = partsOf(s, all, slot(under))
    const left = p.start + p.times + p.two + p.slot
    const above = aboveOf(s, over, waits)
    const below = Math.max((main(s) * CHIP) / 2, s * 0.36) + 20
    return tall
      ? left <= w && above + below + 10 + main(s) * CHIP + 24 + more <= h
      : left + p.equals + p.need <= w && above + below <= h
  }
  let s = 66
  let [over, under] = [true, true]
  for (const [a, b] of [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ] as const) {
    ;[s, over, under] = [66, a, b]
    while (s > LEAST && !fits(s, a, b)) s -= 0.5
    if (fits(s, a, b)) break
  }
  const parts = partsOf(s, all, slot(under))
  const free = tall
    ? w - parts.equals - parts.need - 8
    : w - parts.start - parts.times - parts.two - parts.slot - parts.equals - parts.need - 8
  const names = [SIGN.from(at), SIGN.unit].map((t) => wide(t, LABEL + 1) <= free)
  const extra = tall && fits(s, over, under, MORE)
  return { parts, tall, names: names[0] ? 'all' : names[1] ? 'unit' : null, over, under, extra }
}
const curve = (x: number, y0: number, y1: number, w: number, s: -1 | 1): string => {
  const bend = w * 0.95
  const [a, b] =
    s < 0 ? [x + w * 0.8, x + w * 0.8 - bend * 1.5] : [x + w * 0.2, x + w * 0.2 + bend * 1.5]
  return `M${f(a)} ${f(y0)}Q${f(b)} ${f((y0 + y1) / 2)} ${f(a)} ${f(y1)}`
}
/** The equation on its card: every number in its own color, which it has wherever it is. */
export function sum(r: Rect & { readonly tall: boolean }, it: Sum, type: Type): string {
  const { parts: p, tall, names } = type
  const { s } = p
  const [m, sm] = [main(s), small(s)]
  const word = (x: number, y: number, t: string, fill: string, at: 'start' | 'middle' | 'end') =>
    text(x, y, LABEL, t, { fill, at })
  const of = (chip1: string, fill: string, ink = '#fff'): Chip => ({ chip: chip1, fill, ink })
  let out =
    box(r.x + 3, r.y + 5, r.w, r.h, 12, { fill: 'rgba(40,25,50,.24)' }) +
    box(r.x, r.y, r.w, r.h, 12, { fill: PAPER, ink: INK, w: 2.8 })
  const waits = it.wait !== null
  const above = aboveOf(s, type.over, waits)
  const below = Math.max((m * CHIP) / 2, s * 0.36) + 20
  const second = m * CHIP + 24 + (type.extra ? MORE : 0)
  const all = tall ? above + below + 10 + second : above + below
  // The middle of the first row's letters.
  const y = r.y + (r.h - all) / 2 + above
  const left = p.start + p.times + p.two + p.slot
  const wideAll = tall
    ? left
    : left +
      p.equals +
      p.need +
      (names ? 8 + wide(names === 'all' ? SIGN.from(it.at) : SIGN.unit, LABEL + 1) : 0)
  const x0 = r.x + Math.max(12, (r.w - wideAll) / 2)
  let x = x0 + (p.start - chipWide(it.start, m)) / 2
  out += chip(x, y, m, of(it.start, START), INK)
  const mid = x0 + p.start / 2
  const holds = wide(it.holds, LABEL)
  const hx = Math.max(r.x + 10, mid - holds / 2)
  out += word(hx, y + below - 9, it.holds, START, 'start')
  x = x0 + p.start
  out += text(x + p.times / 2, y, s * 0.62, '×')
  x += p.times
  out += text(x + p.two * 0.46, y, s, '2')
  x += p.two
  // The exponent, in round brackets that end well over the middle of the "2".
  const foot = y - s * RAISED
  const head = foot - powerHigh(s)
  const bar1 = (foot + head) / 2
  // Its names are over and under the middle of it where it has them to itself, and else begin where it does.
  x += (p.slot - p.power) / 2
  const cx = x + p.power / 2
  out +=
    path(curve(x, head, foot, p.round, -1) + curve(x + p.power - p.round, head, foot, p.round, 1), {
      ink: INK,
      w: Math.max(2.6, s * 0.075),
    }) +
    path(`M${f(x + p.round + 2)} ${f(bar1)}H${f(x + p.power - p.round - 2)}`, {
      ink: INK,
      w: Math.max(2, s * 0.055),
    })
  const [up, down] = [bar1 - (sm * CHIP) / 2 - 3.5, bar1 + (sm * CHIP) / 2 + 3.5]
  const [mw, ww] = [chipWide(it.minutes, sm), it.wait === null ? 0 : chipWide(it.wait, sm)]
  const over = mw + (waits ? ww + sm * 1.1 : 0)
  let ox = cx - over / 2
  out += chip(ox, up, sm, of(it.minutes, MINUTES), INK)
  ox += mw
  if (it.wait !== null) {
    out +=
      text(ox + sm * 0.55, up, sm * 1.15, '−') + chip(ox + sm * 1.1, up, sm, of(it.wait, WAKE), INK)
  }
  out += chip(cx - chipWide(it.double, sm) / 2, down, sm, of(it.double, DOUBLE), INK)
  /** A name in the color of its number, over or under it, and on the card. */
  const named = (at: number, ny: number, t: string, fill: string): string => {
    const w = wide(t, LABEL)
    return word(clamp(tall ? cx - w / 2 : at, r.x + 10, r.x + r.w - 10 - w), ny, t, fill, 'start')
  }
  const from = x + 1
  if (type.over) out += named(from, head - 10, SIGN.before(it.at), MINUTES)
  if (type.over && waits) out += named(from, head - 28, SIGN.wake, WAKE)
  if (tall && type.under) out += named(from, foot + 11, SIGN.toDouble, DOUBLE)
  // What the food did is on the same row, and the name makes way where there is no room for both.
  const end = Math.min(r.x + r.w - 10, x0 + wideAll)
  const but = it.but?.find((t) => tall || end - wide(t, LABEL) >= hx + holds + 8) ?? it.but?.at(-1)
  const beside1 = Math.max(from - p.two, hx + holds + 10)
  // After a miss: what the food did, and what is needed.
  const row = (bits: readonly Bit[]): Row[] => rowsOf(bits, 1e4, LABEL)
  const need = it.not ? [] : row([`${SIGN.need} `, of(it.need, GOLD, INK)])
  const did = but === undefined ? [] : row([but])
  const both = widest(did) + (did.length ? 14 : 0) + widest(need)
  const said = tall
    ? [...did, ...(did.length && !type.extra ? [] : need)]
    : did.length && end - both < hx + holds + 8
      ? did
      : [...did, ...need]
  const rightW = said.length > 1 ? both : widest(said)
  const free = beside1 + wide(SIGN.toDouble, LABEL) + 12 <= end - rightW
  if (!tall && type.under && (it.comes === null || free))
    out += named(beside1, y + below - 9, SIGN.toDouble, DOUBLE)
  // What it has to come to, or after a miss what it did.
  const [ex, ey] = tall ? [x0, y + below + 6 + (m * CHIP) / 2] : [x + p.power, y]
  const about = !!it.comes?.about && !it.not
  const sign = text(ex + p.equals * 0.5, ey, s * 0.74, '=')
  const [sx, sw] = [ex + p.equals * 0.5, s * 0.19]
  const wave = (dy: number): string =>
    `M${f(sx - sw)} ${f(ey + dy)}q${f(sw * 0.5)} ${f(-s * 0.12)} ${f(sw)} 0t${f(sw)} 0`
  out += about
    ? see(1 - (it.comes?.seen ?? 0), sign) +
      see(
        it.comes?.seen ?? 0,
        path(wave(-s * 0.08) + wave(s * 0.12), { ink: INK, w: Math.max(2.8, s * 0.085) }),
      )
    : sign
  if (it.not)
    out += path(
      `M${f(ex + p.equals * 0.5 - s * 0.17)} ${f(ey + s * 0.26)}l${f(s * 0.34)} ${f(-s * 0.52)}`,
      {
        ink: MINUTES,
        w: Math.max(3, s * 0.085),
      },
    )
  const gx = ex + p.equals
  const goal = (got: boolean): string =>
    chip(gx, ey, m, goalChip(it.need, got, { fill: GOLD, ink: INK }), INK)
  // "million at 8:00", or as much of it as there is room for.
  const says = names === 'all' ? [SIGN.from(it.at), SIGN.unit] : names === 'unit' ? [SIGN.unit] : []
  const beside = (w: number, fill: string): string => {
    const words = says.find((t) => gx + w + 8 + wide(t, LABEL + 1) <= r.x + r.w - 8)
    return words ? text(gx + w + 8, ey, LABEL + 1, words, { fill, at: 'start' }) : ''
  }
  // Beside it, or where the equation takes all of its row, over it.
  const goalW = chipWide(it.need, m)
  const isGoal =
    gx + goalW + 8 + wide(SIGN.goal, LABEL + 1) <= r.x + r.w - 8
      ? text(gx + goalW + 8, ey, LABEL + 1, SIGN.goal, { fill: GOLDEN, at: 'start' })
      : text(gx + goalW / 2, ey - (m * CHIP) / 2 - 10, LABEL + 1, SIGN.goal, { fill: GOLDEN })
  const { comes } = it
  if (comes && !it.not) {
    const words = comes.text
    let cs = m
    while (chipWide(words, cs) > r.x + r.w - 10 - gx && cs > LABEL) cs = Math.max(LABEL, cs - 0.5)
    out +=
      see(1 - comes.seen, goal(false) + isGoal) +
      see(
        comes.seen,
        chip(gx, ey, cs, of(words, '#fff', MISS), INK) + beside(chipWide(words, cs), INK),
      )
  } else
    out += see(1 - it.got, goal(false) + isGoal) + see(it.got, goal(true) + beside(goalW, GOLDEN))
  if (comes) {
    let [wx, wy] = [end - rightW, y + below - 9]
    if (tall) wy = ey + (m * CHIP) / 2 + 13
    let notes = ''
    for (const one of said) {
      if (tall) wx = r.x + (r.w - one.w) / 2
      notes += rowAt(one, wx, wy, LABEL, { ink: did.includes(one) ? MINUTES : GOLDEN, edge: INK })
      if (tall) wy += MORE
      else wx += one.w + 14
    }
    out += see(comes.seen, notes)
  }
  if (it.letter)
    out +=
      dot(r.x + 20, r.y + 20, 13, { fill: it.tint, ink: INK, w: 2 }) +
      text(r.x + 20, r.y + 20.3, 18, it.letter)
  return out
}

/** The wall, right across the window. */
export function walls(l: number, t: number, w: number, h: number): string {
  return (
    '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d3c4"/><stop offset="1" stop-color="#efe0cd"/></linearGradient>' +
    box(l - 10, t - 10, w + 20, h + 20, 0, { fill: 'url(#wall)' })
  )
}
