// specs/stalls/w04-clock-tower.md §2 to §4: when the clock is to ring, and what makes it ring then. Everything is a whole number
// of minutes on a face with 60 of them, so past 60 it begins again at 1.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** What goes on the axle: a cog that adds as many minutes as it has teeth, or arms that multiply (CL-17). */
export interface Cog {
  readonly by: 'add' | 'times'
  readonly n: number
}
export interface Rule {
  readonly start: number
  readonly cog: Cog
}
/** Levels 1 to 3: the minutes on the card, and what is on the rack. */
export interface Ring extends Rule {
  readonly kind: 'ring'
  readonly id: string
  readonly want: readonly number[]
  /** Which of them can't be read (CL-16). */
  readonly smudged: readonly number[]
  readonly rack: readonly Cog[]
}
/** Level 4 (CL-18). */
export interface Nests extends Rule {
  readonly kind: 'nests'
  readonly id: string
  readonly nests: readonly number[]
}
/** Level 5 (CL-19): the two bells' rules, and the first minute when both ring. */
export interface Meet {
  readonly kind: 'meet'
  readonly id: string
  readonly bells: readonly [Rule, Rule]
  readonly at: number
}
export type Job = Ring | Nests | Meet

export const FACE = 60
/** A number of minutes from the top as a mark on the face, 1 to 60. */
export const onFace = (v: number): number => ((((v - 1) % FACE) + FACE) % FACE) + 1
export const nextOf = (v: number, { by, n }: Cog): number => onFace(by === 'add' ? v + n : v * n)
/** Where the clock rings: `many` times from its start on. */
export function rings({ start, cog }: Rule, many: number): number[] {
  const out = [start]
  while (out.length < many) out.push(nextOf(out.at(-1) ?? start, cog))
  return out.slice(0, many)
}
/** CL-17: how many of so many rings come before the hand goes past the top. What is done from each to the next is true only for them. */
export function beforeTop({ start, cog }: Rule, many: number): number {
  let [v, count] = [start, 1]
  while (count < many) {
    v = cog.by === 'add' ? v + cog.n : v * cog.n
    if (v > FACE) break
    count++
  }
  return count
}
/** Every minute up to `last` at which an adding clock rings. */
export const ringsTo = ({ start, cog }: Rule, last: number): number[] =>
  Array.from(
    { length: Math.max(0, Math.floor((last - start) / cog.n) + 1) },
    (_, i) => start + i * cog.n,
  )
export const ringsAt = ({ start, cog }: Rule, at: number): boolean =>
  at >= start && (at - start) % cog.n === 0

/** CL-10: the first place where what rang isn't what was asked for, or -1. */
export const partsAt = (job: Ring, rang: readonly number[]): number =>
  job.want.findIndex((v, i) => rang[i] !== v)
export const quiet = (job: Nests): number => job.nests.findIndex((at) => !ringsAt(job, at))
export type Verdict = 'both' | 'before' | 'one' | 'none'
/** CL-19: what happens at the minute with the flag. */
export function verdict({ bells: [a, b], at }: Meet, flag: number): Verdict {
  const [x, y] = [ringsAt(a, flag), ringsAt(b, flag)]
  if (x && y) return flag === at ? 'both' : 'before'
  return x || y ? 'one' : 'none'
}

// ── the rounds ──
const add = (n: number): Cog => ({ by: 'add', n })
const times = (n: number): Cog => ({ by: 'times', n })
const same = (a: Cog, b: Cog): boolean => a.by === b.by && a.n === b.n
/** In order, with the arms at the end: where the right one is says nothing. */
const sorted = (rack: readonly Cog[]): Cog[] =>
  rack.toSorted((a, b) => (a.by === b.by ? a.n - b.n : a.by === 'add' ? -1 : 1))
function four(first: readonly Cog[], more: readonly Cog[]): Cog[] {
  const out: Cog[] = []
  for (const c of [...first, ...more])
    if (out.length < 4 && c.n >= 1 && c.n <= 12 && !out.some((o) => same(o, c))) out.push(c)
  return sorted(out)
}
/** CL-23: the lessons' own patterns. */
const LESSON = (start: number, cog: Cog): boolean =>
  start === 2 && (same(cog, add(5)) || same(cog, times(2)))

/** CL-15: the first of four is right, the next a tooth off, the third as many teeth as the first number. */
function ringJob(start: number, d: number, smudged: readonly number[], up: boolean): Ring {
  const [near, far] = up ? [d + 1, d - 1] : [d - 1, d + 1]
  return Object.freeze({
    kind: 'ring',
    id: `${String(start)}+${String(d)}${smudged.length ? `_${smudged.join('')}` : ''}`,
    start,
    cog: add(d),
    want: rings({ start, cog: add(d) }, 5),
    smudged,
    // Where numbers are missing, what lies between two that aren't next to each other is there as well.
    rack: four(
      [add(d), add(near), add(start), ...(smudged.length ? [add(2 * d)] : [])],
      [add(far), add(d + 2), add(d - 2)],
    ),
  })
}
/** CL-17: both the cogs that fit the first two numbers, the other arms, and a cog a tooth off. */
function mixedJob(start: number, m: number, multiply: boolean): Ring {
  const d = start * (m - 1)
  const cog = multiply ? times(m) : add(d)
  return Object.freeze({
    kind: 'ring',
    id: `${String(start)}${multiply ? 'x' : '+'}${String(multiply ? m : d)}`,
    start,
    cog,
    want: rings({ start, cog }, 4),
    smudged: [],
    rack: sorted([add(d), times(2), times(3), add(d + (d === 12 || d % 2 ? -1 : 1) || 2)]),
  })
}
const FIVE = Array.from({ length: 12 }, (_, i) => i + 1)
const THREE_TO_NINE = [3, 4, 5, 6, 7, 8, 9]
/** CL-16: what is smudged always leaves one gap of a single number between two that can be read. */
const SMUDGES: readonly (readonly number[])[] = [
  [1, 3],
  [1, 3],
  [1, 4],
  [2, 4],
]

function plain(level: 1 | 2, random: RandomSource): Ring[] {
  const out: Ring[] = []
  for (const start of FIVE)
    for (const d of THREE_TO_NINE) {
      const [up, which] = [random() < 0.5, Math.floor(random() * SMUDGES.length)]
      if (start + 4 * d > FACE || LESSON(start, add(d))) continue
      // Level 1's numbers would be the ones on the face.
      if (level === 1 && start % 5 === 0 && d % 5 === 0) continue
      const fixed = level === 2 && start === 4 && d === 6
      const smudged = level === 1 ? [] : ((fixed ? SMUDGES[0] : SMUDGES[which]) ?? [])
      out.push(ringJob(start, d, smudged, up))
    }
  return out
}
function mixed(): Ring[] {
  const [grows, adds]: [Ring[], Ring[]] = [[], []]
  for (const m of [2, 3])
    for (const start of FIVE) {
      const d = start * (m - 1)
      if (start * m ** 3 <= FACE && !LESSON(start, times(m))) grows.push(mixedJob(start, m, true))
      if (d <= 12 && start + 3 * d <= FACE && !LESSON(start, add(d)))
        adds.push(mixedJob(start, m, false))
    }
  // As many of one as of the other: the adding ones nearest in size to those that multiply.
  const size = (j: Ring): number => Math.abs((j.want[3] ?? 0) - 24)
  return [...grows, ...adds.toSorted((a, b) => size(a) - size(b)).slice(0, grows.length)]
}

/** Whole minutes from `lo` to `hi`. */
const from = (random: RandomSource, lo: number, hi: number): number =>
  lo + Math.floor(random() * (hi - lo + 1))
/** CL-18: no nest is nearer than this to the next: that is 48 px and more, on a small phone too. None is under the bell. */
export const APART = 5
const LAST_NEST = 52
const nestsJob = (start: number, d: number, nests: readonly number[]): Nests =>
  Object.freeze({
    kind: 'nests',
    id: `${String(start)}+${String(d)}:${nests.join(',')}`,
    start,
    cog: add(d),
    nests,
  })
function nestsRound(random: RandomSource): Nests | null {
  const [start, d] = [from(random, 1, 12), from(random, 3, 8)]
  if (LESSON(start, add(d))) return null
  const first = start + 4 * d
  const rung: number[] = []
  for (let at = first; at <= LAST_NEST; at += d) rung.push(at)
  if (rung.length < 3 || first + 3 * APART > LAST_NEST) return null
  const nests = new Set<number>()
  while (nests.size < 3) nests.add(rung[from(random, 0, rung.length - 1)] ?? first)
  const still = from(random, first + 1, LAST_NEST)
  if ((still - start) % d === 0) return null
  const all = [...nests, still].toSorted((a, b) => a - b)
  if (all.some((at, i) => i > 0 && at - (all[i - 1] ?? 0) < APART)) return null
  return nestsJob(start, d, all)
}

const meetJob = (a: Rule, b: Rule, at: number): Meet => {
  const id = [a, b].map((r) => `${String(r.start)}+${String(r.cog.n)}`).join('&')
  const bells: Meet['bells'] = [a, b]
  return Object.freeze({ kind: 'meet', id, bells, at })
}
/** The first minute when both ring, if there is one on the face. */
export function meets(a: Rule, b: Rule): number | null {
  for (let at = Math.max(a.start, b.start); at <= FACE; at++)
    if (ringsAt(a, at) && ringsAt(b, at)) return at
  return null
}
function meetRound(random: RandomSource): Meet | null {
  const rule = (): Rule => ({ start: from(random, 1, 12), cog: add(from(random, 3, 9)) })
  const [a, b] = [rule(), rule()]
  if (a.cog.n === b.cog.n || LESSON(a.start, a.cog) || LESSON(b.start, b.cog)) return null
  const at = meets(a, b)
  if (at === null || at > 40) return null
  // Not at one of the first three, which are marked on the rim.
  if ([a, b].some((r) => at <= r.start + 2 * r.cog.n)) return null
  return meetJob(a, b, at)
}

const FIXED: Readonly<Record<Level, string>> = {
  1: '3+4',
  2: '4+6_13',
  3: '3x2',
  4: '3+4:23,28,35,43',
  5: '3+4&4+5',
}
const MANY = 140
function drawn<J extends Job>(first: J, draw: () => J | null): J[] {
  const all = new Map<string, J>([[first.id, first]])
  while (all.size < MANY) {
    const j = draw()
    if (j) all.set(j.id, j)
  }
  return [...all.values()]
}
function rounds(level: Level): readonly Job[] {
  const random = seededRandom(7100 + level)
  if (level < 3) return plain(level as 1 | 2, random)
  if (level === 3) return mixed()
  if (level === 4) return drawn(nestsJob(3, 4, [23, 28, 35, 43]), () => nestsRound(random))
  const [a, b]: readonly [Rule, Rule] = [
    { start: 3, cog: add(4) },
    { start: 4, cog: add(5) },
  ]
  return drawn<Meet>(meetJob(a, b, 19), () => meetRound(random))
}
const pools = new Map<Level, readonly Job[]>()
function poolOf(level: Level): readonly Job[] {
  const kept = pools.get(level) ?? rounds(level)
  pools.set(level, kept)
  return kept
}
/** CL-25: a round is never one of the four before it. */
export const NOT_FOR = 5
/** Each level's rounds are dealt into so many piles, which are drawn from in turn. */
export function pileOf(level: Level, i: number): number {
  // Level 3's are in two halves: each pile has as many that multiply as that add, so which comes next can't be told.
  return (level === 3 ? i % (poolOf(3).length / 2) : i) % NOT_FOR
}
export const ROUNDS: Rounds<Job> = {
  fixed: FIXED,
  pool: poolOf,
  among(level, _climb, lastId) {
    const pool = poolOf(level)
    const last = pool.findIndex((j) => j.id === lastId)
    if (last < 0) return pool
    const next = (pileOf(level, last) + 1) % NOT_FOR
    return pool.filter((_, i) => pileOf(level, i) === next)
  },
}
