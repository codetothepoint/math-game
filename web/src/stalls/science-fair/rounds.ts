// Science Fair's rounds (specs/stalls/w04-science-fair.md §4): every height is a whole number of eighths of an inch.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** So many eighths of an inch. */
export type Eighths = number
export const INCH = 8
/** No plant is taller, so that an inch on the ruler can be as big as it can. */
export const TALLEST = 3 * INCH
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
/** The most a line of the ledger or a team's card can say. */
export const MOST = 6 * INCH + 7

export interface Fair {
  readonly id: string
  readonly level: Level
  /** Plant A's, plant B's, and so on. */
  readonly heights: readonly Eighths[]
  /** How many of them, from A on, somebody has measured already. */
  readonly given: number
  /** Whether there is a line plot at all, and whose letters are on it from the start. */
  readonly plot: 'none' | 'empty' | 'given' | 'all'
  /** What is to be written besides heights: by how much it was won, or each team's total. */
  readonly sums: readonly Eighths[]
  /** How many ribbons there are. */
  readonly ribbons: 1 | 2
  /** At level 5, how many of the plants are the red team's. */
  readonly red: number
}
/** The plants from the tallest down. */
export const order = (heights: readonly Eighths[]): number[] =>
  heights.map((_, i) => i).sort((a, b) => (heights[b] ?? 0) - (heights[a] ?? 0) || a - b)
export const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)
const at = (all: readonly number[], i: number): number => all[i] ?? 0
export const teamsOf = (f: Pick<Fair, 'heights' | 'red'>): readonly [Eighths[], Eighths[]] => [
  f.heights.slice(0, f.red),
  f.heights.slice(f.red),
]
/** Who gets each ribbon: plants, or at level 5 a team. */
export function winners(f: Fair): number[] {
  if (f.level === 5) return [at(f.sums, 0) > at(f.sums, 1) ? 0 : 1]
  return order(f.heights).slice(0, f.ribbons)
}

function fair(level: Level, heights: readonly Eighths[], red = 0): Fair {
  const list = level === 5 ? [heights.slice(0, red), heights.slice(red)] : [heights]
  const id = `${String(level)}:${list.map((t) => t.join()).join('/')}`
  const base = { id, level, heights, given: 0, plot: 'none', sums: [], ribbons: 1, red } as const
  if (level === 2) return { ...base, ribbons: 2 }
  if (level === 3) return { ...base, given: 3, plot: 'empty' }
  if (level === 4) {
    const [a, b] = order(heights).map((i) => at(heights, i))
    return { ...base, given: 3, plot: 'given', sums: [(a ?? 0) - (b ?? 0)] }
  }
  if (level === 5)
    return {
      ...base,
      given: heights.length,
      plot: 'all',
      sums: [sum(heights.slice(0, red)), sum(heights.slice(red))],
    }
  return base
}

const whole = (random: RandomSource, a: number, b: number): number =>
  a + Math.floor(random() * (b - a + 1))
const eighth = (h: Eighths): boolean => h % 2 === 1
const simple = (h: Eighths): boolean => h % 2 === 0 && h % INCH !== 0
/** SN-15: at least half of them need eighths, and there is a half or a quarter as well. */
const mixedUp = (all: readonly Eighths[]): boolean =>
  all.filter(eighth).length * 2 >= all.length && all.some(simple)
/** SN-15: no more letters over one mark than the plot has room for. */
const PILE = 3
const pile = (all: readonly Eighths[]): number =>
  Math.max(...all.map((h) => all.filter((k) => k === h).length))
const distinct = (all: readonly Eighths[]): boolean => new Set(all).size === all.length

/** Whether so many heights are a round of a level (SN-15 to SN-18). */
export function fits(level: Level, heights: readonly Eighths[], red = 0): boolean {
  const low = level < 3 ? 6 : INCH
  if (pile(heights) > PILE) return false
  if (heights.some((h) => h < low || h > TALLEST)) return false
  const [a, b, c] = order(heights).map((i) => at(heights, i)) as [number, number, number?]
  switch (level) {
    case 1:
      return distinct(heights) && heights.every((h) => h % 2 === 0) && a - b <= 4
    case 2:
      return distinct(heights) && mixedUp(heights) && a - b <= 3
    case 3:
      return a !== b && mixedUp(heights) && pile(heights) > 1
    case 4:
      return a !== b && b !== c && a - b < INCH && (eighth(a) || eighth(b)) && mixedUp(heights)
    case 5: {
      const teams = teamsOf({ heights, red })
      const [r, s] = teams.map(sum) as [number, number]
      const past = teams.some((t) => sum(t.map((h) => h % INCH)) > INCH)
      return (
        r !== s && Math.max(r, s) <= MOST && Math.abs(r - s) <= INCH && past && mixedUp(heights)
      )
    }
  }
}
const FIXED: Readonly<Record<Level, readonly Eighths[]>> = {
  1: [12, 18, 14],
  2: [18, 13, 19, 15],
  3: [11, 16, 11, 14, 20, 11],
  4: [11, 16, 14, 13, 21],
  5: [11, 17, 15, 14],
}
const POOL = 60
const memo = new Map<Level, readonly Fair[]>()
/** The same rounds in every build, and each letter wins as often as any other. */
function pool(level: Level): readonly Fair[] {
  const known = memo.get(level)
  if (known) return known
  const random = seededRandom(4100 + level)
  const first = fair(level, FIXED[level], level === 5 ? 2 : 0)
  const all = new Map([[first.id, first]])
  const many = first.heights.length
  for (let tries = 0; all.size < POOL && tries < 200_000; tries++) {
    const red = level === 5 ? 2 + (all.size % 2) : 0
    const n = level === 5 ? red * 2 : many
    let heights = Array.from({ length: n }, () =>
      level === 1 ? 2 * whole(random, 3, 12) : whole(random, level === 2 ? 6 : INCH, TALLEST),
    )
    if (level === 5 && random() < 0.5) heights = heights.map((h) => (h > 20 ? h - 8 : h))
    if (!fits(level, heights, red)) continue
    if (level < 5) {
      const [top = 0] = order(heights)
      const to = all.size % many
      const swap = at(heights, to)
      heights[to] = at(heights, top)
      heights[top] = swap
      // The one that isn't there yet, or the turn is lost and the letters are no longer even.
    } else if (sum(heights.slice(0, red)) > sum(heights.slice(red)) !== all.size % 4 < 2)
      heights = [...heights.slice(red), ...heights.slice(0, red)]
    const f = fair(level, heights, red)
    if (!all.has(f.id)) all.set(f.id, f)
  }
  const list = Object.freeze([...all.values()])
  memo.set(level, list)
  return list
}
export const ROUNDS: Rounds<Fair> = {
  fixed: {
    1: fair(1, FIXED[1]).id,
    2: fair(2, FIXED[2]).id,
    3: fair(3, FIXED[3]).id,
    4: fair(4, FIXED[4]).id,
    5: fair(5, FIXED[5], 2).id,
  },
  pool,
}
