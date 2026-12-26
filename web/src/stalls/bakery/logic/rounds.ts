// specs/stalls/w04-bakery.md §2 and §3: the measures (BK-10 to BK-12), the round pool and each
// level's board (BK-20, BK-21, BK-26), the fixed first rounds (BK-25, BK-27) and the draw (BK-23).
// Egg rounds, level 3, wait for their drawings (BK-28): the levels here run 1, 2, 4, 5.
import { compare, dividedBy, frac, isWhole, toText, type Fraction } from './fraction.ts'
import { pick, type RandomSource } from '../../shared/random.ts'

/** A scalar pile, named as its card reads. */
export type MeasureId = '1/2' | '1/3' | '1/4' | '1/8'
export type PileId = MeasureId | '+'

export const MEASURES: Readonly<Record<MeasureId, Fraction>> = {
  '1/2': frac(1, 2),
  '1/3': frac(1, 3),
  '1/4': frac(1, 4),
  '1/8': frac(1, 8),
}

/** BK-12: what the jug holds, in cups. */
export const JUG = frac(2)

export type Level = 1 | 2 | 4 | 5
export const LEVELS: readonly Level[] = [1, 2, 4, 5]

export interface Round {
  readonly level: Level
  /** The amount as the recipe card writes it, never reduced (BK-20). */
  readonly amount: Fraction
  /** How many slots the board arrives with (EQ-16): the full shape at level 1, one after it. */
  readonly given: number
  /** The bench, largest measure first, then `+` where the player extends the equation. */
  readonly piles: readonly PileId[]
  /** The slot limit (EQ-09); at level 1, the shape itself. */
  readonly limit: number
  /** What BK-23 never repeats: the amount and measure (level 5: the amount and bench). */
  readonly job: string
  /** BK-25: the first round ever. It gives its answer away and counts toward nothing. */
  readonly story: boolean
}

const bySize = (a: MeasureId, b: MeasureId): number => compare(MEASURES[b], MEASURES[a])

/** Level 1: as many slots as the exact count, and (after the story round) one pile that doesn't fit. */
function shape(amount: Fraction, measure: MeasureId, slots: number, other?: MeasureId): Round {
  return Object.freeze({
    level: 1,
    amount,
    given: slots,
    piles: other ? [measure, other].sort(bySize) : [measure],
    limit: slots,
    job: `${toText(amount)}:${measure}`,
    story: other === undefined,
  })
}

/** Levels 2, 4 and 5: one slot, extended with `+`. */
function open(level: Level, amount: Fraction, bench: readonly MeasureId[], limit: number): Round {
  return Object.freeze({
    level,
    amount,
    given: 1,
    piles: [...bench, '+' as const],
    limit,
    job: `${toText(amount)}:${bench.join()}`,
    story: false,
  })
}

/** §3's table: each level is a list of amounts, each with its benches. */
export const POOL: Readonly<Record<Level, readonly (readonly Round[])[]>> = {
  1: [
    [shape(frac(1), '1/2', 2, '1/4')],
    [shape(frac(1), '1/4', 4, '1/2')],
    [shape(frac(1, 2), '1/4', 2, '1/8')],
    [shape(frac(1, 4), '1/8', 2, '1/2')],
  ],
  2: [frac(1, 2), frac(3, 4), frac(1)].map((a) => [open(2, a, ['1/8'], 10)]),
  4: [
    [open(4, frac(6, 8), ['1/4'], 6)],
    [open(4, frac(4, 8), ['1/4'], 6)],
    [open(4, frac(4, 8), ['1/2'], 6)],
    [open(4, frac(8, 8), ['1/4'], 6)],
  ],
  5: (
    [
      [
        frac(1, 4),
        [
          ['1/2', '1/8'],
          ['1/3', '1/8'],
          ['1/2', '1/3', '1/8'],
        ],
      ],
      [
        frac(1, 2),
        [
          ['1/3', '1/4'],
          ['1/3', '1/8'],
          ['1/3', '1/4', '1/8'],
        ],
      ],
      [
        frac(3, 4),
        [
          ['1/2', '1/8'],
          ['1/3', '1/8'],
          ['1/2', '1/3', '1/8'],
        ],
      ],
      [
        frac(2, 3),
        [
          ['1/3', '1/4'],
          ['1/3', '1/8'],
        ],
      ],
    ] as const
  ).map(([amount, benches]) => benches.map((bench) => open(5, amount, bench, 8))),
}

/** BK-25, BK-27: the first round of each level, the first time the player reaches it. */
export const FIXED: Readonly<Record<Level, Round>> = {
  1: shape(frac(1, 4), '1/8', 2),
  2: open(2, frac(1, 2), ['1/8'], 10),
  4: open(4, frac(6, 8), ['1/4'], 6),
  5: open(5, frac(1, 2), ['1/3', '1/4'], 8),
}

/** Every round there is, the story round included. */
export const ALL_ROUNDS: readonly Round[] = [FIXED[1], ...LEVELS.flatMap((l) => POOL[l].flat())]

export function scalarPiles(round: Round): MeasureId[] {
  return round.piles.filter((p): p is MeasureId => p !== '+')
}

/** The number of `measure` that makes `amount` exactly, or null where no count does. */
export function exactCount(amount: Fraction, measure: MeasureId): number | null {
  const q = dividedBy(amount, MEASURES[measure])
  return q.n > 0 && isWhole(q) ? q.n / q.d : null
}

/** BK-23: an amount uniformly, then one of its benches uniformly, never the last job again. */
export function drawRound(level: Level, lastJob: string | null, random: RandomSource): Round {
  const open = POOL[level]
    .map((benches) => benches.filter((r) => r.job !== lastJob))
    .filter((benches) => benches.length > 0)
  return pick(random, pick(random, open))
}
