// specs/stalls/w04-warehouse-floor.md §2: the round as the player has it: the lines, the number written for each part, and the
// place the wheels are set on. Each move gives back a new board, or the same one where the move can't be made.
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
import { hasTotal, type Round } from './rounds.ts'

/** WF-12: the place for the total, among the places a number is written in. The others are the parts, by their order. */
export const TOTAL = 'total'
export type Place = number | typeof TOTAL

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
  /** WF-12: what is written for the total; 0 is a blank. Null where the docket adds the parts up itself. */
  readonly total: number | null
  /** CW-24: the one place the wheels set. */
  readonly chosen: Place
}

/** WF-12: what Lay it again keeps after a missed total: the lines and the parts, which were right. */
export type Kept = Pick<Board, 'lines' | 'numbers'>

export function newBoard(round: Round, kept: Kept | null = null): Board {
  const { bay, fixed } = round
  const lines = kept?.lines ?? round.lines
  const parts = partsOf(bay, lines)
  const given = parts.map((_, i) => i < round.given)
  return Object.freeze({
    bay,
    lines,
    fixed,
    parts,
    numbers: kept?.numbers ?? parts.map((p, i) => (given[i] ? areaOf(p) : 0)),
    given,
    total: hasTotal(round.level) ? 0 : null,
    chosen: kept ? TOTAL : round.given,
  })
}

/**
 * WF-04: the same numbers over other lines, for the parts that are still there. CW-24: the wheels stay with their part, or go
 * to the first of the new ones where it is gone. WF-12: the total was that of other parts, so it is cleared, and wheels that
 * were on it go to the first new part as well.
 */
function recut(board: Board, lines: Lines): Board {
  const parts = partsOf(board.bay, lines)
  const before = board.parts.map(keyOf)
  const was = parts.map((p) => before.indexOf(keyOf(p)))
  const same = board.chosen === TOTAL ? -1 : was.indexOf(board.chosen)
  return Object.freeze({
    ...board,
    lines,
    parts,
    numbers: was.map((i) => board.numbers[i] ?? 0),
    given: parts.map(() => false),
    total: board.total === null ? null : 0,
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

export function choose(board: Board, place: Place): Board {
  if (place === board.chosen) return board
  if (place === TOTAL ? board.total === null : board.given[place] !== false) return board
  return Object.freeze({ ...board, chosen: place })
}
/** What is written in a place; 0 is a blank. */
export const writtenIn = (board: Board, place: Place = board.chosen): number =>
  (place === TOTAL ? board.total : board.numbers[place]) ?? 0

/** WF-07, WF-12: the number on the wheels, written in the chosen place. */
export function write(board: Board, n: number): Board {
  if (writtenIn(board) === n) return board
  if (board.chosen === TOTAL) return Object.freeze({ ...board, total: n })
  return Object.freeze({
    ...board,
    numbers: board.numbers.map((was, i) => (i === board.chosen ? n : was)),
  })
}

/** WF-09: the first place still to be written, the parts before the total; null where every one is. */
export function firstBlank({ numbers, total }: Board): Place | null {
  const part = numbers.findIndex((n) => n === 0)
  return part >= 0 ? part : total === 0 ? TOTAL : null
}
export const ready = (board: Board): boolean => firstBlank(board) === null

/** What is stored of a board (WF-50). */
export interface Written {
  readonly lines: Lines
  readonly numbers: readonly number[]
  readonly chosen: Place
  /** Only where there is one, so what was stored before there was a total reads the same. */
  readonly total?: number
}
export const written = ({ lines, numbers, chosen, total }: Board): Written => ({
  lines,
  numbers,
  chosen,
  ...(total === null ? {} : { total }),
})

/** The board of a round left unfinished, or null where what is stored can't be one. */
export function boardFrom(round: Round, w: Written, most: number): Board | null {
  const start = newBoard(round)
  if (!legalLines(round.bay, w.lines)) return null
  if (round.fixed && JSON.stringify(w.lines) !== JSON.stringify(round.lines)) return null
  const parts = partsOf(round.bay, w.lines)
  const given = parts.map((_, i) => i < round.given)
  const fits = (n: number): boolean => Number.isInteger(n) && n >= 0 && n <= most
  if (w.numbers.length !== parts.length || !w.numbers.every(fits)) return null
  if ((start.total === null) !== (w.total === undefined) || !fits(w.total ?? 0)) return null
  if (w.chosen === TOTAL ? start.total === null : given[w.chosen] !== false) return null
  if (given.some((g, i) => g && w.numbers[i] !== start.numbers[i])) return null
  return Object.freeze({
    ...start,
    lines: w.lines,
    parts,
    numbers: [...w.numbers],
    given,
    total: w.total ?? null,
    chosen: w.chosen,
  })
}
