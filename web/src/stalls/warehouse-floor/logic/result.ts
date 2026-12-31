// specs/stalls/w04-warehouse-floor.md §4: what the floor shows for the numbers the player wrote. Each part has its own result,
// so two mistakes never hide each other.
import { areaOf, type Part } from './bay.ts'
import type { Board } from './board.ts'
import { RESULT, short as shortLine, spare as spareLine } from './copy.ts'

export interface PartResult {
  readonly part: Part
  readonly written: number
  readonly missing: number
  readonly spare: number
}
export type Outcome = 'right' | 'short' | 'over' | 'both' | 'total'
export interface Result {
  readonly outcome: Outcome
  readonly parts: readonly PartResult[]
  readonly spare: number
  /** WF-12: the whole floor, only where all of it is right. */
  readonly total: number | null
  /** What Shakuntala says. */
  readonly line: string
}

export function judge({
  parts,
  numbers,
  total,
}: Pick<Board, 'parts' | 'numbers' | 'total'>): Result {
  const results = parts.map((part, i) => {
    const written = numbers[i] ?? 0
    const off = written - areaOf(part)
    return { part, written, missing: Math.max(0, -off), spare: Math.max(0, off) }
  })
  const short = results.reduce((sum, r) => sum + r.missing, 0)
  const spare = results.reduce((sum, r) => sum + r.spare, 0)
  // WF-12: the player's own total against the player's own parts, and only where each of those is right.
  const sum = results.reduce((all, r) => all + r.written, 0)
  const full = total === null || total === sum ? 'right' : 'total'
  const outcome = short ? (spare ? 'both' : 'short') : spare ? 'over' : full
  return {
    outcome,
    parts: results,
    spare,
    total: outcome === 'right' ? sum : null,
    line:
      outcome === 'over'
        ? spareLine(spare)
        : outcome === 'short'
          ? shortLine(short)
          : RESULT[outcome],
  }
}
