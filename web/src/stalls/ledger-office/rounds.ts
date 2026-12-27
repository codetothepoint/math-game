// specs/stalls/w04-ledger-office.md §4: how many crates there are, how many come and how many a ship wants. Whole numbers
// throughout, and every round's sum is worked out column by column as it is on paper.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import { LEVELS, type Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export interface Job {
  readonly id: string
  /** What stands on the rack before anything comes or goes. */
  readonly start: number
  /** What a boat brings as the round opens, or 0. */
  readonly came: number
  /** What the ship wants, or 0 where there is none. */
  readonly want: number
}
/** Everything there is to send from, and what stays once the ship is right. */
export const all = (j: Job): number => j.start + j.came
export const left = (j: Job): number => all(j) - j.want
/** How many shelves the rack has: one for each digit (LO-01). */
export const shelves = (j: Job): number => String(j.start).length

const job = (start: number, came: number, want: number): Job =>
  Object.freeze({
    id: `${String(start)}${came ? `+${String(came)}` : ''}${want ? `-${String(want)}` : ''}`,
    start,
    came,
    want,
  })

/** A number's digits, the biggest first, with noughts at the front where it is shorter. */
export const digits = (v: number, many: number): number[] =>
  Array.from({ length: many }, (_, i) => Math.floor(v / 10 ** (many - 1 - i)) % 10)

/** A sum in columns, as it is written on paper. */
export interface Paper {
  readonly top: readonly number[]
  readonly bottom: readonly number[]
  readonly result: readonly number[]
  /** The small number over a column: what it has after the trades, or the one carried to it. Null where nothing changed. */
  readonly small: readonly (number | null)[]
  /** How many stacks were broken open, or tied. */
  readonly trades: number
}
export function taking(a: number, b: number, many: number): Paper {
  const [top, bottom] = [digits(a, many), digits(b, many)]
  const now = [...top]
  let trades = 0
  for (let i = many - 1; i > 0; i--) {
    // An empty shelf is filled from the one over it first, so it goes from the nearest that has something.
    if ((now[i] ?? 0) >= (bottom[i] ?? 0)) continue
    let from = i - 1
    while (from > 0 && now[from] === 0) from--
    for (let k = from; k < i; k++) {
      now[k] = (now[k] ?? 0) - 1
      now[k + 1] = (now[k + 1] ?? 0) + 10
      trades++
    }
  }
  return {
    top,
    bottom,
    result: digits(a - b, many),
    small: now.map((v, i) => (v === top[i] ? null : v)),
    trades,
  }
}
export function adding(a: number, b: number, many: number): Paper {
  const [top, bottom] = [digits(a, many), digits(b, many)]
  const small: (number | null)[] = top.map(() => null)
  let trades = 0
  for (let i = many - 1; i > 0; i--)
    if ((top[i] ?? 0) + (bottom[i] ?? 0) + (small[i] ?? 0) > 9) {
      small[i - 1] = 1
      trades++
    }
  return { top, bottom, result: digits(a + b, many), small, trades }
}

/** What every round of a level has to be. */
function fits(level: Level, j: Job): boolean {
  const many = shelves(j)
  if (many !== (level === 1 ? 3 : 4)) return false
  // LO-16: what stays has a digit for every wheel, and there is never more than the rack's shelves can say.
  if (left(j) < 10 ** (many - 1) || all(j) >= 10 ** many) return false
  const noughts = digits(j.start, many).filter((d) => d === 0).length
  if (level === 4) {
    const { trades } = adding(j.start, j.came, many)
    return noughts === 0 && trades >= 1 && trades <= 3
  }
  const { trades, top, bottom, result, small } = taking(all(j), j.want, many)
  if (level === 5) return noughts === 0 && trades >= 1 && adding(j.start, j.came, many).trades >= 1
  if (bottom.includes(0)) return false
  if (level < 3) {
    if (noughts > 0 || result.includes(0)) return false
    return level === 1 ? trades === 1 : trades >= 2
  }
  // LO §4: an empty shelf where a stack is needed, so that a bigger one has to be broken open to fill it.
  return noughts <= 2 && top.some((d, i) => d === 0 && i < many - 1 && (small[i] ?? 0) === 9)
}

const FIRST: Readonly<Record<Level, Job>> = {
  1: job(253, 0, 127),
  2: job(4352, 0, 1728),
  3: job(3004, 0, 1258),
  4: job(2467, 1358, 0),
  5: job(2346, 1875, 2650),
}
/** How many rounds a level has. */
const MANY = 240
function draw(level: Level, random: RandomSource): Job {
  const big = level === 1 ? 100 : 1000
  const any = (most: number): number => big + Math.floor(random() * (most - big))
  if (level === 4) return job(any(8 * big), any(8 * big), 0)
  if (level === 5) return job(any(6 * big), any(5 * big), any(9 * big))
  // Noughts are rare unless they are looked for.
  let start = any(10 * big)
  const bare = (at: 10 | 100): void => {
    start -= (Math.floor(start / at) % 10) * at
  }
  if (level === 3) {
    bare(random() < 0.5 ? 10 : 100)
    if (random() < 0.4) bare(random() < 0.5 ? 10 : 100)
  }
  return job(start, 0, any(9 * big))
}
const pools = new Map<Level, readonly Job[]>()
export const ROUNDS: Rounds<Job> = {
  fixed: Object.fromEntries(LEVELS.map((l) => [l, FIRST[l].id])) as Record<Level, string>,
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const random = seededRandom(level * 101)
      const found = new Map([[FIRST[level].id, FIRST[level]]])
      while (found.size < MANY) {
        const j = draw(level, random)
        if (fits(level, j)) found.set(j.id, j)
      }
      kept = [...found.values()]
      pools.set(level, kept)
    }
    return kept
  },
}
