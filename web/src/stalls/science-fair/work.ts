// What the player has made of a round of Science Fair (specs/stalls/w04-science-fair.md §2), and how each move changes it. Nothing
// here draws.
import { INCH, order, winners, type Eighths, type Fair } from './rounds.ts'

/** What a slot says: so many whole inches, and a part of one in eighths. Either may be missing. */
export interface Slot {
  readonly w: number | null
  readonly p: number | null
}
export interface Work {
  /** The plant at the ruler. */
  readonly at: number | null
  /** What the player wrote for each plant; nothing for those measured already. */
  readonly lines: readonly (Slot | null)[]
  /** Which mark each letter is over. */
  readonly plot: readonly (Eighths | null)[]
  /** The letters in the order they were put there: of two over one mark, the later one stands on the other. */
  readonly order: readonly number[]
  /** Who has each ribbon: a plant, or at level 5 a team. */
  readonly pins: readonly (number | null)[]
  readonly sums: readonly (Slot | null)[]
  /** Level 5: which team's total the buttons write in. */
  readonly sum: number | null
  readonly tab: 'stand' | 'plot'
}
export const NONE: Slot = { w: null, p: null }
export const valueOf = (s: Slot | null | undefined): Eighths | null =>
  !s || (s.w === null && s.p === null) ? null : (s.w ?? 0) * INCH + (s.p ?? 0)
const blank = <T>(n: number): (T | null)[] => Array.from({ length: n }, () => null)

export function fresh(f: Fair): Work {
  const n = f.heights.length
  return {
    at: null,
    lines: blank(n),
    plot: f.heights.map((h, i) =>
      f.plot === 'all' || (f.plot === 'given' && i < f.given) ? h : null,
    ),
    order: f.heights.map((_, i) => i),
    pins: blank(f.ribbons),
    sums: blank(f.sums.length),
    sum: f.level === 5 ? 0 : null,
    tab: f.level === 5 ? 'plot' : 'stand',
  }
}
/** A letter that stood on the plot from the start stays where it is. */
export const isFixed = (f: Fair, i: number): boolean =>
  f.plot === 'all' || (f.plot === 'given' && i < f.given)
/** What the ledger says of a plant. */
export const lineOf = (f: Fair, w: Work, i: number): Eighths | null =>
  i < f.given ? (f.heights[i] ?? null) : valueOf(w.lines[i])
export const allWritten = (f: Fair, w: Work): boolean =>
  f.level === 5
    ? w.sums.every((s) => valueOf(s) !== null)
    : f.heights.every((_, i) => lineOf(f, w, i) !== null)
export const allPlotted = (w: Work): boolean => w.plot.every((h) => h !== null)
/** SN-04, SN-16: the ribbons wait until every line has its height, and every letter its place. */
export const ribbonsLit = (f: Fair, w: Work): boolean =>
  allWritten(f, w) && (f.plot === 'none' || allPlotted(w))
export const ready = (f: Fair, w: Work): boolean =>
  ribbonsLit(f, w) && w.sums.every((s) => valueOf(s) !== null) && w.pins.every((p) => p !== null)
/** SN-17: once the last letter is on the plot, by how much it was won is asked in the tray's place. */
export const asksAmount = (f: Fair, w: Work): boolean =>
  f.level === 4 && w.tab === 'plot' && ribbonsLit(f, w)

/** What the buttons write in. */
export type Lit = { readonly what: 'line' | 'sum'; readonly i: number } | null
export function litOf(f: Fair, w: Work): Lit {
  if (asksAmount(f, w)) return { what: 'sum', i: 0 }
  if (f.level === 5) return w.sum === null ? null : { what: 'sum', i: w.sum }
  if (w.tab === 'stand' && w.at !== null && w.at >= f.given) return { what: 'line', i: w.at }
  return null
}
export function litSlot(f: Fair, w: Work): Slot {
  const lit = litOf(f, w)
  return (lit && (lit.what === 'sum' ? w.sums : w.lines)[lit.i]) ?? NONE
}
const put = <T>(all: readonly T[], i: number, x: T): T[] => all.map((v, k) => (k === i ? x : v))

export const bring = (w: Work, at: number | null): Work => ({ ...w, at, tab: 'stand' })
export const light = (w: Work, sum: number): Work => ({ ...w, sum })
export const turnTo = (w: Work, tab: Work['tab']): Work => ({ ...w, tab })
/** SN-03: a button writes its half of the slot, and the same one again takes it out. */
export function press(f: Fair, w: Work, half: 'w' | 'p', n: number): Work {
  const lit = litOf(f, w)
  if (!lit) return w
  const was = litSlot(f, w)
  const next: Slot = { ...was, [half]: was[half] === n ? null : n }
  const slot = next.w === null && next.p === null ? null : next
  if (lit.what === 'sum') return { ...w, sums: put(w.sums, lit.i, slot) }
  const wrote = { ...w, lines: put(w.lines, lit.i, slot) }
  // SN-16: a letter that is over another mark than its line says now has to be put on the plot again.
  const over = w.plot[lit.i] ?? null
  return over === null || over === valueOf(slot) ? wrote : plotAt(wrote, lit.i, null)
}
/** Both halves of a slot are written. */
export const isFull = (s: Slot | null): boolean => !!s && s.w !== null && s.p !== null
/** A letter goes on top of those that are over that mark. One that goes back to the tray leaves its ribbon behind. */
export const plotAt = (w: Work, i: number, h: Eighths | null): Work => ({
  ...w,
  plot: put(w.plot, i, h),
  order: [...w.order.filter((k) => k !== i), i],
  pins: h === null ? w.pins.map((p) => (p === i ? null : p)) : w.pins,
})
/** Nobody has two: what they had goes back to its cushion. */
export const pin = (w: Work, ribbon: number, who: number | null): Work => ({
  ...w,
  pins: w.pins.map((p, r) => (r === ribbon ? who : p === who ? null : p)),
})

// ── reading back ──
const whole = (x: unknown, a: number, b: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= a && x <= b
export function read(f: Fair, was: unknown): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const o = was as Record<string, unknown>
  const start = fresh(f)
  const n = f.heights.length
  const list = <T>(x: unknown, many: number, one: (v: unknown) => v is T): (T | null)[] | null =>
    Array.isArray(x) && x.length === many && x.every((v) => v === null || one(v))
      ? (x as (T | null)[])
      : null
  const slot = (v: unknown): v is Slot => {
    if (typeof v !== 'object' || v === null) return false
    const { w, p } = v as Record<string, unknown>
    return (w === null || whole(w, 0, f.level === 5 ? 6 : 3)) && (p === null || whole(p, 1, 7))
  }
  const lines = list(o['lines'], n, slot)
  const plot = list(o['plot'], n, (v) => whole(v, INCH, 3 * INCH))
  const pins = list(o['pins'], f.ribbons, (v): v is number =>
    whole(v, 0, f.level === 5 ? 1 : n - 1),
  )
  const sums = list(o['sums'], f.sums.length, slot)
  const [at, one, tab] = [o['at'], o['sum'], o['tab']]
  const order = o['order'] ?? start.order
  if (!lines || !plot || !pins || !sums) return null
  if (!Array.isArray(order) || order.length !== n) return null
  if (!start.order.every((i) => order.includes(i))) return null
  if (at !== null && !whole(at, f.given, n - 1)) return null
  if (one !== null && !(f.level === 5 && whole(one, 0, 1))) return null
  if (tab !== 'stand' && (tab !== 'plot' || f.plot === 'none')) return null
  if (start.plot.some((h, i) => h !== null && plot[i] !== h)) return null
  return { at, lines, plot, order: order as number[], pins, sums, sum: one, tab }
}

// ── the judge ──
export type Verdict =
  | { readonly how: 'right' }
  /** The ledger says something else of plant `i` than the ruler does. */
  | { readonly how: 'height'; readonly i: number }
  | { readonly how: 'plot'; readonly i: number }
  | { readonly how: 'ribbon'; readonly has: number; readonly taller: number }
  | { readonly how: 'amount' }
  | { readonly how: 'total'; readonly i: number }
  | { readonly how: 'team' }
export function judge(f: Fair, w: Work): Verdict {
  if (f.level === 5) {
    const i = f.sums.findIndex((s, k) => valueOf(w.sums[k]) !== s)
    if (i >= 0) return { how: 'total', i }
    return w.pins[0] === winners(f)[0] ? { how: 'right' } : { how: 'team' }
  }
  const off = f.heights.findIndex((h, i) => lineOf(f, w, i) !== h)
  if (off >= 0) return { how: 'height', i: off }
  if (f.plot !== 'none') {
    const i = f.heights.findIndex((h, k) => w.plot[k] !== h)
    if (i >= 0) return { how: 'plot', i }
  }
  const down = order(f.heights)
  for (const [r, who] of winners(f).entries()) {
    const has = w.pins[r] ?? 0
    if (has === who) continue
    // Of the two, the taller one is the one that should have it, or has been passed over for the first.
    const taller = (f.heights[has] ?? 0) < (f.heights[who] ?? 0) ? who : (down[0] ?? 0)
    return { how: 'ribbon', has, taller }
  }
  if (f.level === 4 && valueOf(w.sums[0]) !== f.sums[0]) return { how: 'amount' }
  return { how: 'right' }
}
/** SN-11: all of it as the player left it, open where it can be put right. */
export function mend(w: Work, v: Verdict): Work {
  if (v.how === 'height') return bring(w, v.i)
  if (v.how === 'plot' || v.how === 'amount') return turnTo(w, 'plot')
  return v.how === 'total' ? light(w, v.i) : w
}
