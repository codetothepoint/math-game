// specs/stalls/w04-bakery.md §15 (BK-90, BK-91): the Bakery's state as text, for the saved game to
// keep under its stall id. Version 4 is build v2's; versions 1 to 3 are build v1's and are read once
// (their teaching flags dropped, level 3 read as 2). Anything else reads as null, and whoever holds
// the text keeps it aside before starting fresh.
import { frac, equals, compare, toText, type Fraction } from './fraction.ts'
import { ALL_ROUNDS, LEVELS, MEASURES, type Level, type MeasureId } from './rounds.ts'
import { isDay } from '../../shared/day.ts'
import type { Origin } from './equation.ts'
import {
  boardOf,
  type BakeryState,
  type Counts,
  type DayCheck,
  type Stars,
  type Unfinished,
} from './progress.ts'
import { totalOf } from './result.ts'
import { SLATE_LINES, type SlateLine } from './slate.ts'

const VERSION = 4

type Pair = readonly [number, number]
const pair = (f: Fraction): Pair => [f.n, f.d]

export function serializeState(s: BakeryState): string {
  const u = s.unfinished
  return JSON.stringify({
    v: VERSION,
    ...s,
    slate: s.slate.map((l) => ({ left: pair(l.left), right: l.right.map(pair) })),
    unfinished: u && {
      level: u.round.level,
      job: u.round.job,
      story: u.round.story,
      fixed: u.fixed,
      counts: u.counts,
      terms: u.written.terms,
      pluses: u.written.pluses,
    },
  })
}

type Obj = Record<string, unknown>

function obj(x: unknown): Obj {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new Error('not an object')
  return x as Obj
}

function list(x: unknown): unknown[] {
  if (!Array.isArray(x)) throw new Error('not a list')
  return x
}

function count(x: unknown, most = Number.MAX_SAFE_INTEGER): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0 || x > most)
    throw new Error('bad count')
  return x
}

function bool(x: unknown): boolean {
  if (typeof x !== 'boolean') throw new Error('bad flag')
  return x
}

function oneOf<T>(x: unknown, all: readonly T[]): T {
  const found = all.find((a) => a === x)
  if (found === undefined) throw new Error('unknown value')
  return found
}

function fraction(x: unknown): Fraction {
  const [n, d, ...rest] = list(x)
  if (rest.length > 0) throw new Error('bad fraction')
  return frac(count(n), count(d))
}

function level(x: unknown): Level {
  return oneOf(x, LEVELS)
}

function line(left: Fraction, right: readonly Fraction[]): SlateLine {
  const measures = Object.keys(MEASURES) as MeasureId[]
  const sum =
    right.length === 1
      ? right[0]
      : totalOf(right.map((f) => oneOf(toText(f), measures) as MeasureId))
  if (!sum || left.n === 0 || !equals(left, sum)) throw new Error('bad slate line')
  return Object.freeze({ left, right: Object.freeze([...right]) })
}

function dayCheck(x: unknown): DayCheck | null {
  if (x === null) return null
  const o = obj(x)
  if (!isDay(o['day'])) throw new Error('bad day')
  return Object.freeze({
    day: o['day'],
    decide: oneOf(o['decide'], ['earn', 'keep'] as const),
    rounds: count(o['rounds'], 2),
  })
}

/** What every version stores the same way. */
function common(o: Obj) {
  const lastVisitDay = o['lastVisitDay']
  if (lastVisitDay !== null && !isDay(lastVisitDay)) throw new Error('bad day')
  return {
    climb: count(o['climb']),
    fall: count(o['fall']),
    hintMisses: count(o['hintMisses']),
    run: count(o['run']),
    stars: count(o['stars'], 3) as Stars,
    reachedLevel4: bool(o['reachedLevel4']),
    lastVisitDay,
  }
}

const COUNTS: readonly Counts[] = ['all', 'no level', 'nothing']
const ORIGINS: readonly Origin[] = ['given', 'placed']

/** An unfinished round that can't be read back is put away, not the whole state with it (BK-90). */
function unfinished(x: unknown): Unfinished | null {
  try {
    const o = obj(x)
    const at = level(o['level'])
    const fixed = bool(o['fixed'])
    const round = ALL_ROUNDS.find(
      (r) => r.level === at && r.job === o['job'] && r.story === o['story'],
    )
    if (!round) return null
    const terms = list(o['terms']).map((t) => {
      const [origin, pile] = list(t)
      if (pile !== null && typeof pile !== 'string') throw new Error('bad value')
      return [oneOf(origin, ORIGINS), pile] as const
    })
    const u: Unfinished = Object.freeze({
      round,
      fixed,
      counts: oneOf(o['counts'], COUNTS),
      written: { terms, pluses: list(o['pluses']).map((p) => oneOf(p, ORIGINS)) },
    })
    return boardOf(u) ? u : null
  } catch {
    return null
  }
}

function readV4(o: Obj): BakeryState {
  const slate = list(o['slate']).map((l) => {
    const { left, right } = obj(l)
    return line(fraction(left), list(right).map(fraction))
  })
  if (slate.length > SLATE_LINES) throw new Error('bad slate')
  const met = list(o['met']).map(level)
  const lastJob = o['lastJob']
  return Object.freeze({
    ...common(o),
    level: level(o['level']),
    visited: bool(o['visited']),
    slate: Object.freeze(slate),
    met: Object.freeze(LEVELS.filter((l) => met.includes(l))),
    plusUsed: bool(o['plusUsed']),
    // A round the pool no longer has is forgotten rather than failing the whole state.
    lastJob: ALL_ROUNDS.find((r) => r.job === lastJob)?.job ?? null,
    dayCheck: dayCheck(o['dayCheck']),
    unfinished: o['unfinished'] === null ? null : unfinished(o['unfinished']),
  })
}

/** Build v1's names for its measures. */
const V1_MEASURE: Readonly<Record<string, MeasureId>> = {
  half: '1/2',
  third: '1/3',
  quarter: '1/4',
  eighth: '1/8',
}

function v1LastJob(x: unknown): string | null {
  if (x === null || x === undefined) return null
  const o = obj(x)
  const piles = list(o['measures']).map((m) => V1_MEASURE[String(m)])
  if (!piles.every((p) => p !== undefined)) return null
  piles.sort((a, b) => compare(MEASURES[b], MEASURES[a]))
  const job = `${toText(fraction(o['amount']))}:${piles.join()}`
  return ALL_ROUNDS.find((r) => r.job === job)?.job ?? null
}

/** BK-91: everything v1 kept but its teaching flags. No fixed round counts as played. */
function readV1(o: Obj, v: 1 | 2 | 3): BakeryState {
  const was = count(o['level'], 5)
  const slate = list(o['slate']).map((l) => {
    const { left, right } = obj(l)
    return line(fraction(left), [fraction(right)])
  })
  if (slate.length > SLATE_LINES) throw new Error('bad slate')
  const c = common(o)
  return Object.freeze({
    ...c,
    level: level(was === 3 ? 2 : was),
    visited: v === 1 ? c.lastVisitDay !== null : bool(o['visited']),
    slate: Object.freeze(slate),
    met: Object.freeze([]),
    plusUsed: false,
    lastJob: v === 3 ? v1LastJob(o['lastRound']) : null,
    dayCheck: v === 3 ? dayCheck(o['dayCheck']) : null,
    unfinished: null,
  })
}

/** The stored text back to a state, or null when it is unreadable or a version this build is too old for. */
export function readState(text: string): BakeryState | null {
  try {
    const o = obj(JSON.parse(text))
    const v = o['v']
    if (v === VERSION) return readV4(o)
    return v === 1 || v === 2 || v === 3 ? readV1(o, v) : null
  } catch {
    return null
  }
}
