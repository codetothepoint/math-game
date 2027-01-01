// The cards of Skate Ramp: what the jump needs and what the ramp is made of, and what the wedge with no number makes with the
// others (specs/stalls/w04-skate-ramp.md SK-06, SK-15, SK-16, SK-22, SK-23), as SVG text.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { fade, fitted, MADE, n, text, wide } from '../rope-and-tailor/ink.ts'
import { clamp } from './plan.ts'
import type { Mystery } from './rounds.ts'
import { BLUE, out, RED, slice, wood, type Pose } from './wedge.ts'
import { clueOf, deg, LABELS } from './words.ts'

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
/** SK-06. */
export function goalCard(r: Rect, g: Goal, two = false): string {
  if (r.w > r.h * 2.1 && !two) return longCard(r, g)
  const low = r.h < (two ? 134 : 112)
  const pad = low ? 7 : 11
  const [x, w] = [r.x + pad, r.w - 2 * pad]
  const title = fitted(g.title, low ? clamp(r.h * 0.18, 13, 16) : clamp(r.h * 0.125, 15, 20), w, 11)
  // From the bottom up: the sum, and what it is.
  const size = low ? 17 : clamp(r.h * 0.155, 16, 24)
  const total = g.k > 0 ? g.total : ''
  const room = w - (g.right && g.k > 0 ? size * 1.5 : 0)
  const label = g.word ?? LABELS.yours
  const ink = g.word ? RED : INK
  const empty = g.sum === ''
  const line = [g.sum || LABELS.nothing, total].filter(Boolean).join(' ')
  const made = empty ? '#8b7f86' : MADE
  let bottom: string
  let used: number
  if (low) {
    // Beside a result the sum has the row to itself, and what more there is to say of it stands over it.
    const before = total ? '' : `${label}:`
    const s = fitted(`${before} ${line}`.trim(), size, room, 10)
    const at = r.y + r.h - pad - s * 0.5
    const more = total && g.word ? fitted(g.word, Math.min(size, 16), w, 10) : 0
    bottom =
      (before ? text(x, at, s, before, INK, 'start') : '') +
      (more ? text(x, at - s * 0.6 - more * 0.62, more, g.word ?? '', RED, 'start') : '') +
      text(x + (before ? wide(`${before} `, s) : 0), at, s, line, made, 'start') +
      (g.right && g.k > 0 ? fade(g.k, tick(r.x + r.w - pad - s * 0.6, at, s * 0.6)) : '')
    used = s + pad + 5 + more * 1.2
  } else {
    const ls = fitted(label, Math.max(14, size * 0.7), w)
    // A long one has its total in a row of its own.
    const two = total !== '' && wide(line, size) > room * 1.4
    const rows = two ? [g.sum, total] : [line]
    const s = Math.min(...rows.map((t) => fitted(t, two ? size * 0.9 : size, room, 11)))
    const at = (i: number): number => r.y + r.h - pad - s * 0.48 - (rows.length - 1 - i) * s * 1.12
    used = pad + s * 1.12 * rows.length + ls * 1.15 + 5
    const top = r.y + r.h - used + 5
    bottom =
      path(`M${n(x)} ${n(top - 5)}h${n(w)}`, { ink: '#e6d4b0', w: 2.6 }) +
      text(x, top + ls * 0.62, ls, label, ink, 'start') +
      rows.map((t, i) => text(x, at(i), s, t, made, 'start')).join('') +
      (g.right && g.k > 0
        ? fade(g.k, tick(r.x + r.w - pad - s * 0.62, at(rows.length - 1), s * 0.62))
        : '')
  }
  // The slice, and how many degrees it is.
  const from = r.y + pad + title * 1.1
  const high = r.y + r.h - used - from - 5
  const sin = Math.sin((g.need * Math.PI) / 180)
  const q = Math.min(high / sin, w * 0.46, high * 1.5)
  const number = Math.min(high * 0.86, low ? 30 : 44, w * 0.26)
  const all = q + 12 + wide(deg(g.need), number)
  const sx = x + (w - all) / 2
  const base = from + (high + q * sin) / 2
  const p: Pose = { x: sx, y: base, r: q, from: 0, way: 1 }
  return (
    paper(r, g.lit) +
    text(r.x + r.w / 2, r.y + pad + title * 0.45, title, g.title) +
    path(slice(p, q, 0, g.need), { fill: CREAM, ink: '#6e3c17', w: 3.2 }) +
    text(sx + q + 12, from + high / 2, number, deg(g.need), '#8a3b12', 'start') +
    bottom
  )
}
/** The same in a place that is long and low: what is needed at the left, and what there is at the right. */
function longCard(r: Rect, g: Goal): string {
  const pad = Math.min(14, r.h * 0.11)
  const half = r.w * 0.44
  const [lw, rw] = [half - 1.6 * pad, r.w - half - 2 * pad]
  const title = Math.min(
    fitted(g.title, clamp(r.h * 0.17, 14, 22), lw, 12),
    fitted(g.word ?? LABELS.yours, clamp(r.h * 0.17, 14, 22), rw, 12),
  )
  const top = r.y + pad + title * 0.5
  const from = r.y + pad + title * 1.2
  const high = r.y + r.h - pad - from
  const number = clamp(high * 0.5, 22, 46)
  const sin = Math.sin((g.need * Math.PI) / 180)
  const nw = wide(deg(g.need), number)
  const q = Math.min((high - 4) / sin, lw - nw - 10, high * 1.25)
  const sx = r.x + half / 2 + pad * 0.2 - (q + 10 + nw) / 2
  const p: Pose = { x: sx, y: from + (high + q * sin) / 2, r: q, from: 0, way: 1 }
  const x = r.x + half + pad
  const total = g.k > 0 ? g.total : ''
  const size = clamp(r.h * 0.2, 17, 28)
  const made = g.sum ? MADE : '#8b7f86'
  const sum = g.sum || LABELS.nothing
  const rows = total ? [sum, total] : [sum]
  const s = Math.min(...rows.map((t) => fitted(t, size, rw, 12)))
  const mid = from + high / 2
  return (
    paper(r, g.lit) +
    path(`M${n(r.x + half)} ${n(r.y + pad)}v${n(r.h - 2 * pad)}`, { ink: '#e6d4b0', w: 2.6 }) +
    text(r.x + half / 2 + pad * 0.2, top, title, g.title) +
    path(slice(p, q, 0, g.need), { fill: CREAM, ink: '#6e3c17', w: 3.2 }) +
    text(sx + q + 10, from + high / 2, number, deg(g.need), '#8a3b12', 'start') +
    text(x, top, title, g.word ?? LABELS.yours, g.word ? RED : INK, 'start') +
    rows
      .map((t, i) => text(x, mid + (i - (rows.length - 1) / 2) * s * 1.3, s, t, made, 'start'))
      .join('') +
    (g.right && g.k > 0
      ? fade(g.k, tick(x + wide(total, s) + s * 0.95, mid + (s * 1.3) / 2, s * 0.6))
      : '')
  )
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
  const pad = Math.min(11, r.h * 0.09)
  const words = clueOf(m)
  const corner = m.whole === 90
  const [w, h] = [r.w - 2 * pad, r.h - 2 * pad]
  const color = wood(m.i)
  // What is known lies first, then the wedge, then what else is known.
  const parts = [
    { a: m.known[0] ?? 0, known: true },
    { a: wedge, known: false },
    ...(m.known.length > 1 ? [{ a: m.known[1] ?? 0, known: true }] : []),
  ]
  const beside = corner || r.w > r.h * 1.75
  const q = corner
    ? Math.min(h - 6, w * 0.46)
    : beside
      ? Math.min(h * 0.72, w * 0.25)
      : Math.min(h * (r.h < 92 ? (w < 112 ? 0.36 : 0.47) : 0.56), w * 0.42)
  const px = corner ? r.x + pad + 5 : beside ? r.x + pad + q + 9 : r.x + r.w / 2
  const py = beside ? r.y + (r.h + q) / 2 + 1 : r.y + pad + q + 2
  const p: Pose = { x: px, y: py, r: q, from: 0, way: 1 }
  const size = clamp(q * 0.27, r.h > 98 ? 13 : 11, 20)
  let at = 0
  let art = ''
  let names = ''
  for (const { a, known } of parts) {
    art += path(slice(p, q, at, at + a), {
      fill: known ? CREAM : color[0],
      ink: known ? '#6e3c17' : color[2],
      w: 3,
    })
    const [tx, ty] = out(p, q * (known ? 0.62 : 0.76), at + a / 2)
    const t = known || told ? deg(a) : '?'
    // A narrow slice holds a "?", and a number in it stands out a little over its edges.
    names += text(
      tx,
      ty,
      known ? size : told ? Math.max(size * 0.82, Math.min(13, size)) : size * 1.2,
      t,
    )
    at += a
  }
  const edges = corner
    ? path(`M${n(px)} ${n(py - q - 5)}V${n(py)}H${n(px + q + 5)}`, { ink: BLUE, w: 5.4 }) +
      path(`M${n(px)} ${n(py - q * 0.16)}h${n(q * 0.16)}v${n(q * 0.16)}`, { ink: BLUE, w: 3 })
    : path(`M${n(px - q - 9)} ${n(py)}H${n(px + q + 9)}`, { ink: BLUE, w: 5.4 })
  const tx = beside ? px + q + 14 : r.x + pad
  const tw = beside ? r.x + r.w - pad - tx : w
  const ty = beside ? r.y + pad : py + 5
  const th = beside ? h : r.y + r.h - pad - ty
  // In two rows, or in as many as a narrow place needs, whichever has the bigger letters.
  const set = (all: readonly string[]): { ts: number; rows: string[] } => {
    let ts = Math.min(20, r.h * 0.15)
    let rows = all.flatMap((t) => wrap(t, tw, ts / 1.03))
    while ((rows.length * ts * 1.2 > th || rows.some((t) => wide(t, ts) > tw)) && ts > 10) {
      ts -= 0.5
      rows = all.flatMap((t) => wrap(t, tw, ts / 1.03))
    }
    return { ts, rows }
  }
  const [even, tight] = [set(words), set([words.join(' ')])]
  const { ts, rows } = even.rows.length === 2 && even.ts >= tight.ts ? even : tight
  const middle = beside ? tx + tw / 2 : r.x + r.w / 2
  const line = (t: string, i: number, many: number, s: number, ink: string): string =>
    text(middle, ty + th / 2 + (i - (many - 1) / 2) * s * 1.2, s, t, ink)
  let note = rows.map((t, i) => line(t, i, rows.length, ts, INK)).join('')
  if (sum && k > 0) {
    const split = beside ? sum.split(' = ') : []
    const lines = split.length > 1 ? [split[0] ?? '', `= ${split[1] ?? ''}`] : [sum]
    const s = Math.min(...lines.map((t) => fitted(t, Math.min(24, r.h * 0.19), tw, 11)))
    note =
      fade(1 - k, note) + fade(k, lines.map((t, i) => line(t, i, lines.length, s, MADE)).join(''))
  }
  return paper(r) + art + edges + names + note
}
