// specs/stalls/w04-warehouse-floor.md §4: what the floor shows for the numbers the player wrote. Each part has its own result,
// so two mistakes never hide each other.
import { areaOf, type Part } from './bay.ts'
import type { Board } from './board.ts'
import { spare as spareLine, RESULT } from './copy.ts'

export interface PartResult {
  readonly part: Part
  readonly written: number
  readonly missing: number
  readonly spare: number
}
export type Outcome = 'right' | 'short' | 'over' | 'both'
export interface Result {
  readonly outcome: Outcome
  readonly parts: readonly PartResult[]
  readonly spare: number
  /** WF-12: the whole floor, only where every part is right. */
  readonly total: number | null
  /** What Shakuntala says. */
  readonly line: string
}

export function judge({ parts, numbers }: Pick<Board, 'parts' | 'numbers'>): Result {
  const results = parts.map((part, i) => {
    const written = numbers[i] ?? 0
    const off = written - areaOf(part)
    return { part, written, missing: Math.max(0, -off), spare: Math.max(0, off) }
  })
  const short = results.some((r) => r.missing > 0)
  const spare = results.reduce((sum, r) => sum + r.spare, 0)
  const outcome = short ? (spare ? 'both' : 'short') : spare ? 'over' : 'right'
  return {
    outcome,
    parts: results,
    spare,
    total: outcome === 'right' ? results.reduce((sum, r) => sum + r.written, 0) : null,
    line: outcome === 'over' ? spareLine(spare) : RESULT[outcome],
  }
}
