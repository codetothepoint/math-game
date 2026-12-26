// specs/stalls/w04-warehouse-floor.md §3 and WF-50: which round comes next, and what a result moves. The climb, the fall, the
// day and a repeated round are the Bakery's (BK-80, BK-81, BK-141), in ../../shared/ladder.ts. Stars and the hint wait (§10).
import { isDay } from '../../shared/day.ts'
import { afterRound, countsAgain, stepLevel, visitOn, type Counts } from '../../shared/ladder.ts'
import { pick, type RandomSource } from '../../shared/random.ts'
import { boardFrom, newBoard, written, type Board, type Written } from './board.ts'
import { judge, type Result } from './result.ts'
import { drawRound, FIXED, LEVELS, nameOf, WHEELS, type Level, type Round } from './rounds.ts'

/** WF-20: what the slabs carry. */
export const PICTURES = ['whale', 'crab', 'octopus', 'turtle', 'fish', 'boat'] as const
export type Picture = (typeof PICTURES)[number]

/** A round on the floor, and what it moves. */
export interface Job {
  readonly round: Round
  /** TS-29: a level's fixed first round; submitting it marks the level as met. */
  readonly first: boolean
  readonly counts: Counts
}
export interface Unfinished extends Job {
  readonly written: Written
}

export interface FloorState {
  readonly level: Level
  readonly climb: number
  readonly fall: number
  readonly lastVisitDay: string | null
  /** The levels whose fixed first round has been submitted. */
  readonly met: readonly Level[]
  readonly lastBay: string | null
  readonly lastPicture: Picture | null
  readonly unfinished: Unfinished | null
}

export function freshState(): FloorState {
  return Object.freeze({
    level: 1,
    climb: 0,
    fall: 0,
    lastVisitDay: null,
    met: Object.freeze([]),
    lastBay: null,
    lastPicture: null,
    unfinished: null,
  })
}

/** BK-81: a later day starts one level down, the counts over, and an unfinished round put away. */
export function startVisit(state: FloorState, day: string): { state: FloorState; later: boolean } {
  if (!isDay(day)) throw new Error(`not a calendar day: ${day}`)
  const when = visitOn(state.lastVisitDay, day)
  if (when === 'same') return { state, later: false }
  if (when === 'first')
    return { state: Object.freeze({ ...state, lastVisitDay: day }), later: false }
  return {
    state: Object.freeze({
      ...state,
      lastVisitDay: day,
      level: stepLevel(LEVELS, state.level, -1),
      climb: 0,
      fall: 0,
      unfinished: null,
    }),
    later: true,
  }
}

/** WF-16: the levels whose first round shows a small hand making the first move. */
export const handShows = (level: Level): boolean => level <= 2

/** TS-29, WF-15, WF-16: the level's fixed round the first time, then random ones without end. */
export function nextJob(state: FloorState, random: RandomSource): Job {
  const { level } = state
  // The small hand gives the first move away on levels 1 and 2, so those two are teaching rounds.
  if (!state.met.includes(level))
    return { round: FIXED[level], first: true, counts: handShows(level) ? 'nothing' : 'all' }
  return { round: drawRound(level, state.lastBay, random), first: false, counts: 'all' }
}

export interface JobEnd {
  /** Stored the moment Submit is pressed, so leaving while the crew lays keeps it. */
  readonly state: FloorState
  readonly result: Result
  readonly picture: Picture
  /** The same bay, for Lay it again. */
  readonly again: Job
}

export function finishJob(state: FloorState, job: Job, board: Board, random: RandomSource): JobEnd {
  const { round, counts } = job
  const result = judge(board)
  const right = result.outcome === 'right'
  const picture = pick(
    random,
    PICTURES.filter((p) => p !== state.lastPicture),
  )
  const rung = counts === 'all' ? afterRound(LEVELS, state, right) : state
  const { level, climb, fall } = rung
  const met =
    job.first && !state.met.includes(round.level)
      ? Object.freeze([...state.met, round.level].sort((a, b) => a - b))
      : state.met
  return {
    state: Object.freeze({
      ...state,
      level,
      climb,
      fall,
      met,
      lastBay: nameOf(round.bay),
      lastPicture: picture,
      unfinished: null,
    }),
    result,
    picture,
    // A teaching round still counts toward nothing when it is laid again (WF-16).
    again: { round, first: false, counts: countsAgain(counts, right, level < state.level) },
  }
}

/** GF-10: the state with the round on the floor kept in it. */
export function withUnfinished(state: FloorState, job: Job, board: Board): FloorState {
  return Object.freeze({ ...state, unfinished: Object.freeze({ ...job, written: written(board) }) })
}

/** The most the wheels of a level can show. */
export const mostOf = (level: Level): number => 10 ** WHEELS[level] - 1

export function boardOf(u: Unfinished): Board | null {
  return boardFrom(u.round, u.written, mostOf(u.round.level))
}

/** Whether the player has done anything yet: until then the opening line and the small hand show (WF-16, WF-30). */
export function started(job: Job, board: Board): boolean {
  return JSON.stringify(written(board)) !== JSON.stringify(written(newBoard(job.round)))
}

/** H-25: the builder starts at a level, with its fixed round next and the levels below it met. */
export function startAtLevel(state: FloorState, level: Level, day: string): FloorState {
  const last = state.lastVisitDay
  return Object.freeze({
    ...state,
    level,
    climb: 0,
    fall: 0,
    met: Object.freeze(LEVELS.filter((l) => l < level || (l > level && state.met.includes(l)))),
    lastVisitDay: last !== null && last > day ? last : day,
    unfinished: null,
  })
}
