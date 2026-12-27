// specs/stalls/w04-price-tags.md §4: what each thing is worth, in hundredths of a dollar, and which tag the mice left on it.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** How a thing's worth is given: a dollar with so many of its parts colored in, a fraction of a dollar, or a sum of two. */
export type Worth =
  | { readonly as: 'square'; readonly n: number }
  | { readonly as: 'part'; readonly whole: number; readonly n: number; readonly d: 10 | 100 }
  | { readonly as: 'sum'; readonly tenths: number; readonly hundredths: number }
/** A tag's places: whole dollars, tenths, hundredths. */
export type Place = 0 | 1 | 2
export interface Tag {
  readonly digits: readonly [number, number, number]
  /** PT-03, PT-04: the place a mouse has eaten, if any. */
  readonly hole: Place | null
}
export interface Shelf {
  readonly id: string
  readonly things: readonly Worth[]
  /** The tag each thing has when the shop is opened. */
  readonly tags: readonly Tag[]
  /** PT-02a: the mice changed tags round. Where they only chewed them, every tag is where it belongs. */
  readonly mixed: boolean
  /** Prices go over a dollar, so everything has two of them beside it (PT-10). */
  readonly over: boolean
}
export function cents(w: Worth): number {
  if (w.as === 'square') return w.n
  if (w.as === 'sum') return w.tenths * 10 + w.hundredths
  return w.whole * 100 + w.n * (100 / w.d)
}
export type Stamped = number | null
/** What a tag says, in hundredths, or null while a hole keeps it from saying anything (PT-05). */
export function reads(t: Tag, stamp: Stamped): number | null {
  if (t.hole !== null && stamp === null) return null
  const [a, b, c] = t.digits.map((d, i) => (i === t.hole ? stamp : d))
  return (a ?? 0) * 100 + (b ?? 0) * 10 + (c ?? 0)
}
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const
/** The stamps that make a tag say so much; for a tag with no hole, whether it says it: [null] or none. */
export const stampsFor = (t: Tag, n: number): readonly Stamped[] =>
  (t.hole === null ? [null] : DIGITS).filter((d) => reads(t, d) === n)
/** `$0._5`, or with its stamp in it. */
export function written(t: Tag, stamp: Stamped = null): string {
  const [a, b, c] = t.digits.map((d, i) => String(i === t.hole ? (stamp ?? '_') : d))
  return `$${a ?? ''}.${b ?? ''}${c ?? ''}`
}

/**
 * PT-15: two that are easy to take for each other: the same digits the other way round (7/100 and 7/10), or the small digit of one
 * as the big digit of the other, with nothing after it (16/100 and 60/100).
 */
export function alike(a: number, b: number): boolean {
  if (a === b || Math.floor(a / 100) !== Math.floor(b / 100)) return false
  const [at, ah] = [Math.floor((a % 100) / 10), a % 10]
  const [bt, bh] = [Math.floor((b % 100) / 10), b % 10]
  return (at === bh && ah === bt) || (bh === 0 && bt === ah) || (ah === 0 && at === bh)
}

const square = (n: number): Worth => ({ as: 'square', n })
const part = (n: number, d: 10 | 100, whole = 0): Worth => ({ as: 'part', whole, n, d })
const sum = (tenths: number, hundredths: number): Worth => ({ as: 'sum', tenths, hundredths })
function text(w: Worth): string {
  if (w.as === 'square') return `#${String(w.n)}`
  if (w.as === 'sum') return `${String(w.tenths)}/10+${String(w.hundredths)}/100`
  return `${w.whole ? `${String(w.whole)} ` : ''}${String(w.n)}/${String(w.d)}`
}

/** PT-23: what the lessons work with is never on a shelf. */
const LESSON = new Set([149, 49, 40, 2])
const NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
/** Three things in one of their six orders. All but the first mix three tags up. */
const ORDERS = [
  [0, 1, 2],
  [1, 0, 2],
  [0, 2, 1],
  [2, 1, 0],
  [1, 2, 0],
  [2, 0, 1],
] as const
const PAIRS = [
  [0, 1],
  [1, 2],
  [0, 2],
] as const
const inOrder = <T>(three: readonly T[], k: number): T[] =>
  (ORDERS[k % 6] ?? ORDERS[0]).flatMap((i) => three[i] ?? [])

/** What can be together on the shelves at each level. */
function threes(level: Level): Worth[][] {
  const pairs = NINE.flatMap((a) => NINE.filter((b) => b !== a).map((b) => [a, b] as const))
  // 7/100, 7/10 and something with a 7 in it.
  const near = pairs.flatMap(([n, t]) => [
    [n, 10 * n, 10 * t + n],
    [n, 10 * n, 10 * n + t],
  ])
  if (level === 1) return near.map((three) => three.map(square))
  // 36/100, 63/100 and one of their digits by itself.
  const turned = pairs
    .filter(([a, b]) => a < b)
    .flatMap(([a, b]) => [a, b, 10 * a, 10 * b].map((n) => [10 * a + b, 10 * b + a, n]))
  if (level === 2)
    return [...near, ...turned].map((three) =>
      three.map((n) => (n % 10 ? part(n, 100) : part(n / 10, 10))),
    )
  if (level === 3)
    return pairs.flatMap(([a, b]) =>
      NINE.map((n) => [part(10 * a + b, 100), part(n, 100), part(1 + ((a + b * 2 + n) % 9), 10)]),
    )
  if (level === 4)
    return [...near, ...turned].map((three, i) =>
      three.map((n) => (n % 10 === 0 && i % 3 === 0 ? part(n / 10, 10) : part(n, 100))),
    )
  // 1 5/100 or 1 65/100, with 15/10, and a sum with a 5 in it.
  return pairs.flatMap(([n, m]) =>
    [n, 10 * m + n].flatMap((over) =>
      [sum(n, m), sum(m, n)].map((two) => [part(over, 100, 1), part(10 + n, 10), two]),
    ),
  )
}

const tag = (n: number, hole: Place | null = null): Tag => ({
  digits: [Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10],
  hole,
})
const shelf = (level: Level, things: readonly Worth[], tags: readonly Tag[]): Shelf =>
  Object.freeze({
    id: things.map((w, i) => `${text(w)} ${tags[i] ? written(tags[i]) : ''}`).join('|'),
    things: Object.freeze(things),
    tags: Object.freeze(tags),
    mixed: level !== 3,
    over: level === 5,
  })
/** The mice's work on three things: the first way of theirs, from the k-th on, that keeps to PT-15. */
function atWork(level: Level, things: readonly Worth[], k: number): Shelf | null {
  const worth = things.map(cents)
  const places: readonly Place[] = level === 5 ? [0, 1, 2] : [1, 2]
  for (let x = k * 7; x < k * 7 + 90; x++) {
    let bitten: readonly number[] = []
    if (level === 3 && x % 3 === 0) bitten = [0, 1, 2]
    else if (level > 2) bitten = PAIRS[Math.floor(x / 2) % 3] ?? PAIRS[0]
    const tags = worth.map((n, i) =>
      tag(
        n,
        bitten.includes(i)
          ? (places[(Math.floor(x / (3 + 2 * i)) + i) % places.length] ?? null)
          : null,
      ),
    )
    if (level === 3) {
      // One hole at least is between two others, where a 0 may have to hold the place.
      if (tags.some((t) => t.hole === 1)) return shelf(level, things, tags)
      continue
    }
    const hung = inOrder(tags, 1 + (x % 5))
    // Never right from the start, whatever is stamped, and one tag at the most where it belongs.
    if (hung.filter((t, i) => stampsFor(t, worth[i] ?? 0).length > 0).length < 2)
      return shelf(level, things, hung)
  }
  return null
}

/** §4: the first round of each level. */
const FIRST: Readonly<Record<Level, Shelf>> = {
  1: shelf(1, [7, 37, 70].map(square), [tag(70), tag(37), tag(7)]),
  2: shelf(2, [part(6, 10), part(16, 100), part(6, 100)], [tag(6), tag(60), tag(16)]),
  3: shelf(3, [part(45, 100), part(6, 100), part(3, 10)], [tag(45, 1), tag(6, 1), tag(30, 2)]),
  4: shelf(4, [part(6, 100), part(60, 100), part(56, 100)], [tag(56, 2), tag(6, 1), tag(60)]),
  5: shelf(5, [part(5, 100, 1), part(15, 10), sum(5, 6)], [tag(150, 0), tag(56, 2), tag(105)]),
}
const pools = new Map<Level, readonly Shelf[]>()
export const ROUNDS: Rounds<Shelf> = {
  ours: /\$/,
  fixed: { 1: FIRST[1].id, 2: FIRST[2].id, 3: FIRST[3].id, 4: FIRST[4].id, 5: FIRST[5].id },
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const all = new Map([[FIRST[level].id, FIRST[level]]])
      let k = 0
      for (const three of threes(level)) {
        const worth = three.map(cents)
        if (new Set(worth).size < 3 || worth.some((n) => LESSON.has(n))) continue
        for (let order = 0; order < 6; order++) {
          const s = atWork(level, inOrder(three, order), k++)
          if (s) all.set(s.id, s)
        }
      }
      kept = [...all.values()]
      pools.set(level, kept)
    }
    return kept
  },
}

export type Verdict = 'right' | 'low' | 'high'
export function judge(w: Worth, t: Tag, stamp: Stamped): Verdict {
  const off = (reads(t, stamp) ?? 0) - cents(w)
  return off === 0 ? 'right' : off < 0 ? 'low' : 'high'
}
