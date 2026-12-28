// The Timber Lab's rounds (specs/stalls/w09-timber-lab.md §4): four boards, how much mold is on each today, what its spray does,
// and the day they are to be lined up for.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import {
  countOn,
  orderOf,
  percentOf,
  spotsMore,
  rightOrder,
  timesBy,
  written,
  type Count,
} from './mold.ts'

export interface Board {
  /** Spots today. */
  readonly start: number
  /** What it is multiplied by each time, in hundredths. */
  readonly by: number
  /** Days from one time to the next, or how many times it happens in a day. One of the two is always 1. */
  readonly every: number
  readonly twice: 1 | 2
  /** TL-22: the rule stands in words, and nothing says the multiplier. */
  readonly words: boolean
  /** TL-24: its rule has a clock of its own: "halves every 3 days". */
  readonly clock: boolean
  /** TL-24: an old beam, with dots of rare carbon in place of mold. `every` says nothing about it. */
  readonly beam: boolean
}
export interface Round {
  readonly id: string
  readonly level: Level
  readonly day: number
  /** As they lie under the shelf, from the left. */
  readonly boards: readonly Board[]
}

const board = (start: number, by: number, more: Partial<Board> = {}): Board => ({
  start,
  by,
  every: 1,
  twice: 1,
  words: false,
  clock: false,
  beam: false,
  ...more,
})
const inWords = (start: number, by: number): Board => board(start, by, { words: true })
const clock = (start: number, by: 50 | 200, every: number): Board =>
  board(start, by, { every, clock: true })
const beam = (start: number): Board => board(start, 50, { clock: true, beam: true })
const twice = (start: number, by: number): Board => board(start, by, { twice: 2 })

const idOfBoard = (b: Board): string =>
  `${String(b.start)} x ${written(b.by)}` +
  (b.words ? ' said' : '') +
  (b.beam ? ' old' : b.twice > 1 ? ' twice' : b.clock || b.every > 1 ? ` / ${String(b.every)}` : '')
const made = (level: Level, day: number, boards: readonly Board[]): Round =>
  Object.freeze({
    id: `day ${String(day)}: ${boards.map(idOfBoard).join(', ')}`,
    level,
    day,
    boards: Object.freeze(boards.map((b) => Object.freeze(b))),
  })

/** TL-26. */
const FIRST: Readonly<Record<Level, Round>> = {
  1: made(1, 3, [board(200, 90), board(10, 200), board(320, 50), board(120, 120)]),
  2: made(2, 2, [inWords(300, 50), board(35, 200), inWords(200, 90), board(80, 120)]),
  3: made(3, 10, [board(40, 110), board(120, 95), board(160, 90), board(90, 105)]),
  4: made(4, 12, [clock(320, 50, 3), clock(20, 200, 6), clock(120, 50, 12), beam(90)]),
  5: made(5, 4, [twice(100, 110), twice(100, 90), board(100, 120), board(100, 80)]),
}

/** TL-20: no board ever has more spots than this. */
export const MOST = 400
/** Nor fewer than this, so that there is something left to see. */
export const FEWEST = 3
const STARTS = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 150, 160, 180, 200, 220, 240, 250, 280, 300,
  320, 360, 400,
] as const
const SAME = [40, 50, 60, 80, 100, 120, 150, 160, 200] as const
/** TL-21 to TL-25: what each level multiplies by. */
const BY = {
  1: [50, 80, 90, 110, 120, 150, 200, 300],
  2: [50, 80, 90, 110, 120, 150, 200, 300],
  3: [90, 92, 95, 98, 102, 104, 105, 108, 110, 112, 115],
  5: [45, 50, 60, 70, 80, 90, 95, 105, 110, 112, 115, 120, 125, 140, 150, 155],
} as const
/** TL-22: those in words. The lesson says what "gains 50%" comes to (TL-30), so no board says that. */
const SAID = [10, 50, 80, 90, 110, 120] as const
/** TL-24: days on which a few clocks have all just come round, and those clocks. */
const CLOCKS: readonly (readonly [day: number, every: readonly number[]])[] = [
  [6, [2, 3, 6]],
  [8, [2, 4, 8]],
  [12, [3, 4, 6, 12]],
  [18, [6, 9, 18]],
  [20, [4, 5, 10, 20]],
  [24, [6, 8, 12, 24]],
  [30, [6, 10, 15, 30]],
]

/** So many of them, in any order. */
function some<T>(random: RandomSource, items: readonly T[], n: number): T[] {
  const all = [...items]
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (all.length - i))
    const [a, b] = [all[i], all[j]]
    if (a !== undefined && b !== undefined) [all[i], all[j]] = [b, a]
  }
  return all.slice(0, n)
}
const between = (random: RandomSource, low: number, high: number): number =>
  low + Math.floor(random() * (high - low + 1))

/**
 * TL-20b: the days a level's rounds take in turn, because most boards that can be drawn fit only the nearest day. Level 2's
 * have their share of day 2 already, in the rounds where a tenth is left. At levels 3 and 4 none
 * comes up too often without that.
 */
const DAYS: Partial<Readonly<Record<Level, readonly number[]>>> = {
  1: [2, 3, 4],
  2: [3, 4],
  5: [2, 4, 6, 8, 10],
}
type Drawn = Pick<Round, 'day' | 'boards'>
/** Four boards and a day, with no promise yet that they make a round. `special`: with an old beam, or a tenth left. */
function draw(level: Level, special: boolean, turn: number, random: RandomSource): Drawn {
  const days = DAYS[level]
  const its = days?.[turn % days.length] ?? 2
  if (level === 5) {
    const start = pick(random, SAME)
    const boards = [0, 1, 2, 3].map(() => {
      const by = pick(random, BY[5])
      const how = pick(random, ['day', 'twice', 'every'] as const)
      return how === 'twice' ? twice(start, by) : board(start, by, { every: how === 'day' ? 1 : 2 })
    })
    return { day: its, boards }
  }
  const starts = some(random, STARTS, 4)
  // Whatever is special about one is so wherever it lies.
  const four = (f: (start: number, i: number) => Board): Board[] => some(random, starts.map(f), 4)
  if (level === 4) {
    const [day, every] = pick(random, CLOCKS)
    const any = (start: number): Board =>
      clock(start, pick(random, [50, 200] as const), pick(random, every))
    return { day, boards: four((s, i) => (special && i === 0 ? beam(s) : any(s))) }
  }
  const by = some(random, BY[level], 4)
  if (level === 3)
    return { day: between(random, 8, 20), boards: four((s, i) => board(s, by[i] ?? 90)) }
  // Where only a tenth is left each day, there is nothing to see after two.
  const day = level === 2 && special ? 2 : its
  if (level === 1) return { day, boards: four((s, i) => board(s, by[i] ?? 50)) }
  // TL-22: "loses 90% a day" beside a tenth lost.
  const said = special ? [10, pick(random, SAID.slice(1))] : some(random, SAID, 2)
  const plain = [...(special ? [90] : []), ...by.filter((v) => !special || v !== 90)].filter(
    (v) => !said.includes(v),
  )
  return {
    day,
    boards: four((s, i) => (i < 2 ? inWords(s, said[i] ?? 50) : board(s, plain[i - 2] ?? 50))),
  }
}

const climbs = (values: readonly number[]): boolean =>
  values.every((v, i) => i === 0 || v >= (values[i - 1] ?? v))
/** How often that finds the order: 1, or less where it can't tell some apart and has to guess, or 0. */
const luckOf = (values: readonly number[]): number =>
  climbs(values)
    ? values.reduce((p, v, i) => p / values.slice(0, i + 1).filter((w) => w === v).length, 1)
    : 0
/** How fast a rule is, a day: the logarithm's order without a logarithm, for clocks that only halve and double. */
const pace = (b: Board, day: number): number =>
  b.clock ? (b.by > 100 ? 1 : -1) * timesBy(b, day) : b.by
/** Twice a day, once a day, every 2 days: 3, 2, 1. */
const often = (b: Board): number => (b.twice > 1 ? 3 : b.every > 1 ? 1 : 2)
/**
 * HS-15: ways to line the boards up without the math. Each gives a number to go by, and works where those climb along the right
 * order. The first ones never work (TL-20), and the others seldom do.
 */
const NEVER: readonly ((b: Board, day: number) => number)[] = [
  (b) => b.start,
  (b) => -b.start,
  (b) => b.by,
  pace,
]
const SELDOM: readonly ((b: Board, day: number) => number)[] = [
  // Backward, by the multiplier.
  (b) => -b.by,
  // One time only.
  (b) => b.start * b.by,
  // In a straight line: the same number of spots every time.
  (b, day) => b.start * (100 + (b.by - 100) * timesBy(b, day)),
  // The share lost or gained taken for the multiplier.
  (b) => b.start * Math.abs(b.by - 100),
  // All that fade before all that grow, and within those by today's count, or by how often (level 5).
  (b) => (b.by > 100 ? 1000 + often(b) : -1000 - often(b)) + b.start,
]

const within = (c: Count): boolean =>
  c.most.over <= BigInt(MOST) * c.most.under && c.least.over >= BigInt(FEWEST) * c.least.under
const ruleKey = (b: Board): number => (b.by * 100 + b.every) * 2 + b.twice + (b.beam ? 1e6 : 0)
/**
 * What makes a round hard (TL-28): how much the closest two of its counts are apart, in hundredths of the smaller one. Null
 * where it breaks TL-20 to TL-25 and is no round at all.
 */
function gapOf(level: Level, { day, boards }: Drawn): number | null {
  const grow = boards.filter((b) => b.by > 100).length
  if (level < 5 && (grow === 0 || grow === 4)) return null
  if (boards.some((b) => b.start === 20 && b.by === 150)) return null
  // Two that say the same are one board twice.
  if (new Set(boards.map(ruleKey)).size < 4) return null
  const counts = boards.map((b) => countOn(b, day))
  if (counts.some((c) => !within(c))) return null
  const order = orderOf(counts)
  // The boards never lie in order already.
  if (order.every((b, i) => b === i)) return null
  const inOrder = order.flatMap((i) => boards.slice(i, i + 1))
  if (NEVER.some((by, k) => (level < 5 || k > 1) && climbs(inOrder.map((b) => by(b, day)))))
    return null
  const [first, ...rest] = order.flatMap((i) => counts.slice(i, i + 1))
  let last = first
  let gap = Infinity
  for (const c of rest) {
    if (!last || spotsMore(last, c) < (level < 5 ? 1 : 2)) return null
    gap = Math.min(gap, percentOf(last, c))
    last = c
  }
  return gap < (level < 5 ? 110 : 101) ? null : gap
}

/** TL-28: how hard, from 0 to 2: how far apart the closest two end up, in hundredths of the smaller. */
export type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]
const GAPS: Readonly<Record<'most' | 'last', readonly (readonly [low: number, high: number])[]>> = {
  most: [
    [140, Infinity],
    [122, 139],
    [110, 121],
  ],
  last: [
    [116, Infinity],
    [106, 115],
    [101, 105],
  ],
}

/** So many to each step of a level. */
const MANY = 40
interface Pool {
  readonly all: readonly Round[]
  readonly steps: Readonly<Record<Step, readonly Round[]>>
}
/** Something to play by, how much of a step's rounds may have it, and how much of it this round has. */
type About = readonly [what: string, most: number, much: number]
/** HS-15. */
function aboutOf(round: Round): readonly About[] {
  const { boards, day, level } = round
  const order = rightOrder(round)
  const inOrder = order.flatMap((i) => boards.slice(i, i + 1))
  const of = (b: Board): number => (level < 5 ? b.start : b.by)
  const today = boards.map(of).sort((a, b) => a - b)
  const by = inOrder.map((b) => b.by)
  const beamAt = inOrder.findIndex((b) => b.beam)
  return [
    // Which of today's boards ends up where (at level 5, where all have as many, which multiplier).
    [`order ${inOrder.map((b) => today.indexOf(of(b))).join('')}`, level < 5 ? 1 / 8 : 1 / 4, 1],
    [`most today ${String(inOrder.map(of).lastIndexOf(today[3] ?? 0))}`, level < 5 ? 0.4 : 1, 1],
    [`least today ${String(inOrder.map(of).indexOf(today[0] ?? 0))}`, level < 5 ? 0.4 : 1, 1],
    [`biggest multiplier ${String(by.lastIndexOf(Math.max(...by)))}`, level < 5 ? 0.45 : 0.65, 1],
    ...(beamAt < 0 ? [] : [[`old beam ${String(beamAt)}`, 0.15, 1] satisfies About]),
    [`least lies ${String(order[0])}`, 0.35, 1],
    [`most lies ${String(order[3])}`, 0.35, 1],
    ...SELDOM.flatMap((way, k): About[] => {
      const luck = luckOf(inOrder.map((b) => way(b, day)))
      return luck > 0 ? [[`way ${String(k)}`, level < 5 ? 0.2 : 0.35, luck]] : []
    }),
  ]
}
function fill(level: Level): Pool {
  const random = seededRandom(9400 + level)
  const first = FIRST[level]
  const seen = new Set<string>([first.id])
  const gaps = GAPS[level < 5 ? 'most' : 'last']
  const step = (s: Step): Round[] => {
    const mine: Round[] = []
    const [low, high] = gaps[s] ?? [0, 0]
    const days = DAYS[level]
    // How often each thing about a round has come up, so that nothing does so often that it could be played by.
    const met = new Map<string, number>()
    // A turn in which nothing more is to be found goes to the next.
    let turn = 0
    let tries = 0
    let rare = 0
    while (mine.length < MANY) {
      if (days && ++tries > 500) {
        turn++
        tries = 0
      }
      // TL-22, TL-24: every third has what only some have, and the turn after it where there are too few of those.
      const special = turn % 3 === 0 || (turn % 3 === 1 && rare * 3 < mine.length)
      const drawn = draw(level, special, turn, random)
      const gap = gapOf(level, drawn)
      if (gap === null || gap < low || gap > high) continue
      const round = made(level, drawn.day, drawn.boards)
      if (seen.has(round.id)) continue
      const about = aboutOf(round)
      if (about.some(([what, most, much]) => (met.get(what) ?? 0) + much > most * MANY)) continue
      for (const [what, , much] of about) met.set(what, (met.get(what) ?? 0) + much)
      seen.add(round.id)
      mine.push(round)
      if (special) rare++
      turn++
      tries = 0
    }
    return mine
  }
  const [a = [], b = [], c = []] = STEPS.map(step)
  return { all: [first, ...a, ...b, ...c], steps: { 0: a, 1: b, 2: c } }
}
const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}

export const ROUNDS: Rounds<Round> & Required<Pick<Rounds<Round>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // HS-14: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((r) => r.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
export const isFirstEver = (round: Round): boolean => round.id === FIRST[1].id
export const hasBeam = (round: Round): boolean => round.boards.some((b) => b.beam)
