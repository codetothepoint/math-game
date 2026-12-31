// The Glass Studio's rounds (specs/stalls/w09-glass-studio.md §4): what is in the kiln, how fast each piece may cool, and when it has
// to be done. Each level's rounds are in three steps, from the easiest numbers to divide by on. That each can be won, that its
// opening plan can't, and that its fewest hours are right is not worked out here but tested, by trying every plan there is.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { COOL, HOT, type Band, type Gas, type Piece, type Round } from './rules.ts'

/** `most`: from the hottest band down, what each piece can take in an hour. */
const bandsOf = (cuts: readonly number[], most: readonly (readonly number[])[]): readonly Band[] =>
  most.map((each, i) => ({
    over: cuts[i] ?? COOL,
    under: cuts[i - 1] ?? HOT,
    each,
    most: Math.min(...each),
  }))
type Bare = Pick<Round, 'level' | 'pieces' | 'bands' | 'by' | 'least'> & {
  /** How far past `by` the graph goes, or where it ends in a round without one. */
  readonly past: number
  readonly bends?: 0
  readonly gas?: Gas
}
function made({ past, bends, gas, ...it }: Bare): Round {
  const { level, pieces, bands, by } = it
  // GL-28: all of the round is in its id.
  const limits = bands.map((b) => `${b.each.join('+')} to ${String(b.over)}`).join(', ')
  const alone = gas ? `, then ${gas.keeps.join('/')}${gas.ruled ? ' by rule' : ''}` : ''
  const due = by === null ? '' : `, by ${String(by)}`
  return Object.freeze({
    ...it,
    id: `${pieces.join('+')}: ${limits}${due}${alone}`,
    bends: bends ?? (level === 2 ? 2 : 1),
    end: Math.min(12, Math.ceil(by ?? 0) + past),
    gas: gas ?? null,
  })
}
type Two = readonly [up: number, down: number]
/** Level 1: one piece and two limits. The shop opens an hour after the soonest that it can be done. */
const one = (piece: Piece, cut: number, [up, down]: Two, least: number): Round =>
  made({
    ...{ level: 1, pieces: [piece], bands: bandsOf([cut], [[up], [down]]) },
    ...{ least, by: least + 1, past: 2 },
  })
/** Level 2: one piece and three limits. */
const three = (
  piece: Piece,
  cuts: Two,
  most: readonly [number, number, number],
  least: number,
  spare: 0.5 | 1,
): Round =>
  made({
    level: 2,
    pieces: [piece],
    bands: bandsOf(
      cuts,
      most.map((m) => [m]),
    ),
    ...{ least, by: least + spare, past: 1 },
  })
/** Level 3: two in one kiln, each with what it can take above the cut and below. */
const two = (
  cut: number,
  a: Piece,
  [aUp, aDown]: Two,
  b: Piece,
  [bUp, bDown]: Two,
  least: number,
): Round =>
  made({
    level: 3,
    pieces: [a, b],
    bands: bandsOf(
      [cut],
      [
        [aUp, bUp],
        [aDown, bDown],
      ],
    ),
    ...{ least, by: least + 1, past: 1 },
  })
/** Level 4: the gas runs out. `opens`: how hot it is then in the plan that the round opens with. */
const gas = (
  piece: Piece,
  cut: number,
  [up, down]: Two,
  keeps: Gas['keeps'],
  safe: number,
  [least, by]: Two,
  opens: number,
): Round =>
  made({
    ...{ level: 4, pieces: [piece], bands: bandsOf([cut], [[up], [down]]), least, by, past: 4 },
    gas: { keeps, safe, ruled: false, opens: { h: by, t: opens } },
  })
/** Level 5: the gas goes off as early as it can. The graph is as long as that needs, in one of two lengths, and says no more of it. */
const rule = (
  piece: Piece,
  cut: number,
  [up, down]: Two,
  keeps: Gas['keeps'],
  safe: number,
  least: number,
  [h, t]: readonly [hour: number, heat: number],
): Round =>
  made({
    ...{ level: 5, pieces: [piece], bands: bandsOf([cut], [[up], [down]]), least, by: null },
    past: least > 5 ? 12 : 10,
    gas: { keeps, safe, ruled: true, opens: { h, t } },
  })

type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]
interface Pool {
  readonly first: Round
  readonly steps: Readonly<Record<Step, readonly Round[]>>
}
const [HALF, THREE_FIFTHS, TWO_THIRDS, THREE_QUARTERS, FOUR_FIFTHS] = [
  [1, 2],
  [3, 5],
  [2, 3],
  [3, 4],
  [4, 5],
] as const
const POOLS: Readonly<Record<Level, Pool>> = {
  1: {
    // GL-20: the very first has one limit, all the way down, and only its end to move.
    first: made({
      ...{ level: 1, pieces: ['cup'], bands: bandsOf([], [[100]]), least: 8, by: 9, past: 2 },
      bends: 0,
    }),
    steps: {
      0: [
        one('vase', 700, [50, 200], 7),
        one('bowl', 600, [100, 250], 5),
        one('pitcher', 700, [100, 300], 4),
        one('plate', 600, [150, 250], 4),
        one('bottle', 600, [50, 100], 11),
        one('cup', 700, [50, 150], 8),
      ],
      1: [
        one('bottle', 700, [40, 300], 7),
        one('paperweight', 800, [25, 100], 11),
        one('vase', 700, [50, 300], 6),
        one('plate', 800, [50, 100], 9),
        one('bowl', 700, [40, 400], 6.5),
        one('cup', 700, [25, 200], 11),
      ],
      2: [
        one('pitcher', 700, [80, 120], 7.5),
        one('bottle', 800, [40, 200], 6),
        one('bowl', 600, [40, 200], 10),
        one('vase', 700, [80, 150], 6.5),
        one('paperweight', 800, [25, 200], 7.5),
        one('plate', 800, [40, 100], 9.5),
      ],
    },
  },
  2: {
    first: three('vase', [800, 700], [50, 100, 200], 6, 1),
    steps: {
      0: [
        three('bowl', [700, 600], [50, 100, 250], 7, 1),
        three('plate', [800, 600], [50, 100, 250], 6, 1),
        three('pitcher', [700, 500], [100, 200, 400], 4, 1),
        three('bottle', [800, 700], [25, 100, 300], 7, 1),
        three('cup', [800, 500], [50, 150, 200], 6, 1),
      ],
      1: [
        three('bottle', [700, 600], [40, 100, 250], 8, 1),
        three('paperweight', [800, 500], [25, 100, 400], 8, 1),
        three('bowl', [800, 700], [50, 100, 120], 8, 0.5),
        three('vase', [700, 500], [50, 100, 200], 8, 0.5),
        three('plate', [800, 500], [50, 100, 200], 7, 0.5),
      ],
      2: [
        three('cup', [800, 700], [40, 100, 200], 6.5, 0.5),
        three('pitcher', [800, 600], [50, 80, 200], 7, 0.5),
        three('paperweight', [700, 600], [25, 100, 250], 11, 0.5),
        three('bowl', [700, 500], [80, 100, 200], 6.5, 0.5),
        three('vase', [800, 600], [40, 50, 250], 8.5, 0.5),
        three('bottle', [800, 700], [25, 50, 400], 7.5, 0.5),
      ],
    },
  },
  3: {
    first: two(700, 'vase', [50, 200], 'bowl', [100, 150], 8),
    steps: {
      0: [
        two(700, 'bottle', [40, 300], 'plate', [100, 200], 8),
        two(700, 'cup', [200, 100], 'vase', [50, 300], 10),
        two(700, 'pitcher', [100, 200], 'cup', [200, 150], 6),
        two(700, 'plate', [200, 120], 'bowl', [100, 300], 7),
        two(600, 'plate', [150, 250], 'bottle', [50, 300], 8),
      ],
      1: [
        two(600, 'pitcher', [150, 200], 'bowl', [100, 250], 5.5),
        two(700, 'bottle', [40, 250], 'pitcher', [80, 100], 11),
        two(800, 'cup', [100, 120], 'paperweight', [25, 200], 10),
        two(800, 'bottle', [200, 100], 'vase', [50, 150], 9),
        two(700, 'vase', [40, 200], 'cup', [100, 120], 10),
      ],
      2: [
        two(700, 'bowl', [80, 300], 'vase', [100, 120], 7.5),
        two(800, 'plate', [100, 200], 'paperweight', [25, 250], 7.5),
        two(800, 'pitcher', [40, 250], 'plate', [100, 200], 6),
        two(600, 'bowl', [100, 200], 'cup', [40, 250], 10),
        two(700, 'bottle', [80, 200], 'paperweight', [25, 300], 11),
      ],
    },
  },
  4: {
    first: gas('vase', 700, [50, 100], THREE_QUARTERS, 500, [6, 6.5], 700),
    steps: {
      0: [
        gas('pitcher', 700, [100, 200], THREE_QUARTERS, 700, [2, 3], 500),
        gas('plate', 600, [50, 100], THREE_QUARTERS, 500, [7, 7.5], 700),
        gas('cup', 700, [50, 150], THREE_QUARTERS, 700, [4, 5], 800),
        gas('bottle', 600, [50, 150], THREE_QUARTERS, 600, [6, 7], 800),
        gas('bowl', 500, [100, 120], HALF, 300, [6, 7], 500),
      ],
      1: [
        gas('bottle', 700, [50, 150], HALF, 400, [6, 6.5], 500),
        gas('cup', 800, [50, 200], HALF, 500, [3.5, 4], 650),
        gas('plate', 700, [100, 150], HALF, 400, [4, 4.5], 600),
        gas('paperweight', 800, [50, 100], HALF, 300, [7, 7.5], 450),
        gas('vase', 600, [50, 200], THREE_QUARTERS, 600, [6, 6.5], 700),
      ],
      2: [
        gas('pitcher', 700, [50, 200], THREE_FIFTHS, 600, [4.5, 5], 650),
        gas('vase', 700, [80, 100], THREE_FIFTHS, 350, [6, 6.5], 400),
        gas('bowl', 700, [50, 120], THREE_FIFTHS, 400, [6.5, 7], 600),
        gas('plate', 800, [100, 200], THREE_FIFTHS, 600, [2, 2.5], 800),
        gas('cup', 600, [150, 200], HALF, 500, [2.5, 3], 650),
      ],
    },
  },
  5: {
    first: rule('bowl', 800, [50, 100], THREE_QUARTERS, 500, 5, [6, 700]),
    steps: {
      0: [
        rule('vase', 700, [50, 200], HALF, 500, 5, [6, 600]),
        rule('pitcher', 700, [100, 150], HALF, 400, 4, [7, 300]),
        rule('cup', 700, [50, 150], THREE_QUARTERS, 700, 4, [7, 600]),
        rule('bottle', 800, [50, 100], FOUR_FIFTHS, 600, 4, [6, 700]),
        rule('plate', 800, [50, 100], HALF, 300, 7, [9, 500]),
      ],
      1: [
        rule('paperweight', 800, [50, 100], TWO_THIRDS, 400, 6, [9, 250]),
        rule('bowl', 500, [100, 150], FOUR_FIFTHS, 600, 3, [6, 400]),
        rule('vase', 700, [50, 150], TWO_THIRDS, 550, 5, [6, 700]),
        rule('cup', 700, [50, 200], THREE_FIFTHS, 600, 4.5, [7, 450]),
        rule('plate', 600, [50, 100], THREE_QUARTERS, 500, 7, [8, 550]),
      ],
      2: [
        rule('pitcher', 700, [80, 150], HALF, 400, 4.5, [6, 500]),
        rule('vase', 800, [50, 120], FOUR_FIFTHS, 700, 3, [6, 550]),
        rule('bottle', 700, [80, 100], TWO_THIRDS, 400, 5.5, [8, 300]),
        rule('cup', 600, [80, 150], THREE_FIFTHS, 450, 5, [7, 400]),
        rule('paperweight', 700, [50, 80], FOUR_FIFTHS, 500, 6.5, [6, 700]),
        rule('bowl', 700, [80, 100], HALF, 300, 6.5, [9, 200]),
      ],
    },
  },
}
const all = (level: Level): readonly Round[] => {
  const { first, steps } = POOLS[level]
  return Object.freeze([first, ...STEPS.flatMap((s) => steps[s])])
}
const ALL: Readonly<Record<Level, readonly Round[]>> = {
  1: all(1),
  2: all(2),
  3: all(3),
  4: all(4),
  5: all(5),
}

export const ROUNDS: Rounds<Round> & Required<Pick<Rounds<Round>, 'among'>> = {
  fixed: {
    1: POOLS[1].first.id,
    2: POOLS[2].first.id,
    3: POOLS[3].first.id,
    4: POOLS[4].first.id,
    5: POOLS[5].first.id,
  },
  pool: (level) => ALL[level],
  // HS-14: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = POOLS[level]
    const was = STEPS.find((s) => steps[s].some((r) => r.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
/** The first round there is in the shop, where a hand shows the first move. */
export const isFirstEver = (round: Round): boolean => round.id === POOLS[1].first.id
