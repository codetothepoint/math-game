// specs/stalls/w04-loading-dock.md §3 and LD-50: which round comes next, and what a result moves. The climb, the fall, the day
// and a repeated round are the Bakery's (BK-80, BK-81, BK-141), in ../../shared/ladder.ts. Stars and the hint wait (§10).
import {
  afterRound,
  countsAgain,
  meeting,
  openOn,
  startAt,
  type Climbing,
  type Counts,
} from '../../shared/ladder.ts'
import type { RandomSource } from '../../shared/random.ts'
import { boardFrom, newBoard, written, type Board, type Written } from './board.ts'
import { judge, type Result } from './result.ts'
import { drawRound, FIXED, LEVELS, nameOf, type Level, type Round } from './rounds.ts'

/** A round on the dock, and what it moves. */
export interface Job {
  readonly round: Round
  /** TS-29: a level's fixed first round; submitting it marks the level as met. */
  readonly first: boolean
  readonly counts: Counts
  /** LD-22: the trucks were sent too soon and the round went on. It has been counted as a miss, and never is again. */
  readonly missed: boolean
}
export interface Unfinished extends Job {
  readonly written: Written
}
export interface DockState extends Climbing<Level> {
  readonly lastLoad: string | null
  readonly unfinished: Unfinished | null
}

export function freshState(): DockState {
  return Object.freeze({
    level: 1,
    climb: 0,
    fall: 0,
    lastVisitDay: null,
    met: Object.freeze([]),
    lastLoad: null,
    unfinished: null,
  })
}

/** BK-81. */
export const startVisit = (state: DockState, day: string): { state: DockState; later: boolean } =>
  openOn(LEVELS, state, day)

/** LD-16: the first round ever has a small hand that gives its first moves away, so it counts toward nothing. */
export const teaches = ({ round, first }: Pick<Job, 'round' | 'first'>): boolean =>
  first && round.level === 1

/** TS-29, LD-14: the level's fixed round the first time, then random ones without end. */
export function nextJob(state: DockState, random: RandomSource): Job {
  const { level } = state
  if (state.met.includes(level))
    return {
      round: drawRound(level, state.lastLoad, random),
      first: false,
      counts: 'all',
      missed: false,
    }
  const job = { round: FIXED[level], first: true, missed: false }
  return { ...job, counts: teaches(job) ? 'nothing' : 'all' }
}

export interface JobEnd {
  /** Stored the moment the result shows, so leaving while the trucks toot keeps it. */
  readonly state: DockState
  readonly result: Result
  /** The same load, for Load it again. */
  readonly again: Job
}
export function finishJob(state: DockState, job: Job, board: Board): JobEnd {
  const result = judge(board)
  return { ...count(state, job, result.outcome === 'right'), result }
}
/**
 * LD-22: the trucks sent too soon, with coal for more. It is the miss it would be at the end, once for the round, and what is
 * left of the round counts as Load it again would (BK-141).
 */
export function sentEarly(state: DockState, job: Job): { state: DockState; job: Job } {
  if (job.missed) return { state, job }
  const { state: now, again } = count(state, job, false)
  return { state: now, job: { ...again, missed: true } }
}
function count(state: DockState, job: Job, right: boolean): Omit<JobEnd, 'result'> {
  const { round, counts } = job
  const moves = counts === 'all' && (right || !job.missed)
  const { level, climb, fall } = moves ? afterRound(LEVELS, state, right) : state
  return {
    state: Object.freeze({
      ...state,
      level,
      climb,
      fall,
      met: job.first ? meeting(state.met, round.level) : state.met,
      lastLoad: nameOf(round.load),
      unfinished: null,
    }),
    // A teaching round still counts toward nothing when it is loaded again (LD-16).
    again: {
      round,
      first: false,
      counts: countsAgain(counts, right, level < state.level),
      missed: false,
    },
  }
}

/** GF-10: the state with the round on the dock kept in it. */
export function withUnfinished(state: DockState, job: Job, board: Board): DockState {
  return Object.freeze({ ...state, unfinished: Object.freeze({ ...job, written: written(board) }) })
}
export const boardOf = (u: Unfinished): Board | null => boardFrom(u.round, u.written)

/** Whether the player has done anything yet: until then the opening line shows (LD-30). */
export const started = (job: Job, board: Board): boolean =>
  board.lifts.length > 0 || board.set !== newBoard(job.round).set

/** H-25. */
export const startAtLevel = (state: DockState, level: Level, day: string): DockState =>
  startAt(LEVELS, state, level, day)
