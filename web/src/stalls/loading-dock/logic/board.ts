// specs/stalls/w04-loading-dock.md §2: the round as the player has it: what is still to share, what is done, and what is on the
// wheels. Every good lift breaks the problem into a done part and a smaller new one (LD-02). Each move gives back a new board, or
// the same one where the move can't be made.
import { pilesOf, WHEELS, type Load, type Round } from './rounds.ts'

export interface Board {
  readonly load: Load
  readonly wheels: number
  /** The crates on the platform. The first pile is the problem to solve now, and any others wait (LD-13). Never empty. */
  readonly piles: readonly number[]
  /** What each good lift gave every truck. */
  readonly lifts: readonly number[]
  /** What the wheels are set to, for the next lift. */
  readonly set: number
  /** How many pulls ran short, because the number was too many for the load (LD-03). */
  readonly over: number
  /** The number that ran short for this very problem. The lever waits until it is another one. */
  readonly stuck: number | null
  /** On each truck, and still on the platform. */
  readonly each: number
  readonly left: number
}

export function newBoard({ level, load, set }: Round): Board {
  return Object.freeze({
    load,
    wheels: WHEELS[level],
    piles: Object.freeze(pilesOf(level, load)),
    lifts: Object.freeze([]),
    set,
    over: 0,
    stuck: null,
    each: 0,
    left: load.crates,
  })
}

/** How many crates the problem to solve now is about. */
export const live = ({ piles }: Pick<Board, 'piles'>): number => piles[0] ?? 0

/** LD-07: fewer are left than there are trucks, so no more can go round, and loading is finished. */
export const finished = ({ left, load }: Pick<Board, 'left' | 'load'>): boolean =>
  left < load.trucks

/**
 * LD-05: which wheels are open, the largest place first: those where at least one of what they count goes round. 17 for 4 trucks
 * leaves only the ones, because giving ten each would take 40.
 */
export const openWheels = (board: Pick<Board, 'piles' | 'load' | 'wheels'>): boolean[] =>
  Array.from(
    { length: board.wheels },
    (_, i) => 10 ** (board.wheels - 1 - i) * board.load.trucks <= live(board),
  )

export const turnTo = (board: Board, n: number): Board =>
  board.set === n || finished(board) ? board : Object.freeze({ ...board, set: n })

/** LD-06. */
export const canPull = (board: Board): boolean =>
  board.set > 0 && board.set !== board.stuck && !finished(board)

/** Whether there is enough of the live pile for `each` on every truck. */
export const enough = (board: Board, each = board.set): boolean =>
  each * board.load.trucks <= live(board)

/**
 * LD-13: a number that fits the whole load, and is only too many for the pile that comes first. It can be the answer itself: 13
 * each for 52, where the 40 comes first. So it is nothing to count against the player, and Mary says which pile it is.
 */
export const fitsAll = (board: Board, each = board.set): boolean =>
  each * board.load.trucks <= board.left

/** What is left of the piles after `takes` crates, the first pile first. */
function taken(piles: readonly number[], takes: number): readonly number[] {
  let rest = takes
  const after = piles.map((n) => {
    const from = Math.min(n, rest)
    rest -= from
    return n - from
  })
  const still = after.filter(Boolean)
  return Object.freeze(still.length ? still : [0])
}
const gave = (board: Board, each: number): Board =>
  Object.freeze({
    ...board,
    piles: taken(board.piles, each * board.load.trucks),
    lifts: Object.freeze([...board.lifts, each]),
    set: 0,
    stuck: null,
    each: board.each + each,
    left: board.left - each * board.load.trucks,
  })

/** LD-02, LD-03: one pull of the lever. Where there isn't enough nothing changes, and the wheels stay as they are. */
export function pull(board: Board): Board {
  if (!canPull(board)) return board
  return enough(board)
    ? gave(board, board.set)
    : Object.freeze({ ...board, over: board.over + (fitsAll(board) ? 0 : 1), stuck: board.set })
}

/** LD-03: what each hook gets of `there` crates when there isn't enough for all: they fill one after another. */
export function hooks({ trucks }: Load, each: number, there: number): number[] {
  return Array.from({ length: trucks }, (_, i) => Math.max(0, Math.min(each, there - i * each)))
}

/* ───────── the docket's small problems (LD-11) ───────── */
/** A part that is done: 120 crates, 30 on each truck. */
export interface Part {
  readonly crates: number
  readonly each: number
}
export interface Page {
  readonly done: readonly Part[]
  /** The problem to solve now, or null once loading is finished. */
  readonly live: number | null
  readonly waiting: readonly number[]
  /** What couldn't go round, once loading is finished. */
  readonly left: number | null
}
/**
 * What the docket lists under the job, in `rows` lines at most. All of it together is always the job's crates. Where there would
 * be more lines, the oldest done ones are made into one.
 */
export function pageOf(board: Board, rows: number): Page {
  const over = finished(board)
  const waiting = over ? [] : board.piles.slice(1)
  const done = board.lifts.map((each) => ({ crates: each * board.load.trucks, each }))
  // The last line is the live problem's, and in the end the sum's.
  while (done.length > Math.max(1, rows - 1 - waiting.length)) {
    const [a, b] = done.splice(0, 2)
    if (a && b) done.unshift({ crates: a.crates + b.crates, each: a.each + b.each })
  }
  return { done, live: over ? null : live(board), waiting, left: over ? board.left : null }
}

/* ───────── what is stored of a board (LD-50) ───────── */
export interface Written {
  readonly lifts: readonly number[]
  readonly set: number
  readonly over: number
  readonly stuck: number | null
}
export const written = ({ lifts, set, over, stuck }: Board): Written => ({
  lifts,
  set,
  over,
  stuck,
})

/**
 * The board of a round left unfinished, or null where what is stored can't be one. A lift there wasn't enough for is left out,
 * and so is a digit on a wheel that is shut now: an older game kept both.
 */
export function boardFrom(round: Round, w: Written): Board | null {
  const most = 10 ** WHEELS[round.level] - 1
  const fits = (n: number): boolean => Number.isInteger(n) && n >= 0 && n <= most
  if (![w.set, w.stuck ?? 0, ...w.lifts].every(fits) || w.lifts.includes(0)) return null
  let board = newBoard(round)
  for (const n of w.lifts) if (n * round.load.trucks <= board.left) board = gave(board, n)
  if (finished(board)) return Object.freeze({ ...board, set: 0, over: w.over })
  const open = openWheels(board)
  const set = open.reduce((sum, is, i) => {
    const place = 10 ** (open.length - 1 - i)
    return is ? sum + (Math.floor(w.set / place) % 10) * place : sum
  }, 0)
  const stuck = w.stuck !== null && !enough(board, w.stuck) ? w.stuck : null
  return Object.freeze({ ...board, set, over: w.over, stuck })
}
