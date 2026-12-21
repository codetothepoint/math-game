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
  oldCardWhyLine,
  slateTeachingLine,
} from './copy.ts'
import { isWhole } from './fraction.ts'
import { drawRound, type FlourMeasureId, type Level, type PoolRound, type Round } from './pool.ts'
import type { RandomSource } from './random.ts'
import { bake, type BakeResult } from './result.ts'
import { chalk, chalkable, slateLine, type SlateLine } from './slate.ts'

export type Stars = 0 | 1 | 2 | 3

/** BK-62: each teaching line is said once ever. BK-64: a flag is set once its line was said in full. */
export interface Taught {
  readonly card: boolean
  readonly measures: Readonly<Record<FlourMeasureId, boolean>>
  readonly slate: boolean
  readonly egg: boolean
  readonly oldCard: boolean
}

/**
 * BK-84, BK-85, BK-85a: the later-day check of the first three rounds. It belongs to the day, not
 * to one opening of the game: it is stored, with the rounds counted so far, and stays pending
 * across visits that day until three rounds have finished (or one of them has failed it).
 */
export interface DayCheck {
  /** The calendar day it belongs to, "YYYY-MM-DD". */
  readonly day: string
  /**
   * 'earn' ★★★, or 'keep' ★★★.
   * QUESTION: ★★★ "needs ★★ and that the player has ever reached level 4"; built: both must hold
   * when the day's first visit starts, so ★★ earned in the first rounds of a later day does not
   * let the same rounds earn ★★★. The other reading checks them when the third round ends.
   */
  readonly decide: 'earn' | 'keep'
  /** The day's first rounds so far, each proper and unhinted (a failed one ends the check). */
  readonly rounds: number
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
  /**
   * The last visit's calendar day, "YYYY-MM-DD", or null before the first visit. It only ever
   * moves forward (BK-81).
   */
  readonly lastVisitDay: string | null
  /**
   * BK-62: a round has been started on an earlier visit, so this one is not the player's first.
   * Set when a visit's first round starts, not when the game opens: a visit with no round
   * (opened upright, left at once) does not use up the card's drawing.
   */
  readonly visited: boolean
  readonly slate: readonly SlateLine[]
  readonly taught: Taught
  /** BK-23: the last round drawn, so the next one (the next visit's first too) never repeats it. */
  readonly lastRound: PoolRound | null
  /** BK-85a: the later-day ★★★ check, pending until three rounds of that day have finished. */
  readonly dayCheck: DayCheck | null
}

/** One visit (BK-81): lives only while the game is open (BK-90). */
export interface Visit {
  readonly day: string
  /** On a later calendar day than the last visit. */
  readonly laterDay: boolean
  /**
   * BK-62: the player's first visit ever (the card's drawing shows on every round): no earlier
   * visit started a round.
   */
  readonly first: boolean
  readonly roundsStarted: number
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
    visited: false,
    slate: Object.freeze([]),
    taught: FRESH_TAUGHT,
    lastRound: null,
    dayCheck: null,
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

/**
 * BK-81: a day check belongs to the day it was made on; on a later day it is stale.
 * QUESTION: built: "from an earlier day" (the spec's words), so a check whose day is later than
 * today (the clock moved back) is kept, as BK-81 treats an earlier date as the same day.
 */
function staleCheck(check: DayCheck, day: string): boolean {
  return check.day < day
}

export interface VisitStart {
  readonly state: BakeryState
  readonly visit: Visit
  /** BK-81: the level dropped one on return. */
  readonly levelDropped: boolean
}

/**
 * BK-81: a visit starts each time the game is opened, or brought back to the front on a later
 * calendar day than the visit it was in (the scene's part). On a later calendar day than the last
 * visit the level starts one below where it was left (never below 1) and the climb and fall
 * counts start over, and that day's first three rounds decide ★★★ (BK-84, BK-85). The stored
 * last-visit day only moves forward: an earlier date (a clock change, travel) is the same day and
 * leaves it. BK-85a: any other visit keeps the day's check as stored, rounds counted so far and
 * all, so a visit with no rounds does not use it up.
 */
export function startVisit(state: BakeryState, day: string): VisitStart {
  checkDay(day)
  const last = state.lastVisitDay
  const laterDay = last !== null && day > last
  const lastVisitDay = last === null || day > last ? day : last
  let s: BakeryState = { ...state, lastVisitDay }
  // BK-81: a pending day check from an earlier day is dropped (a later day replaces it below).
  // An earlier date than the check's is the same day (the clock moved back), so it stays.
  if (s.dayCheck && staleCheck(s.dayCheck, day)) s = { ...s, dayCheck: null }
  let levelDropped = false
  if (laterDay) {
    if (s.level > 1) {
      s = setLevel(s, clampLevel(s.level - 1))
      levelDropped = true
    }
    s = { ...s, climb: 0, fall: 0 }
  }
  if (laterDay) {
    let decide: DayCheck['decide'] | null = null
    if (s.stars === 3) decide = 'keep'
    else if (s.stars === 2 && s.reachedLevel4) decide = 'earn'
    s = { ...s, dayCheck: decide ? Object.freeze({ day, decide, rounds: 0 }) : null }
  }
  const visit: Visit = Object.freeze({
    day,
    laterDay,
    first: !state.visited,
    roundsStarted: 0,
  })
  return { state: Object.freeze(s), visit, levelDropped }
}

/** BK-62: which teaching line; a flour measure's line is keyed by the measure. */
export type TeachKey = 'card' | 'egg' | 'oldCard' | 'slate' | FlourMeasureId

/** A teaching line and the flag it sets once said in full (BK-64). */
export interface TeachingLine {
  readonly text: string
  readonly key: TeachKey
}

export function isTaught(t: Taught, key: TeachKey): boolean {
  switch (key) {
    case 'card':
    case 'egg':
    case 'oldCard':
    case 'slate':
      return t[key]
    default:
      return t.measures[key]
  }
}

/** BK-64: store a teaching flag once its line has been said in full. */
export function markTaught(state: BakeryState, key: TeachKey): BakeryState {
  if (isTaught(state.taught, key)) return state
  const t = state.taught
  const taught: Taught =
    key === 'card' || key === 'egg' || key === 'oldCard' || key === 'slate'
      ? Object.freeze({ ...t, [key]: true })
      : Object.freeze({ ...t, measures: Object.freeze({ ...t.measures, [key]: true }) })
  return Object.freeze({ ...state, taught })
}

/** What Ada says as a round opens, and what the card shows. */
export interface RoundOpening {
  /** BK-62: teaching lines due this round, said before the job line; none is marked yet (BK-64). */
  readonly teaching: readonly TeachingLine[]
  /** BK-60. */
  readonly job: string
  /** BK-87: the hint offer, or null. */
  readonly hintOffer: string | null
  /**
   * BK-62: the card's drawing shows on every round of the player's first visit whose amount is
   * written as a fraction: a cup, or a bar for a dozen (a whole cup has no drawing). After that
   * only a tap on the card's fraction brings it back.
   */
  readonly cardDrawing: 'cup' | 'bar' | null
  /**
   * BK-62: on the round whose opening carries the old card's lesson, D §5's last sentence
   * ("{amount} is {amount reduced}."), said after the result, in the why step; otherwise null.
   * The old card's lesson (`oldCard`) is stored as taught once this line has been said in full,
   * not when its opening line is: a why step cut short gives the lesson again.
   */
  readonly whyLine: string | null
  /** Everything above but `whyLine`, in the order Ada says it. */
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
 * BK-62: the teaching lines due on a round, in the order said, none marked yet (BK-64).
 * QUESTION: when several teaching lines fall on one round (possible from the builder), built
 * order: the egg line, the old-card line, the card line, then each new measure in tray order.
 * QUESTION: "each measure, the first time it is in play" at level 5, built: every untaught
 * measure on the tray when the round opens (the other reading: when it is first picked).
 * A measure's lesson ("{d} of them fill the cup") waits while the amount is a whole cup or a
 * whole card (8/8): there d is the round's exact count, so the lesson would be the answer.
 * QUESTION: at level 5 a measure that is not the one making the amount is still taught, so on
 * 1/4 cup with the 1/2 and the 1/8, "Two of them fill the cup" (the half) is said where two
 * eighths make the amount; built as BK-62 words it (only whole amounts wait). Likewise the card's
 * line on 1/2 cup with the 1/4 says "split into 2 equal parts".
 */
export function teachingFor(round: Round, t: Taught): TeachingLine[] {
  const teaching: TeachingLine[] = []
  if (round.unit === 'dozen' && !t.egg) {
    teaching.push({ text: eggTeachingLine(round.amount), key: 'egg' })
  }
  if (round.level === 4 && !t.oldCard) {
    teaching.push({ text: oldCardTeachingLine(round), key: 'oldCard' })
  }
  if (round.amount.d > 1 && !t.card) {
    teaching.push({ text: cardTeachingLine(round.amount, round.unit), key: 'card' })
  }
  if (!isWhole(round.amount)) {
    for (const m of round.measures) {
      if (m !== 'egg' && !t.measures[m]) {
        teaching.push({ text: measureTeachingLine(m), key: m })
      }
    }
  }
  return teaching
}

/**
 * Draw the next round at the current level (BK-23: never the last round drawn, which is stored,
 * so a visit's first round never repeats the previous visit's last), and work out its opening
 * lines (BK-60, BK-62). Teaching flags are not set here: each is set by `markTaught` once its
 * line has been said in full (BK-64), so a line cut short is taught again.
 * QUESTION: BK-87 says the round "opens with" the offer; built: after the job line, so the job
 * is heard first. `opening.hintOffer` is separate if the scene wants it first.
 */
export function startRound(state: BakeryState, visit: Visit, random: RandomSource): RoundStart {
  const round = drawRound(state.level, state.lastRound, random)
  const teaching = teachingFor(round, state.taught)
  const cardDrawing: RoundOpening['cardDrawing'] =
    visit.first && round.amount.d > 1 ? (round.unit === 'dozen' ? 'bar' : 'cup') : null
  const job = jobLine(round, visit.roundsStarted === 0)
  const offered = hintDue(state)
  const hintOffer = offered ? HINT_OFFER : null
  const opening: RoundOpening = Object.freeze({
    teaching: Object.freeze(teaching.map((l) => Object.freeze(l))),
    job,
    hintOffer,
    cardDrawing,
    whyLine: teaching.some((l) => l.key === 'oldCard') ? oldCardWhyLine(round) : null,
    lines: Object.freeze([...teaching.map((l) => l.text), job, ...(hintOffer ? [hintOffer] : [])]),
  })
  const { batch: _batch, ...last } = round
  void _batch
  return {
    // BK-62: the visit counts once its first round has started.
    // QUESTION: the scene starts a visit's first round as soon as the window is sideways, so
    // opening in landscape and leaving at once does count as the first visit; only a visit that
    // never reached a round (held upright throughout) does not.
    state: Object.freeze({ ...state, lastRound: Object.freeze(last), visited: true }),
    visit: Object.freeze({ ...visit, roundsStarted: visit.roundsStarted + 1 }),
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
  /**
   * BK-62: the slate's teaching line, on a chalked proper result while the slate is untaught;
   * `markTaught(state, 'slate')` once it has been said in full (BK-64).
   */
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

  // BK-84, BK-85, BK-85a: the first three rounds of a later day, counted across that day's visits.
  // QUESTION: built: the drop happens as soon as one of the first three rounds is not proper and
  // unhinted (the other reading waits for the third round to end).
  let starDropped = false
  // BK-81: a check left from an earlier day than this visit's decides nothing.
  if (s.dayCheck && staleCheck(s.dayCheck, visit.day)) s = { ...s, dayCheck: null }
  const check = s.dayCheck
  if (check) {
    const good = proper && !hinted
    const rounds = check.rounds + 1
    if (!good) {
      if (check.decide === 'keep' && s.stars === 3) {
        s = { ...s, stars: 2 }
        starDropped = true
      }
      s = { ...s, dayCheck: null }
    } else if (rounds >= 3) {
      if (check.decide === 'earn' && s.stars === 2) {
        s = { ...s, stars: 3 }
        starsEarned.push(3)
      }
      s = { ...s, dayCheck: null }
    } else {
      s = { ...s, dayCheck: Object.freeze({ ...check, rounds }) }
    }
  }

  // BK-52, BK-70: a proper result chalks its equality, unless its sides are written the same;
  // BK-62 teaches the slate with the first line chalked.
  let chalked: SlateLine | null = null
  let slateTeaching: string | null = null
  if (proper && chalkable(round.amount, result.putIn)) {
    chalked = slateLine(round.amount, result.putIn, round.unit)
    s = { ...s, slate: chalk(s.slate, chalked) }
    if (!s.taught.slate) slateTeaching = slateTeachingLine(chalked)
  }

  return {
    state: Object.freeze(s),
    visit,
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
 * QUESTION: built: the last visit's day moves forward to `day`, so opening the game the same day
 * does not drop the chosen level (BK-81) and acceptance step 6 (start at level 5) holds; and a chosen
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
    lastVisitDay: s.lastVisitDay === null || day > s.lastVisitDay ? day : s.lastVisitDay,
  })
}

/** BK-92 builder: start over (the confirm tap is the scene's). */
export function startOver(): BakeryState {
  return freshState()
}
