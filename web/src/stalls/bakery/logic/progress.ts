// specs/stalls/w04-bakery.md §3 and §7: which round comes next (BK-23, BK-25, BK-27, BK-141), and
// what a result moves: the level, the star meter, the revisits and the hint's miss count (BK-80 to
// BK-87), and the round left unfinished (BK-90, BK-140). Calendar days are passed in as
// "YYYY-MM-DD" in the device's local time; nothing here reads a clock.
import { JUG, LEVELS, MEASURES, FIXED, drawRound, scalarPiles } from './rounds.ts'
import type { Level, MeasureId, Round } from './rounds.ts'
import { Equation, type Rules, type Written } from './equation.ts'
import type { RandomSource } from './random.ts'
import { bake, type Band } from './result.ts'
import { chalk, equality, type SlateLine } from './slate.ts'

export type Stars = 0 | 1 | 2 | 3

/**
 * BK-84, BK-85, BK-85a: the later-day check of the first three rounds. It belongs to the day, not
 * to one opening of the Bakery, so it is stored with the rounds counted so far.
 */
export interface DayCheck {
  readonly day: string
  /** 'earn' ★★★, or 'keep' it. Both ★★ and level 4 must hold as the day's first visit starts. */
  readonly decide: 'earn' | 'keep'
  readonly rounds: number
}

/**
 * What a round moves when it is submitted. BK-141: a round baked again after a proper loaf counts
 * toward nothing; after a miss it counts, but not toward the climb and the fall once that miss has
 * moved the player down. BK-25: the first round ever never counts.
 */
export type Counts = 'all' | 'no level' | 'nothing'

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
export interface BakeryState {
  readonly level: Level
  /** Proper loaves in a row at this level. */
  readonly climb: number
  /** Misses in a row at this level. */
  readonly fall: number
  /** BK-87: misses in a row, across levels. The hint waits for its drawing; its count doesn't. */
  readonly hintMisses: number
  /** BK-83: proper loaves in a row at level 3 or above. */
  readonly run: number
  readonly stars: Stars
  readonly reachedLevel4: boolean
  /** Only ever moves forward (BK-81). */
  readonly lastVisitDay: string | null
  /** BK-132: a round has been submitted, so the next visit is not the player's first. */
  readonly visited: boolean
  readonly slate: readonly SlateLine[]
  /** BK-27: the levels whose fixed first round has been submitted. Level 1's is the story round. */
  readonly met: readonly Level[]
  /** BK-130: the player has used a `+`, so no ghost shows one again. */
  readonly plusUsed: boolean
  /** BK-23: the last round played, never drawn twice running. */
  readonly lastJob: string | null
  readonly dayCheck: DayCheck | null
  readonly unfinished: Unfinished | null
}

export function freshState(): BakeryState {
  return Object.freeze({
    level: 1,
    climb: 0,
    fall: 0,
    hintMisses: 0,
    run: 0,
    stars: 0,
    reachedLevel4: false,
    lastVisitDay: null,
    visited: false,
    slate: Object.freeze([]),
    met: Object.freeze([]),
    plusUsed: false,
    lastJob: null,
    dayCheck: null,
    unfinished: null,
  })
}

export function isDay(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
}

/** The level one step up or down among those built (BK-28), or the same at either end. */
function step(level: Level, by: -1 | 1): Level {
  return LEVELS[LEVELS.indexOf(level) + by] ?? level
}

function atLevel(s: BakeryState, level: Level): BakeryState {
  return { ...s, level, climb: 0, fall: 0, reachedLevel4: s.reachedLevel4 || level >= 4 }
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
  if (!isDay(day)) throw new Error(`not a calendar day: ${day}`)
  const last = state.lastVisitDay
  const first = !state.visited
  if (last !== null && day <= last) return { state, laterDay: false, first }
  let s: BakeryState = { ...state, lastVisitDay: day }
  if (last === null) return { state: Object.freeze(s), laterDay: false, first }
  // BK-81: a later day starts one level down, the counts over, and an unfinished round put away.
  s = { ...atLevel(s, step(s.level, -1)), unfinished: null }
  const decide = s.stars === 3 ? 'keep' : s.stars === 2 && s.reachedLevel4 ? 'earn' : null
  s = { ...s, dayCheck: decide && Object.freeze({ day, decide, rounds: 0 }) }
  return { state: Object.freeze(s), laterDay: true, first }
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
  const starsEarned: Stars[] = []
  let s: BakeryState = { ...state, visited: true, lastJob: round.job, unfinished: null }
  if (batch.fixed && !s.met.includes(round.level))
    s = { ...s, met: Object.freeze([...s.met, round.level].sort((a, b) => a - b)) }

  const chalked = proper ? equality(round.amount, values) : null
  if (chalked) s = { ...s, slate: chalk(s.slate, chalked) }

  let fell = false
  if (counts !== 'nothing') {
    // BK-82, BK-83, BK-87.
    const run = proper && round.level >= 3 ? s.run + 1 : 0
    s = { ...s, run, hintMisses: proper ? 0 : s.hintMisses + 1 }
    if (proper && s.stars === 0) {
      s = { ...s, stars: 1 }
      starsEarned.push(1)
    }
    if (run >= 5 && s.stars === 1) {
      s = { ...s, stars: 2 }
      starsEarned.push(2)
    }
    // BK-80: three in a row either way.
    if (counts === 'all') {
      s = { ...s, climb: proper ? s.climb + 1 : 0, fall: proper ? 0 : s.fall + 1 }
      const to = s.climb >= 3 ? step(s.level, 1) : s.fall >= 3 ? step(s.level, -1) : s.level
      if (to !== s.level) {
        fell = to < s.level
        s = atLevel(s, to)
      }
    }
    // BK-84, BK-85: a later day's first three rounds. One that isn't proper settles it at once.
    const check = s.dayCheck
    if (check && !proper) {
      s = { ...s, dayCheck: null, stars: check.decide === 'keep' && s.stars === 3 ? 2 : s.stars }
    } else if (check && check.rounds >= 2) {
      if (check.decide === 'earn' && s.stars === 2) {
        s = { ...s, stars: 3 }
        starsEarned.push(3)
      }
      s = { ...s, dayCheck: null }
    } else if (check) {
      s = { ...s, dayCheck: Object.freeze({ ...check, rounds: check.rounds + 1 }) }
    }
  }

  return {
    state: Object.freeze(s),
    band,
    line,
    chalked,
    starsEarned,
    again: {
      round,
      fixed: false,
      counts: proper || counts === 'nothing' ? 'nothing' : fell ? 'no level' : counts,
    },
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
  const last = state.lastVisitDay
  return Object.freeze({
    ...atLevel(state, level),
    met: Object.freeze(LEVELS.filter((l) => l < level || (l > level && state.met.includes(l)))),
    lastVisitDay: last !== null && last > day ? last : day,
    unfinished: null,
  })
}
