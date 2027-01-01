// specs/stalls/w04-lighthouse.md §2 to §4: where each boat calls from, and what a flash finds. Everything is a whole number of degrees,
// counted the way a clock goes from the top of the dial, where the pier is.
import { LEVELS, type Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** LH-12: who may be lost. */
export const KINDS = [
  'tug',
  'duck',
  'sail',
  'canoe',
  'sub',
  'ferry',
  'raft',
  'whale',
  'paper',
  'bath',
  'teacup',
  'longship',
] as const
export type Kind = (typeof KINDS)[number]
export type Part = readonly [n: number, d: number]
export interface Call {
  /** How far to turn: 5 to 360. */
  readonly turn: number
  /** Said as a part of a full turn, and otherwise in degrees. */
  readonly part: Part | null
  /** LH-19: against the clock. */
  readonly back: boolean
  /** Where the boat is on the dial: 0 to 359. */
  readonly at: number
  readonly who: Kind
}
export interface Job {
  readonly id: string
  readonly level: Level
  /** How wide the beam is, and how far apart the dial's marks are. */
  readonly beam: number
  readonly marks: number
  /** Where every turn starts: the pier at 0, or the red buoy. */
  readonly from: number
  readonly calls: readonly [Call, Call, Call]
}
export const FULL = 360
/** LH-03: the lamp goes round so many degrees at a time. */
export const STEP = 5
/** LH-19: where the red buoy can be, with room for its number and its sign. */
export const BUOYS: readonly number[] = [
  30, 40, 50, 60, 120, 130, 140, 220, 230, 240, 300, 310, 320,
]

/** A place on the dial, whatever number of degrees it is given as. */
export const onDial = (deg: number): number => ((deg % FULL) + FULL) % FULL
/** How far apart two places on the dial are, the shorter way. */
export const apart = (a: number, b: number): number => {
  const d = onDial(a - b)
  return Math.min(d, FULL - d)
}
/** LH-09. */
export const finds = (job: Job, call: Call, turned: number): boolean =>
  apart(job.from + turned, call.at) <= job.beam / 2

// ── what the player has done ──
export interface Work {
  /** How many boats have been found. */
  readonly found: number
  /**
   * How far the lamp is turned from where the turn starts. From the pier it is 0 to 360, and all the way round is 360. From the
   * buoy a turn against the clock is less than 0.
   */
  readonly turned: number
  /** LH-07: where the player has looked for the boat that calls now, as places on the dial. */
  readonly looked: readonly number[]
  /** LH-11: every flash in this round that missed. */
  readonly missed: number
}
export const START: Work = Object.freeze({
  found: 0,
  turned: 0,
  looked: Object.freeze([]),
  missed: 0,
})
/** More than these the sea doesn't show: it is clear by then. */
export const MOST_LOOKED = 18
const whole = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi
/** What was kept, if it is something this round can have (SH-50). */
export function read(was: unknown, job: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { found, turned, looked, missed } = was as Record<string, unknown>
  if (!whole(found, 0, 2) || !whole(turned, job.from ? 5 - FULL : 0, FULL) || turned % STEP)
    return null
  if (!Array.isArray(looked) || looked.length > MOST_LOOKED) return null
  if (!looked.every((d) => whole(d, 0, FULL - 1)) || !whole(missed, looked.length, 9999))
    return null
  return { found, turned, looked: looked as number[], missed }
}
/**
 * LH-03: the lamp to a place on the dial. From the pier it is counted on, and coming round to the pier again is a full turn. From the
 * buoy it is counted the way the lamp goes to get there, the shorter one.
 */
export function turnTo(job: Job, was: number, place: number): number {
  const to = onDial(Math.round(place / STEP) * STEP)
  if (!job.from) return to === 0 && was > FULL / 2 ? FULL : to
  const by = onDial(to - job.from - was)
  const now = was + (by > FULL / 2 ? by - FULL : by)
  return Math.abs(now) >= FULL ? now - Math.sign(now) * FULL : now
}
/** LH-11. */
export const countsFor = ({ missed }: Work): 'right' | 'miss' | 'nothing' =>
  missed <= 1 ? 'right' : missed >= 3 ? 'miss' : 'nothing'

// ── the rounds ──
/** Mixes an id into a number, the same in every build. */
function mix(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
  return (h ^ (h >>> 13)) >>> 0
}
const LOOKS: Readonly<Record<Level, { readonly beam: number; readonly marks: number }>> = {
  1: { beam: 40, marks: 30 },
  2: { beam: 40, marks: 30 },
  3: { beam: 40, marks: 30 },
  4: { beam: 20, marks: 10 },
  5: { beam: 20, marks: 10 },
}
/** A round's id is its level, the buoy's place where it has one, and the three calls: "5:30:90,170,-50". */
function jobOf(level: Level, from: number, said: readonly string[], who?: readonly Kind[]): Job {
  const id = `${String(level)}:${from ? `${String(from)}:` : ''}${said.join()}`
  const kinds = who ?? KINDS.toSorted((a, b) => mix(id + a) - mix(id + b))
  const call = (i: number): Call => {
    const [n = 0, d] = (said[i] ?? '').split('/').map(Number)
    const turn = d ? (n * FULL) / d : Math.abs(n)
    const back = n < 0
    return {
      turn,
      part: d ? [n, d] : null,
      back,
      at: onDial(from + (back ? -turn : turn)),
      who: kinds[i] ?? 'tug',
    }
  }
  return { id, level, from, ...LOOKS[level], calls: [call(0), call(1), call(2)] }
}
type Three = readonly [string, string, string]
/** The three orders that begin with each of three, one of them each time, so that a pool has every order in it. */
const turnedBy = ([a, b, c]: Three): Three => {
  const all: readonly Three[] = [
    [a, b, c],
    [a, c, b],
    [b, a, c],
    [b, c, a],
    [c, a, b],
    [c, b, a],
  ]
  return all[mix(`${a} ${b} ${c}`) % 6] ?? [a, b, c]
}
/** So many of them, the same ones in every build. */
const some = <T>(all: readonly T[], most: number): readonly T[] =>
  all.toSorted((a, b) => mix(String(a)) - mix(String(b))).slice(0, most)
/** Every three of a list, in its order, no two nearer than so many degrees. */
function threes(all: readonly number[], far: number): (readonly [number, number, number])[] {
  const out: (readonly [number, number, number])[] = []
  for (const [i, a] of all.entries())
    for (const [j, b] of all.entries())
      for (const c of all.slice(j + 1))
        if (j > i && apart(a, b) >= far && apart(b, c) >= far && apart(a, c) >= far)
          out.push([a, b, c])
  return out
}
const steps = (from: number, to: number, by: number): number[] =>
  Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by)

/** LH-15: no boat says what another in its round says. */
function parts(): readonly Three[] {
  const q = ['1/4', '1/2', '3/4'] as const
  return q.flatMap((a) =>
    q
      .filter((b) => b !== a)
      .flatMap((b): Three[] =>
        [...q.filter((c) => c !== a && c !== b), '1/1'].map((c) => [a, b, c]),
      ),
  )
}
/** LH-16. */
export const PARTS_2: readonly string[] = ['1/12', '1/8', '1/6', '1/3', '3/8']
const DEGREES_2: readonly string[] = ['45', '90', '180', '270']
const degOf = (s: string): number => {
  const [n = 0, d] = s.split('/').map(Number)
  return d ? (n * FULL) / d : n
}
function mixed(): readonly Three[] {
  const out: Three[] = []
  for (const [i, a] of PARTS_2.entries())
    for (const b of PARTS_2.slice(i + 1))
      for (const c of DEGREES_2) {
        const [x, y, z] = [degOf(a), degOf(b), degOf(c)]
        if (apart(x, y) >= 30 && apart(y, z) >= 30 && apart(x, z) >= 30)
          out.push(turnedBy([a, b, c]))
      }
  return out
}
const asSaid = (t: readonly [number, number, number]): Three =>
  turnedBy([String(t[0]), String(t[1]), String(t[2])])
/** LH-17, LH-18. */
const thirties = (): readonly Three[] =>
  threes(steps(30, 330, 30), 60)
    .filter((t) => t.filter((d) => d % 90 === 0).length <= 1)
    .map(asSaid)
const tens = (): readonly Three[] =>
  some(
    threes(
      steps(20, 340, 10).filter((d) => d % 30 !== 0),
      50,
    ),
    80,
  ).map(asSaid)
/** LH-19. */
function buoys(): readonly (readonly [number, Three])[] {
  const ways = steps(30, 170, 10).flatMap((t) => [t, -t])
  return BUOYS.flatMap((from) => {
    const fair = ways.filter(
      (w) =>
        // Counted from the pier, or the other way round, it is somewhere else.
        apart(from + w, Math.abs(w)) >= 30 &&
        apart(from + w, w) >= 30 &&
        apart(from + w, from - w) >= 30 &&
        // By the pier it would be found too soon.
        apart(from + w, 0) >= 20,
    )
    return some(
      threes(fair, 0).filter(([a, b, c]) => {
        const back = [a, b, c].filter((w) => w < 0).length
        const sizes = new Set([a, b, c].map(Math.abs)).size
        return (
          (back === 1 || back === 2) &&
          sizes === 3 &&
          apart(a, b) >= 40 &&
          apart(b, c) >= 40 &&
          apart(a, c) >= 40
        )
      }),
      7,
    ).map((t) => [from, asSaid(t)] as const)
  })
}

const FIRST: Readonly<Record<Level, Job>> = {
  1: jobOf(1, 0, ['1/4', '1/2', '3/4'], ['tug', 'duck', 'sail']),
  2: jobOf(2, 0, ['90', '1/3', '1/8'], ['canoe', 'bath', 'ferry']),
  3: jobOf(3, 0, ['30', '120', '300'], ['raft', 'sub', 'whale']),
  4: jobOf(4, 0, ['40', '130', '250'], ['teacup', 'longship', 'paper']),
  5: jobOf(5, 30, ['90', '170', '-50'], ['whale', 'tug', 'bath']),
}
const pools = new Map<Level, readonly Job[]>()
function pool(level: Level): readonly Job[] {
  const was = pools.get(level)
  if (was) return was
  const made =
    level === 5
      ? buoys().map(([from, t]) => jobOf(5, from, t))
      : (level === 1 ? parts() : level === 2 ? mixed() : level === 3 ? thirties() : tens()).map(
          (t) => jobOf(level, 0, t),
        )
  const all = [FIRST[level], ...made.filter((j) => j.id !== FIRST[level].id)]
  pools.set(level, all)
  return all
}
export const firstOf = (level: Level): Job => FIRST[level]
const sayOf = (c: Call): string => `${String(c.part)} ${String(c.turn)} ${String(c.back)}`
export const ROUNDS: Rounds<Job> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool,
  /** LH-20: another first call than the last round’s, and at most one of the same boats. */
  among(level, _climb, lastId) {
    const last = LEVELS.flatMap((l) => pool(l)).find((j) => j.id === lastId)
    if (!last) return pool(level)
    const crew = last.calls.map((c) => c.who)
    const others = pool(level).filter((j) => sayOf(j.calls[0]) !== sayOf(last.calls[0]))
    const fresh = others.filter((j) => j.calls.filter((c) => crew.includes(c.who)).length <= 1)
    return fresh.length > 4 ? fresh : others
  },
}
