// specs/stalls/w04-bakery.md §9: the slate on the wall. BK-70: the latest four equalities, never
// reduced, a repeat moving to the bottom. BK-71: a line worth the round's amount is a smudge while
// the round is in play, so the wall never gives the answer away.
import { equals, frac, sameWritten, type Fraction } from './fraction.ts'
import { MEASURES, type MeasureId } from './rounds.ts'

export interface SlateLine {
  /** The amount as the card has it. */
  readonly left: Fraction
  /** One count of the measure (6/8), or every value as written where measures are mixed. */
  readonly right: readonly Fraction[]
}

export const SLATE_LINES = 4

/** The equality a proper loaf makes, or null where both sides are written the same ("2/3 = 2/3"). */
export function equality(amount: Fraction, values: readonly MeasureId[]): SlateLine | null {
  const parts = values.map((v) => MEASURES[v])
  const [first] = parts
  if (!first) return null
  const right = parts.every((p) => sameWritten(p, first)) ? [frac(parts.length, first.d)] : parts
  const [only] = right
  if (right.length === 1 && only && sameWritten(only, amount)) return null
  return Object.freeze({ left: amount, right: Object.freeze(right) })
}

export function sameLine(a: SlateLine, b: SlateLine): boolean {
  return (
    sameWritten(a.left, b.left) &&
    a.right.length === b.right.length &&
    a.right.every((f, i) => {
      const g = b.right[i]
      return g !== undefined && sameWritten(f, g)
    })
  )
}

export function chalk(slate: readonly SlateLine[], line: SlateLine): readonly SlateLine[] {
  return Object.freeze([...slate.filter((l) => !sameLine(l, line)), line].slice(-SLATE_LINES))
}

export function smudged(line: SlateLine, amountInPlay: Fraction): boolean {
  return equals(line.left, amountInPlay)
}
