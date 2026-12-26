// specs/stalls/w04-warehouse-floor.md §2: the round as the player has it: the lines, the number written for each part, and the
// part the wheels are set on. Each move gives back a new board, or the same one where the move can't be made.
import {
  areaOf,
  keyOf,
  legalLines,
  partsOf,
  places,
  withLine,
  withoutLine,
  type Bay,
  type Lines,
  type Part,
  type Side,
} from './bay.ts'
import type { Round } from './rounds.ts'

export interface Board {
  readonly bay: Bay
  readonly lines: Lines
  /** Level 1: the line at ten stays put, and no other is added. */
  readonly fixed: boolean
  readonly parts: readonly Part[]
  /** What is written for each part; 0 is a blank (CW-07). */
  readonly numbers: readonly number[]
  /** The first round ever comes with a part written already. That one is not the player's to set. */
  readonly given: readonly boolean[]
  /** CW-24: the one part the wheels set. */
  readonly chosen: number
}

export function newBoard(round: Round): Board {
  const { bay, lines, fixed } = round
  const parts = partsOf(bay, lines)
  const given = parts.map((_, i) => i < round.given)
  return Object.freeze({
    bay,
    lines,
    fixed,
    parts,
    numbers: parts.map((p, i) => (given[i] ? areaOf(p) : 0)),
    given,
    chosen: round.given,
  })
}

/**
 * WF-04: the same numbers over other lines, for the parts that are still there. CW-24: the wheels stay with their part, or go
 * to the first of the new ones where it is gone.
 */
function recut(board: Board, lines: Lines): Board {
  const parts = partsOf(board.bay, lines)
  const before = board.parts.map(keyOf)
  const was = parts.map((p) => before.indexOf(keyOf(p)))
  const same = was.indexOf(board.chosen)
  return Object.freeze({
    ...board,
    lines,
    parts,
    numbers: was.map((i) => board.numbers[i] ?? 0),
    given: parts.map(() => false),
    chosen: same >= 0 ? same : was.indexOf(-1),
  })
}

/** WF-02, WF-03. */
export function cut(board: Board, side: Side, at: number): Board {
  if (board.fixed || !places(board.bay, board.lines, side).includes(at)) return board
  return recut(board, withLine(board.lines, side, at))
}
export function move(board: Board, side: Side, from: number, to: number): Board {
  if (board.fixed || from === to || !board.lines[side].includes(from)) return board
  if (!places(board.bay, board.lines, side, from).includes(to)) return board
  return recut(board, withLine(board.lines, side, to, from))
}
export function wipe(board: Board, side: Side, at: number): Board {
  if (board.fixed || !board.lines[side].includes(at)) return board
  return recut(board, withoutLine(board.lines, side, at))
}

export function choose(board: Board, part: number): Board {
  if (part === board.chosen || board.given[part] !== false) return board
  return Object.freeze({ ...board, chosen: part })
}
/** WF-07: the number on the wheels, written for the chosen part. */
export function write(board: Board, n: number): Board {
  if (board.numbers[board.chosen] === n) return board
  return Object.freeze({
    ...board,
    numbers: board.numbers.map((was, i) => (i === board.chosen ? n : was)),
  })
}

/** WF-09. */
export const ready = (board: Board): boolean => board.numbers.every((n) => n > 0)

/** What is stored of a board (WF-50). */
export interface Written {
  readonly lines: Lines
  readonly numbers: readonly number[]
  readonly chosen: number
}
export const written = ({ lines, numbers, chosen }: Board): Written => ({ lines, numbers, chosen })

/** The board of a round left unfinished, or null where what is stored can't be one. */
export function boardFrom(round: Round, w: Written, most: number): Board | null {
  const start = newBoard(round)
  if (!legalLines(round.bay, w.lines)) return null
  if (round.fixed && JSON.stringify(w.lines) !== JSON.stringify(round.lines)) return null
  const parts = partsOf(round.bay, w.lines)
  const given = parts.map((_, i) => i < round.given)
  if (w.numbers.length !== parts.length || given[w.chosen] !== false) return null
  if (!w.numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= most)) return null
  if (given.some((g, i) => g && w.numbers[i] !== start.numbers[i])) return null
  return Object.freeze({
    ...start,
    lines: w.lines,
    parts,
    numbers: [...w.numbers],
    given,
    chosen: w.chosen,
  })
}
