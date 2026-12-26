// specs/stalls/w04-pizza-counter.md §2 and §4: the pizzas of every round, and who gets what they want.
import { compare, equals, frac, gcd, toText, type Fraction } from '../bakery/logic/fraction.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export type Sign = '<' | '='
export interface Pizzas {
  readonly id: string
  /** From the least hungry customer's to the hungriest's. */
  readonly right: readonly Fraction[]
  /** Between each customer and the next: hungrier, or a twin. */
  readonly signs: readonly Sign[]
  /** PZ-02: the slices lie where people left them. */
  readonly loose: boolean
}

function round(level: Level, right: readonly Fraction[]): Pizzas {
  const signs = right.slice(1).map((f, i): Sign => (equals(f, right[i] ?? f) ? '=' : '<'))
  return Object.freeze({
    id: right.map((f, i) => (i ? `${signs[i - 1] ?? ''}${toText(f)}` : toText(f))).join(''),
    right,
    signs,
    loose: level > 1,
  })
}

/** PZ-04: the slices a pizza can be cut into. Every pizza on the counter can be cut to the last of them. */
const SIZES = [2, 3, 4, 6, 8, 12, 24]
/** How many each slice can be cut into: 1 is how it was left. */
export const cuts = (f: Fraction): readonly number[] =>
  SIZES.filter((d) => d % f.d === 0).map((d) => d / f.d)
export const cutTo = (f: Fraction, k: number): Fraction => frac(f.n * k, f.d * k)

const parts = (ds: readonly number[]): Fraction[] =>
  ds.flatMap((d) => Array.from({ length: d - 1 }, (_, i) => frac(i + 1, d)))
/** How far apart two amounts are, as a fraction. */
const apart = (a: Fraction, b: Fraction): Fraction =>
  frac(Math.abs(a.n * b.d - b.n * a.d), a.d * b.d)
const within = (a: Fraction, b: Fraction, most: Fraction): boolean =>
  compare(apart(a, b), most) <= 0
const HALF = frac(1, 2)
const lowest = (f: Fraction): boolean => gcd(f.n, f.d) === 1

function rounds(level: Level): Pizzas[] {
  const all = parts([2, 3, 4, 6, 8, 12])
  const pairs = (list: readonly Fraction[]): [Fraction, Fraction][] =>
    list.flatMap((a) =>
      list.filter((b) => compare(a, b) < 0).map((b): [Fraction, Fraction] => [a, b]),
    )
  if (level === 1)
    return pairs(parts([3, 4, 6, 8]))
      .filter(([a, b]) => a.d === b.d || a.n === b.n)
      .map((p) => round(level, p))
  if (level === 2) {
    const halves = [frac(1, 2), frac(2, 4), frac(3, 6), frac(4, 8)]
    const near = parts([3, 4, 6, 8]).filter((f) => within(f, HALF, frac(3, 8)))
    return halves.flatMap((h) =>
      near
        .filter((f) => compare(f, HALF) < 0)
        .flatMap((lo) =>
          near.filter((f) => compare(f, HALF) > 0).map((hi) => round(level, [lo, h, hi])),
        ),
    )
  }
  if (level === 3)
    return pairs(all)
      .filter(([a, b]) => a.d !== b.d && (a.d % b.d === 0 || b.d % a.d === 0))
      .filter(([a, b]) => a.n !== b.n && within(a, b, frac(1, 4)))
      .map((p) => round(level, p))
  if (level === 4) {
    const twins = all.flatMap((a) =>
      all.filter((b) => a.d < b.d && equals(a, b)).map((b) => [a, b] as const),
    )
    return twins.flatMap(([a, b]) =>
      all
        .filter((c) => !equals(a, c) && within(a, c, frac(1, 3)))
        .map((c) => round(level, compare(c, a) < 0 ? [c, a, b] : [a, b, c])),
    )
  }
  const close = all.filter(lowest)
  return pairs(close)
    .filter(([a, b]) => within(a, b, frac(1, 6)))
    .flatMap(([a, b]) =>
      close.filter((c) => compare(b, c) < 0 && within(b, c, frac(1, 6))).map((c) => [a, b, c]),
    )
    .filter((t) => new Set(t.map((f) => f.d)).size === t.length)
    .map((t) => round(level, t))
}

const pools = new Map<Level, readonly Pizzas[]>()
export const ROUNDS: Rounds<Pizzas> = {
  fixed: { 1: '1/4<3/4', 2: '3/8<1/2<3/4', 3: '5/8<3/4', 4: '1/2=4/8<3/4', 5: '5/8<2/3<3/4' },
  pool(level) {
    const kept = pools.get(level) ?? rounds(level)
    pools.set(level, kept)
    return kept
  },
}

export type Verdict = 'right' | 'hungry' | 'twins'
/**
 * Who is still hungry, by where they stand: they didn't get more than somebody less hungry, or got less than their twin. Where
 * twins went apart, that is what the keeper says, whoever else is hungry.
 */
export function judge(
  round: Pizzas,
  given: readonly Fraction[],
): { verdict: Verdict; hungry: readonly number[]; stuffed: readonly number[] } {
  const hungry = new Set<number>()
  const stuffed = new Set<number>()
  let twins = false
  round.signs.forEach((want, i) => {
    const [a, b] = [given[i], given[i + 1]]
    if (!a || !b) throw new Error('somebody has no pizza')
    const by = compare(a, b)
    if (want === '<' ? by < 0 : by === 0) return
    if (want === '=') twins = true
    // Under `<` it is the hungrier one, on the right, who goes short.
    const short = want === '=' && by < 0 ? i : i + 1
    hungry.add(short)
    stuffed.add(short === i ? i + 1 : i)
  })
  for (const i of hungry) stuffed.delete(i)
  return {
    verdict: hungry.size === 0 ? 'right' : twins ? 'twins' : 'hungry',
    hungry: [...hungry].sort((a, b) => a - b),
    stuffed: [...stuffed].sort((a, b) => a - b),
  }
}

/** PZ-11: the slices everybody's pizza can be cut into. */
export const common = (fs: readonly Fraction[]): number =>
  fs.reduce((m, { d }) => (m * d) / gcd(m, d), 1)
export const trueSign = (a: Fraction, b: Fraction): '<' | '=' | '>' =>
  compare(a, b) < 0 ? '<' : compare(a, b) > 0 ? '>' : '='
