// The Rumor Mill's rounds (specs/stalls/w09-rumor-mill.md §4): two ways for word to get round, one that adds and one that
// multiplies, and four events to send by one or the other; at level 5 the day the second passes the first.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { aheadFrom, LATEST, reached, type Way } from './reach.ts'

/** RM-27. */
export const EVENTS = [
  'bake sale',
  'movie night',
  'big game',
  'town fair',
  'book swap',
  'dance',
  'open mic',
  'bike race',
  'plant sale',
  'puppet show',
] as const
export type What = (typeof EVENTS)[number]
export interface TownEvent {
  readonly what: What
  /** "in 6 days". */
  readonly day: number
}
interface Both {
  readonly id: string
  /**
   * The left card and the right one, or the upper and the lower. Flyers and then the post, but for level 3's Way A and Way B,
   * where either may be the one that multiplies (RM-22).
   */
  readonly ways: readonly [Way, Way]
  /** The first day the one that multiplies is ahead for good. */
  readonly ahead: number
}
export interface SendJob extends Both {
  readonly kind: 'send'
  readonly level: 1 | 2 | 3 | 4
  /** The four tickets as they lie, in no order of days. */
  readonly events: readonly TownEvent[]
}
/** RM-24: one event, and a slider from day 1 to `last`. */
export interface DayJob extends Both {
  readonly kind: 'day'
  readonly level: 5
  readonly last: 14 | 20
}
export type Job = SendJob | DayJob

/** RM-20, RM-24: no event's count goes past this, and no day of the slider past eight digits, all that the calculator shows. */
export const MOST = 3_000_000
export const MOST_PICKED = 99_999_999

const flyers = (start: number, by: number): Way => ({ kind: 'adds', start, by, on: 0 })
const post = (start: number, by: number): Way => ({ kind: 'multiplies', start, by, on: 0 })
const table = (kind: Way['kind'], start: number, by: number): Way => ({ kind, start, by, on: 1 })

interface Rule {
  readonly adds: Way
  readonly multiplies: Way
  readonly ahead: number
}
function ruleOf(adds: Way, multiplies: Way): Rule {
  const ahead = aheadFrom(adds, multiplies)
  if (ahead === null) throw new Error('one of them is always ahead')
  return { adds, multiplies, ahead }
}
const wayId = (w: Way): string =>
  `${String(w.start)} ${w.kind === 'adds' ? '+' : 'x'} ${String(w.by)}${w.on ? ' from day 1' : ''}`
/** A round's id has everything in it that makes it that round. */
function sendJob(
  level: SendJob['level'],
  rule: Rule,
  events: readonly TownEvent[],
  flipped = false,
): SendJob {
  const { adds, multiplies, ahead } = rule
  const ways = flipped ? ([multiplies, adds] as const) : ([adds, multiplies] as const)
  const id = [...ways.map(wayId), ...events.map((e) => `${e.what} ${String(e.day)}`)].join(', ')
  return Object.freeze({ kind: 'send', level, id, ways, ahead, events })
}
function dayJob({ adds, multiplies, ahead }: Rule, last: DayJob['last']): DayJob {
  const ways = [adds, multiplies] as const
  const id = `${wayId(adds)}, ${wayId(multiplies)}, 1 to ${String(last)}`
  return Object.freeze({ kind: 'day', level: 5, id, ways, ahead, last })
}

/** RM-25. The tickets lie in no order of days there either. */
const FIRST: Readonly<Record<Level, Job>> = {
  1: sendJob(1, ruleOf(flyers(0, 200), post(10, 2)), [
    { what: 'movie night', day: 6 },
    { what: 'town fair', day: 10 },
    { what: 'bake sale', day: 3 },
    { what: 'big game', day: 8 },
  ]),
  2: sendJob(2, ruleOf(flyers(500, 200), post(10, 2)), [
    { what: 'dance', day: 8 },
    { what: 'book swap', day: 4 },
    { what: 'bike race', day: 11 },
    { what: 'open mic', day: 7 },
  ]),
  3: sendJob(3, ruleOf(table('adds', 100, 100), table('multiplies', 15, 2)), [
    { what: 'plant sale', day: 7 },
    { what: 'puppet show', day: 9 },
    { what: 'movie night', day: 4 },
    { what: 'bake sale', day: 6 },
  ]),
  4: sendJob(4, ruleOf(flyers(0, 10_000), post(10, 2)), [
    { what: 'big game', day: 13 },
    { what: 'town fair', day: 17 },
    { what: 'open mic', day: 9 },
    { what: 'dance', day: 14 },
  ]),
  5: dayJob(ruleOf(flyers(1000, 500), post(5, 2)), 14),
}

// RM-21 to RM-23. Never 30 a day, nor a post that starts with 4: those are the lessons' (RM-31).
const HUNDREDS = [50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600] as const
const HEADS = [200, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000] as const
const THOUSANDS = [
  1000, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10_000, 12_000, 15_000, 20_000,
] as const
const POSTS = [2, 5, 10, 20].flatMap((start) => [post(start, 2), post(start, 3)])
/** RM-22: what a table's first day can say. Never 30 or 4, for the lesson counts from them. */
const DAY_ONE = [5, 10, 15, 20, 25, 40, 50, 60, 80, 100] as const
const FEW = [10, 20, 50, 100, 150] as const

/** Level 3's three kinds of start (RM-22): both begin alike; the one that adds begins ahead; it begins behind. */
type Start = 'alike' | 'ahead' | 'behind'

/** The pairs that can be used: the flyers are ahead by day `least` at the latest, and the post never level with them. */
function rules(adds: readonly Way[], multiplies: readonly Way[], least: number): Rule[] {
  return adds.flatMap((a) =>
    multiplies.flatMap((m) => {
      const ahead = aheadFrom(a, m)
      return ahead === null || ahead <= least ? [] : [{ adds: a, multiplies: m, ahead }]
    }),
  )
}
const behindAtFirst = ({ adds, multiplies }: Rule): boolean =>
  reached(multiplies, 1) < reached(adds, 1)
const plain = (by: readonly number[]): Rule[] =>
  rules(
    by.map((v) => flyers(0, v)),
    POSTS,
    2,
  ).filter(behindAtFirst)
const headed = (): Rule[] =>
  rules(
    HEADS.flatMap((start) => HUNDREDS.map((v) => flyers(start, v))),
    POSTS,
    2,
  ).filter(behindAtFirst)
function tables(start: Start, times: readonly number[]): Rule[] {
  const multiply = times.flatMap((by) => DAY_ONE.map((v) => table('multiplies', v, by)))
  return multiply.flatMap((m) =>
    [...HUNDREDS, 800, 1000].flatMap((by) => {
      const firsts =
        start === 'alike'
          ? [by / (m.by - 1)]
          : start === 'ahead'
            ? HEADS.filter((v) => v > by)
            : FEW.filter((v) => v < m.start)
      // An event is never on a day that the table shows.
      return rules(
        firsts.map((v) => table('adds', v, by)),
        [m],
        4,
      )
    }),
  )
}

/** RM-26: how close to the crossing: no event next to it; one, on either side of it; one on each side. */
export type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]

/** RM-20: how the gap between the last by flyer and the first by post compares with the other gaps between the four days. */
type Gap = 'widest' | 'narrowest' | 'even' | 'neither'
function gapOf(days: readonly number[], byFlyer: number): Gap {
  const gaps = days.slice(1).map((d, i) => d - (days[i] ?? 0))
  const cut = gaps[byFlyer - 1] ?? 0
  const others = gaps.filter((_, i) => i !== byFlyer - 1)
  if (others.every((g) => g === cut)) return 'even'
  if (others.every((g) => g < cut)) return 'widest'
  return others.every((g) => g > cut) ? 'narrowest' : 'neither'
}
/** Where an event lights up its two dots are far enough apart to see which is higher: by a twentieth of the higher one. */
const clear = ({ adds, multiplies }: Rule, day: number): boolean => {
  const [a, m] = [reached(adds, day), reached(multiplies, day)]
  return Math.abs(a - m) * 20 >= Math.max(a, m)
}
const between = (random: RandomSource, low: number, high: number): number =>
  low + Math.floor(random() * (high - low + 1))
function shuffled<T>(random: RandomSource, items: readonly T[]): T[] {
  const all = [...items]
  for (let i = all.length - 1; i > 0; i--) {
    const j = between(random, 0, i)
    const [a, b] = [all[i], all[j]]
    if (a !== undefined && b !== undefined) [all[i], all[j]] = [b, a]
  }
  return all
}

/** Four days with so many by flyer, in order; null where they don't come out as asked. */
function daysFor(
  random: RandomSource,
  rule: Rule,
  step: Step,
  byFlyer: number,
  gap: Gap,
  soonest: number,
): number[] | null {
  const { ahead } = rule
  const side = step === 1 ? random() < 0.5 : step === 2
  const other = step === 1 ? !side : step === 2
  const latest = Math.min(LATEST, ahead + 7)
  if (ahead - (side ? 1 : 2) < soonest) return null
  // The nearest on either side, and the rest somewhere beyond it.
  const near = side ? ahead - 1 : between(random, Math.max(soonest, ahead - 3), ahead - 2)
  const far = other ? ahead : between(random, ahead + 1, Math.min(latest, ahead + 2))
  const days = [near, far]
  for (let i = 1; i < byFlyer; i++) days.push(between(random, soonest, near - 1))
  for (let i = 1; i < 4 - byFlyer; i++) days.push(between(random, far + 1, latest))
  days.sort((a, b) => a - b)
  if (new Set(days).size < 4 || days.some((d) => d < soonest || d > latest)) return null
  if (!days.every((d) => clear(rule, d))) return null
  if (reached(rule.multiplies, days[3] ?? LATEST) > MOST) return null
  return gapOf(days, byFlyer) === gap ? days : null
}
/** As the tickets lie: neither from first to last nor from last to first. */
function laid(random: RandomSource, days: readonly number[]): TownEvent[] {
  const what = shuffled(random, EVENTS)
  let order = shuffled(random, days)
  const runs = (way: 1 | -1): boolean =>
    order.every((d, i) => i === 0 || (d - (order[i - 1] ?? 0)) * way > 0)
  while (runs(1) || runs(-1)) order = shuffled(random, days)
  return order.map((day, i) => ({ what: what[i] ?? EVENTS[0], day }))
}

/** So many to each step of a level. */
const MANY = 60
interface Pool {
  readonly all: readonly Job[]
  readonly steps: Readonly<Record<Step, readonly Job[]>>
}
/**
 * Dealt out by the day the post gets ahead, every day once before any comes again, so that each comes up as often as the numbers
 * let it and no day is a good guess.
 */
function byDay(random: RandomSource, some: readonly Rule[]): () => readonly Rule[] {
  const lots = new Map<number, Rule[]>()
  for (const r of some) lots.set(r.ahead, [...(lots.get(r.ahead) ?? []), r])
  let deck: (readonly Rule[])[] = []
  return () => {
    if (deck.length === 0) deck = shuffled(random, [...lots.values()])
    return deck.pop() ?? []
  }
}
/**
 * With no event next to it the crossing's gap is three days at least, so most have another as wide, or it would say where it is.
 * With one on each side it is a single day, so half of those rounds are four days in a row, and the others have three.
 */
const GAPS: Readonly<Record<Step, readonly Gap[]>> = {
  0: ['neither', 'neither', 'widest', 'neither', 'neither'],
  1: ['widest', 'neither', 'narrowest'],
  2: ['even', 'neither'],
}

function fillSend(level: SendJob['level'], random: RandomSource, step: Step): Job[] {
  const lots =
    level === 3
      ? [
          byDay(random, tables('alike', [2])),
          byDay(random, tables('ahead', [2, 3])),
          byDay(random, tables('alike', [2])),
          byDay(random, tables('behind', [2, 3])),
          byDay(random, tables('alike', [3])),
        ]
      : [byDay(random, level === 1 ? plain(HUNDREDS) : level === 2 ? headed() : plain(THOUSANDS))]
  const mine = new Map<string, Job>()
  for (let turn = 0; mine.size < MANY && turn < 10_000; turn++) {
    // Each way of being laid out in its turn: how many go by post, the gaps, and level 3's starts.
    const n = mine.size
    const byFlyer = 1 + (n % 3)
    const gap = GAPS[step][Math.floor(n / 3) % GAPS[step].length] ?? 'neither'
    const lot = lots[turn % lots.length]?.() ?? []
    // The day the post gets ahead is settled first and then kept to, or the days with more room round them would come up most.
    for (let tries = 0; mine.size === n && tries < 400; tries++) {
      const rule = pick(random, lot)
      const days = daysFor(random, rule, step, byFlyer, gap, level === 3 ? 4 : 2)
      if (!days) continue
      const job = sendJob(level, rule, laid(random, days), level === 3 && n % 2 === 0)
      if (job.id !== FIRST[level].id) mine.set(job.id, job)
    }
  }
  return [...mine.values()]
}
/** RM-24, RM-26: at first the rules of level 1, then those with a head start, then thousands a day. */
function fillDay(random: RandomSource, step: Step): Job[] {
  const deal = byDay(
    random,
    (step === 0 ? plain(HUNDREDS) : step === 1 ? headed() : plain(THOUSANDS)).filter(
      // Never on the slider's first two notches or its last; and both days that the result compares can be told apart.
      (r) => r.ahead > 2 && r.ahead < 20 && clear(r, r.ahead) && clear(r, r.ahead - 1),
    ),
  )
  const mine = new Map<string, Job>()
  for (let tries = 0; mine.size < MANY && tries < 10_000; tries++) {
    const rule = pick(random, deal())
    const last = rule.ahead > 13 || mine.size % 2 ? 20 : 14
    if (reached(rule.multiplies, last) > MOST_PICKED) continue
    const job = dayJob(rule, last)
    if (job.id !== FIRST[5].id) mine.set(job.id, job)
  }
  return [...mine.values()]
}
function fill(level: Level): Pool {
  const random = seededRandom(9500 + level)
  const [a = [], b = [], c = []] = STEPS.map((step) =>
    level === 5 ? fillDay(random, step) : fillSend(level, random, step),
  )
  return { all: [FIRST[level], ...a, ...b, ...c], steps: { 0: a, 1: b, 2: c } }
}
const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}

export const ROUNDS: Rounds<Job> & Required<Pick<Rounds<Job>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // HS-14, RM-26: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((n) => n.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
export const isFirstEver = (job: Job): boolean => job === FIRST[1]
