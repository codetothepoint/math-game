// specs/stalls/w04-price-tags.md §4: what each thing is worth, in hundredths of a dollar, and how that is shown beside it.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** How a thing's worth is given. */
export type Worth =
  | { readonly as: 'coins'; readonly dimes: number; readonly pennies: number }
  | { readonly as: 'part'; readonly whole: number; readonly n: number; readonly d: 10 | 100 }
  | { readonly as: 'sum'; readonly tenths: number; readonly hundredths: number }
export interface Shelf {
  readonly id: string
  readonly things: readonly Worth[]
  /** Whether a tag has a place for whole dollars, and how many places after the point. */
  readonly dollars: boolean
  readonly places: 1 | 2
}
export function cents(w: Worth): number {
  if (w.as === 'coins') return w.dimes * 10 + w.pennies
  if (w.as === 'sum') return w.tenths * 10 + w.hundredths
  return w.whole * 100 + w.n * (100 / w.d)
}
const coins = (dimes: number, pennies: number): Worth => ({ as: 'coins', dimes, pennies })
const part = (n: number, d: 10 | 100, whole = 0): Worth => ({ as: 'part', whole, n, d })
const sum = (tenths: number, hundredths: number): Worth => ({ as: 'sum', tenths, hundredths })
const text = (w: Worth): string =>
  w.as === 'coins'
    ? `${String(w.dimes)}d${String(w.pennies)}p`
    : w.as === 'sum'
      ? `${String(w.tenths)}/10+${String(w.hundredths)}/100`
      : `${w.whole ? `${String(w.whole)} ` : ''}${String(w.n)}/${String(w.d)}`

/** PT-23: what the lessons work with is never a price. */
const LESSON = new Set([149, 49, 40, 2])
const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => i + from)
const fine = (w: Worth): boolean => !LESSON.has(cents(w)) && cents(w) < 300
/** Three things in one of their six orders. */
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const
const inOrder = (three: readonly Worth[], k: number): Worth[] =>
  (ORDERS[k % 6] ?? ORDERS[0]).flatMap((i) => three[i] ?? [])

function shelves(level: Level): Worth[][] {
  const some = range(1, 9)
  if (level === 1) return some.flatMap((a) => some.map((b) => [coins(a, 0), coins(b, 0)]))
  if (level === 2)
    return some.flatMap((d) =>
      some.flatMap((p) =>
        some.map((q, i) => {
          const [both, few] = [coins(d, p), coins(0, q)]
          return (d + p + i) % 2 ? [few, both] : [both, few]
        }),
      ),
    )
  const three: Worth[][] = []
  // The three sorts of each level, one of each on every shelf. The third goes round as the first two change.
  if (level === 3)
    for (const a of range(11, 99).filter((n) => n % 10 !== 0))
      for (const b of some)
        three.push([part(a, 100), part(b, 100), part(1 + ((a + b * 2) % 9), 10)])
  if (level === 4)
    for (const a of range(11, 99).filter((n) => n % 10 !== 0))
      for (const b of some)
        three.push([
          part(a, 100, 1 + ((a + b) % 2)),
          part(b, 100, 1 + (a % 2)),
          part(1 + ((a + b * 2) % 9), 10, 1 + (b % 2)),
        ])
  if (level === 5)
    for (const p of range(11, 19))
      for (const d of range(1, 4))
        for (const n of [...range(11, 19), ...range(21, 29)])
          three.push([
            coins(d, p),
            part(n, 10),
            sum(1 + ((p + d + n) % 9), 1 + ((p * 2 + d + n * 5) % 9)),
          ])
  return three.map((t, i) => inOrder(t, i))
}
const shelf = (level: Level, things: Worth[]): Shelf =>
  Object.freeze({
    id: things.map(text).join('|'),
    things: Object.freeze(things),
    dollars: level > 3,
    places: level === 1 ? 1 : 2,
  })
const FIRST: Readonly<Record<Level, Worth[]>> = {
  1: [coins(3, 0), coins(6, 0)],
  2: [coins(4, 7), coins(0, 5)],
  3: [part(45, 100), part(7, 100), part(3, 10)],
  4: [part(25, 100, 1), part(5, 100, 1), part(3, 10, 2)],
  5: [coins(2, 13), part(12, 10), sum(5, 6)],
}
const pools = new Map<Level, readonly Shelf[]>()
export const ROUNDS: Rounds<Shelf> = {
  fixed: {
    1: '3d0p|6d0p',
    2: '4d7p|0d5p',
    3: '45/100|7/100|3/10',
    4: '1 25/100|1 5/100|2 3/10',
    5: '2d13p|12/10|5/10+6/100',
  },
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const all = new Map<string, Shelf>()
      for (const things of [FIRST[level], ...shelves(level)]) {
        const apart = new Set(things.map(cents)).size === things.length
        if (!apart || !things.every(fine)) continue
        const s = shelf(level, things)
        all.set(s.id, s)
      }
      kept = [...all.values()]
      pools.set(level, kept)
    }
    return kept
  },
}

/** A tag's three places: whole dollars, tenths, hundredths. `null` is a blank one. */
export type Tag = readonly [
  dollars: number | null,
  tenths: number | null,
  hundredths: number | null,
]
export const BLANK: Tag = [null, null, null]
/** PT-03: every place that has to be filled is. */
export const filled = (s: Shelf, t: Tag): boolean => t[1] !== null && (!s.dollars || t[0] !== null)
export const says = (t: Tag): number => (t[0] ?? 0) * 100 + (t[1] ?? 0) * 10 + (t[2] ?? 0)
export type Verdict = 'right' | 'low' | 'high'
export function judge(w: Worth, t: Tag): Verdict {
  const off = says(t) - cents(w)
  return off === 0 ? 'right' : off < 0 ? 'low' : 'high'
}
