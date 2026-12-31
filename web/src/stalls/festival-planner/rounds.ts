// specs/stalls/w04-festival-planner.md §4: which rounds each level can draw. What a round is, is in job.ts.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import { shuffled } from '../shop/say.ts'
import type { Rounds } from '../shop/state.ts'
import {
  FIRST,
  UNIT,
  answers,
  idOf,
  jobOf,
  tempts,
  type Between,
  type Job,
  type Kind,
  type Pin,
  type Ticket,
} from './job.ts'
import { PER, type Way } from './amount.ts'
import { ACTS, BALES, JUGS, PRIZES, RACES } from './names.ts'

type Draft = Omit<Job, 'id' | 'unit'>
const from = (random: RandomSource, lo: number, hi: number, by = 1): number =>
  lo + by * Math.floor(random() * ((hi - lo) / by + 1))

/** FV-25: these are the lessons'. */
export const LESSON = { minutes: [25, 70], start: 14 * 60 } as const

/** What can be written with halves and quarters, or with one place after the point. */
const parts = (n: number, per: number): boolean => n % (per / 4) === 0
const tenths = (n: number, per: number): boolean => n % (per / 10) === 0 && n % per !== 0

/** How a ticket's amount is written at a level. */
function wayOf(kind: Kind, level: Level, n: number, random: RandomSource): Way {
  const per = PER[UNIT[kind]]
  if (kind === 'prize') return n < per ? 'small' : 'big'
  if (level <= 3) {
    if (level === 2 && n === 30 && random() < 0.6) return 'part'
    return n >= per ? 'big' : 'small'
  }
  const ways: Way[] = ['small']
  if (parts(n, per) && n >= per / 4) ways.push('part', 'part')
  if (level === 5)
    return n >= per && !parts(n, per)
      ? 'big'
      : n === 30
        ? pick(random, ways)
        : n < 45
          ? 'small'
          : pick(random, ways)
  if (tenths(n, per)) ways.push('tenth')
  // Kilograms and liters are what is new here, so the bigger ones are in those.
  return n > per
    ? parts(n, per)
      ? 'part'
      : tenths(n, per)
        ? 'tenth'
        : 'small'
    : pick(random, ways)
}

/** Tickets for a board or two: some that fill each, and some that nearly do. */
function sizes(
  caps: readonly number[],
  least: number,
  step: number,
  count: number,
  random: RandomSource,
): number[] | null {
  const all: number[] = []
  for (const cap of caps) {
    const many = caps.length > 1 ? (random() < 0.7 ? 2 : 3) : random() < 0.45 ? 2 : 3
    let left = cap
    for (let k = many; k > 1; k--) {
      const most = left - least * (k - 1)
      if (most < least) return null
      const n = from(random, least, Math.min(most, Math.ceil((cap * 0.7) / step) * step), step)
      all.push(n)
      left -= n
    }
    all.push(left)
  }
  while (all.length < count) {
    const near = pick(random, all)
    const n =
      random() < 0.6
        ? near + pick(random, [-2, -1, 1, 2]) * step
        : from(random, least, Math.ceil((Math.min(...caps) * 0.6) / step) * step, step)
    all.push(n)
  }
  if (all.length > count || new Set(all).size !== all.length || all.some((n) => n < least))
    return null
  return shuffled(all, random)
}
/** FV-15. */
function keeps(d: Draft): Job | null {
  const j = jobOf(idOf(d))
  if (
    new Set(
      j.tickets.map((t) =>
        j.unit === 'cent' ? (t.n % 100 ? 'c' : 'd') : t.way === 'small' ? 's' : 'b',
      ),
    ).size < 2
  )
    return null
  const right = answers(j)
  if (right.length < 1 || right.length > 3) return null
  if (right.some((a) => a.some((b) => b.length < 2) || a.flat().length === j.tickets.length))
    return null
  return tempts(j) ? j : null
}
const cast = (names: readonly string[], ns: readonly number[], random: RandomSource): string[] =>
  shuffled(names, random).slice(0, ns.length)
/** Jugs and bales look about as big as they are: the smaller ones have the smaller names. */
function bySize(names: readonly string[], ns: readonly number[], random: RandomSource): string[] {
  const some = cast(names, ns, random).toSorted((a, b) => names.indexOf(a) - names.indexOf(b))
  const order = ns.toSorted((a, b) => a - b)
  return ns.map((n) => some[order.indexOf(n)] ?? '')
}
const tickets = (
  kind: Kind,
  level: Level,
  who: readonly string[],
  ns: readonly number[],
  random: RandomSource,
): Ticket[] => ns.map((n, i) => ({ who: who[i] ?? '', n, way: wayOf(kind, level, n, random) }))
const timed = (ns: readonly number[] | null): boolean =>
  ns !== null && !ns.some((n) => (LESSON.minutes as readonly number[]).includes(n))

const BETWEEN: readonly Between[] = ['balloon', 'parade', 'dog']
const DRAW: Readonly<Record<Level, (random: RandomSource, turn: number) => Draft | null>> = {
  1(random) {
    const cap = from(random, 90, 180, 30)
    const start = from(random, 9 * 60, 15 * 60, 30)
    const ns = sizes(
      [cap],
      Math.max(15, Math.ceil(cap / 40) * 5),
      5,
      random() < 0.5 ? 5 : 6,
      random,
    )
    if (!ns || !timed(ns) || start === LESSON.start || ns.some((n) => n >= cap)) return null
    return {
      kind: 'stage',
      boards: [{ from: start, cap }],
      tickets: tickets('stage', 1, cast(ACTS, ns, random), ns, random),
      between: null,
      pin: null,
    }
  },
  2(random) {
    const [a, gap, b] = [
      from(random, 60, 105, 15),
      pick(random, [15, 30]),
      from(random, 60, 105, 15),
    ]
    const start = from(random, 9 * 60, 14 * 60, 15)
    const ns = sizes([a, b], 15, 5, 6, random)
    if (a === b || !ns || !timed(ns) || start === LESSON.start || start + a + gap === LESSON.start)
      return null
    return {
      kind: 'day',
      boards: [
        { from: start, cap: a },
        { from: start + a + gap, cap: b },
      ],
      tickets: tickets('day', 2, cast(ACTS, ns, random), ns, random),
      between: pick(random, BETWEEN),
      pin: null,
    }
  },
  3(random) {
    const cap = from(random, 1, 5) * 1000
    const ns = sizes(
      [cap],
      Math.max(150, Math.ceil(cap / 400) * 50),
      50,
      random() < 0.4 ? 5 : 6,
      random,
    )
    if (!ns) return null
    return {
      kind: 'race',
      boards: [{ from: 0, cap }],
      tickets: tickets('race', 3, cast(RACES, ns, random), ns, random),
      between: null,
      pin: null,
    }
  },
  4(random, turn) {
    // As many of each.
    const kind = (['tank', 'cart', 'prize'] as const)[turn % 3] ?? 'tank'
    const cap = kind === 'prize' ? from(random, 10, 20, 5) * 100 : from(random, 2, 5) * 1000
    const ns = sizes(
      [cap],
      kind === 'prize' ? cap / 20 : cap / 12,
      kind === 'prize' ? 25 : 50,
      random() < 0.4 ? 5 : 6,
      random,
    )
    if (!ns) return null
    // Amounts as somebody would pour or weigh or price them: nothing finer than a tenth or a quarter.
    if (
      ns.some((n) => (kind === 'prize' ? n % 50 !== 0 && n !== 75 : n % 100 !== 0 && n % 250 !== 0))
    )
      return null
    const who =
      kind === 'prize'
        ? cast(PRIZES, ns, random)
        : bySize(kind === 'tank' ? JUGS : BALES, ns, random)
    return {
      kind,
      boards: [{ from: 0, cap }],
      tickets: tickets(kind, 4, who, ns, random),
      between: null,
      pin: null,
    }
  },
  5(random) {
    const cap = from(random, 105, 200, 5)
    const start = from(random, 9 * 60 + 5, 15 * 60 + 55, 5)
    const pin: Pin = {
      who: pick(random, ['tea', 'snack', 'nap']),
      n: from(random, 15, 30, 5),
      at: pick(random, ['start', 'middle', 'middle', 'end'] as const),
    }
    if (cap % 30 === 0 || start % 30 === 0 || !timed([pin.n]) || pin.n < cap / 8) return null
    const ns = sizes([cap - pin.n], Math.ceil(cap / 40) * 5, 5, random() < 0.4 ? 5 : 6, random)
    if (!ns || !timed(ns)) return null
    return {
      kind: 'stage',
      boards: [{ from: start, cap }],
      tickets: tickets('stage', 5, cast(ACTS, ns, random), ns, random),
      between: null,
      pin,
    }
  },
}
const FIXED: Readonly<Record<Level, string>> = {
  1: FIRST.id,
  2: 'day@600:75+15+90/balloon|goats45,pie60b,band50,juggle30p,puppets20,goose40',
  3: 'race:2000|sack700,run1000b,egg350,back600,hop250,piggy400',
  4: 'tank:3000|can1500p,teapot750,bucket1000b,jug500,cup250p,vase900',
  5: 'stage@825:145/tea20-middle|band75p,cow50,mouse35,goose45,goats30p,pie60b',
}
/** FV-20. */
const MANY = 60
const pools = new Map<Level, readonly Job[]>()
export const ROUNDS: Rounds<Job> = {
  fixed: FIXED,
  pool(level) {
    const kept = pools.get(level)
    if (kept) return kept
    const all = new Map([[FIXED[level], jobOf(FIXED[level])]])
    const random: RandomSource = seededRandom(7100 + level)
    while (all.size < MANY) {
      const d = DRAW[level](random, all.size)
      const j = d && keeps(d)
      if (j) all.set(j.id, j)
    }
    const made = [...all.values()]
    pools.set(level, made)
    return made
  },
  /** FV-18: at level 4 lemonade, hay and prizes take turns. */
  among(level, _, lastId) {
    const last = lastId === null ? null : lastId.split(':')[0]
    const all = ROUNDS.pool(level)
    return level === 4 ? all.filter((j) => j.kind !== last) : all
  },
  ours: /\|/,
}
