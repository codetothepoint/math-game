// specs/stalls/w04-loading-dock.md §4: only the trucks' leaving is judged. All of them always have the same (LD-10), so a load
// is finished, or stopped with enough still there to give every truck another.
import type { Board } from './board.ts'
import { RESULT } from './copy.ts'

export type Outcome = 'right' | 'short'
export interface Result {
  readonly outcome: Outcome
  readonly each: number
  readonly left: number
  /** What Mary says. */
  readonly line: string
}
export function judge({ load, each, left }: Pick<Board, 'load' | 'each' | 'left'>): Result {
  const outcome = left < load.trucks ? 'right' : 'short'
  return { outcome, each, left, line: RESULT[outcome] }
}
