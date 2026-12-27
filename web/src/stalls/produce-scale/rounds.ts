// specs/stalls/w04-produce-scale.md §4: which crates come, how they are stacked, and which of them gets squashed. Weights are kept
// as they are written, since 1.2 and 1.20 look different on a crate; everything is worked out in hundredths of a pound.
import { seededRandom } from '../shared/random.ts'
import { LEVELS, type Level } from '../shop/climb.ts'
import { shuffled } from '../shop/say.ts'
import type { Rounds } from '../shop/state.ts'

export interface Stack {
  readonly id: string
  /** As they stand on the cart when the round starts, from the bottom up. */
  readonly weights: readonly string[]
}
export const worth = (w: string): number => {
  const [whole = '0', part = ''] = w.split('.')
  return Number(whole) * 100 + Number(part.padEnd(2, '0'))
}
const stack = (weights: readonly string[]): Stack =>
  Object.freeze({ id: weights.join(','), weights: Object.freeze([...weights]) })

/** PS-10: the places, from the bottom, whose crate has a heavier one on it. None is a stack that stands. */
export function squashed(weights: readonly string[]): number[] {
  const all = weights.map(worth)
  return all.flatMap((w, i) => ((all[i + 1] ?? 0) > w ? [i] : []))
}
/** The same crates with the heaviest at the bottom. Two of one weight stay as they were to each other. */
export const inOrder = (weights: readonly string[]): string[] =>
  weights.toSorted((a, b) => worth(b) - worth(a))
/** The fewest crates that have to be moved: all but the longest run of them that already goes the right way. */
export function movesFrom(weights: readonly string[]): number {
  const run: number[] = []
  weights.forEach((w, i) => {
    const under = weights.slice(0, i).map((v, j) => (worth(v) >= worth(w) ? (run[j] ?? 0) : 0))
    run.push(1 + Math.max(0, ...under))
  })
  return weights.length - Math.max(...run)
}

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => i + from)
const NINE = range(1, 9)
/** PS-23: what the lessons compare is never in one stack. */
function lesson(weights: readonly string[]): boolean {
  const has = new Set(weights.map(worth))
  return (has.has(60) && [6, 40, 58, 64].some((w) => has.has(w))) || (has.has(50) && has.has(51))
}
/** What comes after the point, read as if it were a whole number: 75 for 0.75, and 8 for 0.8. */
const after = (w: string): number => Number(w.split('.')[1] ?? 0)
/** PS-15: neither "longer is more" nor "shorter is more" stacks these. */
function mixed(weights: readonly string[]): boolean {
  const pairs = weights.flatMap((a) => weights.map((b) => [a, b] as const))
  const longer = pairs.filter(([a, b]) => a.length > b.length)
  return (
    longer.some(([a, b]) => worth(a) < worth(b) && after(a) > after(b)) &&
    longer.some(([a, b]) => worth(a) > worth(b))
  )
}
/** PS-15: whether they are stacked right by the pounds, and then by what comes after the point read as a whole number. */
const byWhole = (weights: readonly string[]): boolean => {
  const read = (w: string): number => Math.floor(worth(w) / 100) * 1000 + after(w)
  const stacked = [...weights].sort((a, b) => read(b) - read(a))
  return squashed(stacked).length === 0
}

const p = (...digits: readonly number[]): string => `0.${digits.join('')}`
/** Every set of crates a level can bring, in no order yet. */
function sets(level: Level): string[][] {
  if (level === 1)
    return NINE.flatMap((a) =>
      range(a + 1, 9).flatMap((b) => range(b + 1, 9).map((c) => [p(a), p(b), p(c)])),
    )
  if (level === 2)
    // Two numbers with their digits turned round, and two that are close to them or have a zero.
    return NINE.flatMap((a) =>
      range(a + 1, 9).flatMap((b) => [
        ...NINE.filter((c) => (a + b + c) % 3 === 0).map((c) => [
          p(a, b),
          p(b, a),
          p(c, 0),
          p(0, c),
        ]),
        [p(a, b), p(b, a), p(a, 0), p(b, b)],
        [p(a, b), p(b, a), p(b, 0), p(a, a)],
        [p(a, b), p(b, a), p(a, b - 1), p(b, 0)],
      ]),
    )
  if (level === 3)
    return range(2, 9).flatMap((a) =>
      NINE.flatMap((d) => [
        ...NINE.filter((c) => c !== a && (a + d + c) % 3 === 0).map((c) => [
          p(a),
          p(a - 1, d),
          p(0, a),
          p(c),
        ]),
        [p(a), p(a - 1, d), p(0, d), p(a - 1)],
        [p(a), p(a, d), p(0, a), p(a - 1, d)],
      ]),
    )
  if (level === 4)
    return NINE.flatMap((a) =>
      NINE.filter((d) => d !== a).flatMap((d) => [
        [p(a, a), p(a), p(0, a), p(a, d), p(d, a)],
        [p(a), p(a, d), p(0, a), p(0, d), p(d)],
        ...(a > 1 ? [[p(a), p(a, d), p(a - 1, d), p(a - 1), p(0, a)]] : []),
      ]),
    )
  return NINE.flatMap((a) =>
    NINE.filter((d) => d !== a).flatMap((d) => [
      [`1.${String(a)}`, `1.${String(a)}0`, `1.0${String(d)}`, p(9, d), p(d)],
      [`1.${String(a)}`, `1.${String(a)}0`, `1.0${String(a)}`, `1.${String(d)}`, p(a, d)],
      [p(a), p(a, 0), `1.0${String(a)}`, `1.${String(d)}`, p(9, d)],
    ]),
  )
}
/** PS-15: what every stack of a level has to be. */
function fits(level: Level, weights: readonly string[]): boolean {
  const all = weights.map(worth)
  const same = weights.length - new Set(all).size
  // PS-16: only one thing is so light that a few of them can weigh under 3 hundredths.
  if (all.filter((w) => w < 3).length > 1) return false
  if (lesson(weights) || new Set(weights).size !== weights.length) return false
  if (same !== (level === 5 ? 1 : 0)) return false
  if (level === 5) return all.some((w) => w > 100) && all.some((w) => w < 100) && !byWhole(weights)
  return level < 3 || mixed(weights)
}
/** PS-03: at levels 4 and 5 there is more to do than one move. */
const FEWEST: Readonly<Record<Level, number>> = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 2 }
/** In how many ways one set of crates can come. */
const WAYS = 4

const FIRST: Readonly<Record<Level, readonly string[]>> = {
  1: ['0.5', '0.8', '0.3'],
  2: ['0.25', '0.52', '0.70', '0.07'],
  3: ['0.8', '0.08', '0.75', '0.5'],
  4: ['0.33', '0.3', '0.03', '0.31', '0.13'],
  5: ['1.05', '1.2', '0.95', '1.20', '0.5'],
}
const pools = new Map<Level, readonly Stack[]>()
export const ROUNDS: Rounds<Stack> = {
  ours: /^[\d.,]+$/,
  fixed: Object.fromEntries(LEVELS.map((l) => [l, stack(FIRST[l]).id])) as Record<Level, string>,
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const random = seededRandom(level)
      const first = stack(FIRST[level])
      const all = new Map([[first.id, first]])
      for (const set of sets(level)) {
        if (!fits(level, set)) continue
        for (let i = 0; i < WAYS; i++) {
          let way = shuffled(set, random)
          while (movesFrom(way) < FEWEST[level]) way = shuffled(set, random)
          const s = stack(way)
          all.set(s.id, s)
        }
      }
      kept = [...all.values()]
      pools.set(level, kept)
    }
    return kept
  },
}
