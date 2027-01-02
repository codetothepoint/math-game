// specs/stalls/w04-warehouse-floor.md §3 and WF-50: which round comes next, and what a result moves. The climb, the fall, the
// stars, the day and a repeated round are the Bakery's (BK-80 to BK-85a, BK-141), in ../../shop/climb.ts. The hint waits (§10).
import { meeting, type Counts } from '../../shared/ladder.ts'
import { pick, type RandomSource } from '../../shared/random.ts'
import { FRESH, metBelow, onDay, settle, toLevel, type Climb } from '../../shop/climb.ts'
import { boardFrom, newBoard, written, type Board, type Kept, type Written } from './board.ts'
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
  /** WF-12: a round laid again after a missed total alone keeps its lines and its parts. */
  readonly kept?: Kept
}
/** The floor as a job opens. */
export const boardFor = ({ round, kept }: Job): Board => newBoard(round, kept)

export interface Unfinished extends Job {
  readonly written: Written
}

export interface FloorState extends Climb<Level> {
  /** The levels whose fixed first round has been submitted (TS-29). */
  readonly met: readonly Level[]
  readonly lastBay: string | null
  readonly lastPicture: Picture | null
  readonly unfinished: Unfinished | null
}

export function freshState(): FloorState {
  return Object.freeze({
    ...FRESH,
    met: Object.freeze([]),
    lastBay: null,
    lastPicture: null,
    unfinished: null,
  })
}

/** BK-81: a later day puts an unfinished round away. */
export function startVisit(state: FloorState, day: string): { state: FloorState; later: boolean } {
  const { state: s, laterDay: later } = onDay<Level, FloorState>(LEVELS, state, day)
  return { state: Object.freeze(later ? { ...s, unfinished: null } : s), later }
}

/** WF-16: the levels whose first round shows a small hand making the first move. */
export const handShows = (level: Level): boolean => level <= 2
/** WF-16: the one whose first round has it tap the total's place, once that is what is left. */
export const handOnTotal = ({ round, first }: Job): boolean => first && round.level === 4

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
  const moved = settle<Level, FloorState>(LEVELS, state, round.level, right, counts)
  return {
    state: Object.freeze({
      ...moved.state,
      met: job.first ? meeting(state.met, round.level) : state.met,
      lastBay: nameOf(round.bay),
      lastPicture: picture,
      unfinished: null,
    }),
    result,
    picture,
    // A teaching round still counts toward nothing when it is laid again (WF-16).
    again: {
      round,
      first: false,
      counts: moved.again,
      ...(result.outcome === 'total'
        ? { kept: { lines: board.lines, numbers: board.numbers } }
        : {}),
    },
  }
}

/** GF-10: the state with the round on the floor kept in it. */
export function withUnfinished(state: FloorState, job: Job, board: Board): FloorState {
  const { round, first, counts } = job
  return Object.freeze({
    ...state,
    unfinished: Object.freeze({ round, first, counts, written: written(board) }),
  })
}

/** The most the wheels of a level can show. */
export const mostOf = (level: Level): number => 10 ** WHEELS[level] - 1

export function boardOf(u: Unfinished): Board | null {
  return boardFrom(u.round, u.written, mostOf(u.round.level))
}

/** Whether the player has done anything yet: until then the opening line and the small hand show (WF-16, WF-30). */
export function started(job: Job, board: Board): boolean {
  return JSON.stringify(written(board)) !== JSON.stringify(written(boardFor(job)))
}

/** H-25: the builder starts at a level, with its fixed round next and the levels below it met. */
export function startAtLevel(state: FloorState, level: Level, day: string): FloorState {
  return Object.freeze({
    ...toLevel<Level, FloorState>(state, level, day),
    met: metBelow(LEVELS, state.met, level),
    unfinished: null,
  })
}
