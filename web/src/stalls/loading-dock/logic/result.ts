// specs/stalls/w04-loading-dock.md §4: only the trucks' leaving is judged. All of them always have the same (LD-10), so a load
// is finished, or stopped with enough still there to give every truck another.
import { shared, type Board } from './board.ts'
import { NO_COAL, RESULT } from './copy.ts'

export type Outcome = 'right' | 'short'
export interface Result {
  readonly outcome: Outcome
  readonly each: number
  readonly left: number
  /** What Mary says. */
  readonly line: string
}
export function judge(board: Pick<Board, 'load' | 'each' | 'left' | 'coal'>): Result {
  const { each, left, coal } = board
  const outcome = shared(board) ? 'right' : 'short'
  return { outcome, each, left, line: outcome === 'short' && !coal ? NO_COAL : RESULT[outcome] }
}
