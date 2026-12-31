// The graph of the plan (specs/stalls/w09-glass-studio.md GL-02, GL-04, GL-40): hours across and degrees up, each limit a band across
// it with its words at the band's right end, and with no gas the rule of the curve under those.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { wrapped } from './letters.ts'
import { ruleWide } from './rule.ts'
import { COOL, lastOf, type Plan as Way, type Round } from './rules.ts'
import { limitOf, placeOf, SIGN } from './words.ts'

/** A line of a limit: how high it stands in all, and with a piece's number, which piece. */
export interface Said {
  readonly words: string
  readonly size: number
  readonly high: number
  readonly piece?: number
  /** Beside the one before it, so far from its left. */
  readonly beside?: number
}
/** What a band says: where, that it cracks, and at how much. */
export interface Words {
  readonly lines: readonly Said[]
  readonly rect: Rect
}
export interface Graph {
  readonly all: Rect
  /** What is cut away of the paper at its bottom right, from here on. */
  readonly notch: Point | null
  /** The bands, from edge to edge. */
  readonly plot: Rect
  /** Where the plan's own part ends on the right, and how low its limits go past that. */
  readonly edge: number
  readonly floor: number
  /** And how high: over the notch they begin at the top of the paper, beside the sign. */
  readonly top: number
  readonly size: number
  readonly x: (h: number) => number
  readonly y: (t: number) => number
  readonly hourAt: (x: number) => number
  readonly heatAt: (y: number) => number
  readonly words: readonly Words[]
  /** Level 5: the rule of the curve, on its own little card, and the lines over it. */
  readonly rule:
    | (Rect & {
        readonly size: number
        readonly head: readonly string[]
        readonly of: number
        readonly rows: 1 | 2
        /** From the first row to the second. */
        readonly down: number
      })
    | null
  /** Where the words of the limits begin, and how low each band reaches there: a band too low for its words is deeper there. */
  readonly side: number
  readonly deep: readonly number[]
  /** Half the way across a dot. */
  readonly r: number
  /** With so little room for the hours only the shortest words go on the plan's own part. */
  readonly cramped: boolean
  /** And with so little for the heat there is nothing under the bottom line. */
  readonly low: boolean
}
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** What a number needs at its left for the picture of its piece. */
export const PIC = 1.75
const wideOf = (l: Said): number =>
  (l.beside ?? 0) + wide(l.words, l.size) + (l.piece === undefined ? 0 : l.size * PIC)
const highOf = (ls: readonly Said[]): number => ls.reduce((a, l) => a + l.high, 0)
/** How the limits are put: each in a sentence, in one a word or two shorter, or only its numbers under one line for them all. */
type Form = 'long' | 'short' | 'list'
function saidIn(
  r: Round,
  i: number,
  w: number,
  size: number,
  big: number,
  form: Form,
): readonly Said[] {
  const many = r.pieces.length > 1
  const each = r.bands[i]?.each ?? []
  const lines = (t: string): readonly Said[] =>
    wrapped(t, w, size).map((words) => ({ words, size, high: size * 1.17 }))
  if (form === 'list') {
    const [place, n] = [placeOf(r, i), (k: number): string => `${String(each[k] ?? 0)}°`]
    return [
      ...(i === 0 ? lines(SIGN.most(r)) : []),
      ...(many
        ? [
            ...lines(`${place}:`),
            { words: n(0), size: big, high: big * 1.25, piece: 0 },
            { words: n(1), size: big, high: 0, piece: 1, beside: big * 4.3 },
          ]
        : lines(`${place}: ${n(0)}`)),
    ]
  }
  return [
    ...lines(limitOf(r, i, form === 'short')),
    ...each.map((n, k) => ({
      words: SIGN.rate(n),
      size: big,
      high: big * (many ? 1.3 : 1.2),
      ...(many ? { piece: k } : {}),
    })),
  ]
}
/** How low each band goes in the column: as it lies, or as far as its words and those under it need. */
function depths(
  ends: readonly number[],
  need: readonly number[],
  from: number,
  to: number,
): readonly number[] | null {
  if (need.reduce((a, b) => a + b, 0) > to - from) return null
  const deep: number[] = []
  let at = from
  need.forEach((n, i) => {
    const rest = need.slice(i + 1).reduce((a, b) => a + b, 0)
    at = i === need.length - 1 ? to : clamp(ends[i] ?? to, at + n, to - rest)
    deep.push(at)
  })
  return deep
}
interface Column {
  readonly lines: readonly (readonly Said[])[]
  readonly deep: readonly number[]
  readonly w: number
  readonly rule: {
    readonly head: readonly string[]
    readonly size: number
    readonly of: number
    readonly rows: 1 | 2
    readonly down: number
    readonly h: number
  } | null
}

export function graphOf(all: Rect, notch: Point | null, r: Round): Graph {
  const tight = all.h < 285
  const small = all.w < 440 || tight
  const size = small ? 13 : all.h > 340 ? 16 : 14
  // Where the paper is cut away there is only room for "hours" before the first number.
  const axis =
    Math.max(wide('900°', size), notch ? wide(SIGN.hours.at(-1) ?? '', size) - 1 : 0) + 13
  const [foot, sign] = [size * 1.6, size * 1.9]
  const plot = {
    x: all.x + axis,
    y: all.y + sign + 4,
    w: all.w - axis - 7,
    h: all.h - sign - foot - 9,
  }
  const right = plot.x + plot.w
  const edge = notch ? notch.x - 7 : right
  const rest = size + 5
  const one = (plot.h - rest) / 8.42
  const y = (t: number): number => plot.y + plot.h - rest - ((t - COOL) / 100) * one
  const base = y(COOL)
  const floor = notch ? notch.y - (tight ? 5 : 7) : plot.y + plot.h
  // The words of each band stand in a column of their own, past the last hour, where the plan can't go.
  const [from, to] = [notch ? all.y + (tight ? 5 : 7) : plot.y, notch ? floor : base]
  const ends = r.bands.map((b) => y(b.over))
  let best: (Column & { readonly cost: number }) | null = null
  const most = notch ? right - edge : Math.min(plot.w * 0.47, 190)
  for (const [form, brief] of [
    ['long', 0],
    ['long', 1],
    ['short', 1],
    ['list', 1],
    ['list', 2],
  ] as const)
    for (const z of [size, size - 1, 13, 12.5, 12]) {
      if (z < 12 || z > size) continue
      const big = small || z < 13 ? clamp(z * 1.15, 13.5, 15.5) : clamp(z * 1.25, 16, 20)
      for (let w = 56; w <= most - 8; w += 8) {
        if (brief && !r.gas?.ruled && (form === 'long' || brief > 1)) continue
        const lines = r.bands.map((_, i) => saidIn(r, i, w, z, big, form))
        let real = Math.max(...lines.flat().map(wideOf))
        let rule: Column['rule'] = null
        if (r.gas?.ruled) {
          const room = Math.max(w, real)
          const fits = (rows: 1 | 2): number => Math.min(z + 1, (room * z) / ruleWide(z, rows))
          const rows = fits(1) < 12 ? 2 : 1
          // In two rows it is as small and as close as it can be where the words of the limits need the height.
          const [its, row] = rows === 1 || !brief ? [Math.max(12, fits(rows)), 1.7] : [12, 1.45]
          if (ruleWide(its, rows) > room + 1) continue
          const [of, across] = [Math.max(12, z - 1), Math.max(w, real) - 4]
          const lines = SIGN.rule.map((t) => wrapped(t, across, of))
          const head = lines[brief] ?? []
          const h = head.length * of * 1.15 + its * (1.6 + (rows - 1) * row) + 7
          rule = { head, size: its, of, rows, down: rows > 1 ? its * row : 0, h }
          real = Math.max(real, ruleWide(its, rows) + 12, ...head.map((t) => wide(t, of) + 10))
        }
        if (real > most - 6) continue
        const deep = depths(
          ends,
          lines.map((ls) => highOf(ls) + (form === 'list' ? 2 : 6)),
          from,
          to - (rule ? rule.h + 5 : 0),
        )
        if (!deep) continue
        // How far the edges between the bands have gone from where they are.
        const step = deep.slice(0, -1).reduce((a, d, i) => a + Math.abs(d - (ends[i] ?? d)), 0)
        // Where the paper is lowest the plan needs the width more than the words do.
        const rows = Math.max(...lines.map((ls) => ls.length))
        const cost =
          (rule && rule.rows > 1 ? 60 : 0) +
          (form === 'short' ? 90 : form === 'list' ? 400 : 0) +
          brief * 30 +
          (size - z) * 12 +
          // Beside the buttons all of the column is theirs.
          (notch
            ? (size - z) * 24 + rows * 6 + step * 0.3 + real * 0.05
            : tight
              ? real * 2 + step * 0.5 + rows * 8
              : real + (step > 0 ? 40 + step * 1.6 : 0) + rows * 25)
        if (!best || cost < best.cost) best = { cost, lines, deep, w: real, rule }
      }
    }
  if (!best) throw new Error(`no room for the limits of ${r.id}`)
  const { lines, deep, w: column } = best
  const knob = small ? 13 : 15
  const side = notch ? edge + 3 : right - 7 - column - 5
  const [first, last] = [plot.x + 9, (notch ? edge + 1 : side - 4) - knob]
  const step = (last - first) / r.end
  // A pair's numbers stand under each other from band to band.
  const words = lines.map((it, i): Words => {
    const [top, bottom] = [i === 0 ? from : (deep[i - 1] ?? 0), deep[i] ?? to]
    const h = highOf(it)
    const high = bottom - top
    const w = r.pieces.length > 1 ? column : Math.max(...it.map(wideOf))
    // A tall band has its words up by its own edge.
    const at = high > h * 1.7 ? top + Math.min(22, high * 0.1) : top + (high - h) / 2
    return { lines: it, rect: { x: right - 7 - w, y: at, w, h } }
  })
  const under = words.at(-1)
  const rule =
    best.rule && under
      ? {
          x: right - 5 - Math.max(column, 0) - 2,
          y: Math.min(to - best.rule.h - 5, under.rect.y + under.rect.h + 14),
          w: column + 4,
          h: best.rule.h,
          head: best.rule.head,
          size: best.rule.size,
          of: best.rule.of,
          rows: best.rule.rows,
          down: best.rule.down,
        }
      : null
  return {
    ...{ all, notch, plot, edge, floor, top: from, size, words, rule, side, deep, y, r: knob },
    cramped: step < 17 || one < 16.5,
    low: one < 16,
    x: (h) => first + h * step,
    hourAt: (x) => (x - first) / step,
    heatAt: (v) => COOL + ((plot.y + plot.h - rest - v) / one) * 100,
  }
}

/** What is up the side: as much of it as there is room for before the sign. */
export const heatName = (g: Graph, r: Round): string =>
  SIGN.heat.find((s) => g.all.x + 9 + wide(s, g.size) + 8 < (signAt(g, r)?.x ?? g.edge)) ??
  SIGN.heat.at(-1) ??
  ''
/** Where that is. */
export function heatNameAt(g: Graph, r: Round): Rect {
  const h = g.size * 1.2
  return { x: g.all.x + 9, y: g.plot.y - g.size * 0.78 - h / 2, w: wide(heatName(g, r), g.size), h }
}
/** GL-02: each hour has its number, or where those would touch every second one does. */
export const numbered = (g: Graph, r: Round): readonly number[] => {
  const by = g.x(1) - g.x(0) < wide(String(r.end), g.size) + 4 ? 2 : 1
  return Array.from({ length: Math.floor(r.end / by) + 1 }, (_, i) => i * by)
}
/** What is along the bottom: after its last number, or where the paper is cut away there, before its first. */
export function hourName(g: Graph, r: Round): { readonly words: string; readonly before: boolean } {
  const room = g.edge - 1 - (g.x(r.end) + wide(String(r.end), g.size) / 2 + 6)
  const words = SIGN.hours.find((s) => wide(s, g.size) < room)
  return words ? { words, before: false } : { words: SIGN.hours.at(-1) ?? '', before: true }
}
/** The line down the hour that the round is about, for all that keeps off it. */
export const shutAt = (g: Graph, r: Round): Rect | null =>
  r.by === null ? null : { x: g.x(r.by) - 1, y: g.plot.y, w: 2, h: g.plot.h }
/** The sign over that hour. */
export function signAt(g: Graph, r: Round): Rect | null {
  const { plot, size, edge } = g
  if (r.by === null) return null
  const h = size * 1.55
  const w = wide(SIGN.by(r), size) + size * 1.9
  const most = g.notch ? edge - 5 : edge
  return { x: clamp(g.x(r.by) - w / 2, plot.x, most - w), y: plot.y - h - 1, w, h }
}

// ── what is where, for all that keeps clear of it ──
export const about = (a: Rect, by: number): Rect => ({
  x: a.x - by,
  y: a.y - by,
  w: a.w + 2 * by,
  h: a.h + 2 * by,
})
export const meets = (a: Rect, b: Rect, by = 0): boolean =>
  a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by
export const round = (p: Point, r: number): Rect => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
export const towards = (a: Point, b: Point, k: number): Point => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
})
export function crosses(a: Point, b: Point, q: Rect): boolean {
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6))
  return Array.from({ length: n + 1 }, (_, i) => towards(a, b, i / n)).some(
    (p) => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h,
  )
}
/** Whether something stands where the paper is: on the plan's own part, or beside it over the notch. */
export const onPaper = ({ plot, edge, floor }: Graph, q: Rect): boolean =>
  q.x >= plot.x + 3 &&
  q.y >= plot.y + 3 &&
  q.x + q.w <= plot.x + plot.w - 3 &&
  q.y + q.h <= plot.y + plot.h - 2 &&
  (q.x + q.w <= edge - 3 || q.y + q.h <= floor - 3)
/** The words at the bottom line, wherever the plan doesn't end. */
export function coolAt(
  g: Graph,
  plan: Way,
): { readonly words: string; readonly rect: Rect } | null {
  const { plot, size, edge, low } = g
  if (low) return null
  const y = (g.y(COOL) + plot.y + plot.h) / 2 + 1
  const ends = plan.filter((q) => q.t <= COOL + 25).map((q) => g.x(q.h))
  // At the right or the left of the end of the plan, and shorter where that has no room.
  for (const words of g.cramped ? SIGN.cool.slice(-1) : SIGN.cool) {
    const w = wide(words, size)
    if (w > edge - plot.x - 16) continue
    for (const x of [edge - w - 7, plot.x + 8])
      if (ends.every((e) => e + g.r + 5 < x || e - g.r - 5 > x + w))
        return { words, rect: { x, y: y - size * 0.55, w, h: size * 1.1 } }
  }
  return null
}
/** Levels 4 and 5: "gas off", under its dot, or beside it where there is no room under it. It keeps off the numbers up the side. */
export function offAt(g: Graph, plan: Way): Rect {
  const s = lastOf(plan)
  const w = wide(SIGN.off, g.size)
  const [x, y] = [g.x(s.h), g.y(s.t)]
  const h = g.size * 1.15
  const least = g.plot.x + 3
  if (y + g.r + h + 4 <= g.y(COOL)) return { x: Math.max(least, x - w + 3), y: y + g.r + 2, w, h }
  const beside = x - g.r - w - 5
  return { x: beside < least ? x + g.r + 5 : beside, y: y - h - 1, w, h }
}
