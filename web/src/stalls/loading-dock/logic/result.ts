// specs/stalls/w04-loading-dock.md LD-07, LD-08: how a load came out. It always comes out right, because loading ends only when
// no more can go round. What differs is how many pulls it took, and whether the plates were written at once.
import type { Board } from './board.ts'
import { THE_END } from './copy.ts'
import { share, type Load } from './rounds.ts'

/** The fewest pulls the places of the answer ask for: one for each digit that isn't 0. */
export const fewest = (load: Load): number => String(share(load).each).replaceAll('0', '').length
/** LD-08: this many pulls more still count as right at first try. */
export const SPARE = 2
export const pulls = ({ lifts, over }: Pick<Board, 'lifts' | 'over'>): number => lifts.length + over

export interface Result {
  /** Right at first try, for the climb. The player is never told. */
  readonly right: boolean
  /** No pull more than it takes, and no sum that was off: a bit more joy (LD-23). */
  readonly best: boolean
  readonly each: number
  readonly left: number
  /** What Mary says. */
  readonly line: string
}
export function judge(board: Board): Result {
  const { each, left, load, off } = board
  const more = pulls(board) - fewest(load)
  // LD-20: a number for the plates that was off is a miss too.
  return { right: more <= SPARE && !off, best: more <= 0 && !off, each, left, line: THE_END(left) }
}
