// The cards of Skate Ramp: what the jump needs and what the ramp is made of, and what the wedge with no number makes with the
// others (specs/stalls/w04-skate-ramp.md SK-06, SK-15, SK-16, SK-22, SK-23), as SVG text.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { fade, fitted, MADE, n, text, wide } from '../rope-and-tailor/ink.ts'
import { clamp } from './plan.ts'
import type { Mystery } from './rounds.ts'
import { BLUE, out, RED, slice, wood, type Pose } from './wedge.ts'
import { CLUE, clueOf, deg, LABELS } from './words.ts'

const EDGE = '#8a5426'
const CREAM = '#ffe9b8'
const paper = (r: Rect, lit = false): string =>
  box(r.x + 2, r.y + 5, r.w, r.h, 14, { fill: 'rgba(40,30,50,.2)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, 14, {
    fill: lit ? '#fff4c9' : '#fffaf0',
    ink: lit ? '#b37a00' : EDGE,
    w: lit ? 5 : 3.4,
  })
export const tick = (x: number, y: number, r: number): string =>
  oval(x, y, r, r, { fill: '#2f9e44', ink: '#155f27', w: 2.4 }) +
  path(`M${n(x - r * 0.45)} ${n(y)}l${n(r * 0.34)} ${n(r * 0.36)}l${n(r * 0.58)} ${n(-r * 0.72)}`, {
    ink: '#fff',
    w: r * 0.28,
  })

export interface Goal {
  readonly title: string
  readonly need: number
  /** What is on the ramp: "30° + 20°", or nothing yet. */
  readonly sum: string
  /** What it comes to, once it is told, and how much of that is there yet. */
  readonly total: string
  readonly k: number
  readonly right: boolean
  /** In place of "Your ramp", where there is more to say of it. */
  readonly word: string | null
  /** SK-24: a wedge is picked, and a tap here puts it on this ramp. */
  readonly lit: boolean
}
interface Bit {
  readonly t: string
  readonly ink: string
}
/** Words in more than one color and then a tick, all in the middle together. */
function row(x: number, y: number, size: number, bits: readonly Bit[], ticked = 0): string {
  const some = bits.filter((b) => b.t)
  const words = some.map((b) => b.t).join(' ')
  const room = ticked > 0 ? size * 1.5 : 0
  const inner = some.map((b, i) => `<tspan fill="${b.ink}">${i ? ' ' : ''}${b.t}</tspan>`).join('')
  return (
    text(x - room / 2, y, size, inner) +
    (ticked > 0 ? fade(ticked, tick(x + (wide(words, size) + 0.5 * size) / 2, y, size * 0.58)) : '')
  )
}
const PALE = '#7d7078'
/** What is on the ramp and what it comes to, in one row, or in two where that would be too small. */
function sums(
  g: Goal,
  size: number,
  w: number,
  least: number,
  /** From what size on it is in one row. */
  whole = 13.5,
): { rows: Bit[][]; size: number } {
  const sum: Bit = g.sum ? { t: g.sum, ink: MADE } : { t: LABELS.nothing, ink: PALE }
  // One wedge by itself is its own total.
  const alone = !g.sum.includes('+') && g.total.startsWith('=')
  if (g.k <= 0 || alone) return { rows: [[sum]], size: fitted(sum.t, size, w, least) }
  // In words it is what is wrong, and a total is what it comes to.
  const total: Bit = { t: g.total, ink: g.total.startsWith('=') ? MADE : RED }
  const room = w - (g.right ? size * 1.5 : 0)
  const one = fitted(`${g.sum} ${g.total}`, size, room, 1)
  if (one >= Math.min(size, whole)) return { rows: [[sum, total]], size: one }
  const both = Math.min(fitted(g.sum, size, w, least), fitted(g.total, size, room, least))
  return { rows: [[sum], [total]], size: both }
}
/** A slice as wide as it says, and its number beside it, in the middle of a place. */
function needs(g: Goal, x: number, y: number, w: number, h: number, most: number): string {
  if (h < 10) return ''
  const sin = Math.sin((g.need * Math.PI) / 180)
  const number = Math.min(h * 0.86, most, w * 0.27)
  const nw = wide(deg(g.need), number)
  const q = Math.min((h - 4) / sin, w - nw - 12, h * 1.35)
  const sx = x + (w - q - 10 - nw) / 2
  const p: Pose = { x: sx, y: y + (h + q * sin) / 2, r: q, from: 0, way: 1 }
  return (
    path(slice(p, q, 0, g.need), { fill: CREAM, ink: '#6e3c17', w: 3.2 }) +
    text(sx + q + 10, y + h / 2, number, deg(g.need), '#8a3b12', 'start')
  )
}
/** SK-06: what is needed over what there is, or beside it in a long, low card. Everything is in the middle of its part. */
export function goalCard(r: Rect, g: Goal, two = false): string {
  const long = r.w > r.h * 2.1 && !two
  const low = r.h < (two ? 134 : 112)
  const pad = low ? 8 : 12
  const label: Bit = { t: g.word ?? LABELS.yours, ink: g.word ? RED : INK }
  if (long) {
    const half = r.w * 0.46
    const [lw, rw] = [half - 2 * pad, r.w - half - 2 * pad]
    const most = clamp(r.h * 0.17, 14, 22)
    const title = Math.min(fitted(g.title, most, lw, 12), fitted(label.t, most, rw, 12))
    const top = r.y + pad + title * 0.5
    const from = r.y + pad + title * 1.2 + 6
    const high = r.y + r.h - pad - from
    const { rows, size } = sums(g, clamp(r.h * 0.2, 17, 28), rw, 12)
    const [x, mid] = [r.x + half + pad + rw / 2, from + high / 2]
    return (
      paper(r, g.lit) +
      path(`M${n(r.x + half)} ${n(r.y + pad)}v${n(r.h - 2 * pad)}`, { ink: '#e6d4b0', w: 2.6 }) +
      text(r.x + half / 2, top, title, g.title) +
      needs(g, r.x + pad, from, lw, high, 46) +
      text(x, top, title, label.t, label.ink) +
      rows
        .map((b, i) =>
          row(
            x,
            mid + (i - (rows.length - 1) / 2) * size * 1.3,
            size,
            b,
            g.right && i === rows.length - 1 ? g.k : 0,
          ),
        )
        .join('')
    )
  }
  const w = r.w - 2 * pad
  const x = r.x + r.w / 2
  const title = fitted(g.title, low ? clamp(r.h * 0.15, 13, 20) : clamp(r.h * 0.125, 15, 20), w, 11)
  const size = low ? clamp(r.h * 0.155, 16, 20) : clamp(r.h * 0.155, 16, 24)
  const least = low ? 10 : 11
  const done = g.k > 0
  let rows: Bit[][]
  let s: number
  if (low && !done) {
    // One row for what it is and the sum.
    const sum = sums(g, size, w, least)
    const first: Bit = { t: `${label.t}:`, ink: INK }
    rows = [[first, ...(sum.rows[0] ?? [])]]
    const all = rows[0]?.map((b) => b.t).join(' ') ?? ''
    s = fitted(all, size, w, least)
    // As many as five numbers have a row of their own.
    if (wide(all, s) > w) {
      rows = [[label], ...sums(g, size, w, 9).rows]
      s = fitted(g.sum, size, w, 9)
    }
  } else {
    const sum = sums(g, size, w, low ? least : 12, r.h < 90 ? 9 : 13.5)
    // Beside a result a low card has the sum alone, with what more there is to say of it.
    rows = low && !g.word ? sum.rows : [[label], ...sum.rows]
    s = sum.size
  }
  const sizes = rows.map((b) =>
    b[0] === label ? fitted(label.t, Math.max(14, low ? s : s * 0.76), w, least) : s,
  )
  const used = sizes.reduce((a, b) => a + b * 1.16, 0)
  let at = r.y + r.h - pad - used + 1
  const top = at
  const bottom = rows
    .map((b, i) => {
      const own = sizes[i] ?? s
      const y = at + own * 0.58
      at += own * 1.16
      return row(x, y, own, b, g.right && done && i === rows.length - 1 ? g.k : 0)
    })
    .join('')
  // The slice keeps off the words over it.
  const from = r.y + pad + title * 0.95 + (low ? 4 : 7)
  const rule = low ? 0 : 6
  const room = top - rule - 3 - from
  // Where the sum takes two rows on the lowest cards, there is no room for a slice, and the number goes up beside its name.
  const bare = room < 17
  const name = bare ? `${g.title} ${deg(g.need)}` : g.title
  return (
    paper(r, g.lit) +
    text(x, r.y + pad + title * 0.45, bare ? fitted(name, title, w, 9) : title, name) +
    (bare ? '' : needs(g, r.x + pad, from, w, room, low ? 30 : 44)) +
    (low ? '' : path(`M${n(r.x + pad)} ${n(top - 5)}h${n(w)}`, { ink: '#e6d4b0', w: 2.6 })) +
    bottom
  )
}

// ── the wedge with no number ──
interface Clued {
  readonly stacked: boolean
  readonly q: number
  readonly size: number
  readonly head: number
}
const EVERY = Object.values(CLUE)
/** Its words, in the rows they have or in as many as a narrow place needs, whichever has the bigger letters. None fit at size 0. */
function set(words: readonly string[], w: number, h: number, most: number): [number, string[]] {
  const fit = (all: readonly string[]): [number, string[]] => {
    for (let size = most; size >= 9; size -= 0.5) {
      const rows = all.flatMap((t) => wrap(t, w, size / 1.03))
      if (rows.length * size * 1.16 <= h && rows.every((t) => wide(t, size) <= w))
        return [size, rows]
    }
    return [0, [...all]]
  }
  // A number never stands in a row alone.
  const glued = words.map((t) => t.replace(/ (?=\d)/, '\u00a0'))
  const [even, tight] = [fit(glued), fit([glued.join(' ')])]
  return even[0] > tight[0] || (even[0] === tight[0] && even[1].length <= tight[1].length)
    ? even
    : tight
}
/** SK-22: the same for a corner and for an edge, so that the letters are as big at both levels. */
const worked = new Map<string, Clued>()
function clued(r: Rect, pad: number): Clued {
  const key = `${n(r.w)} ${n(r.h)}`
  const was = worked.get(key)
  if (was) return was
  const head = clamp(r.h * 0.15, 13, 20)
  const [w, h] = [r.w - 2 * pad, r.h - 2 * pad - head * 1.3 - 2]
  const most = clamp(r.h * 0.16, 13.5, 21)
  const size = (sw: number, sh: number): number =>
    Math.min(...EVERY.map((t) => set(t, sw, sh, most)[0]))
  let best: Clued = { stacked: false, q: 0, size: 0, head }
  let least = -1
  for (const stacked of [false, true])
    for (let k = 0.3; k < 0.72; k += 0.02) {
      // The bigger of the two is as wide as two of its own lengths.
      const q = stacked ? Math.min(h * k, w / 2 - 8) : Math.min((w * k) / 2 - 7, h - 5)
      const s = stacked ? size(w, h - q - 9) : size(w - 2 * q - 24, h)
      if (!s || q < 10) continue
      // Its numbers have to fit in it as well.
      const score =
        2 * Math.min(q / (r.h * 0.42), 1) + 3.4 * Math.min(s / most, 1) - 0.2 * Math.max(0, 30 - q)
      if (score > least) [best, least] = [{ stacked, q, size: s, head }, score]
    }
  worked.set(key, best)
  return best
}
/** SK-22, SK-23: the wedge with no number beside what is known, in a square corner or along a straight edge. */
export function clueCard(
  r: Rect,
  m: Mystery,
  wedge: number,
  told: boolean,
  sum: string | null,
  k: number,
): string {
  const pad = clamp(r.h * 0.08, 7, 11)
  const { stacked, q: edge, size: most, head } = clued(r, pad)
  const corner = m.whole === 90
  const color = wood(m.i)
  // What is known lies first, then the wedge, then what else is known.
  const parts = [
    { a: m.known[0] ?? 0, known: true },
    { a: wedge, known: false },
    ...(m.known.length > 1 ? [{ a: m.known[1] ?? 0, known: true }] : []),
  ]
  const top = r.y + pad + head * 1.3
  const high = r.y + r.h - pad - top
  // A corner has all of the height where it stands beside the words.
  const q = corner && !stacked ? Math.min(high - 5, 2 * edge, edge * 1.5) : edge
  const mid = stacked ? r.x + r.w / 2 : r.x + pad + edge + 8
  const px = corner ? mid - q / 2 : mid
  const py = stacked ? top + q + 1 : top + (high + q) / 2 - 1
  const p: Pose = { x: px, y: py, r: q, from: 0, way: 1 }
  const size = clamp(edge * 0.3, r.h > 98 ? 13 : 11, 19)
  let at = 0
  let art = ''
  let names = ''
  for (const { a, known } of parts) {
    art += path(slice(p, q, at, at + a), {
      fill: known ? CREAM : color[0],
      ink: known ? '#6e3c17' : color[2],
      w: 3,
    })
    const [tx, ty] = out(p, q * (known ? 0.62 : 0.72), at + a / 2)
    // A narrow slice holds a "?", and a number in it stands out a little over its edges.
    names += text(tx, ty, known || told ? size : size * 1.2, known || told ? deg(a) : '?')
    at += a
  }
  const edges = corner
    ? path(`M${n(px)} ${n(py - q - 4)}V${n(py)}H${n(px + q + 5)}`, { ink: BLUE, w: 5.4 }) +
      path(`M${n(px)} ${n(py - q * 0.16)}h${n(q * 0.16)}v${n(q * 0.16)}`, { ink: BLUE, w: 3 })
    : path(`M${n(px - q - 7)} ${n(py)}H${n(px + q + 7)}`, { ink: BLUE, w: 5.4 })
  const x0 = stacked ? r.x + pad : r.x + pad + 2 * edge + 22
  const w = r.x + r.w - pad - x0
  const y0 = stacked ? py + 6 : top
  const h = r.y + r.h - pad - y0
  const line = (t: string, i: number, many: number, s: number, ink: string): string =>
    text(x0 + w / 2, y0 + h / 2 + (i - (many - 1) / 2) * s * 1.16, s, t, ink)
  const [ts, rows] = set(clueOf(m), w, h, most)
  let note = rows.map((t, i) => line(t, i, rows.length, ts, INK)).join('')
  if (sum && k > 0) {
    const [left = '', whole = ''] = sum.split(' = ')
    const big = Math.min(24, r.h * 0.19)
    const one = fitted(sum, big, w, 1)
    const split = [left, `= ${whole}`]
    const two = Math.min(...split.map((t) => fitted(t, Math.min(big, h / 2.4), w, 11)))
    const lines = one >= two * 0.9 ? [sum] : split
    const s = lines.length > 1 ? two : one
    note =
      fade(1 - k, note) + fade(k, lines.map((t, i) => line(t, i, lines.length, s, MADE)).join(''))
  }
  return (
    paper(r) +
    text(r.x + r.w / 2, r.y + pad + head * 0.46, head, LABELS.mystery) +
    art +
    edges +
    names +
    note
  )
}
