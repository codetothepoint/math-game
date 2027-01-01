// The tray with the glass that there is, and the pieces wherever they are (specs/stalls/w04-stained-glass.md SW-03, SW-04, SW-23), and
// the card that takes its place after a miss (SW-16), as SVG text.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, fitted, n, text, wide } from '../rope-and-tailor/ink.ts'
import { edgeOf, glass, hole, LEAD, lit, TINT } from './glass.ts'
import { dropAt, type Held } from './hands.ts'
import { colorOf, cornerOf, EMPTY, type Fold, type Pane } from './panes.ts'
import { cellAt, type Plan } from './plan.ts'
import { open, type Job, type Work } from './rounds.ts'
import { LABELS, MARKED, moreOf } from './words.ts'

const BROWN = '#5a3414'
/** SW-23: the arrow in the empty half of a pane that a tap turns, the way a clock goes: down at its right. */
function turner(p: Pane, s: number): string {
  const c = cornerOf(p)
  if (c === null) return ''
  // In the middle of the half that is empty.
  const x = s * (c === 1 || c === 2 ? 0.3 : 0.7)
  const y = s * (c === 2 || c === 3 ? 0.3 : 0.7)
  const k = s / 54
  return at(
    x,
    y,
    path('M6.4 -2.4A7 7 0 1 0 3.4 6', { ink: '#5b6b80', w: 3 }) +
      path('M10.4 -5.6L6.6 -1L1.6 -4.4', { ink: '#5b6b80', w: 3 }),
    k,
  )
}
/** A piece of the player's own with its middle at x, y. `loose`: on the tray or in the hand, with its lead round it. */
export function piece(
  p: Pane,
  x: number,
  y: number,
  s: number,
  {
    loose = false,
    lifted = false,
    picked = false,
    spin = 0,
  }: { loose?: boolean; lifted?: boolean; picked?: boolean; spin?: number } = {},
): string {
  const [l, t] = [-s / 2, -s / 2]
  const halfPane = cornerOf(p) !== null
  const e = Math.max(2, s * 0.05)
  const around = loose
    ? box(l - e, t - e + (lifted ? 9 : 4), s + 2 * e, s + 2 * e, 8, {
        fill: lifted ? 'rgba(40,20,40,.3)' : 'rgba(90,45,15,.3)',
        w: 0,
      }) +
      (picked
        ? box(l - e - 4, t - e - 4, s + 2 * e + 8, s + 2 * e + 8, 11, { ink: '#fff', w: 8 }) +
          box(l - e - 4, t - e - 4, s + 2 * e + 8, s + 2 * e + 8, 11, { ink: '#2f7ec4', w: 4.4 })
        : '') +
      box(l - e, t - e, s + 2 * e, s + 2 * e, 7, { fill: LEAD, w: 0 })
    : ''
  const pane = glass(p, l, t, s)
  return at(
    x,
    y,
    around +
      (halfPane ? hole(l, t, s) : '') +
      (spin ? at(0, 0, pane, 1, spin) : pane) +
      (halfPane && !spin ? at(l, t, turner(p, s)) : '') +
      (loose
        ? ''
        : path(edgeOf(p, l, t, s, s * 0.11), { ink: '#fff', w: Math.max(2, s * 0.045) }) +
          (picked ? box(l + 2, t + 2, s - 4, s - 4, 6, { ink: '#2f7ec4', w: 4.4 }) : '')),
  )
}

/** SW-03: the tray itself. `away`: which pieces are not on it. */
export function trayArt(p: Plan, away: readonly boolean[]): string {
  const { card: c, slots, head, how, note, small } = p
  const size = small ? 16 : Math.min(23, head * 0.55)
  const y = c.y + head / 2 + 1
  const pad = small ? 10 : 15
  const [yours, all] = [wide(LABELS.yours, size), wide(LABELS.all, size * 0.84)]
  const tight = yours + all + 2 * pad + 8 > c.w
  const s = tight ? (size * (c.w - 2 * pad - 8)) / (yours + all) : size
  return (
    box(c.x + 2, c.y + 5, c.w - 2, c.h, 15, { fill: 'rgba(80,40,20,.25)', w: 0 }) +
    box(c.x, c.y, c.w, c.h, 14, { fill: '#e9b876', ink: '#7a4519', w: 3.4 }) +
    path(`M${n(c.x + 14)} ${n(c.y + 5)}h${n(c.w - 28)}`, { ink: '#f8d8a4', w: 3 }) +
    text(c.x + pad, y, s, LABELS.yours, INK, 'start') +
    text(c.x + c.w - pad, y, s * 0.84, LABELS.all, BROWN, 'end') +
    how.rows
      .map((t, i) =>
        text(
          c.x + pad,
          c.y + head + (small ? -2 : -3) + (i + 0.5) * how.size * 1.22,
          how.size,
          t,
          BROWN,
          'start',
        ),
      )
      .join('') +
    slots
      .map((q, i) =>
        away[i]
          ? box(q.x + 1, q.y + 1, q.w - 2, q.h - 2, 7, {
              fill: 'rgba(120,68,25,.14)',
              ink: '#a8703a',
              w: 2.6,
              more: 'stroke-dasharray="6 6"',
            })
          : '',
      )
      .join('') +
    (note === null
      ? ''
      : text(
          c.x + c.w / 2,
          note,
          fitted(LABELS.empty, small ? 12.5 : 16, c.w - 20, small ? 10 : 13),
          LABELS.empty,
          BROWN,
        ))
  )
}

/** SW-04: where a piece that is held would go, or a ring in every place where the one that is picked can. */
export function lights(p: Plan, j: Job, w: Work, held: Held | null, picked: number | null): string {
  if (held?.moved) {
    const k = dropAt(p, j, held.p)
    return k === null ? '' : lit(cellAt(p.pane, k))
  }
  if (picked === null) return ''
  const { deep } = TINT[colorOf(j.hand[picked] ?? 'r')]
  return j.win
    .map((_, k) => {
      if (!open(j, k) || w.at.includes(k)) return ''
      const r = cellAt(p.pane, k)
      const size = r.w * 0.17
      return oval(r.x + r.w / 2, r.y + r.h / 2, size, size, { fill: '#fff', ink: deep, w: 3 })
    })
    .join('')
}

// ── after a miss ──
/** SW §3: the letter of a pair, in a badge. */
export const badge = (x: number, y: number, r: number, i: number): string =>
  oval(x, y, r, r, { fill: '#fff', ink: '#c8322a', w: Math.max(2, r * 0.2) }) +
  text(x, y, r * 1.3, String.fromCharCode(65 + i), '#a3201a')
/** The places of a set, across their line, in a block of two by two: by their order in the window. */
const BLOCK: Readonly<Record<Fold | 'both', readonly (readonly [number, number])[]>> = {
  0: [
    [0, 0.5],
    [1, 0.5],
  ],
  90: [
    [0.5, 0],
    [0.5, 1],
  ],
  45: [
    [0, 0],
    [1, 1],
  ],
  135: [
    [1, 0],
    [0, 1],
  ],
  both: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
}
function block(
  panes: readonly Pane[],
  lines: readonly Fold[],
  x: number,
  y: number,
  q: number,
): string {
  const many = lines.length > 1
  const spots = BLOCK[many ? 'both' : (lines[0] ?? 0)]
  const gap = q * 0.2
  const e = q * 0.06
  let s = ''
  panes.forEach((p, i) => {
    const [a, b] = spots[i] ?? [0, 0]
    const [px, py] = [x + a * (q + gap), y + b * (q + gap)]
    s +=
      box(px - e, py - e, q + 2 * e, q + 2 * e, 4, { fill: LEAD, w: 0 }) +
      (p === EMPTY || cornerOf(p) !== null ? hole(px, py, q) : '') +
      glass(p, px, py, q)
  })
  const c = q + gap / 2
  const line = (d: string): string => path(d, { ink: INK, w: 2.6, more: 'stroke-dasharray="5 5"' })
  const all = 2 * q + gap
  for (const f of many ? ([0, 90] as const) : lines)
    s += line(
      f === 0
        ? `M${n(x + c)} ${n(y + (many ? -2 : q * 0.3))}V${n(y + all - (many ? -2 : q * 0.3))}`
        : f === 90
          ? `M${n(x + (many ? -2 : q * 0.3))} ${n(y + c)}H${n(x + all - (many ? -2 : q * 0.3))}`
          : f === 45
            ? `M${n(x + q * 0.3)} ${n(y + all - q * 0.3)}L${n(x + all - q * 0.3)} ${n(y + q * 0.3)}`
            : `M${n(x + q * 0.3)} ${n(y + q * 0.3)}L${n(x + all - q * 0.3)} ${n(y + all - q * 0.3)}`,
    )
  return s
}
/** SW-16: how the sets that don't match lie on their card: so many of them, that many in a row, each pane so big. */
interface Rack {
  readonly shown: number
  readonly q: number
  readonly across: number
  readonly rows: number
  /** How high a line of words is, and the title, and how far everything is from the card's edge. */
  readonly row1: number
  readonly head: number
  readonly pad: number
  /** How much room words have under them. */
  readonly low: number
}
/** How a block and its letter share a place: as wide as that, as high as 2.45, or half as high where the two are side by side. */
const BW = 2.9
const highOf = (lines: readonly Fold[]): number =>
  lines.length === 1 && lines[0] === 0 ? 1.3 : 2.45
/** `all`: how many there are. No more than four are shown, and fewer where there is no room for that. */
export function rackOf(
  a: Rect,
  all: number,
  lines: readonly Fold[],
  small: boolean,
  note = '',
): Rack {
  const row1 = small ? 16 : 22
  const head = small ? 24 : 34
  const pad = small ? 8 : 14
  const low = (count: number): number => (count < all ? row1 : 0) + (note ? row1 : 0)
  const bh = highOf(lines)
  const fit = (count: number): { q: number; across: number; rows: number } => {
    let best = { q: 0, across: 1, rows: 1 }
    const room = a.h - head - pad - low(count)
    for (let across = 1; across <= count; across++) {
      const rows = Math.ceil(count / across)
      const q = Math.min(
        (a.w - 2 * pad) / across / (BW + 0.9),
        room / rows / (bh + (rows > 1 ? 0.28 : 0.1)),
        small ? 30 : 46,
      )
      if (q > best.q) best = { q, across, rows }
    }
    return best
  }
  let shown = Math.min(all, MARKED)
  while (shown > 1 && fit(shown).q < (small ? 13 : 19)) shown--
  return { shown, ...fit(shown), row1, head, pad, low: low(shown) }
}
/** SW-16: which panes don't match, each set with its letter. */
export function whyNot(
  a: Rect,
  all: readonly (readonly Pane[])[],
  lines: readonly Fold[],
  small: boolean,
  /** What is as true as before, where the player turns the line. */
  note = '',
): string {
  const { shown, q, across, rows, row1, head, pad, low } = rackOf(a, all.length, lines, small, note)
  const [cw, ch] = [(a.w - 2 * pad) / across, q * (highOf(lines) + (rows > 1 ? 0.28 : 0.1))]
  const need = head + rows * ch + pad * 0.6 + low
  const h = Math.min(a.h, need)
  const size = fitted(LABELS.miss, small ? 15 : 21, a.w - 2 * pad, 13)
  let s =
    box(a.x + 2, a.y + 5, a.w - 2, h, 15, { fill: 'rgba(80,40,20,.25)', w: 0 }) +
    box(a.x, a.y, a.w, h, 14, { fill: '#fffaf0', ink: '#7a4519', w: 3.4 }) +
    text(a.x + a.w / 2, a.y + head / 2 + 3, size, LABELS.miss)
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / across)
    const many = Math.min(across, shown - row * across)
    const x = a.x + a.w / 2 + ((i % across) - many / 2 + 0.5) * cw
    const y = a.y + head + (row + 0.5) * ch
    const left = x - (q * BW) / 2
    const r = Math.max(small ? 7 : 9.5, q * 0.28)
    s +=
      badge(left + q * 0.7 - r - (small ? 4 : 5) - q * 0.07, y, r, i) +
      block(all[i] ?? [], lines, left + q * 0.7, y - q * 1.1, q)
  }
  const under = (i: number): number => a.y + h - (small ? 12 : 17) - i * row1
  if (shown < all.length)
    s += text(
      a.x + a.w / 2,
      under(note ? 1 : 0),
      small ? 13 : 16,
      moreOf(all.length - shown),
      BROWN,
    )
  if (note)
    s += text(
      a.x + a.w / 2,
      under(0),
      fitted(note, small ? 13 : 16, a.w - 18, small ? 10 : 13),
      note,
      BROWN,
    )
  return s
}
