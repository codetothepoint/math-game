// specs/stalls/w04-bakery.md §2 (BK-10 to BK-12) and §3 (BK-20 to BK-24): measures, the round
// pool, and the draw. Design source: specs/design/world-04/hearthbake/bakery.md §6 (R-01 to R-05).
import { dividedBy, frac, isWhole, sameWritten, type Fraction } from './fraction.ts'
import { pick, pickIndex, type RandomSource } from './random.ts'

export type Level = 1 | 2 | 3 | 4 | 5
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
export const MIN_LEVEL: Level = 1
export const MAX_LEVEL: Level = 5

export type Unit = 'cup' | 'dozen'

/** BK-11: the four flour measures, and the single egg (1/12 of a dozen). */
export type MeasureId = 'half' | 'third' | 'quarter' | 'eighth' | 'egg'
export type FlourMeasureId = Exclude<MeasureId, 'egg'>
export const FLOUR_MEASURES: readonly FlourMeasureId[] = ['half', 'third', 'quarter', 'eighth']

export interface Measure {
  readonly id: MeasureId
  readonly unit: Unit
  /** How much one level measure holds, as a fraction of its unit. */
  readonly size: Fraction
  /** BK-12: how many the 2-cup jug (or the 12-hollow egg tray) holds. */
  readonly limit: number
}

export const MEASURES: Readonly<Record<MeasureId, Measure>> = {
  half: { id: 'half', unit: 'cup', size: frac(1, 2), limit: 4 },
  third: { id: 'third', unit: 'cup', size: frac(1, 3), limit: 6 },
  quarter: { id: 'quarter', unit: 'cup', size: frac(1, 4), limit: 8 },
  eighth: { id: 'eighth', unit: 'cup', size: frac(1, 8), limit: 16 },
  egg: { id: 'egg', unit: 'dozen', size: frac(1, 12), limit: 12 },
}

/** D R-03: the board's slot count, the same for every round of a level. */
export const SLOTS: Readonly<Record<Level, number>> = { 1: 6, 2: 10, 3: 12, 4: 6, 5: 8 }

/** BK-24: the batch. */
export type Batch = 'rolls' | 'biscuits' | 'cake'
export const FLOUR_BATCHES: readonly Batch[] = ['rolls', 'biscuits']

/** One entry of the pool: an amount (as written), its unit and the measures on the tray. */
export interface PoolRound {
  readonly level: Level
  readonly amount: Fraction
  readonly unit: Unit
  /**
   * The measures in play, in tray order. Levels 1, 2 and 4: one measure. Level 3: `['egg']` (the
   * eggs come straight from the basket; there is no measure piece, BK-30). Level 5: the tray,
   * largest measure first (BK-21).
   */
  readonly measures: readonly MeasureId[]
}

/** A drawn round: a pool entry and its batch. */
export interface Round extends PoolRound {
  readonly batch: Batch
}

function r(level: Level, n: number, d: number, unit: Unit, measures: MeasureId[]): PoolRound {
  return Object.freeze({ level, amount: frac(n, d), unit, measures: Object.freeze(measures) })
}

/** §3, exactly as tabled. Level 5 is BK-21: amounts in table order, each amount's trays in order. */
export const POOL: Readonly<Record<Level, readonly PoolRound[]>> = {
  1: [
    r(1, 1, 1, 'cup', ['half']),
    r(1, 1, 1, 'cup', ['quarter']),
    r(1, 1, 2, 'cup', ['quarter']),
    r(1, 1, 4, 'cup', ['eighth']),
  ],
  2: [r(2, 1, 2, 'cup', ['eighth']), r(2, 3, 4, 'cup', ['eighth']), r(2, 1, 1, 'cup', ['eighth'])],
  3: [
    r(3, 1, 4, 'dozen', ['egg']),
    r(3, 1, 2, 'dozen', ['egg']),
    r(3, 2, 3, 'dozen', ['egg']),
    r(3, 3, 4, 'dozen', ['egg']),
    r(3, 5, 6, 'dozen', ['egg']),
  ],
  4: [
    r(4, 6, 8, 'cup', ['quarter']),
    r(4, 4, 8, 'cup', ['quarter']),
    r(4, 4, 8, 'cup', ['half']),
    r(4, 8, 8, 'cup', ['quarter']),
  ],
  5: [
    r(5, 1, 4, 'cup', ['half', 'eighth']),
    r(5, 1, 4, 'cup', ['third', 'eighth']),
    r(5, 1, 4, 'cup', ['half', 'third', 'eighth']),
    r(5, 1, 2, 'cup', ['third', 'quarter']),
    r(5, 1, 2, 'cup', ['third', 'eighth']),
    r(5, 1, 2, 'cup', ['third', 'quarter', 'eighth']),
    r(5, 3, 4, 'cup', ['half', 'eighth']),
    r(5, 3, 4, 'cup', ['third', 'eighth']),
    r(5, 3, 4, 'cup', ['half', 'third', 'eighth']),
    r(5, 2, 3, 'cup', ['third', 'quarter']),
    r(5, 2, 3, 'cup', ['third', 'eighth']),
  ],
}

/** The number of `measure` that makes `amount` exactly, or null if no count does. */
export function exactCount(amount: Fraction, measure: MeasureId): number | null {
  const q = dividedBy(amount, MEASURES[measure].size)
  return q.n > 0 && isWhole(q) ? q.n / q.d : null
}

/** The measures on the round's tray that can make the amount. */
export function workingMeasures(round: PoolRound): MeasureId[] {
  return round.measures.filter((m) => exactCount(round.amount, m) !== null)
}

/**
 * BK-32 / D R-03: the most of `measure` the board takes: the board's slots or the jug's (or egg
 * tray's) limit, whichever is fewer.
 */
export function maxFill(level: Level, measure: MeasureId): number {
  return Math.min(SLOTS[level], MEASURES[measure].limit)
}

/** Same amount (as written), unit and tray: what R-02 forbids twice in a row. */
export function sameRound(a: PoolRound, b: PoolRound): boolean {
  return (
    a.unit === b.unit &&
    sameWritten(a.amount, b.amount) &&
    a.measures.length === b.measures.length &&
    a.measures.every((m, i) => m === b.measures[i])
  )
}

function drawBatch(unit: Unit, random: RandomSource): Batch {
  return unit === 'dozen' ? 'cake' : pick(random, FLOUR_BATCHES)
}

/**
 * BK-23: a round drawn uniformly from the level's pool (level 5: an amount uniformly, then one of
 * its trays uniformly), never the same amount and measure (level 5: amount and tray) as
 * `previous`. Then BK-24's batch.
 */
export function drawRound(level: Level, previous: PoolRound | null, random: RandomSource): Round {
  const pool = POOL[level]
  let chosen: PoolRound
  if (level === 5) {
    const amounts: Fraction[] = []
    for (const p of pool) if (!amounts.some((a) => sameWritten(a, p.amount))) amounts.push(p.amount)
    const traysOf = (a: Fraction): PoolRound[] =>
      pool.filter((p) => sameWritten(p.amount, a) && !(previous && sameRound(p, previous)))
    const open = amounts.filter((a) => traysOf(a).length > 0)
    const amount = open[pickIndex(random, open.length)]
    if (!amount) throw new Error('empty level-5 pool')
    chosen = pick(random, traysOf(amount))
  } else {
    const open = pool.filter((p) => !(previous && sameRound(p, previous)))
    chosen = pick(random, open)
  }
  return Object.freeze({ ...chosen, batch: drawBatch(chosen.unit, random) })
}
