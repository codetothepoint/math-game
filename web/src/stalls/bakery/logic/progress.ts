// specs/stalls/w04-bakery.md §3 and §7: which round comes next (BK-23, BK-25, BK-27, BK-141), and
// what a result moves: the level, the star meter, the revisits and the hint's miss count (BK-80 to
// BK-87), and the round left unfinished (BK-90, BK-140). Calendar days are passed in as
// "YYYY-MM-DD" in the device's local time; nothing here reads a clock.
import { JUG, LEVELS, MEASURES, FIXED, drawRound, scalarPiles } from './rounds.ts'
import type { Level, MeasureId, Round } from './rounds.ts'
import { Equation, type Rules, type Written } from './equation.ts'
import type { RandomSource } from '../../shared/random.ts'
import { bake, type Band } from './result.ts'
import { chalk, equality, type SlateLine } from './slate.ts'
import {
  FRESH,
  metBelow,
  onDay,
  settle,
  toLevel,
  type Climb,
  type Counts,
  type Stars,
} from '../../shop/climb.ts'

export { isDay, type Counts, type DayCheck, type Stars } from '../../shop/climb.ts'

/** The round on the board. */
export interface Batch {
  readonly round: Round
  /** BK-27: a level's fixed first round; submitting it marks the level as met. */
  readonly fixed: boolean
  readonly counts: Counts
}

/** A batch with what was written on its board (GF-10). */
export interface Unfinished extends Batch {
  readonly written: Written
}

/** BK-90: everything the Bakery keeps between visits. */
export interface BakeryState extends Climb<Level> {
  /** BK-87: misses in a row, across levels. The hint waits for its drawing; its count doesn't. */
  readonly hintMisses: number
  /** BK-132: a round has been submitted, so the next visit is not the player's first. */
  readonly visited: boolean
  readonly slate: readonly SlateLine[]
  /** BK-27: the levels whose fixed first round has been submitted. Level 1's is the story round. */
  readonly met: readonly Level[]
  /** BK-130: the player has used a `+`, so no ghost shows one again. */
  readonly plusUsed: boolean
  /** BK-23: the last round played, never drawn twice running. */
  readonly lastJob: string | null
  readonly unfinished: Unfinished | null
}

export function freshState(): BakeryState {
  return Object.freeze({
    ...FRESH,
    level: 1,
    hintMisses: 0,
    visited: false,
    slate: Object.freeze([]),
    met: Object.freeze([]),
    plusUsed: false,
    lastJob: null,
    unfinished: null,
  })
}

export function equationRules(round: Round): Rules<MeasureId> {
  return {
    given: round.given,
    limit: round.limit,
    worth: MEASURES,
    piles: scalarPiles(round),
    most: JUG,
  }
}

/** One time the Bakery is opened, or brought back to the front on a later day (BK-81). */
export interface Visit {
  readonly state: BakeryState
  /** On a later calendar day than the last visit: a board left half built has been put away. */
  readonly laterDay: boolean
  /** BK-132: no round was ever submitted before this visit, so the recipe card shows its drawing. */
  readonly first: boolean
}

export function startVisit(state: BakeryState, day: string): Visit {
  const first = !state.visited
  // BK-81: a later day puts an unfinished round away.
  const { state: s, laterDay } = onDay(LEVELS, state, day)
  return { state: Object.freeze(laterDay ? { ...s, unfinished: null } : s), laterDay, first }
}

/** BK-23, BK-25, BK-27: the level's fixed round the first time, then random ones without end. */
export function nextBatch(state: BakeryState, random: RandomSource): Batch {
  const { level } = state
  if (!state.met.includes(level))
    return { round: FIXED[level], fixed: true, counts: level === 1 ? 'nothing' : 'all' }
  return { round: drawRound(level, state.lastJob, random), fixed: false, counts: 'all' }
}

export interface BatchEnd {
  /** Stored the moment Submit is pressed, so leaving mid-bake keeps it (BK-140). */
  readonly state: BakeryState
  readonly band: Band
  /** BK-43, BK-44. */
  readonly line: string
  /** BK-52: what a proper loaf puts on the slate. */
  readonly chalked: SlateLine | null
  /** BK-86: stars that arrived with this round. */
  readonly starsEarned: readonly Stars[]
  /** BK-141: the same round, for Bake again. */
  readonly again: Batch
}

export function finishBatch(
  state: BakeryState,
  batch: Batch,
  values: readonly MeasureId[],
): BatchEnd {
  const { round, counts } = batch
  const { band, line } = bake(round, values)
  const proper = band === 'proper'
  let s: BakeryState = { ...state, visited: true, lastJob: round.job, unfinished: null }
  if (batch.fixed && !s.met.includes(round.level))
    s = { ...s, met: Object.freeze([...s.met, round.level].sort((a, b) => a - b)) }

  const chalked = proper ? equality(round.amount, values) : null
  if (chalked) s = { ...s, slate: chalk(s.slate, chalked) }

  // BK-87.
  if (counts !== 'nothing') s = { ...s, hintMisses: proper ? 0 : s.hintMisses + 1 }
  const settled = settle(LEVELS, s, round.level, proper, counts)

  return {
    state: Object.freeze(settled.state),
    band,
    line,
    chalked,
    starsEarned: settled.starsEarned,
    again: { round, fixed: false, counts: settled.again },
  }
}

/** GF-10: the state with the round on the board kept in it, to store as the player goes along. */
export function withUnfinished(
  state: BakeryState,
  batch: Batch,
  written: Written,
  plusUsed: boolean,
): BakeryState {
  return Object.freeze({ ...state, plusUsed, unfinished: Object.freeze({ ...batch, written }) })
}

/** The board of a round left unfinished, or null where it can't be read back. */
export function boardOf(u: Unfinished): Equation<MeasureId> | null {
  return Equation.from(equationRules(u.round), u.written)
}

/**
 * BK-92, BK-140: the builder starts at a level. The round in play is put away, the day counts as
 * visited, and the levels below count as met, so the next round is this level's fixed one.
 */
export function startAtLevel(state: BakeryState, level: Level, day: string): BakeryState {
  return Object.freeze({
    ...toLevel(state, level, day),
    met: metBelow(LEVELS, state.met, level),
    unfinished: null,
  })
}
