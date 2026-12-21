// specs/stalls/w04-bakery.md §9: the slate. BK-70 (latest four, newest at the bottom, the
// right-hand side never reduced, a repeat moves to the bottom), BK-71 (smudge the round's amount).
import { equals, sameWritten, type Fraction } from './fraction.ts'
import type { Unit } from './pool.ts'

/** "{amount} = {count × measure}", both as written. */
export interface SlateLine {
  readonly left: Fraction
  readonly right: Fraction
  readonly unit: Unit
}

export const SLATE_LINES = 4

export function slateLine(left: Fraction, right: Fraction, unit: Unit): SlateLine {
  if (!equals(left, right)) throw new Error('a slate line is an equality')
  return Object.freeze({ left, right, unit })
}

export function sameLine(a: SlateLine, b: SlateLine): boolean {
  return a.unit === b.unit && sameWritten(a.left, b.left) && sameWritten(a.right, b.right)
}

/**
 * BK-70: an equality whose two sides are written the same (level 5, 2/3 with the 1/3: "2/3 = 2/3")
 * is not chalked and has no teaching line.
 */
export function chalkable(left: Fraction, right: Fraction): boolean {
  return !sameWritten(left, right)
}

/** BK-70: chalk a line: the same line moves to the bottom; the oldest goes past four. */
export function chalk(slate: readonly SlateLine[], line: SlateLine): readonly SlateLine[] {
  const kept = slate.filter((l) => !sameLine(l, line))
  return Object.freeze([...kept, line].slice(-SLATE_LINES))
}

/** A fraction for the scene to stack: numerator over denominator; `whole` for a bare 1. */
export interface StackedFraction {
  readonly numerator: number
  readonly denominator: number
  readonly whole: boolean
}

export interface SlateView {
  readonly left: StackedFraction
  readonly right: StackedFraction
  readonly smudged: boolean
}

function stacked(f: Fraction): StackedFraction {
  return { numerator: f.n, denominator: f.d, whole: f.d === 1 }
}

/**
 * The slate as drawn, top to bottom. BK-71: while a round is in play pass its amount, and any
 * line whose value equals it is a smudge; pass null at the result to chalk them back in.
 * QUESTION: "whose value equals the round's amount" is built on value alone, so a 1/2 dozen line
 * is also smudged during a 1/2 cup round; the other reading compares the unit too.
 */
export function slateView(
  slate: readonly SlateLine[],
  amountInPlay: Fraction | null,
): readonly SlateView[] {
  return slate.map((l) => ({
    left: stacked(l.left),
    right: stacked(l.right),
    smudged: amountInPlay !== null && equals(l.left, amountInPlay),
  }))
}
