// specs/stalls/w04-bakery.md §5: results. BK-40 (r and the bands, exact), BK-41 (loaves),
// BK-42 (cakes), BK-43 (Ada's line), BK-44 (level 5, can't be done).
import { cantBeDoneLine, resultLine } from './copy.ts'
import { compare, dividedBy, frac, timesInt, type Fraction } from './fraction.ts'
import { exactCount, MEASURES, type MeasureId, type PoolRound } from './pool.ts'
import { pickIndex, type RandomSource } from './random.ts'

export type Band = 'proper' | 'flat' | 'pancake' | 'tight' | 'brick'

export type ResultSprite =
  | 'loaf-proper'
  | 'loaf-flat'
  | 'loaf-pancake'
  | 'loaf-tight'
  | 'loaf-brick'
  | 'cake-proper'
  | 'cake-crumbly'
  | 'cake-sunken'

/** BK-42: a slight egg miss shows the proper cake in motion. */
export type CakeMotion = 'rise-less-crack' | 'settle'

export interface BakeResult {
  /** BK-40: (count × measure) ÷ amount, exact and reduced. */
  readonly r: Fraction
  readonly band: Band
  readonly proper: boolean
  /** BK-44: level 5, the measure cannot make the amount at any count. A miss for every counter. */
  readonly cantBeDone: boolean
  readonly sprite: ResultSprite
  readonly motion: CakeMotion | null
  readonly line: string
  /** What went in: the slate's right-hand side on a proper result (count over the measure's parts). */
  readonly putIn: Fraction
}

const THREE_QUARTERS = frac(3, 4)
const ONE = frac(1)
const FIVE_QUARTERS = frac(5, 4)

/** BK-40, D §7. */
export function band(r: Fraction): Band {
  if (compare(r, ONE) === 0) return 'proper'
  if (compare(r, ONE) < 0) return compare(r, THREE_QUARTERS) >= 0 ? 'flat' : 'pancake'
  return compare(r, FIVE_QUARTERS) <= 0 ? 'tight' : 'brick'
}

const LOAVES: Readonly<Record<Band, ResultSprite>> = {
  proper: 'loaf-proper',
  flat: 'loaf-flat',
  pancake: 'loaf-pancake',
  tight: 'loaf-tight',
  brick: 'loaf-brick',
}

const CAKES: Readonly<Record<Band, readonly [ResultSprite, CakeMotion | null]>> = {
  proper: ['cake-proper', null],
  flat: ['cake-proper', 'rise-less-crack'],
  pancake: ['cake-crumbly', null],
  tight: ['cake-proper', 'settle'],
  brick: ['cake-sunken', null],
}

/**
 * The result of committing `count` of `measure` on `round`. `random` picks between D §7's two
 * proper lines; omit it for the first.
 */
export function bake(
  round: PoolRound,
  measure: MeasureId,
  count: number,
  random?: RandomSource,
): BakeResult {
  if (!Number.isInteger(count) || count < 1) throw new Error('nothing was put in the bowl')
  if (!round.measures.includes(measure)) throw new Error(`${measure} is not on this round's tray`)
  const size = MEASURES[measure].size
  const putIn = frac(count, size.d) // every measure is a unit fraction: count × 1/d = count/d
  const r = dividedBy(timesInt(size, count), round.amount)
  const b = band(r)
  const cantBeDone = round.level === 5 && exactCount(round.amount, measure) === null
  let sprite: ResultSprite
  let motion: CakeMotion | null = null
  if (round.unit === 'dozen') {
    ;[sprite, motion] = CAKES[b]
  } else {
    sprite = LOAVES[b]
  }
  let line: string
  if (cantBeDone && measure !== 'egg') line = cantBeDoneLine(round.amount, measure)
  else line = resultLine(b, round.unit, b === 'proper' && random ? pickIndex(random, 2) : 0)
  return Object.freeze({
    r,
    band: b,
    proper: b === 'proper',
    cantBeDone,
    sprite,
    motion,
    line,
    putIn,
  })
}
