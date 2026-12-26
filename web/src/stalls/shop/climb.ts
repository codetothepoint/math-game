// What a result moves in any stall (specs/stalls/w04-octus-shops.md SH-12, specs/stalls/w04-bakery.md BK-80 to BK-85a): the
// level, the stars and the later-day check. Calendar days are passed in as "YYYY-MM-DD" in the device's local time;
// nothing here reads a clock.
export type Level = 1 | 2 | 3 | 4 | 5
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
export type Stars = 0 | 1 | 2 | 3

/**
 * BK-84, BK-85, BK-85a: the later-day check of the first three rounds. It belongs to the day, not
 * to one opening of the stall, so it is stored with the rounds counted so far.
 */
export interface DayCheck {
  readonly day: string
  /** 'earn' ★★★, or 'keep' it. Both ★★ and level 4 must hold as the day's first visit starts. */
  readonly decide: 'earn' | 'keep'
  readonly rounds: number
}

/**
 * What a round moves when it is submitted. BK-141: a round played again after it came out right counts
 * toward nothing; after a miss it counts, but not toward the climb and the fall once that miss has
 * moved the player down. BK-25: the first round ever never counts.
 */
export type Counts = 'all' | 'no level' | 'nothing'
export const COUNTS: readonly Counts[] = ['all', 'no level', 'nothing']

export interface Climb<L extends number = Level> {
  readonly level: L
  /** Right in a row at this level. */
  readonly climb: number
  /** Misses in a row at this level. */
  readonly fall: number
  /** BK-83: right in a row at level 3 or above. */
  readonly run: number
  readonly stars: Stars
  readonly reachedLevel4: boolean
  /** Only ever moves forward (BK-81). */
  readonly lastVisitDay: string | null
  readonly dayCheck: DayCheck | null
}

export const FRESH: Climb = Object.freeze({
  level: 1,
  climb: 0,
  fall: 0,
  run: 0,
  stars: 0,
  reachedLevel4: false,
  lastVisitDay: null,
  dayCheck: null,
})

export function isDay(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
}

/** One step up or down among the levels a stall has (BK-28), or the same at either end. */
function step<L extends number>(levels: readonly L[], level: L, by: -1 | 1): L {
  return levels[levels.indexOf(level) + by] ?? level
}

export function atLevel<L extends number, S extends Climb<L>>(s: S, level: L): S {
  return { ...s, level, climb: 0, fall: 0, reachedLevel4: s.reachedLevel4 || level >= 4 }
}

/** BK-81: opening the stall, or coming back to it, on a day. A later one starts one level down, with the counts over. */
export function onDay<L extends number, S extends Climb<L>>(
  levels: readonly L[],
  state: S,
  day: string,
): { state: S; laterDay: boolean } {
  if (!isDay(day)) throw new Error(`not a calendar day: ${day}`)
  const last = state.lastVisitDay
  if (last !== null && day <= last) return { state, laterDay: false }
  let s: S = { ...state, lastVisitDay: day }
  if (last === null) return { state: s, laterDay: false }
  s = atLevel<L, S>(s, step(levels, s.level, -1))
  const decide = s.stars === 3 ? 'keep' : s.stars === 2 && s.reachedLevel4 ? 'earn' : null
  return {
    state: { ...s, dayCheck: decide && Object.freeze({ day, decide, rounds: 0 }) },
    laterDay: true,
  }
}

export interface Settled<S> {
  readonly state: S
  /** BK-86: stars that arrived with this round. */
  readonly starsEarned: readonly Stars[]
  /** What the same round moves if it is played again (BK-141). */
  readonly again: Counts
}

/** What one submitted round moves. */
export function settle<L extends number, S extends Climb<L>>(
  levels: readonly L[],
  state: S,
  level: L,
  right: boolean,
  counts: Counts,
): Settled<S> {
  if (counts === 'nothing') return { state, starsEarned: [], again: 'nothing' }
  const starsEarned: Stars[] = []
  // BK-82, BK-83.
  const run = right && level >= 3 ? state.run + 1 : 0
  let s: S = { ...state, run }
  if (right && s.stars === 0) {
    s = { ...s, stars: 1 }
    starsEarned.push(1)
  }
  if (run >= 5 && s.stars === 1) {
    s = { ...s, stars: 2 }
    starsEarned.push(2)
  }
  // BK-80: three in a row either way.
  let fell = false
  if (counts === 'all') {
    s = { ...s, climb: right ? s.climb + 1 : 0, fall: right ? 0 : s.fall + 1 }
    const to =
      s.climb >= 3 ? step(levels, s.level, 1) : s.fall >= 3 ? step(levels, s.level, -1) : s.level
    if (to !== s.level) {
      fell = to < s.level
      s = atLevel<L, S>(s, to)
    }
  }
  // BK-84, BK-85: a later day's first three rounds. One that misses settles it at once.
  const check = s.dayCheck
  if (check && !right) {
    s = { ...s, dayCheck: null, stars: check.decide === 'keep' && s.stars === 3 ? 2 : s.stars }
  } else if (check && check.rounds >= 2) {
    if (check.decide === 'earn' && s.stars === 2) {
      s = { ...s, stars: 3 }
      starsEarned.push(3)
    }
    s = { ...s, dayCheck: null }
  } else if (check) {
    s = { ...s, dayCheck: Object.freeze({ ...check, rounds: check.rounds + 1 }) }
  }
  return { state: s, starsEarned, again: right ? 'nothing' : fell ? 'no level' : counts }
}

/** BK-92: the builder starts at a level, and the day counts as visited (BK-140). */
export function toLevel<L extends number, S extends Climb<L>>(state: S, level: L, day: string): S {
  const last = state.lastVisitDay
  return { ...atLevel<L, S>(state, level), lastVisitDay: last !== null && last > day ? last : day }
}
/** The levels whose fixed first round counts as played once the builder starts at one. */
export const metBelow = <L extends number>(
  levels: readonly L[],
  met: readonly L[],
  level: L,
): readonly L[] => Object.freeze(levels.filter((l) => l < level || (l > level && met.includes(l))))
