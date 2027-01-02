// Reading a stall's stored state back, piece by piece (specs/stalls/w04-bakery.md BK-91). Each of these throws where the piece
// isn't what it should be, and the stall's `readState` then gives null.
import type { Climb, DayCheck } from '../shop/climb.ts'
import { isDay } from './day.ts'
import type { Counts } from './ladder.ts'

export type Obj = Record<string, unknown>
export function obj(x: unknown): Obj {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new Error('not an object')
  return x as Obj
}
export function count(x: unknown): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0) throw new Error('bad count')
  return x
}
export function counts(x: unknown): number[] {
  if (!Array.isArray(x)) throw new Error('not a list')
  return x.map(count)
}
export function oneOf<T>(x: unknown, all: readonly T[]): T {
  const found = all.find((a) => a === x)
  if (found === undefined) throw new Error('unknown value')
  return found
}

const COUNTS: readonly Counts[] = ['all', 'no level', 'nothing']
/** What an unfinished round moves when it is submitted. */
export const readJob = (o: Obj): { readonly first: boolean; readonly counts: Counts } => ({
  first: oneOf(o['first'], [true, false]),
  counts: oneOf(o['counts'], COUNTS),
})

/** BK-85a: the later-day check that is under way. */
function dayCheck(x: unknown): DayCheck | null {
  if (x === null) return null
  const { day, decide, rounds } = obj(x)
  if (!isDay(day)) throw new Error('not a day')
  return Object.freeze({
    day,
    decide: oneOf(decide, ['earn', 'keep'] as const),
    rounds: oneOf(rounds, [0, 1, 2]),
  })
}

/** The climb, the day and the stars. A game saved before these stalls counted stars has none of the last four (TS-14). */
export function readClimb<L extends number>(
  o: Obj,
  levels: readonly L[],
): Climb<L> & { readonly met: readonly L[] } {
  const day = o['lastVisitDay']
  if (day !== null && !isDay(day)) throw new Error('not a day')
  const level = oneOf(o['level'], levels)
  const { run = 0, stars = 0, reachedLevel4 = level >= 4, dayCheck: check = null } = o
  return {
    level,
    climb: count(o['climb']),
    fall: count(o['fall']),
    run: count(run),
    stars: oneOf(stars, [0, 1, 2, 3] as const),
    reachedLevel4: oneOf(reachedLevel4, [true, false]),
    lastVisitDay: day,
    dayCheck: dayCheck(check),
    met: Object.freeze(counts(o['met']).map((l) => oneOf<number>(l, levels) as L)),
  }
}
