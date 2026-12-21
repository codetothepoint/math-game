// specs/stalls/w04-bakery.md §15 (BK-90 to BK-92) and specs/platform/web/README.md "Hosting and
// origin": the stall's state and the sound setting, as strings for the platform to keep. Every
// stored name starts with `mg-`. An unreadable or unknown version starts fresh (BK-91); the store
// first keeps its text under the backup key. Version 2 added `visited` (BK-62's first visit); a
// version 1 state is read with `visited` taken from whether it has a last-visit day. Version 3
// added the last round drawn (BK-23) and the day's pending ★★★ check (BK-85a); an older state is
// read with neither.
import { frac, equals, type Fraction } from './fraction.ts'
import {
  FLOUR_MEASURES,
  POOL,
  sameRound,
  type Level,
  type MeasureId,
  type PoolRound,
  type Unit,
} from './pool.ts'
import {
  freshState,
  isDay,
  type BakeryState,
  type DayCheck,
  type Stars,
  type Taught,
} from './progress.ts'
import { SLATE_LINES, slateLine, type SlateLine } from './slate.ts'

export const STALL_STORAGE_KEY = 'mg-stall-w04-bakery'
/** BK-91: unreadable or unknown-version text is kept here before a fresh state is written. */
export const STALL_BACKUP_STORAGE_KEY = 'mg-stall-w04-bakery-backup'
export const SOUND_STORAGE_KEY = 'mg-sound'
export const STATE_VERSION = 3

interface StoredV3 {
  v: 3
  level: number
  climb: number
  fall: number
  hintMisses: number
  run: number
  stars: number
  reachedLevel4: boolean
  lastVisitDay: string | null
  visited: boolean
  slate: { left: [number, number]; right: [number, number]; unit: Unit }[]
  taught: {
    card: boolean
    measures: Record<string, boolean>
    slate: boolean
    egg: boolean
    oldCard: boolean
  }
  lastRound: { level: number; amount: [number, number]; unit: Unit; measures: string[] } | null
  dayCheck: { day: string; decide: 'earn' | 'keep'; rounds: number } | null
}

export function serializeState(state: BakeryState): string {
  const stored: StoredV3 = {
    v: STATE_VERSION,
    level: state.level,
    climb: state.climb,
    fall: state.fall,
    hintMisses: state.hintMisses,
    run: state.run,
    stars: state.stars,
    reachedLevel4: state.reachedLevel4,
    lastVisitDay: state.lastVisitDay,
    visited: state.visited,
    slate: state.slate.map((l) => ({
      left: [l.left.n, l.left.d],
      right: [l.right.n, l.right.d],
      unit: l.unit,
    })),
    taught: {
      card: state.taught.card,
      measures: { ...state.taught.measures },
      slate: state.taught.slate,
      egg: state.taught.egg,
      oldCard: state.taught.oldCard,
    },
    lastRound: state.lastRound
      ? {
          level: state.lastRound.level,
          amount: [state.lastRound.amount.n, state.lastRound.amount.d],
          unit: state.lastRound.unit,
          measures: [...state.lastRound.measures],
        }
      : null,
    dayCheck: state.dayCheck ? { ...state.dayCheck } : null,
  }
  return JSON.stringify(stored)
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function count(x: unknown): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0) throw new Error('bad count')
  return x
}

function bool(x: unknown): boolean {
  if (typeof x !== 'boolean') throw new Error('bad flag')
  return x
}

function fraction(x: unknown): Fraction {
  if (!Array.isArray(x) || x.length !== 2) throw new Error('bad fraction')
  return frac(count(x[0]), count(x[1]))
}

function line(x: unknown): SlateLine {
  if (!isObject(x)) throw new Error('bad slate line')
  const unit = x['unit']
  if (unit !== 'cup' && unit !== 'dozen') throw new Error('bad unit')
  const left = fraction(x['left'])
  const right = fraction(x['right'])
  if (left.n === 0 || !equals(left, right)) throw new Error('bad slate line')
  return slateLine(left, right, unit)
}

/**
 * BK-23: the stored last round, as the pool's own entry. One the pool no longer has (the pool
 * changed between builds) is forgotten rather than failing the whole state.
 */
function lastRound(x: unknown): PoolRound | null {
  if (x === null) return null
  if (!isObject(x)) throw new Error('bad last round')
  const level = count(x['level'])
  const unit = x['unit']
  const measures = x['measures']
  if (level < 1 || level > 5) throw new Error('bad last round')
  if (unit !== 'cup' && unit !== 'dozen') throw new Error('bad last round')
  if (!Array.isArray(measures) || !measures.every((m) => typeof m === 'string'))
    throw new Error('bad last round')
  const amount = fraction(x['amount'])
  const wanted: PoolRound = {
    level: level as Level,
    amount,
    unit: unit as Unit,
    measures: measures as MeasureId[],
  }
  return POOL[level as Level].find((p) => sameRound(p, wanted)) ?? null
}

/** BK-85a: the day's pending ★★★ check. */
function dayCheck(x: unknown): DayCheck | null {
  if (x === null) return null
  if (!isObject(x)) throw new Error('bad day check')
  const day = x['day']
  const decide = x['decide']
  const rounds = count(x['rounds'])
  if (!isDay(day) || (decide !== 'earn' && decide !== 'keep') || rounds > 2)
    throw new Error('bad day check')
  return Object.freeze({ day, decide, rounds })
}

function parse(text: string): BakeryState {
  const x: unknown = JSON.parse(text)
  const v = isObject(x) ? x['v'] : undefined
  if (!isObject(x) || (v !== 1 && v !== 2 && v !== STATE_VERSION))
    throw new Error('unknown version')
  const level = count(x['level'])
  if (level < 1 || level > 5) throw new Error('bad level')
  const stars = count(x['stars'])
  if (stars > 3) throw new Error('bad stars')
  const lastVisitDay = x['lastVisitDay']
  if (lastVisitDay !== null && !isDay(lastVisitDay)) throw new Error('bad day')
  const slateIn = x['slate']
  if (!Array.isArray(slateIn) || slateIn.length > SLATE_LINES) throw new Error('bad slate')
  const t = x['taught']
  if (!isObject(t)) throw new Error('bad teaching flags')
  const m = t['measures']
  if (!isObject(m)) throw new Error('bad teaching flags')
  const measures = Object.fromEntries(FLOUR_MEASURES.map((id) => [id, bool(m[id])])) as Record<
    (typeof FLOUR_MEASURES)[number],
    boolean
  >
  const taught: Taught = Object.freeze({
    card: bool(t['card']),
    measures: Object.freeze(measures),
    slate: bool(t['slate']),
    egg: bool(t['egg']),
    oldCard: bool(t['oldCard']),
  })
  return Object.freeze({
    level: level as Level,
    climb: count(x['climb']),
    fall: count(x['fall']),
    hintMisses: count(x['hintMisses']),
    run: count(x['run']),
    stars: stars as Stars,
    reachedLevel4: bool(x['reachedLevel4']),
    lastVisitDay,
    visited: v === 1 ? lastVisitDay !== null : bool(x['visited']),
    slate: Object.freeze(slateIn.map(line)),
    taught,
    lastRound: v === STATE_VERSION ? lastRound(x['lastRound']) : null,
    dayCheck: v === STATE_VERSION ? dayCheck(x['dayCheck']) : null,
  })
}

/** BK-91: the stored string back to a state, or null when it is unreadable or an unknown version. */
export function readState(text: string): BakeryState | null {
  try {
    return parse(text)
  } catch {
    return null
  }
}

/** BK-91: the stored string back to a state; missing, unreadable or unknown starts fresh. */
export function deserializeState(text: string | null | undefined): BakeryState {
  if (text === null || text === undefined) return freshState()
  return readState(text) ?? freshState()
}

/** BK-102: sound is on by default. */
export function serializeSound(on: boolean): string {
  return on ? 'on' : 'off'
}

export function deserializeSound(text: string | null | undefined): boolean {
  return text !== 'off'
}
