// The Vine Wall's rounds (specs/stalls/w09-vine-wall.md §4): five photos of a vine, a curve through five dots, or a rule. Every
// number is a whole one.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { answers, between, compare, growth, NEIGHBORS, PAIRS, type Average } from './average.ts'
import { peaksIn } from './curve.ts'

export interface Photo {
  readonly day: number
  readonly cm: number
}
/** A dot of level 4's curve, in squares from the grid's lower left corner. */
export interface Dot {
  readonly along: number
  readonly up: number
}
export type Rule =
  | { readonly kind: 'double'; readonly start: number }
  | { readonly kind: 'square'; readonly times: number; readonly plus: number }

export interface PhotoRound {
  readonly id: string
  readonly level: 1 | 2
  readonly ask: 'fastest' | 'slowest' | 'shrink'
  readonly photos: readonly Photo[]
}
export interface AverageRound {
  readonly id: string
  readonly level: 3
  readonly ask: 'average'
  readonly photos: readonly Photo[]
  /** Centimeters a day. */
  readonly goal: number
}
export interface CurveRound {
  readonly id: string
  readonly level: 4
  readonly ask: 'steepest' | 'flattest'
  readonly dots: readonly Dot[]
}
export interface RuleRound {
  readonly id: string
  readonly level: 5
  readonly ask: 'beats'
  readonly rule: Rule
  /** The day it first grows more than this many centimeters. */
  readonly goal: number
}
export type Vine = PhotoRound | AverageRound | CurveRound | RuleRound

/** VW-23: the grid under a curve, in squares. */
export const GRID = { along: 16, up: 12 } as const
export const LEAST_CM = 4
export const MOST_CM = 40
export const LAST_DAY = 12

const photosIn = (photos: readonly Photo[]): string =>
  photos.map((p) => `${String(p.day)}:${String(p.cm)}`).join(' ')
const photoRound = (level: 1 | 2, ask: PhotoRound['ask'], photos: readonly Photo[]): PhotoRound =>
  Object.freeze({ id: `${String(level)} ${ask} ${photosIn(photos)}`, level, ask, photos })
const averageRound = (goal: number, photos: readonly Photo[]): AverageRound =>
  Object.freeze({
    id: `3 average ${String(goal)} ${photosIn(photos)}`,
    level: 3,
    ask: 'average',
    photos,
    goal,
  })
const curveRound = (ask: CurveRound['ask'], dots: readonly Dot[]): CurveRound =>
  Object.freeze({
    id: `4 ${ask} ${dots.map((d) => `${String(d.along)},${String(d.up)}`).join(' ')}`,
    level: 4,
    ask,
    dots,
  })
const ruleRound = (rule: Rule, goal: number): RuleRound =>
  Object.freeze({
    id:
      rule.kind === 'double'
        ? `5 beats ${String(goal)} ${String(rule.start)} x 2^d`
        : `5 beats ${String(goal)} ${String(rule.times)} x d^2 + ${String(rule.plus)}`,
    level: 5,
    ask: 'beats',
    rule,
    goal,
  })

const shots = (...all: readonly (readonly [day: number, cm: number])[]): readonly Photo[] =>
  all.map(([day, cm]) => ({ day, cm }))
/** Four stretches as five dots, in the middle of the grid. Null where they don't fit on it. */
function dotted(parts: readonly Average[]): readonly Dot[] | null {
  const sum = (of: (p: Average) => number): number => parts.reduce((s, p) => s + of(p), 0)
  const [wide, high] = [sum((p) => p.over), sum((p) => p.up)]
  if (wide > GRID.along || high > GRID.up) return null
  let at: Dot = {
    along: Math.floor((GRID.along - wide) / 2),
    up: Math.floor((GRID.up - high) / 2),
  }
  return [at, ...parts.map((p) => (at = { along: at.along + p.over, up: at.up + p.up }))]
}
/** VW-25: the biggest climb is the second, over the longest way, and the third is the steepest. */
const CURVE = [
  { over: 3, up: 1 },
  { over: 5, up: 4 },
  { over: 2, up: 3 },
  { over: 3, up: 1 },
]
/** VW-25. */
const FIRST: Readonly<Record<Level, Vine>> = {
  1: photoRound(1, 'fastest', shots([0, 10], [2, 14], [3, 20], [7, 36], [9, 40])),
  2: photoRound(2, 'slowest', shots([0, 5], [1, 8], [4, 23], [8, 31], [10, 39])),
  3: averageRound(4, shots([0, 6], [2, 8], [4, 22], [5, 25], [8, 34])),
  4: curveRound('steepest', dotted(CURVE) ?? []),
  5: ruleRound({ kind: 'double', start: 5 }, 25),
}
export const isFirstEver = (round: Vine): boolean => round === FIRST[1]

/** VW-27: how hard. */
export type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]

/** VW-20: what the right one is among those it can be taken for: the biggest jump, the shortest time, or neither. */
export type Kind = 'jump' | 'time' | 'neither'
const KINDS: readonly Kind[] = ['jump', 'time', 'neither']
/**
 * `least`: it is the slowest or the flattest, so the smallest jump and the longest time are what it could be found by. Null
 * where two are as big as each other, or it is both at once.
 */
export function kindOf(mine: Average, others: readonly Average[], least: boolean): Kind | null {
  const sign = least ? -1 : 1
  const jumps = others.map((o) => sign * (Math.abs(mine.up) - Math.abs(o.up)))
  const times = others.map((o) => sign * (o.over - mine.over))
  const [biggest, quickest] = [jumps, times].map((all) => all.every((v) => v > 0))
  const [smaller, longer] = [jumps, times].map((all) => all.some((v) => v < 0))
  if (biggest && longer) return 'jump'
  if (quickest && smaller) return 'time'
  return smaller && longer ? 'neither' : null
}

/**
 * HS-15: of those that are right by their time, one whose jump is next to the biggest (or the smallest) is mostly passed over, or
 * "the second biggest jump" would be right half the time.
 */
const isSecond = (
  kind: Kind,
  mine: Average,
  others: readonly Average[],
  least: boolean,
  random: RandomSource,
): boolean => {
  const sign = least ? -1 : 1
  const ahead = others.filter((o) => sign * (Math.abs(o.up) - Math.abs(mine.up)) > 0)
  return kind === 'time' && ahead.length === 1 && random() < 0.75
}

const from = (random: RandomSource, low: number, high: number): number =>
  low + Math.floor(random() * (high - low + 1))
/** TS-35: what the lesson's snail does. */
const inLesson = ({ up, over }: Average): boolean =>
  (Math.abs(up) === 12 && over === 3) || (Math.abs(up) === 14 && over === 7)
/** Photos at such speeds for so many days each. Null where they don't fit on the ruler, or a lesson has two of them. */
function filmed(
  speeds: readonly number[],
  days: readonly number[],
  random: RandomSource,
): readonly Photo[] | null {
  if (days.reduce((s, d) => s + d, 0) > LAST_DAY) return null
  // §1: never at even times.
  if (days.every((d) => d === days[0])) return null
  let at: Photo = { day: 0, cm: 0 }
  const all = [
    at,
    ...speeds.map((v, i) => {
      const long = days[i] ?? 1
      return (at = { day: at.day + long, cm: at.cm + v * long })
    }),
  ]
  const heights = all.map((p) => p.cm)
  const [low, high] = [Math.min(...heights), Math.max(...heights)]
  if (high - low > MOST_CM - LEAST_CM) return null
  const up = from(random, LEAST_CM - low, MOST_CM - high)
  const photos = all.map((p) => ({ day: p.day, cm: p.cm + up }))
  const lesson = PAIRS.some(([i, j]) => {
    const [a, b] = [photos[i], photos[j]]
    return a && b && inLesson(between(a, b))
  })
  return lesson ? null : photos
}
const partsOf = (photos: readonly Photo[]): readonly Average[] =>
  photos.slice(1).map((b, i) => between(photos[i] ?? b, b))

/** VW-27: how far apart the two best averages are. */
const APART: Readonly<Record<Step, readonly number[]>> = { 0: [3, 4, 5], 1: [2], 2: [1] }
const PLACES = NEIGHBORS.map((_, i) => i)
/** What a cell of levels 1, 2 and 4 asks for: where the right one is, and what it is among the others. */
interface Cell {
  readonly place: number
  readonly kind: Kind
}
const cells = (kinds: readonly Kind[]): readonly Cell[] =>
  PLACES.flatMap((place) => kinds.map((kind) => ({ place, kind })))
const CELLS = cells(KINDS)
/**
 * The slowest by 3 or more a day, with one stretch shorter in time that still grew less and another longer that grew more, needs
 * 13 days at least. So the easiest step has none, and the other two have twice as many.
 */
const SLOW_CELLS: Readonly<Record<Step, readonly Cell[]>> = {
  0: cells(['jump', 'time', 'jump', 'time']),
  1: cells(['jump', 'time', 'neither', 'neither']),
  2: cells(['jump', 'time', 'neither', 'neither']),
}

/** Speeds with the right one at its place and the next best `apart` from it. `sign` -1: the slowest, and all above it. */
function speedsFor(place: number, apart: number, sign: 1 | -1, random: RandomSource): number[] {
  const right = sign > 0 ? from(random, apart + 1, 12) : from(random, 1, 5)
  const next = right - sign * apart
  const others = PLACES.filter((i) => i !== place)
  const second = pick(random, others)
  return PLACES.map((i) =>
    i === place
      ? right
      : i === second
        ? next
        : sign > 0
          ? from(random, 1, next)
          : from(random, next, 12),
  )
}
const days = (random: RandomSource): number[] => PLACES.map(() => from(random, 1, 6))

function drawGrowing(
  ask: 'fastest' | 'slowest',
  step: Step,
  { place, kind }: Cell,
  random: RandomSource,
): PhotoRound | null {
  const least = ask === 'slowest'
  const speeds = speedsFor(place, pick(random, APART[step]), least ? -1 : 1, random)
  const photos = filmed(speeds, days(random), random)
  if (!photos) return null
  const parts = partsOf(photos)
  const mine = parts[place]
  const others = parts.filter((_, i) => i !== place)
  if (!mine || kindOf(mine, others, least) !== kind) return null
  if (isSecond(kind, mine, others, least, random)) return null
  return photoRound(ask === 'fastest' ? 1 : 2, ask, photos)
}
/** VW-21. `rush`: it also grows somewhere, faster than it ever shrinks. */
function drawShrinking(
  step: Step,
  { place, kind }: Cell,
  rush: boolean,
  random: RandomSource,
): PhotoRound | null {
  // Of two, one that is neither the bigger drop nor the quicker can't be the faster.
  // And of two, the quicker always has the second biggest drop, so there are few of those (HS-15).
  const two = kind === 'neither' ? 0 : kind === 'time' ? 0.08 : 0.25
  const falls = random() < two ? 2 : 3
  const speeds = speedsFor(place, pick(random, APART[step]), 1, random)
  const fastest = speeds[place] ?? 0
  const next = fastest - Math.max(...speeds.filter((_, i) => i !== place))
  const others = PLACES.filter((i) => i !== place)
  const grows = new Set<number>()
  while (grows.size < PLACES.length - falls) grows.add(pick(random, others))
  const signed = speeds.map((v, i) =>
    grows.has(i) ? (rush ? fastest + from(random, 1, 3) : from(random, 1, fastest)) : -v,
  )
  const fall = signed.filter((v, i) => v < 0 && i !== place).map((v) => -v)
  if (fastest - Math.max(...fall) !== next) return null
  if (Math.max(...signed) > fastest !== rush) return null
  const photos = filmed(signed, days(random), random)
  if (!photos) return null
  const parts = partsOf(photos)
  const mine = parts[place]
  const rest = parts.filter((p, i) => i !== place && p.up < 0)
  if (!mine || kindOf(mine, rest, false) !== kind) return null
  if (rest.length === 2 && isSecond(kind, mine, rest, false, random)) return null
  return photoRound(2, 'shrink', photos)
}

export const GOALS: readonly number[] = [2, 3, 4, 5, 6]
/** Two that aren't neighbors. */
const WIDER = PAIRS.filter(([i, j]) => j - i > 1)
/** VW-27: how many photos lie between the two, and at the last a pair that comes close. */
const WIDE: Readonly<Record<Step, readonly number[]>> = { 0: [1], 1: [2], 2: [1, 2, 3] }
function drawAverage(
  step: Step,
  [i, j]: readonly [number, number],
  goal: number,
  random: RandomSource,
): AverageRound | null {
  const photos = filmed(
    PLACES.map(() => from(random, 1, 12)),
    days(random),
    random,
  )
  const [a, b] = [photos?.[i], photos?.[j]]
  if (!photos || !a || !b || b.cm - a.cm !== goal * (b.day - a.day)) return null
  const round = averageRound(goal, photos)
  const right = answers(round)
  if (right.length < 1 || right.length > 2) return null
  if (right.some(([a = 0, b = 0]) => b - a === 1)) return null
  // The easier of two is no easier than its step says.
  if (step === 1 && right.some(([a = 0, b = 0]) => b - a === 2)) return null
  if (step === 2) {
    const near = PAIRS.some(([a, b]) => {
      const [p, q] = [photos[a], photos[b]]
      if (!p || !q) return false
      const off = Math.abs(q.cm - p.cm - goal * (q.day - p.day))
      return off > 0 && 2 * off <= q.day - p.day
    })
    if (!near) return null
  }
  return round
}

/** VW-27: how much steeper the steeper of the two is, from `least` on and under `most`, as fractions of the other. */
const STEEPER: Readonly<Record<Step, readonly [least: Average, most: Average]>> = {
  0: [
    { up: 3, over: 2 },
    { up: 10, over: 1 },
  ],
  1: [
    { up: 4, over: 3 },
    { up: 3, over: 2 },
  ],
  2: [
    { up: 6, over: 5 },
    { up: 4, over: 3 },
  ],
}
function drawCurve(
  ask: CurveRound['ask'],
  step: Step,
  { place, kind }: Cell,
  random: RandomSource,
): CurveRound | null {
  const parts = PLACES.map(() => ({ over: from(random, 1, 6), up: from(random, 1, 6) }))
  const mine = parts[place]
  const wide = parts.reduce((s, p) => s + p.over, 0)
  if (!mine || wide > GRID.along) return null
  const least = ask === 'flattest'
  const others = parts.filter((_, i) => i !== place)
  if (kindOf(mine, others, least) !== kind) return null
  if (isSecond(kind, mine, others, least, random)) return null
  const next = others.reduce((a, b) => (compare(b, a) > 0 !== least ? b : a))
  const [steep, flat] = least ? [next, mine] : [mine, next]
  const times = { up: steep.up * flat.over, over: steep.over * flat.up }
  const [low, high] = STEEPER[step]
  if (compare(times, low) < 0 || compare(times, high) >= 0) return null
  const dots = dotted(parts)
  return dots && peaksIn(dots, place, ask) ? curveRound(ask, dots) : null
}

/** VW-24: numbers to beat that are easy to say, over the day before and under the day itself. */
function goalsFor(before: number, day: number): readonly number[] {
  const all = Array.from({ length: day - before - 1 }, (_, i) => before + 1 + i)
  for (const by of [50, 10, 5]) {
    const some = all.filter((v) => v % by === 0)
    if (some.length > 0) return some
  }
  return all
}
const double = (start: number): Rule => ({ kind: 'double', start })
const square = (times: number, plus: number): Rule => ({ kind: 'square', times, plus })
/** So many centimeters in one day are enough, even here. */
const MOST_GOAL = 200
/** The rules of each step, and on which days it can first be. */
const RULES: Readonly<Record<Step, readonly (readonly [rule: Rule, latest: number])[]>> = {
  0: [2, 3, 4, 5].map((start) => [double(start), 7]),
  1: [
    ...[2, 3, 5, 7].map((plus) => [square(1, plus), 7] as const),
    ...[3, 5, 8, 9].map((plus) => [square(2, plus), 7] as const),
  ],
  2: [
    ...[6, 7, 8, 9].map((start) => [double(start), 4] as const),
    ...[3, 4, 5, 6].flatMap((times) => [10, 12].map((plus) => [square(times, plus), 7] as const)),
  ],
}

interface Pool {
  readonly all: readonly Vine[]
  readonly steps: Readonly<Record<Step, readonly Vine[]>>
}
type Draw = (random: RandomSource) => Vine | null
/** What a step draws, and how many of each. */
function drawsOf(level: 1 | 2 | 3 | 4, step: Step): { draws: readonly Draw[]; each: number } {
  switch (level) {
    case 1:
      return { draws: CELLS.map((c) => (r) => drawGrowing('fastest', step, c, r)), each: 5 }
    case 2:
      return {
        draws: [
          ...[...SLOW_CELLS[step], ...SLOW_CELLS[step]].map(
            (c): Draw =>
              (r) =>
                drawGrowing('slowest', step, c, r),
          ),
          ...[true, false].flatMap((rush) =>
            CELLS.map(
              (c): Draw =>
                (r) =>
                  drawShrinking(step, c, rush, r),
            ),
          ),
        ],
        each: 1,
      }
    case 3: {
      const wide = WIDER.filter(([i, j]) => WIDE[step].includes(j - i - 1))
      return {
        draws: wide.flatMap((p) =>
          GOALS.map(
            (goal): Draw =>
              (r) =>
                drawAverage(step, p, goal, r),
          ),
        ),
        each: 12 / wide.length,
      }
    }
    case 4:
      return {
        draws: CELLS.flatMap((c): Draw[] => [
          (r) => drawCurve('steepest', step, c, r),
          (r) => drawCurve('flattest', step, c, r),
        ]),
        each: 2,
      }
  }
}
/** Far more than any of them has ever needed: a build that can't fill a level says so at once, and never hangs. */
const TRIES = 200_000

function fill(level: Level): Pool {
  const random = seededRandom(9100 + level)
  const first = FIRST[level]
  const seen = new Map<string, Vine>([[first.id, first]])
  const keep = (round: Vine): Vine[] => {
    if (seen.has(round.id)) return []
    seen.set(round.id, round)
    return [round]
  }
  const some = (step: Step): Vine[] => {
    if (level === 5) {
      return RULES[step].flatMap(([rule, latest]) =>
        rulesFor(rule, latest, random).flatMap((r) => keep(r)),
      )
    }
    const { draws, each } = drawsOf(level, step)
    return draws.flatMap((draw) => {
      const mine: Vine[] = []
      for (let i = 0; mine.length < each; i++) {
        if (i > TRIES) throw new Error(`level ${String(level)} has too few rounds`)
        const round = draw(random)
        if (round) mine.push(...keep(round))
      }
      return mine
    })
  }
  const [a = [], b = [], c = []] = STEPS.map(some)
  return { all: [...seen.values()], steps: { 0: a, 1: b, 2: c } }
}
/** One round for every day it can first be, but the first of all, which would be no question. */
function rulesFor(rule: Rule, latest: number, random: RandomSource): RuleRound[] {
  return Array.from({ length: latest }, (_, i) => i + 1).flatMap((day) => {
    const goals = goalsFor(growth(rule, day - 1), growth(rule, day)).filter((v) => v <= MOST_GOAL)
    return goals.length > 0 ? [ruleRound(rule, pick(random, goals))] : []
  })
}

const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}
export const ROUNDS: Rounds<Vine> & Required<Pick<Rounds<Vine>, 'among'>> = {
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
