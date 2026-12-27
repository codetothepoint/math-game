// Which bays the tests of Warehouse Floor go through (specs/stalls/w04-warehouse-floor.md WF-51): all of levels 1 to 3, and of
// the thousands of levels 4 and 5 some of every kind.
import { FIXED, POOL, type Bay, type Level } from '../src/stalls/warehouse-floor/logic/index.ts'

/** The shortest and the longest quay, both kinds of length, places with a 0, and every depth. */
export const QUAYS: readonly Bay[] = (
  [
    [213, 4],
    [101, 3],
    [110, 9],
    [640, 5],
    [999, 9],
    [987, 6],
    [1001, 3],
    [1020, 8],
    [2005, 7],
    [5200, 4],
    [7346, 4],
    [8111, 3],
    [9999, 9],
  ] as const
).map(([across, down]) => ({ across, down }))
const some = (every: number): Bay[] => POOL[4].filter((_, i) => i % every === 0)

/** A level's bays, its first one among them. `every`: one in how many of level 4's. */
export function baysOf(level: Level, every = 127): Bay[] {
  if (level === 5) return [...QUAYS, ...some(every * 8)]
  return [FIXED[level].bay, ...(level === 4 ? some(every) : POOL[level])]
}
