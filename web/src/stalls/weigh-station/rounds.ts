// specs/stalls/w04-weigh-station.md §4: where the trucks are stuck, and the dips on their roads. Everything is a whole number of
// markers, so which way a truck rolls is worked out exactly.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export interface Road {
  /** There is a dip at every multiple of this. */
  readonly step: number
  /** The first dip's number, and how many dips the road shows (WS-15). */
  readonly first: number
  readonly dips: number
}
export interface Truck {
  readonly at: number
  /** Which of the round's roads it is on. */
  readonly road: number
}
export interface Stuck {
  readonly id: string
  readonly roads: readonly Road[]
  readonly trucks: readonly Truck[]
  /** WS-05: whether every hilltop has its sign. */
  readonly tops: boolean
}

/** WS-05: the number of the dip a truck rolls to. One on the very top rolls on. */
export const rollsTo = (at: number, step: number): number =>
  Math.floor((2 * at + step) / (2 * step)) * step
/** Which side of the top it is on: before it, on it, or past it. */
export const side = (at: number, step: number): -1 | 0 | 1 =>
  Math.sign(2 * (at % step) - step) as -1 | 0 | 1
export const topOf = (at: number, step: number): number => at - (at % step) + step / 2
/** How far a truck is from the nearest top, against the way between two dips: what makes one hard. */
const near = (at: number, step: number): number => Math.abs(2 * (at % step) - step) / step

export const stepOf = (s: Stuck, i: number): number => roadOf(s, i).step
export function roadOf(s: Stuck, i: number): Road {
  const road = s.roads[s.trucks[i]?.road ?? 0]
  if (!road) throw new Error('no such road')
  return road
}
export const dipsOf = (r: Road): number[] =>
  Array.from({ length: r.dips }, (_, k) => r.first + k * r.step)
/** For every truck, whether its tow truck waits where it rolls to. */
export const caught = (s: Stuck, to: readonly (number | null)[]): boolean[] =>
  s.trucks.map((t, i) => to[i] === rollsTo(t.at, stepOf(s, i)))
/** WS-10: the one whose hill is shown: the first that got away, or else the one nearest a top. */
export function shown(s: Stuck, ok: readonly boolean[]): number {
  const lost = ok.indexOf(false)
  if (lost >= 0) return lost
  const all = s.trucks.map((t, i) => near(t.at, stepOf(s, i)))
  return all.indexOf(Math.min(...all))
}

/** WS-15: a road with room for these trucks: the dips on either side of each, and at least one more. */
export function roadFor(step: number, at: readonly number[]): Road | null {
  const lo = Math.floor(Math.min(...at) / step)
  const hi = Math.floor(Math.max(...at) / step) + 1
  const need = hi - lo + 1
  if (need > 5) return null
  const dips = need > 4 ? 6 : 5
  // Where the ones to spare go is no clue: it is different from round to round, and always the same for one.
  const spare = dips - need
  const before = at.reduce((sum, v) => sum + v * 7 + Math.floor(v / 10), 0) % (spare + 1)
  // No road starts at 0, and none runs on into numbers with one more digit than it needs.
  const most = step === 10_000 ? 9 : lo < 10 ? 10 : Infinity
  return { step, first: Math.max(1, Math.min(lo - before, most - dips + 1)) * step, dips }
}

const make = (id: string, step: number, at: readonly number[], level: Level): Stuck | null => {
  const road = roadFor(step, at)
  return (
    road &&
    Object.freeze({
      id,
      roads: [road],
      trucks: at.map((v) => ({ at: v, road: 0 })),
      tops: level === 4,
    })
  )
}
const THREE = [10_000, 1000, 100] as const
const threeRoads = (at: number): Stuck =>
  Object.freeze({
    id: String(at),
    roads: THREE.map((step) => roadFor(step, [at])).filter((r) => r !== null),
    trucks: THREE.map((_, road) => ({ at, road })),
    tops: true,
  })

/** WS-17: one goes each way. WS-19: each is seen to roll, and none stands in another's way. */
function fair(step: number, at: readonly number[]): boolean {
  const back = at.map((v) => side(v, step) < 0)
  if (!back.includes(true) || !back.includes(false)) return false
  if (at.some((v) => near(v, step) > 0.8)) return false
  return at.every((a, i) =>
    at.slice(i + 1).every((b) => {
      if (Math.abs(a - b) * 2 < step) return false
      return rollsTo(a, step) !== rollsTo(b, step) || side(a, step) < 0 !== side(b, step) < 0
    }),
  )
}
const from = (random: RandomSource, lo: number, hi: number): number =>
  lo + Math.floor(random() * (hi - lo + 1))
/** WS-23. */
const LESSON = [362, 350]

/** So many markers past a dip, for one truck of a level. */
function past(random: RandomSource, level: 1 | 2 | 3 | 4, step: number, i: number): number {
  if (level === 1) {
    const r = from(random, 1, 3) * 10 + (random() < 0.5 ? from(random, 1, 9) : 0)
    return random() < 0.5 ? r : 100 - r
  }
  if (level === 4 && i === 0) return step / 2
  if (step === 100) return i === 1 && level === 4 ? from(random, 43, 49) : from(random, 10, 90)
  // Rounding a bit at a time goes the wrong way with these.
  if (i === 1) return from(random, 450, 499)
  return random() < 0.5 ? from(random, 11, 89) * 10 : from(random, 100, 900)
}
function draws(level: 1 | 2 | 3 | 4, random: RandomSource): Stuck | null {
  const step = level === 2 || (level === 4 && random() < 0.5) ? 1000 : 100
  const low = step === 1000 || level === 1 ? from(random, 1, 6) : from(random, 11, 95)
  const at = Array.from(
    { length: 3 },
    (_, i) => (low + from(random, 0, 3)) * step + past(random, level, step, i),
  ).toSorted((a, b) => a - b)
  if (at.some((v) => LESSON.includes(v) || v >= (level === 1 ? 940 : 9900))) return null
  if (!fair(step, at)) return null
  if (level < 4 && at.some((v) => side(v, step) === 0)) return null
  if (level === 3 && !at.some((v) => rollsTo(v, 100) % 1000 === 0)) return null
  if (level === 4 && at.filter((v) => side(v, step) === 0).length !== 1) return null
  return make(`${String(step)}:${at.join(',')}`, step, at, level)
}
function five(random: RandomSource): Stuck | null {
  const at = from(random, 110, 889) * 100 + (random() < 0.25 ? 50 : from(random, 10, 90))
  const to = THREE.map((step) => rollsTo(at, step))
  if (new Set(to).size < 3) return null
  if (THREE.some((step) => near(at, step) > 0.8)) return null
  const back = THREE.map((step) => side(at, step) < 0)
  return back.includes(true) && back.includes(false) ? threeRoads(at) : null
}

const FIXED: Readonly<Record<Level, string>> = {
  1: '100:230,370,480',
  2: '1000:2300,3482,5810',
  3: '100:3649,3782,3962',
  4: '1000:2500,3499,4250',
  5: '47362',
}
const MANY = 160
function rounds(level: Level): readonly Stuck[] {
  const id = FIXED[level]
  const [step = '', list = ''] = id.split(':')
  const first =
    level === 5
      ? threeRoads(Number(id))
      : make(id, Number(step), list.split(',').map(Number), level)
  const all = new Map<string, Stuck>(first ? [[id, first]] : [])
  const random = seededRandom(4000 + level)
  while (all.size < MANY) {
    const s = level === 5 ? five(random) : draws(level, random)
    if (s) all.set(s.id, s)
  }
  return [...all.values()]
}
const pools = new Map<Level, readonly Stuck[]>()
export const ROUNDS: Rounds<Stuck> = {
  fixed: FIXED,
  pool(level) {
    const kept = pools.get(level) ?? rounds(level)
    pools.set(level, kept)
    return kept
  },
}
