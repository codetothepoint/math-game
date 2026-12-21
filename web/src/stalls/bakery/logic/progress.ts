// specs/stalls/w04-bakery.md §7 (BK-80 to BK-87): challenge level, the star meter, revisits and
// the hint; BK-60 and BK-62 (which lines open a round); BK-70 (chalking on a proper result);
// BK-90 and BK-92 (the stored state and the builder controls). Calendar days are passed in as
// "YYYY-MM-DD" strings in the device's local time; nothing here reads a clock.
import { newBoard, type Board } from './board.ts'
import {
  cardTeachingLine,
  eggTeachingLine,
  HINT_OFFER,
  jobLine,
  measureTeachingLine,
  oldCardTeachingLine,
  slateTeachingLine,
} from './copy.ts'
import { drawRound, type FlourMeasureId, type Level, type PoolRound, type Round } from './pool.ts'
import type { RandomSource } from './random.ts'
import { bake, type BakeResult } from './result.ts'
import { chalk, slateLine, type SlateLine } from './slate.ts'

export type Stars = 0 | 1 | 2 | 3

/** BK-62: each teaching line is said once ever. */
export interface Taught {
  readonly card: boolean
  readonly measures: Readonly<Record<FlourMeasureId, boolean>>
  readonly slate: boolean
  readonly egg: boolean
  readonly oldCard: boolean
}

/** BK-90: everything stored between visits. */
export interface BakeryState {
  readonly level: Level
  /** Proper results in a row at the current level (unhinted). */
  readonly climb: number
  /** Misses in a row at the current level (unhinted). */
  readonly fall: number
  /** BK-87: misses in a row for the hint offer, counted across levels. */
  readonly hintMisses: number
  /** BK-83: proper results in a row at level 3 or above. */
  readonly run: number
  readonly stars: Stars
  readonly reachedLevel4: boolean
  /** The last visit's calendar day, "YYYY-MM-DD", or null before the first visit. */
  readonly lastVisitDay: string | null
  readonly slate: readonly SlateLine[]
  readonly taught: Taught
}

/** One visit (BK-81): lives only while the game is open (BK-90). */
export interface Visit {
  readonly day: string
  /** On a later calendar day than the last visit. */
  readonly laterDay: boolean
  /**
   * What the first three rounds decide (BK-84, BK-85): 'earn' ★★★, 'keep' ★★★, or nothing.
   * QUESTION: ★★★ "needs ★★ and that the player has ever reached level 4"; built: both must hold
   * when the visit starts, so ★★ earned in the first rounds of a later-day visit does not let the
   * same rounds earn ★★★. The other reading checks them when the third round ends.
   */
  readonly firstThreeDecide: 'earn' | 'keep' | null
  /** The first three rounds so far: true for proper and unhinted. */
  readonly firstRounds: readonly boolean[]
  readonly roundsStarted: number
  readonly previous: PoolRound | null
}

export const FRESH_TAUGHT: Taught = Object.freeze({
  card: false,
  measures: Object.freeze({ half: false, third: false, quarter: false, eighth: false }),
  slate: false,
  egg: false,
  oldCard: false,
})

/** BK-80: a new player starts at level 1 with nothing earned. */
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
    slate: Object.freeze([]),
    taught: FRESH_TAUGHT,
  })
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

export function isDay(s: unknown): s is string {
  return typeof s === 'string' && DAY.test(s)
}

function checkDay(day: string): void {
  if (!isDay(day)) throw new Error(`not a calendar day: ${day}`)
}

function clampLevel(n: number): Level {
  return Math.min(5, Math.max(1, Math.trunc(n))) as Level
}

function setLevel(s: BakeryState, level: Level): BakeryState {
  if (level === s.level) return s
  return {
    ...s,
    level,
    climb: 0,
    fall: 0,
    reachedLevel4: s.reachedLevel4 || level >= 4,
  }
}

export interface VisitStart {
  readonly state: BakeryState
  readonly visit: Visit
  /** BK-81: the level dropped one on return. */
  readonly levelDropped: boolean
}

/**
 * BK-81: a visit starts each time the game is opened. On a later calendar day than the last
 * visit the level starts one below where it was left (never below 1), and the first three rounds
 * decide ★★★ (BK-84, BK-85).
 */
export function startVisit(state: BakeryState, day: string): VisitStart {
  checkDay(day)
  const laterDay = state.lastVisitDay !== null && day > state.lastVisitDay
  let s: BakeryState = { ...state, lastVisitDay: day }
  let levelDropped = false
  if (laterDay && s.level > 1) {
    s = setLevel(s, clampLevel(s.level - 1))
    levelDropped = true
  }
  let firstThreeDecide: Visit['firstThreeDecide'] = null
  if (laterDay && s.stars === 3) firstThreeDecide = 'keep'
  else if (laterDay && s.stars === 2 && s.reachedLevel4) firstThreeDecide = 'earn'
  const visit: Visit = Object.freeze({
    day,
    laterDay,
    firstThreeDecide,
    firstRounds: Object.freeze([]),
    roundsStarted: 0,
    previous: null,
  })
  return { state: Object.freeze(s), visit, levelDropped }
}

/** What Ada says as a round opens, and what the card shows. */
export interface RoundOpening {
  /** BK-62: teaching lines due this round, said before the job line. */
  readonly teaching: readonly string[]
  /** BK-60. */
  readonly job: string
  /** BK-87: the hint offer, or null. */
  readonly hintOffer: string | null
  /** BK-62: the card's drawing shows while the card's line is taught: a cup, or a bar for a dozen. */
  readonly cardDrawing: 'cup' | 'bar' | null
  /** Everything above in the order Ada says it. */
  readonly lines: readonly string[]
}

export interface RoundStart {
  readonly state: BakeryState
  readonly visit: Visit
  readonly round: Round
  readonly board: Board
  readonly opening: RoundOpening
}

/** BK-87: the offer opens a round after two misses in a row, and stays until taken or cleared. */
export function hintDue(state: BakeryState): boolean {
  return state.hintMisses >= 2
}

/**
 * Draw the next round at the current level (BK-23), and work out its opening lines, marking the
 * teaching lines said (BK-62).
 * QUESTION: when several teaching lines fall on one round (possible from the builder), built
 * order: the egg line, the old-card line, the card line, then each new measure in tray order.
 * QUESTION: "each measure, the first time it is in play" at level 5, built: every untaught
 * measure on the tray when the round opens (the other reading: when it is first picked).
 * QUESTION: BK-87 says the round "opens with" the offer; built: after the job line, so the job
 * is heard first. `opening.hintOffer` is separate if the scene wants it first.
 */
export function startRound(state: BakeryState, visit: Visit, random: RandomSource): RoundStart {
  const round = drawRound(state.level, visit.previous, random)
  const t = state.taught
  const teaching: string[] = []
  let card = t.card
  let egg = t.egg
  let oldCard = t.oldCard
  const measures = { ...t.measures }
  let cardDrawing: RoundOpening['cardDrawing'] = null
  if (round.unit === 'dozen' && !egg) {
    teaching.push(eggTeachingLine(round.amount))
    egg = true
  }
  if (round.level === 4 && !oldCard) {
    teaching.push(oldCardTeachingLine(round))
    oldCard = true
  }
  if (round.amount.d > 1 && !card) {
    teaching.push(cardTeachingLine(round.amount, round.unit))
    card = true
    cardDrawing = round.unit === 'dozen' ? 'bar' : 'cup'
  }
  for (const m of round.measures) {
    if (m !== 'egg' && !measures[m]) {
      teaching.push(measureTeachingLine(m))
      measures[m] = true
    }
  }
  const job = jobLine(round, visit.roundsStarted === 0)
  const offered = hintDue(state)
  const hintOffer = offered ? HINT_OFFER : null
  const opening: RoundOpening = Object.freeze({
    teaching: Object.freeze(teaching),
    job,
    hintOffer,
    cardDrawing,
    lines: Object.freeze([...teaching, job, ...(hintOffer ? [hintOffer] : [])]),
  })
  const taught: Taught = Object.freeze({
    ...t,
    card,
    egg,
    oldCard,
    measures: Object.freeze(measures),
  })
  return {
    state: Object.freeze({ ...state, taught }),
    visit: Object.freeze({ ...visit, roundsStarted: visit.roundsStarted + 1, previous: round }),
    round,
    board: newBoard(round, offered),
    opening,
  }
}

export interface RoundEnd {
  readonly state: BakeryState
  readonly visit: Visit
  readonly result: BakeResult
  /** True when the round was played with the hint taken (BK-87). */
  readonly hinted: boolean
  /** BK-86: stars that arrived this round, in order (each one chimes). */
  readonly starsEarned: readonly Stars[]
  /** BK-85: the meter dropped from ★★★ to ★★. */
  readonly starDropped: boolean
  /** BK-80: -1, 0 or +1. */
  readonly levelChange: -1 | 0 | 1
  /** BK-52: the line chalked on a proper result, or null. */
  readonly chalked: SlateLine | null
  /** BK-62: the slate's teaching line, on the first proper result ever. */
  readonly slateTeaching: string | null
}

/**
 * The round's result and everything it moves (BK-40 to BK-44, BK-52, BK-80 to BK-87). The board
 * must be committed (BK-35).
 * QUESTION: BK-87 says a hinted round does not count toward the climb or the fall, and says only
 * of the ★★ run that it does not break it. Built: a hinted round leaves the climb and fall counts
 * as they were too (it neither counts nor breaks them); the other reading resets them.
 */
export function finishRound(
  state: BakeryState,
  visit: Visit,
  board: Board,
  random?: RandomSource,
): RoundEnd {
  if (!board.locked || board.picked === null) throw new Error('the board is not in the bowl yet')
  const round = board.round
  const result = bake(round, board.picked, board.count, random)
  const hinted = board.hint === 'taken'
  const proper = result.proper
  let s: BakeryState = { ...state }
  const starsEarned: Stars[] = []
  let levelChange: -1 | 0 | 1 = 0

  // BK-82: ★ on the first proper result, hinted or not.
  if (proper && s.stars === 0) {
    s = { ...s, stars: 1 }
    starsEarned.push(1)
  }

  if (hinted) {
    // BK-87: finishing a hinted round clears the offer's miss count; nothing else moves.
    s = { ...s, hintMisses: 0 }
  } else {
    // BK-83: the ★★ run.
    const run = proper && round.level >= 3 ? s.run + 1 : 0
    s = { ...s, run, hintMisses: proper ? 0 : s.hintMisses + 1 }
    if (run >= 5 && s.stars === 1) {
      s = { ...s, stars: 2 }
      starsEarned.push(2)
    }
    // BK-80: the climb and the fall.
    const climb = proper ? s.climb + 1 : 0
    const fall = proper ? 0 : s.fall + 1
    s = { ...s, climb, fall }
    if (climb >= 3 && s.level < 5) {
      s = setLevel(s, clampLevel(s.level + 1))
      levelChange = 1
    } else if (fall >= 3 && s.level > 1) {
      s = setLevel(s, clampLevel(s.level - 1))
      levelChange = -1
    }
  }

  // BK-84, BK-85: the first three rounds of a later-day visit.
  // QUESTION: built: the drop happens as soon as one of the first three rounds is not proper and
  // unhinted (the other reading waits for the third round to end).
  let v: Visit = visit
  let starDropped = false
  if (visit.firstRounds.length < 3 && visit.firstRounds.every(Boolean)) {
    const firstRounds = Object.freeze([...visit.firstRounds, proper && !hinted])
    v = { ...v, firstRounds }
    const good = firstRounds.every(Boolean)
    if (visit.firstThreeDecide === 'keep' && !good && s.stars === 3) {
      s = { ...s, stars: 2 }
      starDropped = true
    }
    if (visit.firstThreeDecide === 'earn' && good && firstRounds.length === 3 && s.stars === 2) {
      s = { ...s, stars: 3 }
      starsEarned.push(3)
    }
  }

  // BK-52, BK-70: a proper result chalks its equality; BK-62 teaches the slate once.
  let chalked: SlateLine | null = null
  let slateTeaching: string | null = null
  if (proper) {
    chalked = slateLine(round.amount, result.putIn, round.unit)
    s = { ...s, slate: chalk(s.slate, chalked) }
    if (!s.taught.slate) {
      slateTeaching = slateTeachingLine(chalked)
      s = { ...s, taught: Object.freeze({ ...s.taught, slate: true }) }
    }
  }

  return {
    state: Object.freeze(s),
    visit: Object.freeze(v),
    result,
    hinted,
    starsEarned: Object.freeze(starsEarned),
    starDropped,
    levelChange,
    chalked,
    slateTeaching,
  }
}

/**
 * BK-92 builder: start at a chosen level. The climb and fall start over.
 * QUESTION: built: the last visit's day becomes `day`, so opening the game the same day does not
 * drop the chosen level (BK-81) and acceptance step 6 (start at level 5) holds; and a chosen
 * level of 4 or 5 counts as having reached level 4 (BK-84). Neither is in the spec.
 */
export function startAtLevel(state: BakeryState, level: number, day: string): BakeryState {
  checkDay(day)
  if (!Number.isInteger(level) || level < 1 || level > 5)
    throw new Error(`no level ${String(level)}`)
  const s = setLevel(state, level as Level)
  return Object.freeze({
    ...s,
    climb: 0,
    fall: 0,
    reachedLevel4: s.reachedLevel4 || level >= 4,
    lastVisitDay: day,
  })
}

/** BK-92 builder: start over (the confirm tap is the scene's). */
export function startOver(): BakeryState {
  return freshState()
}
