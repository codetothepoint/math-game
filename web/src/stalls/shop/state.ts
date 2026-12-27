// What each of the seven shops keeps (specs/stalls/w04-octus-shops.md §3 and §7): its level and counts, the round left
// unfinished, and which round comes next. The Bakery has a state of its own; what a result moves is the same (climb.ts).
import { pick, type RandomSource } from '../shared/random.ts'
import {
  COUNTS,
  FRESH,
  isDay,
  LEVELS,
  metBelow,
  onDay,
  settle,
  toLevel,
  type Climb,
  type Counts,
  type DayCheck,
  type Level,
  type Stars,
} from './climb.ts'

/** A round's id says all of it: the same id is the same round, in every build that has it. */
export interface Round {
  readonly id: string
}
export interface Rounds<R extends Round> {
  /** SH-10: each level's fixed first round, which is also one of its pool. */
  readonly fixed: Readonly<Record<Level, string>>
  /** Every round a level can draw. */
  pool(level: Level): readonly R[]
  /**
   * Those of a level's rounds that suit a player with so many right in a row there, where a level gets harder as it goes.
   * `lastId` is the round before, whatever came of it.
   */
  among?(level: Level, climb: number, lastId: string | null): readonly R[]
  /** What this game's ids look like, where the shop had another game before it (SH-51). */
  readonly ours?: RegExp
}
/** A round being played. `seed` settles what is only looks: which thing lies where. */
export interface Play {
  readonly level: Level
  readonly id: string
  readonly seed: number
  readonly fixed: boolean
  readonly counts: Counts
}
export interface Unfinished extends Play {
  /** What the player has made, in the shop's own form. */
  readonly work: unknown
  /** The player has done something in it, so nothing shows them how to begin (SH-01). */
  readonly begun: boolean
}
export interface ShopState extends Climb {
  readonly met: readonly Level[]
  /** Never drawn twice running (SH-10). */
  readonly lastId: string | null
  readonly unfinished: Unfinished | null
}

const VERSION = 1

export const freshShop = (): ShopState =>
  Object.freeze({ ...FRESH, met: Object.freeze([]), lastId: null, unfinished: null })

export function roundOf<R extends Round>(
  rounds: Rounds<R>,
  at: Pick<Play, 'level' | 'id'>,
): R | null {
  return rounds.pool(at.level).find((r) => r.id === at.id) ?? null
}

/** SH-08: a later day puts an unfinished round away. */
export function visit(state: ShopState, day: string): { state: ShopState; laterDay: boolean } {
  const { state: s, laterDay } = onDay<Level, ShopState>(LEVELS, state, day)
  return { state: Object.freeze(laterDay ? { ...s, unfinished: null } : s), laterDay }
}

/** SH-10, SH-11: a level's fixed round the first time, then random ones without end. */
export function nextPlay<R extends Round>(
  state: ShopState,
  rounds: Rounds<R>,
  random: RandomSource,
): Play {
  const { level } = state
  const seed = Math.floor(random() * 2 ** 31)
  if (!state.met.includes(level))
    return {
      level,
      id: rounds.fixed[level],
      seed,
      fixed: true,
      counts: level === 1 ? 'nothing' : 'all',
    }
  const pool = rounds.among?.(level, state.climb, state.lastId) ?? rounds.pool(level)
  const others = pool.filter((r) => r.id !== state.lastId)
  return {
    level,
    id: pick(random, others.length > 0 ? others : pool).id,
    seed,
    fixed: false,
    counts: 'all',
  }
}

/** SH-04, SH-07: what a submitted round leaves behind, and the same round for Again. `once`: only its first try counts. */
export function finish(
  state: ShopState,
  play: Play,
  right: boolean,
  once = false,
): { state: ShopState; again: Play } {
  let s: ShopState = { ...state, lastId: play.id, unfinished: null }
  if (play.fixed && !s.met.includes(play.level))
    s = { ...s, met: Object.freeze(LEVELS.filter((l) => l === play.level || s.met.includes(l))) }
  const { state: next, again } = settle<Level, ShopState>(LEVELS, s, play.level, right, play.counts)
  return {
    state: Object.freeze(next),
    again: { ...play, fixed: false, counts: once ? 'nothing' : again },
  }
}

export const withWork = (
  state: ShopState,
  { level, id, seed, fixed, counts }: Play,
  work: unknown,
  begun: boolean,
): ShopState =>
  Object.freeze({
    ...state,
    unfinished: Object.freeze({ level, id, seed, fixed, counts, work, begun }),
  })

/** SH-14, BK-92: the next round is the level's fixed one. */
export function startAtLevel(state: ShopState, level: Level, day: string): ShopState {
  return Object.freeze({
    ...toLevel<Level, ShopState>(state, level, day),
    met: metBelow(LEVELS, state.met, level),
    lastId: null,
    unfinished: null,
  })
}

// ── as text ──
export const writeShop = (s: ShopState): string => JSON.stringify({ v: VERSION, ...s })

type Obj = Record<string, unknown>
function bad(what: string): never {
  throw new Error(`bad ${what}`)
}
const obj = (x: unknown): Obj =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : bad('object')
const count = (x: unknown, most = Number.MAX_SAFE_INTEGER): number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= most ? x : bad('count')
const bool = (x: unknown): boolean => (typeof x === 'boolean' ? x : bad('flag'))
const oneOf = <T>(x: unknown, all: readonly T[]): T => all.find((a) => a === x) ?? bad('value')

function dayCheck(x: unknown): DayCheck | null {
  if (x === null) return null
  const o = obj(x)
  if (!isDay(o['day'])) return bad('day')
  return Object.freeze({
    day: o['day'],
    decide: oneOf(o['decide'], ['earn', 'keep'] as const),
    rounds: count(o['rounds'], 2),
  })
}

/** A round that can't be read back is put away, not the whole state with it (as BK-90). */
function unfinished<R extends Round>(x: unknown, rounds: Rounds<R> | null): Unfinished | null {
  if (x === null || rounds === null) return null
  try {
    const o = obj(x)
    const play: Play = {
      level: oneOf(o['level'], LEVELS),
      id: String(o['id']),
      seed: count(o['seed']),
      fixed: bool(o['fixed']),
      counts: oneOf(o['counts'], COUNTS),
    }
    return roundOf(rounds, play)
      ? Object.freeze({ ...play, work: o['work'] ?? null, begun: o['begun'] === true })
      : null
  } catch {
    return null
  }
}

/** Whether the last round of a save, or the one left in the middle, is from the game this shop had before. */
const another = (o: Obj, ours: RegExp): boolean => {
  const left = o['unfinished']
  const id = left === null || left === undefined ? null : obj(left)['id']
  return [o['lastId'], id].some((x) => typeof x === 'string' && !ours.test(x))
}
/** SH-51: a new game is new to everybody: its first rounds, from the start. The stars stay. */
const anew = (s: ShopState): ShopState => ({
  ...freshShop(),
  stars: s.stars,
  reachedLevel4: s.reachedLevel4,
  lastVisitDay: s.lastVisitDay,
})

/**
 * SH-50: the stored text back to a state, or null when this build can't read it. The builder controls read it without the
 * shop's rounds: whatever they do puts the unfinished one away.
 */
export function readShop<R extends Round>(
  text: string,
  rounds: Rounds<R> | null,
): ShopState | null {
  try {
    const o = obj(JSON.parse(text))
    if (o['v'] !== VERSION) return null
    const { lastVisitDay, lastId, met } = o
    if (lastVisitDay !== null && !isDay(lastVisitDay)) return null
    if (lastId !== null && typeof lastId !== 'string') return null
    if (!Array.isArray(met)) return null
    const levels = met.map((l) => oneOf(l, LEVELS))
    const state: ShopState = {
      level: oneOf(o['level'], LEVELS),
      climb: count(o['climb']),
      fall: count(o['fall']),
      run: count(o['run']),
      stars: count(o['stars'], 3) as Stars,
      reachedLevel4: bool(o['reachedLevel4']),
      lastVisitDay,
      dayCheck: dayCheck(o['dayCheck']),
      met: Object.freeze(LEVELS.filter((l) => levels.includes(l))),
      lastId,
      unfinished: unfinished(o['unfinished'], rounds),
    }
    return Object.freeze(rounds?.ours && another(o, rounds.ours) ? anew(state) : state)
  } catch {
    return null
  }
}
