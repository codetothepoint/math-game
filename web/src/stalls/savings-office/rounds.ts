// The Savings Office's rounds (specs/stalls/w09-savings-office.md §4): one rate that works more than once and the slider it
// is on, or at level 4 three offers on different clocks. Rates are whole percents, or tenths of one on an offer.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** Percents: the lowest, how far to the next notch, and how many notches there are. */
export interface Slider {
  readonly from: number
  readonly gap: 1 | 2 | 5
  readonly notches: number
}
export type Thing = 'van' | 'bike' | 'phone' | 'boat'
/** One rate, some times over: levels 1, 2, 3 and 5. */
export interface RateRound {
  readonly kind: 'rate'
  readonly id: string
  readonly level: 1 | 2 | 3 | 5
  /** Dollars now. At level 3 it is one dollar's worth, 100% (SO-22). */
  readonly start: number
  /** The rate that is right, and how many times it works: years, or parts of one year at level 3. */
  readonly percent: number
  readonly times: 2 | 3 | 4
  readonly slider: Slider
  /** SO-24: what gets cheaper, where the stacks shrink. */
  readonly thing: Thing | null
}
/** How many times a year an offer pays: what its dial can say (SO-23). */
export type Times = 1 | 2 | 3 | 4 | 6 | 12
export const TIMES: readonly Times[] = [1, 2, 3, 4, 6, 12]
export interface Offer {
  /** 10 is 1%, and 125 is 12.5%. */
  readonly tenths: number
  readonly times: Times
}
export type Three<T> = readonly [T, T, T]
export interface OffersRound {
  readonly kind: 'offers'
  readonly id: string
  readonly level: 4
  readonly offers: Three<Offer>
}
export type SavingsRound = RateRound | OffersRound

export const shrinks = (r: RateRound): boolean => r.level === 5
export const rateAt = (s: Slider, notch: number): number => s.from + notch * s.gap
export const notchOf = (r: RateRound): number => (r.percent - r.slider.from) / r.slider.gap

// ── what the drawing of rounds needs to know, in whole numbers (HS-16) ──
/** What the start becomes at a rate, over what 100 to the same power is. */
export const power = (percent: number, times: number, down: boolean): number =>
  (100 + (down ? -percent : percent)) ** times
/** SO-20: the percent each time if the whole gain, or loss, were shared out evenly, as a fraction. */
export function evenShare(r: Pick<RateRound, 'level' | 'percent' | 'times'>): {
  readonly over: number
  readonly under: number
} {
  const whole = 100 ** r.times
  return {
    over: Math.abs(power(r.percent, r.times, r.level === 5) - whole) * 100,
    under: r.times * whole,
  }
}
/** A year's growth in tenths of a percent, to the nearest, and whether that is all of it. */
export function yearly(
  { tenths }: Pick<Offer, 'tenths'>,
  times: number,
): {
  readonly tenths: number
  readonly exact: boolean
} {
  const whole = 1000n ** BigInt(times)
  const gain = (BigInt(1000 + tenths) ** BigInt(times) - whole) * 1000n
  return { tenths: Number((2n * gain + whole) / (2n * whole)), exact: gain % whole === 0n }
}
/** The card that pays the most in a year. */
export function bestOf(offers: Three<Offer>): number {
  const all = offers.map((o) => yearly(o, o.times).tenths)
  return all.indexOf(Math.max(...all))
}

// ── a rate and its slider ──
type Question = Omit<RateRound, 'kind' | 'id' | 'slider'>
/** A round's id has everything in it that makes it that round. */
const rateRound = (q: Question, slider: Slider): RateRound =>
  Object.freeze({
    ...q,
    kind: 'rate',
    slider: Object.freeze(slider),
    id:
      `${q.thing ? `${q.thing} ` : ''}${String(q.start)} at ${String(q.percent)} x ${String(q.times)}` +
      `${q.level === 3 ? ' in a year' : ''}, ${String(slider.from)} by ${String(slider.gap)} x ${String(slider.notches)}`,
  })

/**
 * SO-20: every slider a question can have. The gain shared out evenly is on it, a whole notch or more from the answer, with a
 * notch beyond it; the answer is at neither end; and some other notch is as plain a number as the answer is (HS-15).
 */
function slidersOf(q: Question): Slider[] {
  const { over, under } = evenShare(q)
  const plain = q.percent % 10 === 0 ? 10 : 5
  const all: Slider[] = []
  for (const gap of [1, 2, 5] as const) {
    if (q.percent % 5 !== 0 && gap === 5) continue
    if (Math.abs(over - q.percent * under) < gap * under) continue
    for (let notches = 11; notches <= 17; notches++)
      for (let at = 1; at < notches - 1; at++) {
        const from = q.percent - at * gap
        const to = from + (notches - 1) * gap
        if (from < 1 || to > 95) continue
        if (over <= from * under || over >= to * under) continue
        const rates = Array.from({ length: notches }, (_, i) => from + i * gap)
        if (rates.filter((v) => v % plain === 0).length < 2) continue
        all.push({ from, gap, notches })
      }
  }
  return all
}
/** Whether a number as plain as the answer comes before it: 10% is always the first ten there is, so the others mostly aren't. */
const hasBefore = ({ percent, slider: { from } }: RateRound): boolean =>
  Math.floor((percent - 1) / 10) * 10 >= from
/**
 * SO-20b: the plain number (a five, or a ten) on the slider that comes next where a player shares the gain out evenly and then
 * goes back a little. Null where there is none.
 */
export function plainBack(r: Omit<RateRound, 'kind' | 'id'>, by: 5 | 10): number | null {
  const { over, under } = evenShare(r)
  const rates = Array.from({ length: r.slider.notches }, (_, i) => rateAt(r.slider, i))
  const plain = rates.filter((v) => v % by === 0)
  return r.level === 5
    ? (plain.find((v) => v * under > over) ?? null)
    : (plain.findLast((v) => v * under < over) ?? null)
}
const isHabit = (r: RateRound): boolean => plainBack(r, 5) === r.percent
/** Low, in the middle or high on the slider. */
export const thirdOf = (r: Pick<RateRound, 'percent' | 'slider'>): 0 | 1 | 2 => {
  const at = (r.percent - r.slider.from) / r.slider.gap
  const last = r.slider.notches - 1
  return 3 * at < last ? 0 : 3 * at > 2 * last ? 2 : 1
}

// ── what is asked ──
export type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]
/** SO-21: a 1 with zeros, and then the others. */
const PLAIN = [100, 1000] as const
const OTHER = [50, 80, 150, 160, 200, 240, 250, 300, 400, 500, 600, 640, 750, 800] as const
const PRICES: Readonly<
  Record<Thing, { readonly plain: number; readonly other: readonly number[] }>
> = {
  van: { plain: 10000, other: [8000, 12000, 16000, 20000, 24000] },
  bike: { plain: 1000, other: [200, 400, 500, 600, 800] },
  phone: { plain: 1000, other: [400, 500, 600, 800] },
  boat: { plain: 10000, other: [5000, 6000, 8000, 20000, 40000] },
}
const THINGS: readonly Thing[] = ['van', 'bike', 'phone', 'boat']

/** The goal in so many parts of a dollar has nothing left over. */
const comesOut = (q: Question, parts: number): boolean =>
  (q.start * power(q.percent, q.times, q.level === 5) * parts) % 100 ** q.times === 0

/** Rates to ask at each step. One that is in it twice is asked twice as often, so that no habit finds them (HS-15). */
const RATES: Readonly<Record<1 | 2, Readonly<Record<Step, readonly number[]>>>> = {
  1: { 0: [20, 30, 40, 50, 50], 1: [15, 25, 60, 50, 40], 2: [15, 20, 25, 30, 40, 50, 50, 60, 60] },
  2: { 0: [10, 20, 30, 40, 40, 50, 50], 1: [25, 25, 40, 50, 20], 2: [10, 20, 25, 30, 40, 50] },
}
/** SO-22: the rate for each part of the year, and how many parts. */
const PARTS: Readonly<Record<Step, readonly (readonly [percent: number, times: 2 | 3 | 4])[]>> = {
  0: [
    [20, 2],
    [30, 2],
    [40, 2],
    [50, 2],
    [60, 2],
  ],
  1: [
    [15, 2],
    [25, 2],
    [40, 2],
    [50, 2],
    [60, 2],
    [60, 2],
    [20, 3],
  ],
  2: [
    [60, 2],
    [60, 2],
    [50, 2],
    [40, 2],
    [10, 3],
    [20, 3],
    [10, 4],
  ],
}
const DROPS: Readonly<Record<Step, readonly (readonly [percent: number, times: 2 | 3])[]>> = {
  0: [
    [20, 2],
    [30, 2],
    [40, 2],
    [50, 2],
    [50, 2],
  ],
  1: [
    [25, 2],
    [20, 3],
    [40, 3],
    [50, 3],
  ],
  2: [
    [25, 2],
    [25, 3],
    [30, 3],
    [40, 3],
    [40, 2],
    [50, 3],
    [20, 2],
  ],
}

/** For each rate of a step, everything that can be asked with it. */
function asked(level: RateRound['level'], step: Step): Question[][] {
  if (level === 3)
    return PARTS[step].map(([percent, times]) => [{ level, start: 1, percent, times, thing: null }])
  if (level === 5)
    return DROPS[step].map(([percent, times]) =>
      THINGS.flatMap((thing) => {
        const { plain, other } = PRICES[thing]
        // SO-24: whole dollars, but for 25% off $1,000 twice.
        return (step < 2 ? [plain] : other)
          .map((start): Question => ({ level, start, percent, times, thing }))
          .filter((q) => comesOut(q, step < 2 ? 100 : 1))
      }),
    )
  return RATES[level][step].map((percent) => {
    const times = level === 1 ? 2 : 3
    const from = (starts: readonly number[]): Question[] =>
      starts
        .map((start): Question => ({ level, start, percent, times, thing: null }))
        .filter((q) => comesOut(q, 100))
        // TS-35: the lesson's picture goes 100, 110, 121.
        .filter((q) => q.start !== 100 || percent !== 10)
    const plain = step < 2 ? from(PLAIN) : []
    return plain.length > 0 ? plain : from(OTHER)
  })
}

/** So many to each step of a level. Level 3 has only its rates and sliders to vary. */
const many = (level: Level): number => (level === 3 ? 40 : 60)
function rateStep(
  level: RateRound['level'],
  step: Step,
  random: RandomSource,
  seen: Map<string, SavingsRound>,
): RateRound[] {
  const groups = asked(level, step)
  const mine: RateRound[] = []
  for (let i = 0; mine.length < many(level); i++) {
    const q = pick(random, groups[i % groups.length] ?? [])
    const free = slidersOf(q)
      .map((s) => rateRound(q, s))
      .filter((r) => !seen.has(r.id))
    const later = random() < 0.6 ? free.filter(hasBefore) : []
    const some = later.length > 0 ? later : free
    // SO-20b: with some rates sharing evenly and then going back to a five always finds the answer. So with the others it mostly
    // doesn't, or that would be a rule.
    const hidden = some.filter((r) => !isHabit(r))
    const often = mine.filter(isHabit).length > 0.42 * mine.length
    const left = often && hidden.length > 0 ? hidden : some
    // The answer lies low, in the middle and high about as often, as far as its even share leaves room.
    const count = (t: number): number => mine.filter((m) => thirdOf(m) === t).length
    const third = left.map(thirdOf).reduce((a, b) => (count(b) < count(a) ? b : a))
    const there = left.filter((x) => thirdOf(x) === third)
    const gaps = [...new Set(there.map((x) => x.slider.gap))]
    // Where it shrinks, two notches of 5 back from the even share is the answer so often that those are picked less.
    const fine = gaps.filter((g) => g < 5)
    const gap = pick(random, level === 5 && fine.length > 0 && random() < 0.4 ? fine : gaps)
    const r = pick(
      random,
      there.filter((x) => x.slider.gap === gap),
    )
    mine.push(r)
    seen.set(r.id, r)
  }
  return mine
}

// ── three offers ──
const offersRound = (offers: Three<Offer>): OffersRound =>
  Object.freeze({
    kind: 'offers',
    level: 4,
    offers,
    id: `offers ${offers.map((o) => `${String(o.tenths / 10)} x ${String(o.times)}`).join(', ')}`,
  })
const offer = (tenths: number, times: Times): Offer => Object.freeze({ tenths, times })

/** The lowest and the highest rate of each clock, in tenths of a percent. They go by half percents. */
const RANGE: Readonly<Record<Times, readonly [low: number, high: number]>> = {
  12: [5, 35],
  6: [10, 70],
  4: [20, 105],
  3: [30, 145],
  2: [40, 225],
  1: [80, 510],
}
/** TS-35, SO-31: 2% a month is what the lesson and For real? work out. */
const TAKEN = { tenths: 20, times: 12 } as const
const offersOn = (times: Times): Offer[] => {
  const [low, high] = RANGE[times]
  return Array.from({ length: (high - low) / 5 + 1 }, (_, i) => offer(low + i * 5, times)).filter(
    (o) => o.tenths !== TAKEN.tenths || o.times !== TAKEN.times,
  )
}
const withYear = (times: Times): readonly { offer: Offer; year: number }[] =>
  offersOn(times).map((o) => ({ offer: o, year: yearly(o, times).tenths }))
/** How many of the others look better where a rate is only multiplied by its clock. */
const behind = (offers: Three<Offer>, best: number): number => {
  const all = offers.map((o) => o.tenths * o.times)
  return all.filter((v) => v > (all[best] ?? 0)).length
}
/** Every three clocks. */
const CLOCKS: readonly Three<Times>[] = TIMES.flatMap((a) =>
  TIMES.flatMap((b) => TIMES.flatMap((c) => (a > b && b > c ? [[a, b, c] as const] : []))),
)
const ODD: readonly Times[] = [3, 6]

/** SO-23: from the plain clocks to the rarer ones, and from offers that are some way apart to close ones. */
function offerSteps(
  random: RandomSource,
  seen: Map<string, SavingsRound>,
): Record<Step, readonly OffersRound[]> {
  const steps: Record<Step, OffersRound[]> = { 0: [], 1: [], 2: [] }
  const years = {
    1: withYear(1),
    2: withYear(2),
    3: withYear(3),
    4: withYear(4),
    6: withYear(6),
    12: withYear(12),
  }
  let turn = 0
  for (const clocks of CLOCKS) {
    const [a, b, c] = [years[clocks[0]], years[clocks[1]], years[clocks[2]]]
    const all: { three: Three<Offer>; apart: number; best: number; behind: number }[] = []
    for (const x of a)
      for (const y of b)
        for (const z of c) {
          const [u, v, w] = [x.year, y.year, z.year]
          const most = Math.max(u, v, w)
          const apart = most - Math.min(u, v, w)
          if (apart > 60 || u === v || v === w || u === w) continue
          const three = [x.offer, y.offer, z.offer] as const
          const best = [u, v, w].indexOf(most)
          all.push({ three, apart, best, behind: behind(three, best) })
        }
    const plain = !clocks.some((t) => ODD.includes(t))
    // Each of the three is the best equally often, so neither the rate's size nor the clock says which.
    for (let best = 0; best < 3; best++)
      for (let i = 0; i < 4; i++) {
        const step: Step = plain ? 0 : i < 2 ? 1 : 2
        const near = step === 2 ? all.filter((o) => o.apart <= 20) : all.filter((o) => o.apart > 8)
        const some = near.filter((o) => o.best === best)
        const mine = some.length > 0 ? some : all.filter((o) => o.best === best)
        // Where there are such, it looks the second best by its rate times its clock, and every other time the last.
        const fooling = [i % 2 === 0 ? 1 : 2, 1]
          .map((n) => mine.filter((o) => o.behind === n))
          .find((some) => some.length > 0)
        const found = pick(random, fooling ?? mine)
        // The same three again in another order would be the same round.
        all.splice(all.indexOf(found), 1)
        const { three } = found
        // Each place on the desk has the best one equally often too.
        const at = turn++ % 3
        const [win, p, q] = [three[best], three[(best + 1) % 3], three[(best + 2) % 3]]
        if (!p || !q || !win) throw new Error('an offer is missing')
        const [first, second] = random() < 0.5 ? [p, q] : [q, p]
        const r = offersRound(
          at === 0 ? [win, first, second] : at === 1 ? [first, win, second] : [first, second, win],
        )
        steps[step].push(r)
        seen.set(r.id, r)
      }
  }
  return steps
}

/** SO-25. */
const TEN_TO_THIRTY: Slider = { from: 10, gap: 2, notches: 11 }
const FIRST: Readonly<Record<Level, SavingsRound>> = {
  1: rateRound({ level: 1, start: 100, percent: 20, times: 2, thing: null }, TEN_TO_THIRTY),
  2: rateRound(
    { level: 2, start: 1000, percent: 10, times: 3, thing: null },
    { from: 5, gap: 1, notches: 13 },
  ),
  3: rateRound({ level: 3, start: 1, percent: 20, times: 2, thing: null }, TEN_TO_THIRTY),
  4: offersRound([offer(10, 12), offer(30, 4), offer(125, 1)]),
  5: rateRound({ level: 5, start: 10000, percent: 20, times: 2, thing: 'van' }, TEN_TO_THIRTY),
}

interface Pool {
  readonly all: readonly SavingsRound[]
  readonly steps: Readonly<Record<Step, readonly SavingsRound[]>>
}
function fill(level: Level): Pool {
  const random = seededRandom(9400 + level)
  const first = FIRST[level]
  const seen = new Map<string, SavingsRound>([[first.id, first]])
  if (level === 4) {
    const steps = offerSteps(random, seen)
    return { all: [...seen.values()], steps }
  }
  const [a = [], b = [], c = []] = STEPS.map((step) => rateStep(level, step, random, seen))
  return { all: [...seen.values()], steps: { 0: a, 1: b, 2: c } }
}
const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}
export const ROUNDS: Rounds<SavingsRound> & Required<Pick<Rounds<SavingsRound>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // HS-14: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((r) => r.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
export const isFirstEver = (r: SavingsRound): boolean => r.id === FIRST[1].id
