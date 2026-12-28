// What two pins come to (specs/stalls/w09-vine-wall.md VW-03, VW-04, VW-10, VW-11, VW-20 to VW-24): how much for how long. An
// average is always kept as the two whole numbers it is made of, and two of them are compared by multiplying across, so nothing
// is ever judged by a number the machine rounded (HS-16).
import type { Photo, Rule, RuleRound, Vine } from './rounds.ts'

/** How much it changed, over how long: `over` is never 0 or less. */
export interface Average {
  readonly up: number
  readonly over: number
}
/** Less than 0 where `a` is the less of the two. */
export const compare = (a: Average, b: Average): number => a.up * b.over - b.up * a.over

/** Two photos or dots, the earlier first. */
export type Pair = readonly [from: number, to: number]
export const NEIGHBORS: readonly Pair[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
]
/** VW-04: any two of the five. */
export const PAIRS: readonly Pair[] = [0, 1, 2, 3, 4].flatMap((i) =>
  [1, 2, 3, 4].filter((j) => j > i).map((j): Pair => [i, j]),
)
export const between = (a: Photo, b: Photo): Average => ({ up: b.cm - a.cm, over: b.day - a.day })

/** The five spots that can be pinned, each with how high it is and how far along: photos as they are, dots in squares. */
export const spotsOf = (round: Exclude<Vine, RuleRound>): readonly Photo[] =>
  round.level === 4 ? round.dots.map((d) => ({ day: d.along, cm: d.up })) : round.photos
export function averageOf(round: Exclude<Vine, RuleRound>, [i, j]: Pair): Average {
  const spots = spotsOf(round)
  const [a, b] = [spots[i], spots[j]]
  if (!a || !b || i >= j) throw new Error(`no stretch ${String(i)} to ${String(j)}`)
  return between(a, b)
}

/** VW-24: how tall it is at the start of a day, by the rule. */
export const heightAt = (rule: Rule, day: number): number =>
  rule.kind === 'double' ? rule.start * 2 ** day : rule.times * day ** 2 + rule.plus
/** What it grows from that day to the next. */
export const growth = (rule: Rule, day: number): number =>
  heightAt(rule, day + 1) - heightAt(rule, day)
/** VW-24: eight blank photos, each a day long. */
export const DAYS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7]

/** Everything that is right: pairs of photos or dots, or at level 5 the one day by itself. */
export function answers(round: Vine): readonly (readonly number[])[] {
  if (round.level === 5) {
    const day = DAYS.find((d) => growth(round.rule, d) > round.goal)
    return day === undefined ? [] : [[day]]
  }
  if (round.ask === 'average')
    return PAIRS.filter((p) => compare(averageOf(round, p), { up: round.goal, over: 1 }) === 0)
  const most = round.ask === 'fastest' || round.ask === 'steepest'
  // A longer stretch averages what its parts do, so the most and the least are always between neighbors.
  const all = NEIGHBORS.map((p) => averageOf(round, p))
  const best = all.reduce((a, b) => (compare(b, a) > 0 === most ? b : a))
  return PAIRS.filter((p) => compare(averageOf(round, p), best) === 0)
}

/** Everything that can come of a round. Each has its line in words.ts. */
export type Outcome =
  | 'fastest'
  | 'fastestNotJump'
  | 'jump'
  | 'steeper'
  | 'slowest'
  | 'slowestNotJump'
  | 'smallJump'
  | 'flatter'
  | 'shrank'
  | 'shrankNotDrop'
  | 'drop'
  | 'steeperDown'
  | 'exactly'
  | 'tooSteep'
  | 'tooFlat'
  | 'steepest'
  | 'flattest'
  | 'first'
  | 'less'
  | 'earlier'

const same = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i])
export const inOrder = (pins: readonly number[]): readonly number[] =>
  [...pins].sort((a, b) => a - b)
export const isRight = (round: Vine, pins: readonly number[]): boolean =>
  answers(round).some((a) => same(a, inOrder(pins)))

/** §3, VW-22 to VW-24. Only for work that is ready. */
export function outcome(round: Vine, pins: readonly number[]): Outcome {
  const right = isRight(round, pins)
  const [i = 0, j = 0] = inOrder(pins)
  if (round.level === 5)
    return right ? 'first' : growth(round.rule, i) > round.goal ? 'earlier' : 'less'
  const { up, over } = averageOf(round, [i, j])
  if (round.ask === 'average')
    return right ? 'exactly' : up > round.goal * over ? 'tooSteep' : 'tooFlat'
  if (round.ask === 'steepest') return right ? 'steepest' : 'steeper'
  if (round.ask === 'flattest') return right ? 'flattest' : 'flatter'
  const jumps = NEIGHBORS.map((p) => averageOf(round, p).up)
  // A jump over more than two photos can be bigger than any between neighbors, and is the same mistake.
  if (round.ask === 'fastest') {
    const big = up >= Math.max(...jumps)
    return right ? (big ? 'fastest' : 'fastestNotJump') : big ? 'jump' : 'steeper'
  }
  if (round.ask === 'slowest') {
    const small = up <= Math.min(...jumps)
    return right ? (small ? 'slowest' : 'slowestNotJump') : small ? 'smallJump' : 'flatter'
  }
  const big = up <= Math.min(...jumps)
  return right ? (big ? 'shrank' : 'shrankNotDrop') : big ? 'drop' : 'steeperDown'
}

/** A whole number as people write it, its minus as long as a plus. */
export const signed = (v: number): string => (v < 0 ? `−${String(-v)}` : String(v))
/** VW-11: whole, or to one decimal. `exact` is false where that rounds it, and ≈ goes before it. */
export interface Written {
  readonly text: string
  readonly exact: boolean
}
export function written({ up, over }: Average): Written {
  const size = Math.abs(up)
  if (size % over === 0) return { text: signed(up / over), exact: true }
  // In tenths, the nearest one, in whole numbers all the way.
  const tenths = Math.floor((20 * size + over) / (2 * over))
  const text = `${String(Math.floor(tenths / 10))}.${String(tenths % 10)}`
  return { text: up < 0 ? `−${text}` : text, exact: (10 * size) % over === 0 }
}

/** One string of the result's graph (§3, VW-10, VW-23). */
export interface Stretch extends Average {
  readonly from: number
  readonly to: number
  /** "6", "−3", "3.5" for each day; what level 4 writes is `up` and `over`, in squares. */
  readonly each: Written
  /** VW-42: 0 for the flattest or steepest down, one more for each that is steeper. The same steepness has the same note. */
  readonly note: number
}
export interface Strings {
  /** Between neighbors, in order. */
  readonly all: readonly Stretch[]
  /** The gold one, which may go straight over photos in between. */
  readonly theirs: Stretch
}
export function stringsOf(round: Exclude<Vine, RuleRound>, pins: readonly number[]): Strings {
  const all = NEIGHBORS.map((p) => averageOf(round, p))
  const stretch = ([from, to]: Pair): Stretch => {
    const a = averageOf(round, [from, to])
    const flatter = all.filter((b) => compare(b, a) < 0)
    const note = flatter.filter((b, k) => flatter.findIndex((c) => compare(b, c) === 0) === k)
    return { ...a, from, to, each: written(a), note: note.length }
  }
  const [i = 0, j = 1] = inOrder(pins)
  return { all: NEIGHBORS.map(stretch), theirs: stretch([i, j]) }
}

/** VW-24: a bar for each day up to the player's. */
export interface Bar {
  readonly day: number
  readonly grew: number
  readonly beats: boolean
}
export const barsOf = (round: RuleRound, pins: readonly number[]): readonly Bar[] =>
  DAYS.filter((day) => day <= (pins[0] ?? -1)).map((day) => {
    const grew = growth(round.rule, day)
    return { day, grew, beats: grew > round.goal }
  })
