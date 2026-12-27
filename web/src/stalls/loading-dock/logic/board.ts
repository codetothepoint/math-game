// specs/stalls/w04-loading-dock.md §2: the round as the player has it: the lifts so far, what is on the wheels, and the coal.
// Each move gives back a new board, or the same one where the move can't be made.
import { COAL, WHEELS, type Load, type Round } from './rounds.ts'

/** One pull of the crane: so many for every truck. It went through, or there weren't enough and it all went back (LD-03). */
export interface Lift {
  readonly each: number
  readonly takes: number
  readonly through: boolean
  /** What is on the platform after it. */
  readonly left: number
}
export interface Board {
  readonly load: Load
  readonly lifts: readonly Lift[]
  /** What the wheels are set to, for the next lift. */
  readonly set: number
  /** Lumps still in the bin. */
  readonly coal: number
  /** On each truck, and still on the platform. */
  readonly each: number
  readonly left: number
}

export function newBoard({ level, load, set }: Round): Board {
  return Object.freeze({
    load,
    lifts: Object.freeze([]),
    set,
    coal: COAL[level],
    each: 0,
    left: load.crates,
  })
}

/** LD-02: the number on the wheels. With no coal there is no next lift to set. */
export const turnTo = (board: Board, n: number): Board =>
  board.set === n || !board.coal ? board : Object.freeze({ ...board, set: n })

/** LD-05. */
export const canLift = ({ set, coal }: Board): boolean => set > 0 && coal > 0

/** LD-02, LD-03, LD-04: one pull. It burns one lump, whether it goes through or not. */
export function pull(board: Board): Board {
  if (!canLift(board)) return board
  const { load, set, each, left } = board
  const takes = set * load.trucks
  const through = takes <= left
  const now = through ? { each: each + set, left: left - takes } : { each, left }
  return Object.freeze({
    ...board,
    ...now,
    lifts: Object.freeze([...board.lifts, { each: set, takes, through, left: now.left }]),
    set: 0,
    coal: board.coal - 1,
  })
}

/** Fewer are left than there are trucks, so there is no more to share (LD-10). */
export const shared = ({ left, load }: Pick<Board, 'left' | 'load'>): boolean => left < load.trucks

/** LD-08: no coal, and still enough for every truck to get more. The round is over, and nobody has to say so. */
export const spent = (board: Board): boolean => !board.coal && !shared(board)

/**
 * LD-07: whether Submit has anything to do: a number on the wheels to lift, or loaded trucks to send. `whole`: only once there
 * is no more to share, as in the teaching round (LD-16).
 */
export const canSubmit = (board: Board, whole = false): boolean =>
  !spent(board) && (whole ? shared(board) : canLift(board) || board.each > 0)

/** LD-03: what each hook gets when there isn't enough for all: they fill one after another, and the last ones run short. */
export function hooks({ trucks }: Load, each: number, left: number): number[] {
  return Array.from({ length: trucks }, (_, i) => Math.max(0, Math.min(each, left - i * each)))
}

/** What is stored of a board (LD-50). */
export interface Written {
  readonly lifts: readonly number[]
  readonly set: number
}
export const written = ({ lifts, set }: Board): Written => ({
  lifts: lifts.map((l) => l.each),
  set,
})

/** The board of a round left unfinished, or null where what is stored can't be one. */
export function boardFrom(round: Round, w: Written): Board | null {
  const most = 10 ** WHEELS[round.level] - 1
  const fits = (n: number): boolean => Number.isInteger(n) && n >= 0 && n <= most
  if (!fits(w.set)) return null
  let board = newBoard(round)
  for (const n of w.lifts) {
    const next = fits(n) ? pull(turnTo(board, n)) : board
    if (next.lifts.length === board.lifts.length) return null
    board = next
  }
  const back = w.set === board.set ? board : turnTo(board, w.set)
  return back.set === w.set ? back : null
}
