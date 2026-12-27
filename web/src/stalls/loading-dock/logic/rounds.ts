// specs/stalls/w04-loading-dock.md §3: the levels, their fixed first rounds (TS-29) and the draw (LD-14). Levels 4 and 5 wait
// (§10): a climb from level 3 stays there.
import { pick, type RandomSource } from '../../shared/random.ts'

export type Level = 1 | 2 | 3
export const LEVELS: readonly Level[] = [1, 2, 3]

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
}
/** CW-05: how many there are goes by the level, never by the round. Which of them are open goes by the problem (LD-05). */
export const WHEELS: Readonly<Record<Level, number>> = { 1: 2, 2: 2, 3: 3 }
/** LD-14: about this many rounds leave something over, from level 2 on. */
const LEFT_OVER = 2 / 3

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
/** The most a truck can end up with at a level, whatever the boat brought: trucks are drawn with room for it. */
export const mostEach = (level: Level, trucks: number): number =>
  Math.floor(RANGE[level].crates[1] / trucks)

export const roundFor = (level: Level, load: Load, set = 0): Round =>
  Object.freeze({ level, load: Object.freeze(load), set })

export const FIXED: Readonly<Record<Level, Round>> = {
  1: roundFor(1, { crates: 52, trucks: 4 }, 10),
  2: roundFor(2, { crates: 75, trucks: 6 }),
  3: roundFor(3, { crates: 137, trucks: 4 }),
}

const run = ([from, to]: Range): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** Every load a level can draw. LD-14: each truck ends up with more than ten, and no digit of that is 0 below level 4. */
export const POOL: Readonly<Record<Level, readonly Load[]>> = {
  1: poolOf(1),
  2: poolOf(2),
  3: poolOf(3),
}
function poolOf(level: Level): Load[] {
  const { crates, trucks } = RANGE[level]
  const lessons = LESSON_LOADS.map(nameOf)
  return run(trucks)
    .flatMap((t) => run(crates).map((n) => ({ crates: n, trucks: t })))
    .filter((load) => {
      const { each, left } = share(load)
      return (
        each > 10 &&
        !String(each).includes('0') &&
        (level > 1 || left === 0) &&
        !lessons.includes(nameOf(load))
      )
    })
}

/**
 * LD-14: any of the level's loads but the last one. Whether something is left over comes first, then the number of trucks, each
 * as likely as the next, so that a level isn't mostly the few trucks that divide the most ways.
 */
export function drawRound(level: Level, last: string | null, random: RandomSource): Round {
  const over = level > 1 && random() < LEFT_OVER
  const free = POOL[level].filter((l) => l.crates % l.trucks > 0 === over && nameOf(l) !== last)
  const trucks = pick(random, [...new Set(free.map((l) => l.trucks))])
  return roundFor(
    level,
    pick(
      random,
      free.filter((l) => l.trucks === trucks),
    ),
  )
}
