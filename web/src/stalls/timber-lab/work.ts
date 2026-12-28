// What the player has made of a round, as it is kept (specs/stalls/w09-timber-lab.md TL-02, TL-03; specs/stalls/w04-octus-shops.md
// SH-50): which board stands in which place. What is kept may be anything at all, so everything is checked.
import { outcome, rightOrder } from './mold.ts'
import type { Round } from './rounds.ts'

export interface Work {
  /** The round it belongs to: any other's fits it just as well, and would be nonsense in it. */
  readonly round: string
  /** The four places from "least mold" on, with the board in each, as its place in `round.boards`. */
  readonly shelf: readonly (number | null)[]
}

export const fresh = (round: Round): Work => ({
  round: round.id,
  shelf: round.boards.map(() => null),
})
/** The place a board stands in, or null where it still lies under the shelf. */
export const placeOf = (work: Work, board: number): number | null => {
  const at = work.shelf.indexOf(board)
  return at < 0 ? null : at
}
/** The boards under the shelf, from the left. */
export const waiting = (work: Work): readonly number[] =>
  work.shelf.map((_, i) => i).filter((i) => !work.shelf.includes(i))

/** TL-02: on a place that is taken the two boards change places, so one that lay under the shelf sends the other there. */
export function put(work: Work, board: number, place: number): Work {
  if (work.shelf[place] === undefined || work.shelf[place] === board) return work
  if (work.shelf[board] === undefined) return work
  const from = placeOf(work, board)
  const there = work.shelf[place]
  return {
    ...work,
    shelf: work.shelf.map((b, i) => (i === place ? board : i === from ? there : b)),
  }
}
/** Back under the shelf. */
export const down = (work: Work, board: number): Work =>
  placeOf(work, board) === null
    ? work
    : { ...work, shelf: work.shelf.map((b) => (b === board ? null : b)) }

/** The boards from left to right, or null where a place is still empty. */
export function standing(work: Work): readonly number[] | null {
  const all = work.shelf.filter((b) => b !== null)
  return all.length === work.shelf.length ? all : null
}
/** TL-03. */
export const ready = (round: Round, work: Work): boolean =>
  work.round === round.id && standing(work) !== null
export function isRight(round: Round, work: Work): boolean {
  const shelf = standing(work)
  return shelf !== null && outcome(round, shelf).verdict === 'right'
}
/** HS-12: after a miss the round as it was left, to put right; from nothing where it was right. */
export const again = (round: Round, work: Work): Work | null => (isRight(round, work) ? null : work)

/** SH-01: a first move that is right: the board with the least that day, to the first place. */
export const firstMove = (round: Round): { readonly board: number; readonly place: number } => ({
  board: rightOrder(round)[0] ?? 0,
  place: 0,
})

export function restore(round: Round, x: unknown): Work {
  const start = fresh(round)
  if (typeof x !== 'object' || x === null) return start
  const kept = x as Readonly<Record<string, unknown>>
  if (kept['round'] !== round.id || !Array.isArray(kept['shelf'])) return start
  const shelf: readonly unknown[] = kept['shelf']
  const many = round.boards.length
  if (shelf.length !== many) return start
  const good = Array.from(shelf, (b) =>
    typeof b === 'number' && Number.isInteger(b) && b >= 0 && b < many ? b : null,
  )
  const boards = good.filter((b) => b !== null)
  const odd = good.some((b, i) => b === null && shelf[i] !== null)
  return odd || new Set(boards).size !== boards.length ? start : { round: round.id, shelf: good }
}
