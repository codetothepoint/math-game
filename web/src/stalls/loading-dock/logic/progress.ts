// specs/stalls/w04-loading-dock.md §3 and LD-50: which round comes next, and what a result moves. The climb, the fall, the
// stars, the day and a repeated round are the Bakery's (BK-80 to BK-85a, BK-141), in ../../shop/climb.ts. The hint waits (§10).
import { meeting, type Counts } from '../../shared/ladder.ts'
import type { RandomSource } from '../../shared/random.ts'
import { FRESH, metBelow, onDay, settle, toLevel, type Climb } from '../../shop/climb.ts'
import { boardFrom, newBoard, written, type Board, type Written } from './board.ts'
import { judge, type Result } from './result.ts'
import { drawRound, FIXED, LEVELS, nameOf, type Level, type Round } from './rounds.ts'

/** A round on the dock, and what it moves. */
export interface Job {
  readonly round: Round
  /** TS-29: a level's fixed first round; finishing it marks the level as met. */
  readonly first: boolean
  readonly counts: Counts
}
export interface Unfinished extends Job {
  readonly written: Written
}
export interface DockState extends Climb<Level> {
  /** The levels whose fixed first round has been submitted (TS-29). */
  readonly met: readonly Level[]
  readonly lastLoad: string | null
  readonly unfinished: Unfinished | null
}

export function freshState(): DockState {
  return Object.freeze({
    ...FRESH,
    met: Object.freeze([]),
    lastLoad: null,
    unfinished: null,
  })
}

/** BK-81: a later day puts an unfinished round away. */
export function startVisit(state: DockState, day: string): { state: DockState; later: boolean } {
  const { state: s, laterDay: later } = onDay<Level, DockState>(LEVELS, state, day)
  return { state: Object.freeze(later ? { ...s, unfinished: null } : s), later }
}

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
    }
  const job = { round: FIXED[level], first: true }
  return { ...job, counts: teaches(job) ? 'nothing' : 'all' }
}

export interface JobEnd {
  /** Stored the moment the result shows, so leaving while the trucks toot keeps it. */
  readonly state: DockState
  readonly result: Result
  /** The same load, for Load it again. */
  readonly again: Job
}
/** LD-08: loading is finished. */
export function finishJob(state: DockState, job: Job, board: Board): JobEnd {
  const result = judge(board)
  const { round, counts } = job
  const moved = settle<Level, DockState>(LEVELS, state, round.level, result.right, counts)
  return {
    state: Object.freeze({
      ...moved.state,
      met: job.first ? meeting(state.met, round.level) : state.met,
      lastLoad: nameOf(round.load),
      unfinished: null,
    }),
    result,
    // A teaching round still counts toward nothing when it is loaded again (LD-16).
    again: { round, first: false, counts: moved.again },
  }
}

/** GF-10: the state with the round on the dock kept in it. */
export function withUnfinished(state: DockState, job: Job, board: Board): DockState {
  return Object.freeze({ ...state, unfinished: Object.freeze({ ...job, written: written(board) }) })
}
export const boardOf = (u: Unfinished): Board | null => boardFrom(u.round, u.written)

/** Whether the player has done anything yet: until then the opening line shows (LD-30). */
export const started = (job: Job, board: Board): boolean =>
  board.lifts.length > 0 || board.over > 0 || board.set !== newBoard(job.round).set

/** H-25: the builder starts at a level, with its fixed round next and the levels below it met. */
export function startAtLevel(state: DockState, level: Level, day: string): DockState {
  return Object.freeze({
    ...toLevel<Level, DockState>(state, level, day),
    met: metBelow(LEVELS, state.met, level),
    unfinished: null,
  })
}
