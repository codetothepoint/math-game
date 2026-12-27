// specs/stalls/w04-loading-dock.md §3: the levels, their fixed first rounds (TS-29) and the draw (LD-14).
import { pick, type RandomSource } from '../../shared/random.ts'

export type Level = 1 | 2 | 3 | 4 | 5
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]

/** What a boat brought, and how many trucks came for it. */
export interface Load {
  readonly crates: number
  readonly trucks: number
}
export interface Round {
  readonly level: Level
  readonly load: Load
  /** What the wheels are set to as it opens: ten in the first round ever, else nothing. */
  readonly set: number
}

type Range = readonly [from: number, to: number]
export const RANGE: Readonly<Record<Level, { readonly crates: Range; readonly trucks: Range }>> = {
  1: { crates: [10, 99], trucks: [2, 5] },
  2: { crates: [40, 99], trucks: [3, 9] },
  3: { crates: [100, 999], trucks: [2, 9] },
  4: { crates: [100, 999], trucks: [2, 9] },
  // Half the loads are level 4's.
  5: { crates: [100, 9999], trucks: [2, 9] },
}
/** CW-05: how many there are goes by the level, never by the round. Which of them are open goes by the problem (LD-05). */
export const WHEELS: Readonly<Record<Level, number>> = {
  1: 2,
  2: 2,
  3: 3,
  4: 3,
  5: 4,
}
/** LD-20: from this level on the player writes what every truck got. */
export const writes = (level: Level): boolean => level > 3
/** LD-14: about this many rounds leave something over, from level 2 on. */
const LEFT_OVER = 2 / 3
/** LD-13: and about this many have a 0 in the answer, from level 4 on. */
const WITH_ZERO = 1 / 3
/** LD-13: and at level 5 this many bring a thousand crates or more. */
const BIG = 1 / 2

/** LD-32: the lessons' marbles, never a round. */
export const LESSON_LOADS: readonly Load[] = [
  { crates: 65, trucks: 5 },
  { crates: 92, trucks: 8 },
]

export const nameOf = ({ crates, trucks }: Load): string => `${String(crates)}/${String(trucks)}`
/** What each truck ends up with, and what stays. */
export const share = ({ crates, trucks }: Load): { each: number; left: number } => ({
  each: Math.floor(crates / trucks),
  left: crates % trucks,
})
/**
 * LD-13: the crates as they stand when the round opens. At level 1 the big problem is already broken in two, the tens of the
 * answer and its ones: 52 for 4 trucks stands as 40 and 12.
 */
export function pilesOf(level: Level, load: Load): readonly number[] {
  const ones = (share(load).each % 10) * load.trucks
  return level === 1 && ones && ones < load.crates ? [load.crates - ones, ones] : [load.crates]
}
/**
 * LD-42: the most a truck can end up with, of any boat that brought a number with as many digits: trucks are drawn with room for
 * it.
 */
export const mostEach = ({ crates, trucks }: Load): number =>
  Math.floor((10 ** String(crates).length - 1) / trucks)

export const roundFor = (level: Level, load: Load, set = 0): Round =>
  Object.freeze({ level, load: Object.freeze(load), set })

export const FIXED: Readonly<Record<Level, Round>> = {
  1: roundFor(1, { crates: 52, trucks: 4 }, 10),
  2: roundFor(2, { crates: 75, trucks: 6 }),
  3: roundFor(3, { crates: 137, trucks: 4 }),
  4: roundFor(4, { crates: 415, trucks: 4 }),
  5: roundFor(5, { crates: 1326, trucks: 6 }),
}

const LESSONS = LESSON_LOADS.map(nameOf)
const within = (n: number, [from, to]: Range): boolean =>
  Number.isInteger(n) && n >= from && n <= to
const hasZero = (load: Load): boolean => String(share(load).each).includes('0')

/**
 * LD-14: whether a level can draw a load. Each truck ends up with more than ten, and with at least two digits other than 0, so
 * that there is something to split. There is no 0 among them below level 4.
 */
export function canDraw(level: Level, load: Load): boolean {
  const { crates, trucks } = RANGE[level]
  if (!within(load.crates, crates) || !within(load.trucks, trucks)) return false
  const { each, left } = share(load)
  return (
    String(each).replaceAll('0', '').length > 1 &&
    (level > 3 || !hasZero(load)) &&
    (level > 1 || left === 0) &&
    !LESSONS.includes(nameOf(load))
  )
}
/**
 * Every load a level can draw for so many trucks, from the fewest crates up. Level 5 has some 70,000 in all, so they are gone
 * through as they are asked for and never kept.
 */
export function* loadsFor(
  level: Level,
  trucks: number,
  [from, to]: Range = RANGE[level].crates,
): Generator<Load> {
  for (let crates = from; crates <= to; crates++) {
    const load = { crates, trucks }
    if (canDraw(level, load)) yield load
  }
}

/**
 * LD-14: any of the level's loads but the last one. How many digits it has, whether something is left over and whether there is a
 * 0 in the answer come first, then the number of trucks, each as likely as the next, so that a level isn't mostly the few trucks
 * that divide the most ways.
 */
export function drawRound(level: Level, last: string | null, random: RandomSource): Round {
  const range: Range = level < 5 ? RANGE[level].crates : random() < BIG ? [1000, 9999] : [100, 999]
  const over = level > 1 && random() < LEFT_OVER
  const zero = level > 3 && random() < WITH_ZERO
  const fits = (l: Load): boolean =>
    share(l).left > 0 === over && hasZero(l) === zero && nameOf(l) !== last
  const [from, to] = RANGE[level].trucks
  const some = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((t) => {
    for (const l of loadsFor(level, t, range)) if (fits(l)) return true
    return false
  })
  const trucks = pick(random, some)
  return roundFor(level, pick(random, [...loadsFor(level, trucks, range)].filter(fits)))
}
