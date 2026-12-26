// specs/stalls/w04-warehouse-floor.md WF-50: the stall's state as text, for the saved game to keep under its stall id.
// Anything that can't be read gives null, and whoever holds the text keeps it aside before starting fresh (BK-91).
import { isDay } from '../../shared/day.ts'
import type { Counts } from '../../shared/ladder.ts'
import type { Written } from './board.ts'
import { boardOf, PICTURES, type FloorState, type Unfinished } from './progress.ts'
import { FIXED, LEVELS, nameOf, POOL, roundFor, type Level } from './rounds.ts'

const VERSION = 1

export function serializeState(s: FloorState): string {
  const u = s.unfinished
  return JSON.stringify({
    v: VERSION,
    ...s,
    unfinished: u && {
      level: u.round.level,
      bay: nameOf(u.round.bay),
      given: u.round.given,
      first: u.first,
      counts: u.counts,
      ...u.written,
    },
  })
}

type Obj = Record<string, unknown>
function obj(x: unknown): Obj {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new Error('not an object')
  return x as Obj
}
function numbers(x: unknown): number[] {
  if (!Array.isArray(x)) throw new Error('not a list')
  return x.map(count)
}
function count(x: unknown): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0) throw new Error('bad count')
  return x
}
function oneOf<T>(x: unknown, all: readonly T[]): T {
  const found = all.find((a) => a === x)
  if (found === undefined) throw new Error('unknown value')
  return found
}

const COUNTS: readonly Counts[] = ['all', 'no level', 'nothing']

/** A round that can't be read back is put away, not the whole state with it. */
function unfinished(x: unknown): Unfinished | null {
  try {
    const o = obj(x)
    const level = oneOf(o['level'], LEVELS)
    const given = oneOf(o['given'], [0, 1] as const)
    const bay = [...POOL[level], FIXED[level].bay].find((b) => nameOf(b) === o['bay'])
    if (!bay) return null
    const lines = obj(o['lines'])
    const w: Written = {
      lines: { across: numbers(lines['across']), down: numbers(lines['down']) },
      numbers: numbers(o['numbers']),
      chosen: count(o['chosen']),
    }
    const u: Unfinished = {
      round: roundFor(level, bay, given === 1),
      first: oneOf(o['first'], [true, false]),
      counts: oneOf(o['counts'], COUNTS),
      written: w,
    }
    return u.round.given === given && boardOf(u) ? Object.freeze(u) : null
  } catch {
    return null
  }
}

export function readState(text: string): FloorState | null {
  try {
    const o = obj(JSON.parse(text))
    if (o['v'] !== VERSION) return null
    const day = o['lastVisitDay']
    if (day !== null && !isDay(day)) return null
    const met = numbers(o['met']).map((l) => oneOf<number>(l, LEVELS) as Level)
    const lastBay = o['lastBay']
    if (lastBay !== null && !(typeof lastBay === 'string' && /^\d+x\d+$/.test(lastBay))) return null
    return Object.freeze({
      level: oneOf(o['level'], LEVELS),
      climb: count(o['climb']),
      fall: count(o['fall']),
      lastVisitDay: day,
      met: Object.freeze(met),
      lastBay,
      lastPicture: o['lastPicture'] === null ? null : oneOf(o['lastPicture'], PICTURES),
      unfinished: o['unfinished'] === null ? null : unfinished(o['unfinished']),
    })
  } catch {
    return null
  }
}
