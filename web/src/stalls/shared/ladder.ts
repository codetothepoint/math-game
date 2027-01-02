// How a stall's challenge climbs and falls, and what a repeated round counts for (specs/stalls/w04-bakery.md BK-80, BK-81,
// BK-141). Every stall that says it plays like the Bakery here uses this, with levels of its own. The stars and the later day
// are in ../shop/climb.ts.

/** Where a player stands: the level, and how many rounds in a row went well or missed at it. */
export interface Rung<L extends number> {
  readonly level: L
  readonly climb: number
  readonly fall: number
}

/** This many in a row, either way, moves the level (BK-80). */
export const IN_A_ROW = 3

/** One level up or down among those built, or the same at either end. */
export function stepLevel<L extends number>(levels: readonly L[], level: L, by: -1 | 1): L {
  return levels[levels.indexOf(level) + by] ?? level
}

/** BK-80: three right in a row move up one, three misses in a row down one, and both counts start over with the level. */
export function afterRound<L extends number>(
  levels: readonly L[],
  at: Rung<L>,
  right: boolean,
): Rung<L> {
  const climb = right ? at.climb + 1 : 0
  const fall = right ? 0 : at.fall + 1
  const level =
    climb >= IN_A_ROW
      ? stepLevel(levels, at.level, 1)
      : fall >= IN_A_ROW
        ? stepLevel(levels, at.level, -1)
        : at.level
  return level === at.level ? { level, climb, fall } : { level, climb: 0, fall: 0 }
}

/**
 * What a round moves when it is submitted. BK-141: a round played again after it went right counts toward nothing; after a
 * miss it counts, but not toward the climb and the fall once that miss has moved the player down. BK-25: the first round
 * ever never counts.
 */
export type Counts = 'all' | 'no level' | 'nothing'

export function countsAgain(counts: Counts, right: boolean, fell: boolean): Counts {
  return right || counts === 'nothing' ? 'nothing' : fell ? 'no level' : counts
}

/** BK-81: whether opening the stall on `day` starts a new visit. The stored day only ever moves forward. */
export function visitOn(last: string | null, day: string): 'first' | 'same' | 'later' {
  return last === null ? 'first' : day > last ? 'later' : 'same'
}

/** TS-29: the levels met, with this one. */
export const meeting = <L extends number>(met: readonly L[], level: L): readonly L[] =>
  met.includes(level) ? met : Object.freeze([...met, level].sort((a, b) => a - b))
