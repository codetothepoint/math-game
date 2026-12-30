// Fine Print's rounds (specs/stalls/w09-fine-print.md §4): a bill as the sum it is, what it has to come down to, and which rounds a
// level has. What a bill comes to is worked out in bill.ts.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { exact, isWhole, partsOf, stays, total, waysOf } from './bill.ts'

/** FP-06: what a customer can say no to, and so all that can ever be crossed off. "small": it is for the small windows. */
export type ExtraId =
  | 'haul-away'
  | 'cleanup'
  | 'UV filter'
  | 'double pane'
  | 'tint'
  | 'screen'
  | 'small UV filter'
  | 'small double pane'
  | 'small tint'
  | 'small screen'
  | 'rush'
  | 'pay later'
  | 'cleaning'
/** FP-04: what stays on every bill that has it. No work is done for free, and a discount is Cesar's to give. */
export type StaysId = 'glass and labor' | 'discount'
export type PartId = ExtraId | StaysId
export interface Part {
  readonly id: PartId
  /** What stands under it. */
  readonly label: string
  readonly price: number
}
/** Something paid once. */
export interface Once {
  readonly kind: 'once'
  readonly part: Part
}
/** So many times whatever is inside the parentheses. */
export interface Group {
  readonly kind: 'each'
  readonly times: number | 'n'
  readonly of: 'windows' | 'big windows' | 'small windows' | 'years'
  readonly parts: readonly Part[]
}
/** FP-24: glass and labor that is paid for later, and so multiplied by so many tenths each year. */
export interface Grows {
  readonly kind: 'grows'
  readonly part: Part
  readonly tenths: number
  readonly years: number
}
export type Term = Once | Group | Grows
export type Ask =
  | { readonly kind: 'total'; readonly from: number; readonly to: number }
  /** FP-22: so much less on every bill, or for every window. */
  | { readonly kind: 'bill' | 'window'; readonly less: number }
/**
 * The town's people (specs/design/world-09/growth/halflife-hollow.md §5), as its cast has them. Cesar keeps the shop, and
 * Kiyoshi is a boy, who gets no bills (FP-07). */
export const NEIGHBORS = {
  wangari: 'Wangari',
  percy: 'Percy',
  sofya: 'Sofya',
  jagadish: 'Jagadish',
  ynes: 'Ynés',
  marie: 'Marie',
  sameera: 'Sameera',
  emmett: 'Emmett',
  otis: 'Otis',
  chien: 'Chien',
  lise: 'Lise',
} as const
export type Neighbor = keyof typeof NEIGHBORS
export interface Bill {
  readonly id: string
  readonly level: Level
  readonly who: Neighbor
  /** How many extras come off. */
  readonly cut: 1 | 2
  /** FP-23: what the whole bill is multiplied by, in tenths. */
  readonly whole: { readonly id: 'discount' | 'rush'; readonly tenths: number } | null
  readonly sum: readonly Term[]
  readonly ask: Ask
}

const once = (id: PartId, price: number): Once => ({ kind: 'once', part: { id, label: id, price } })
const each = (
  times: number | 'n',
  of: Group['of'],
  ...parts: readonly (readonly [PartId, number])[]
): Group => ({
  kind: 'each',
  times,
  of,
  parts: parts.map(([id, price]) => ({ id, label: id.replace('small ', ''), price })),
})
const grows = (price: number, tenths: number, years: number): Grows => ({
  kind: 'grows',
  part: { id: 'glass and labor', label: 'glass and labor', price },
  tenths,
  years,
})

type Made = Omit<Bill, 'id'>
/** A bill before anybody says what has to go. */
type Shape = Omit<Made, 'ask'>
const sumText = (sum: readonly Term[]): string =>
  sum
    .map((t) =>
      t.kind === 'once'
        ? `${String(t.part.price)} ${t.part.id}`
        : t.kind === 'grows'
          ? `${String(t.part.price)} ${t.part.id} x ${String(t.tenths)}/10^${String(t.years)}`
          : `${String(t.times)} ${t.of} (${t.parts.map((p) => `${String(p.price)} ${p.id}`).join(' + ')})`,
    )
    .join(' + ')
/** Everything in it that makes it that round, but for whose bill it is. */
const saysOf = ({ whole, sum, ask }: Made): string =>
  (whole ? `${String(whole.tenths)}/10 ${whole.id} x ` : '') +
  sumText(sum) +
  (ask.kind === 'total' ? ` to ${String(ask.to)}` : `, ${String(ask.less)} off each ${ask.kind}`)
const made = (b: Made): Bill => Object.freeze({ ...b, id: `${b.who}: ${saysOf(b)}` })

/** With what these parts come to as what has to go. */
function asking(b: Shape, off: readonly ExtraId[]): Bill {
  const bare: Bill = { ...b, id: sumText(b.sum), ask: { kind: 'total', from: 0, to: 0 } }
  return made({ ...b, ask: { kind: 'total', from: total(bare, []), to: total(bare, off) } })
}

/** FP-25. */
const FIRST: Readonly<Record<Level, Bill>> = {
  1: asking(
    {
      ...{ level: 1, who: 'wangari', cut: 1, whole: null },
      sum: [
        once('glass and labor', 450),
        once('haul-away', 40),
        each(3, 'windows', ['UV filter', 35], ['screen', 20]),
      ],
    },
    ['screen'],
  ),
  2: asking(
    {
      ...{ level: 2, who: 'percy', cut: 2, whole: null },
      sum: [
        once('glass and labor', 660),
        once('cleanup', 20),
        each(3, 'big windows', ['UV filter', 25], ['screen', 15]),
        each(2, 'small windows', ['small double pane', 25], ['small tint', 17]),
      ],
    },
    ['screen', 'small tint'],
  ),
  3: made({
    ...{ level: 3, who: 'jagadish', cut: 1, whole: null },
    sum: [
      once('haul-away', 40),
      once('cleanup', 15),
      each('n', 'windows', ['glass and labor', 150], ['UV filter', 25], ['screen', 15]),
    ],
    ask: { kind: 'bill', less: 15 },
  }),
  4: asking(
    {
      ...{ level: 4, who: 'sofya', cut: 1, whole: { id: 'rush', tenths: 12 } },
      sum: [
        once('glass and labor', 450),
        once('haul-away', 30),
        each(3, 'windows', ['UV filter', 25], ['screen', 15]),
      ],
    },
    ['screen'],
  ),
  5: asking(
    {
      ...{ level: 5, who: 'emmett', cut: 1, whole: null },
      sum: [once('haul-away', 40), grows(300, 12, 2), each(2, 'years', ['cleaning', 35])],
    },
    ['pay later'],
  ),
}

/** FP-26: how hard, from 0 to 2: nothing else is close, then something is, then more windows and bigger prices. */
export type Difficulty = 0 | 1 | 2
const STEPS: readonly Difficulty[] = [0, 1, 2]
/** FP-20: dollars that count as close, and the least there is between what two extras come to. */
export const CLOSE = 5
export const APART = 4
const apart = (a: number, b: number): boolean => Math.abs(a - b) >= APART

const between = (random: RandomSource, low: number, high: number): number =>
  low + Math.floor(random() * (high - low + 1))
const oneOf = <T>(random: RandomSource, all: readonly T[]): T => {
  const found = all[Math.floor(random() * all.length)]
  if (found === undefined) throw new Error('nothing to pick from')
  return found
}
/** FP-07: what an extra costs. */
const PRICES = { low: 5, some: 40, high: 60 } as const
/** FP-31: the lesson's child has a ticket for 8 and a lunch for 6, and its coefficient is 14. Its bus costs what nothing here does. */
const isLesson = (b: Shape): boolean =>
  b.sum.some(
    (t) =>
      t.kind === 'each' &&
      ((t.times === 4 && t.parts.every((p) => p.price === 8 || p.price === 6)) ||
        (t.times === 'n' && t.parts.some((p) => p.price === 14))),
  )
/** FP-06: the extras at a window, and those that are paid once. */
const AT_WINDOWS = ['UV filter', 'double pane', 'tint', 'screen'] as const
const ONCE = ['haul-away', 'cleanup'] as const
/** FP-24: what credit costs, by how many years, in what can be worked out by hand. */
const RATES = { 2: [11, 12, 13], 3: [12] } as const
/** What glass and labor may come to where it is paid for later: $130 to $200 a window all the same. */
const OWED = [300, 325, 350, 375, 400, 450, 475, 500, 525, 550, 575, 600] as const

function shapeOf(level: Level, step: Difficulty, random: RandomSource): Shape {
  const hard = step === 2
  const price = (by = 1): number =>
    between(random, (hard ? 10 : PRICES.low) / by, (hard ? PRICES.high : PRICES.some) / by) * by
  /** FP-07: new glass with its labor, for so many windows. */
  const glass = (windows: number): number =>
    (hard ? between(random, 16, 20) : between(random, 13, 16)) * 10 * windows
  /** The four extras at a window, in any order. */
  const extras = (): (typeof AT_WINDOWS)[number][] => {
    const left = [...AT_WINDOWS]
    return AT_WINDOWS.flatMap(() => left.splice(Math.floor(random() * left.length), 1))
  }
  const base = { level, who: oneOf(random, Object.keys(NEIGHBORS) as Neighbor[]), whole: null }
  const windows = hard ? between(random, 4, 5) : between(random, 2, 3)
  const [a = 'UV filter', b = 'screen', c = 'tint', d = 'double pane'] = extras()
  if (level === 1)
    return {
      ...base,
      cut: 1,
      sum: [
        once('glass and labor', glass(windows)),
        once(oneOf(random, ONCE), price()),
        each(windows, 'windows', [a, price()], [b, price()]),
      ],
    }
  if (level === 2) {
    // FP-21: no more than five windows in all, so that every one has room for its tags.
    const [big, small] = hard ? oneOf(random, [[3, 2] as const, [2, 3] as const]) : [2, 2]
    return {
      ...base,
      cut: 2,
      sum: [
        once('glass and labor', glass(big + small)),
        once(oneOf(random, ONCE), price()),
        each(big, 'big windows', [a, price()], [b, price()]),
        each(small, 'small windows', [`small ${c}`, price()], [`small ${d}`, price()]),
      ],
    }
  }
  if (level === 3) {
    const twin = price()
    const [out, in_] = [oneOf(random, [0, 1]), oneOf(random, [0, 1])]
    const at = (i: number, where: number): number => (i === where ? twin : price())
    return {
      ...base,
      cut: 1,
      sum: [
        ...ONCE.map((id, i) => once(id, at(i, out))),
        each('n', 'windows', ['glass and labor', glass(1)], [a, at(0, in_)], [b, at(1, in_)]),
      ],
    }
  }
  if (level === 4) {
    const tenths = oneOf(
      random,
      oneOf(random, [
        [5, 7, 8, 9],
        [11, 12],
      ] as const),
    )
    return {
      ...base,
      cut: 1,
      whole: { id: tenths < 10 ? 'discount' : 'rush', tenths },
      sum: [
        once('glass and labor', glass(windows)),
        once(oneOf(random, ONCE), price(5)),
        each(windows, 'windows', [a, price(5)], [b, price(5)]),
      ],
    }
  }
  const years = hard ? oneOf(random, [2, 3] as const) : 2
  return {
    ...base,
    cut: 1,
    sum: [
      once(oneOf(random, ONCE), price()),
      grows(
        oneOf(random, hard ? OWED : OWED.filter((v) => v <= 400)),
        oneOf(random, RATES[years]),
        years,
      ),
      each(years, 'years', ['cleaning', price()]),
    ],
  }
}

/** One way to make a round of a bill, and what there is to know about it. */
interface Way {
  readonly shape: Shape
  readonly off: readonly ExtraId[]
  readonly ask: Ask
  /** FP-20: the price of another extra is within $5 of what has to go, or something else is once it is worked out. */
  readonly closePrice: boolean
  readonly close: boolean
  /** Nothing is close in any of these ways. */
  readonly far: boolean
  /** Which extras are right, by where they stand, and how much they come to beside the rest: as often each as not (HS-15). */
  readonly where: string
  readonly rank: string
}
const near = (a: number, b: number): boolean => Math.abs(a - b) <= CLOSE
const third = (all: readonly number[], v: number): string =>
  String(Math.floor((3 * all.filter((a) => a < v).length) / all.length))

/** Every round one such bill makes: one for each way that can be right. */
function waysToAsk(shape: Shape): Way[] {
  if (isLesson(shape)) return []
  const bare: Bill = { ...shape, id: '', ask: { kind: 'total', from: 0, to: 0 } }
  const parts = partsOf(bare)
  // FP-26: only an extra can be picked, so only its price can be close, or the biggest of them.
  const prices = new Map(
    shape.sum
      .flatMap((t) => (t.kind === 'each' ? t.parts : [t.part]))
      .flatMap((p) => (stays(p.id) ? [] : [[p.id, p.price] as const])),
  )
  const priceOf = (w: readonly ExtraId[]): number =>
    w.reduce((s, p) => s + (prices.get(p) ?? Infinity), 0)
  const all = [...prices.values()]
  // Three years are as often there as two where there may be either (FP-26).
  const years = shape.sum.flatMap((t) => (t.kind === 'grows' ? String(t.years) : []))
  const id = (off: readonly ExtraId[]): string =>
    `${shape.whole?.id ?? ''} ${off.map((p) => String(parts.indexOf(p))).join()} ${years.join()}`

  if (shape.level === 3) {
    const twins = parts.filter((p) => all.filter((v) => v === prices.get(p)).length > 1)
    const kinds = [...new Set(all)].sort((a, b) => a - b)
    // FP-22: one price twice, and the other two well apart from it and from each other.
    if (kinds.length !== 3 || kinds.some((p, i) => i > 0 && p - (kinds[i - 1] ?? 0) < APART))
      return []
    const less = priceOf(twins.slice(0, 1))
    const close = kinds.some((p) => p !== less && near(p, less))
    return twins.map((p, i) => ({
      shape,
      off: [p],
      ask: { kind: i === 0 ? 'bill' : 'window', less },
      closePrice: close,
      close,
      far: !close,
      where: id([p]),
      rank: String(kinds.indexOf(less)),
    }))
  }

  const ways = waysOf(bare)
  // FP-21: at level 2 no one extra comes to it either.
  const others = shape.cut === 1 ? ways : [...parts.map((p) => [p]), ...ways]
  if (![[], ...others].every((w) => isWhole(exact(bare, w)))) return []
  const from = total(bare, [])
  const comes = others.map((w) => from - total(bare, w))
  // FP-20: at level 1 all three are well apart.
  if (shape.level === 1 && comes.some((c, i) => comes.some((d, j) => i < j && !apart(c, d))))
    return []
  return ways.flatMap((off): Way[] => {
    const at = others.indexOf(off)
    const goes = comes[at] ?? 0
    // Nothing else comes to it, or to less than $4 from it.
    if (comes.some((c, i) => i !== at && !apart(c, goes))) return []
    const closePrice = ways.some((w) => w !== off && near(priceOf(w), goes))
    // FP-23: without the rush or the discount, something else looks at least as much like it as what is right does.
    const { whole } = shape
    const looks = (c: number): number => Math.abs(whole ? (c * 10) / whole.tenths - goes : c - goes)
    const plainly = others.map((w, i) => (w[0] === whole?.id ? Infinity : looks(comes[i] ?? 0)))
    const trap = whole !== null && plainly.some((v, i) => i !== at && v <= (plainly[at] ?? 0))
    const close = comes.some((c, i) => i !== at && near(c, goes))
    return [
      {
        shape,
        off,
        ask: { kind: 'total', from, to: from - goes },
        closePrice,
        close: whole ? trap : close || closePrice,
        far: !(close || closePrice || (trap && off[0] !== whole?.id)),
        where: id(off),
        rank: third(comes, goes) + (shape.cut === 1 ? third(all, priceOf(off)) : ''),
      },
    ]
  })
}

/** So many to each step of a level, out of what so many bills make. */
const MANY = 72
const BILLS = 1000
/** FP-24: what is owed is seldom close to anything else, so it takes more bills to find enough where it is. */
const OWING = 8000
interface Pool {
  readonly all: readonly Bill[]
  readonly steps: Readonly<Record<Difficulty, readonly Bill[]>>
}
/** The first of every row, then the second of every row that has one, and so on. */
function turns<T>(rows: readonly (readonly T[])[]): T[] {
  const longest = Math.max(0, ...rows.map((r) => r.length))
  return Array.from({ length: longest }, (_, i) => rows.flatMap((r) => r.slice(i, i + 1))).flat()
}
/** Rows of what is alike, in the order of their names. */
function rowsOf(ways: readonly Way[], name: (w: Way) => string): Way[][] {
  const rows = new Map<string, Way[]>()
  for (const w of ways) {
    const row = rows.get(name(w))
    if (row) row.push(w)
    else rows.set(name(w), [w])
  }
  return [...rows.keys()].sort().map((k) => rows.get(k) ?? [])
}
/** One row as so many, so that it gets that many turns. */
const split = <T>(row: readonly T[], into: number): T[][] =>
  Array.from({ length: into }, (_, k) => row.filter((_, i) => i % into === k))
/** By how much an extra comes to beside the others: the least, in between, the most. */
const TURNS: Readonly<Record<string, number>> = { 0: 3, 1: 2, 2: 4 }
/**
 * At level 5 paying later has no price of its own, so the price most like what has to go is one of the other two: always the
 * right one where that is paid once, and so seldom where it is the cleaning, which then mostly has the lower price.
 */
function turnsOf({ rank, off, shape }: Way): number {
  if (shape.level !== 5) return TURNS[rank[0] ?? ''] ?? 1
  const lower = rank.endsWith('0')
  return off[0] === 'cleaning' ? (lower ? 3 : 1) : lower ? 1 : 2
}
function fill(level: Level): Pool {
  const random = seededRandom(9100 + level)
  const first = FIRST[level]
  const seen = new Set<string>([saysOf(first)])
  const some = (step: Difficulty): Bill[] => {
    // FP-20: at level 1 it is a price as it stands on the paper that is close.
    const isClose = (w: Way): boolean => (level === 1 ? w.closePrice : w.close)
    const ways = Array.from({ length: level === 5 ? OWING : BILLS }, () =>
      waysToAsk(shapeOf(level, step, random)),
    )
      .flat()
      .filter((w) => (step === 0 ? w.far : step === 2 || isClose(w)))
    // Each answer in turn, a discount or a rush that hides which it is twice as often as one that doesn't. And for each of
    // them every size in turn, not all from the same one on. TURNS evens out how often the most and the least are right.
    const rows = rowsOf(ways, (w) => `${w.where} ${step === 2 ? String(isClose(w)) : ''}`)
    const lines = rows.flatMap((row, i) => {
      const sizes = rowsOf(row, (w) => w.rank).flatMap((ws) =>
        split(ws, ws[0] ? turnsOf(ws[0]) : 1),
      )
      const from = i % sizes.length
      const line = turns([...sizes.slice(from), ...sizes.slice(0, from)])
      return split(line, level > 3 && step === 2 && row[0]?.close ? 2 : 1)
    })
    const mine: Bill[] = []
    for (const { shape, ask } of turns(lines)) {
      if (mine.length === MANY) break
      const says = saysOf({ ...shape, ask })
      if (seen.has(says)) continue
      seen.add(says)
      mine.push(made({ ...shape, ask }))
    }
    return mine
  }
  const [a = [], b = [], c = []] = STEPS.map(some)
  return { all: [first, ...a, ...b, ...c], steps: { 0: a, 1: b, 2: c } }
}

const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}
export const ROUNDS: Rounds<Bill> & Required<Pick<Rounds<Bill>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // FP-26, HS-14: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((b) => b.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
export const isFirstEver = (b: Bill): boolean => b === FIRST[1]
