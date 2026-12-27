// specs/stalls/w04-warehouse-floor.md §3: the levels, their fixed first rounds (TS-29) and the draw (WF-15).
import { pick, type RandomSource } from '../../shared/random.ts'
import { isQuay, NO_LINES, type Bay, type Lines } from './bay.ts'

export type Level = 1 | 2 | 3 | 4 | 5
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]

export interface Round {
  readonly level: Level
  readonly bay: Bay
  /** The lines it opens with, and whether they stay put (level 1). */
  readonly lines: Lines
  readonly fixed: boolean
  /** How many parts are written already: one in the first round ever, else none. */
  readonly given: 0 | 1
}

type Range = readonly [from: number, to: number]
/** Level 5's own are the long quays; the other half of its bays are level 4's (WF-18). */
export const RANGE: Readonly<Record<Level, { readonly across: Range; readonly down: Range }>> = {
  1: { across: [11, 19], down: [3, 9] },
  2: { across: [21, 99], down: [3, 9] },
  3: { across: [12, 29], down: [11, 19] },
  4: { across: [21, 99], down: [21, 99] },
  5: { across: [101, 9999], down: [3, 9] },
}
/** CW-05: fixed by the level, never by the round. */
export const WHEELS: Readonly<Record<Level, number>> = { 1: 2, 2: 3, 3: 3, 4: 4, 5: 5 }
/** WF-12: from level 4 the player adds the parts up. */
export const hasTotal = (level: Level): boolean => level >= 4

/** WF-32: the lessons' sheets of stamps, never a round, either way round. */
export const LESSON_BAYS: readonly Bay[] = [
  { across: 12, down: 6 },
  { across: 15, down: 6 },
  { across: 15, down: 12 },
]

export const nameOf = ({ across, down }: Bay): string => `${String(across)}x${String(down)}`
const sameEitherWay = (a: Bay, b: string): boolean =>
  nameOf(a) === b || nameOf({ across: a.down, down: a.across }) === b

export function roundFor(level: Level, bay: Bay, first = false): Round {
  return Object.freeze({
    level,
    bay: Object.freeze(bay),
    lines: level === 1 ? Object.freeze({ across: [10], down: [] }) : NO_LINES,
    fixed: level === 1,
    given: first && level === 1 ? 1 : 0,
  })
}

export const FIXED: Readonly<Record<Level, Round>> = {
  1: roundFor(1, { across: 13, down: 4 }, true),
  2: roundFor(2, { across: 24, down: 6 }),
  3: roundFor(3, { across: 23, down: 14 }),
  4: roundFor(4, { across: 36, down: 25 }),
  5: roundFor(5, { across: 213, down: 4 }),
}

const run = ([from, to]: Range): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/**
 * Every bay a level can draw. WF-15: no side ends in 0 below level 4, and never both, where nothing would be worth cutting. No
 * lesson's size is one (WF-32). There are too many quays to list: `quayFits` says which they are.
 */
export const POOL: Readonly<Record<Exclude<Level, 5>, readonly Bay[]>> = {
  1: poolOf(1),
  2: poolOf(2),
  3: poolOf(3),
  4: poolOf(4),
}
function poolOf(level: Level): Bay[] {
  const { across, down } = RANGE[level]
  return run(across)
    .flatMap((a) => run(down).map((d) => ({ across: a, down: d })))
    .filter((b) => {
      const round = [b.across, b.down].filter((n) => n % 10 === 0).length
      return round === 0 || (level >= 4 && round === 1)
    })
    .filter((b) => !LESSON_BAYS.some((l) => sameEitherWay(b, nameOf(l))))
}

/** WF-15: at least two of a quay's digits are not 0, so that there is something to cut. */
const worthCutting = (length: number): boolean => (String(length).match(/[1-9]/g) ?? []).length > 1
export function quayFits({ across, down }: Bay): boolean {
  const { across: a, down: d } = RANGE[5]
  const within = (n: number, [from, to]: Range): boolean =>
    Number.isInteger(n) && n >= from && n <= to
  return within(across, a) && within(down, d) && worthCutting(across)
}
/** Whether a level can draw a bay, or opens with it. */
export function canDraw(level: Level, bay: Bay): boolean {
  if (level === 5 && isQuay(bay)) return quayFits(bay)
  const name = nameOf(bay)
  return (
    nameOf(FIXED[level].bay) === name ||
    POOL[level === 5 ? 4 : level].some((b) => nameOf(b) === name)
  )
}

/** Lengths from a hundred and from a thousand on: as many rounds have the one as the other. */
function drawQuay(last: string | null, random: RandomSource): Bay {
  const [from, to] = random() < 0.5 ? [101, 999] : [1000, 9999]
  const across = pick(random, run([from, to]).filter(worthCutting))
  return pick(
    random,
    run(RANGE[5].down)
      .map((down) => ({ across, down }))
      .filter((b) => last === null || !sameEitherWay(b, last)),
  )
}
/** WF-15: any of the level's bays but the last one played, either way round. */
export function drawRound(level: Level, last: string | null, random: RandomSource): Round {
  if (level === 5 && random() < 0.5) return roundFor(level, drawQuay(last, random))
  return roundFor(
    level,
    pick(
      random,
      POOL[level === 5 ? 4 : level].filter((b) => last === null || !sameEitherWay(b, last)),
    ),
  )
}
