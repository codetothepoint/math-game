// specs/stalls/w04-bakery.md §5: what the oven shows. BK-40 (the bands, exact), BK-43 and BK-44
// (Ada's line). Mixed measures bake by their total like any others (BK-46).
import { ANOTHER_MEASURE, OTHER_MEASURE, RESULT } from './copy.ts'
import { add, compare, dividedBy, frac, type Fraction } from './fraction.ts'
import { exactCount, MEASURES, scalarPiles, type MeasureId, type Round } from './rounds.ts'

export type Band = 'proper' | 'flat' | 'pancake' | 'tight' | 'brick'

export function bandOf(total: Fraction, amount: Fraction): Band {
  const r = dividedBy(total, amount)
  const side = compare(r, frac(1))
  if (side === 0) return 'proper'
  if (side < 0) return compare(r, frac(3, 4)) < 0 ? 'pancake' : 'flat'
  return compare(r, frac(5, 4)) <= 0 ? 'tight' : 'brick'
}

export function totalOf(values: readonly MeasureId[]): Fraction {
  return values.reduce((sum, m) => add(sum, MEASURES[m]), frac(0))
}

/** The bake for what was written, and what Ada says about it. */
export function bake(round: Round, values: readonly MeasureId[]): { band: Band; line: string } {
  const band = bandOf(totalOf(values), round.amount)
  const [first] = values
  const cantBeDone =
    band !== 'proper' &&
    round.level === 5 &&
    first !== undefined &&
    values.every((v) => v === first) &&
    exactCount(round.amount, first) === null
  if (!cantBeDone) return { band, line: RESULT[band] }
  return { band, line: scalarPiles(round).length > 2 ? ANOTHER_MEASURE : OTHER_MEASURE }
}
