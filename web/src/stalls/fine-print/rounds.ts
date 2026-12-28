// Fine Print's rounds (specs/stalls/w09-fine-print.md §4): a bill as the sum it is, what it has to come down to, and which rounds a
// level has. What a bill comes to is worked out in bill.ts.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { exact, isWhole, partsOf, total, waysOf } from './bill.ts'

export type PartId =
  | 'visit'
  | 'cleanup'
  | 'glass'
  | 'labor'
  | 'paint'
  | 'small glass'
  | 'small labor'
  | 'small paint'
  | 'discount'
  | 'tax'
  | 'repair'
  | 'late fee'
  | 'storage'
export interface Part {
  readonly id: PartId
  /** What stands under it. Both kinds of window may have glass. */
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
  readonly of: 'windows' | 'big windows' | 'small windows' | 'months'
  readonly parts: readonly Part[]
}
/** FP-24: a repair whose late fee multiplies it, by so many tenths each month. */
export interface Grows {
  readonly kind: 'grows'
  readonly part: Part
  readonly tenths: number
  readonly months: number
}
export type Term = Once | Group | Grows
export type Ask =
  | { readonly kind: 'total'; readonly from: number; readonly to: number }
  /** FP-22: so much less on every bill, or for every window. */
  | { readonly kind: 'bill' | 'window'; readonly less: number }
/** The town's people (specs/design/world-09/growth/halflife-hollow.md §5), as its cast has them. Cesar keeps the shop. */
export const NEIGHBORS = {
  wangari: 'Wangari',
  percy: 'Percy',
  sofya: 'Sofya',
  kiyoshi: 'Kiyoshi',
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
  /** How many parts come off. */
  readonly cut: 1 | 2
  /** FP-23: what the whole bill is multiplied by, in tenths. */
  readonly whole: { readonly id: 'discount' | 'tax'; readonly tenths: number } | null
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
const grows = (price: number, tenths: number, months: number): Grows => ({
  kind: 'grows',
  part: { id: 'repair', label: 'repair', price },
  tenths,
  months,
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
          ? `${String(t.part.price)} ${t.part.id} x ${String(t.tenths)}/10^${String(t.months)}`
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
function asking(b: Shape, off: readonly PartId[]): Bill {
  const bare: Bill = { ...b, id: sumText(b.sum), ask: { kind: 'total', from: 0, to: 0 } }
  return made({ ...b, ask: { kind: 'total', from: total(bare, []), to: total(bare, off) } })
}

/** FP-25. */
const FIRST: Readonly<Record<Level, Bill>> = {
  1: asking(
    {
      level: 1,
      who: 'wangari',
      cut: 1,
      whole: null,
      sum: [once('visit', 40), each(3, 'windows', ['glass', 25], ['labor', 12])],
    },
    ['labor'],
  ),
  2: asking(
    {
      level: 2,
      who: 'percy',
      cut: 2,
      whole: null,
      sum: [
        once('visit', 20),
        each(3, 'big windows', ['glass', 25], ['labor', 15]),
        each(2, 'small windows', ['small glass', 35], ['small paint', 17]),
      ],
    },
    ['labor', 'small paint'],
  ),
  3: made({
    level: 3,
    who: 'jagadish',
    cut: 1,
    whole: null,
    sum: [
      once('visit', 40),
      once('cleanup', 15),
      each('n', 'windows', ['glass', 25], ['labor', 15]),
    ],
    ask: { kind: 'bill', less: 15 },
  }),
  4: asking(
    {
      level: 4,
      who: 'sofya',
      cut: 1,
      whole: { id: 'tax', tenths: 12 },
      sum: [once('visit', 30), each(3, 'windows', ['glass', 25], ['labor', 15])],
    },
    ['labor'],
  ),
  5: asking(
    {
      level: 5,
      who: 'kiyoshi',
      cut: 1,
      whole: null,
      sum: [once('visit', 40), grows(100, 12, 2), each(2, 'months', ['storage', 15])],
    },
    ['late fee'],
  ),
}

/** FP-26: how hard, from 0 to 2: nothing else is close, then something is, then more windows and bigger prices. */
export type Difficulty = 0 | 1 | 2
const STEPS: readonly Difficulty[] = [0, 1, 2]
/** FP-20: dollars that count as close, and the least there is between what two parts come to. */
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
const PRICES = { low: 5, some: 40, high: 60 } as const
/** FP-31: the lesson's child has a ticket for 8 and a lunch for 6, and its coefficient is 14. */
const isLesson = (b: Shape): boolean =>
  b.sum.some((t) =>
    t.kind === 'grows'
      ? t.part.price === 90
      : t.kind === 'each' &&
        ((t.times === 4 && t.parts.every((p) => p.price === 8 || p.price === 6)) ||
          (t.times === 'n' && t.parts.some((p) => p.price === 14))),
  )
/** FP-24: what can be worked out by hand. */
const RATES = { 2: [11, 12, 13, 14, 15], 3: [12, 15] } as const
/** Repairs that come out in whole dollars after two months or three. */
const REPAIRS = [20, 25, 40, 50, 60, 75, 80, 100, 120, 125, 150, 160, 175, 200, 225, 250] as const

function shapeOf(level: Level, step: Difficulty, random: RandomSource): Shape {
  const hard = step === 2
  const price = (by = 1): number =>
    between(random, (hard ? 10 : PRICES.low) / by, (hard ? PRICES.high : PRICES.some) / by) * by
  const second = (): 'labor' | 'paint' => oneOf(random, ['labor', 'paint'])
  const base = { level, who: oneOf(random, Object.keys(NEIGHBORS) as Neighbor[]), whole: null }
  const windows = hard ? between(random, 4, 5) : between(random, 2, 3)
  if (level === 1)
    return {
      ...base,
      cut: 1,
      sum: [
        once('visit', price()),
        each(windows, 'windows', ['glass', price()], [second(), price()]),
      ],
    }
  if (level === 2) {
    // FP-21: no more than five windows in all, so that every one has room for its tags.
    const [big, small] = hard ? oneOf(random, [[3, 2] as const, [2, 3] as const]) : [2, 2]
    const [a, b] = oneOf(random, [
      ['labor', 'small paint'] as const,
      ['paint', 'small labor'] as const,
    ])
    return {
      ...base,
      cut: 2,
      sum: [
        once('visit', price()),
        each(big, 'big windows', ['glass', price()], [a, price()]),
        each(small, 'small windows', ['small glass', price()], [b, price()]),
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
        once('visit', at(0, out)),
        once('cleanup', at(1, out)),
        each('n', 'windows', ['glass', at(0, in_)], [second(), at(1, in_)]),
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
      whole: { id: tenths < 10 ? 'discount' : 'tax', tenths },
      sum: [
        once('visit', price(5)),
        each(windows, 'windows', ['glass', price(5)], [second(), price(5)]),
      ],
    }
  }
  const months = hard ? oneOf(random, [2, 3] as const) : 2
  const repairs = hard ? REPAIRS : REPAIRS.filter((r) => r <= 125)
  return {
    ...base,
    cut: 1,
    sum: [
      once('visit', price()),
      grows(oneOf(random, repairs), oneOf(random, RATES[months]), months),
      each(months, 'months', ['storage', price()]),
    ],
  }
}

/** One way to make a round of a bill, and what there is to know about it. */
interface Way {
  readonly shape: Shape
  readonly off: readonly PartId[]
  readonly ask: Ask
  /** FP-20: another price on the bill is within $5 of what has to go, or something else is once it is worked out. */
  readonly closePrice: boolean
  readonly close: boolean
  /** Nothing is close in any of these ways. */
  readonly far: boolean
  /** Which parts are right, by where they stand, and how much they come to beside the rest: as often each as not (HS-15). */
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
  const prices = new Map(
    shape.sum.flatMap((t) => (t.kind === 'each' ? t.parts : [t.part])).map((p) => [p.id, p.price]),
  )
  const priceOf = (w: readonly PartId[]): number =>
    w.reduce((s, p) => s + (prices.get(p) ?? Infinity), 0)
  const all = [...prices.values()]
  const id = (off: readonly PartId[]): string =>
    `${shape.whole?.id ?? ''} ${off.map((p) => String(parts.indexOf(p))).join()}`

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
  // FP-21: at level 2 no one part comes to it either.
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
    // Nothing else comes to it, or to less than $4 from it, and a discount never helps (FP-23).
    if (goes <= 0 || comes.some((c, i) => i !== at && !apart(c, goes))) return []
    const closePrice = ways.some((w) => w !== off && near(priceOf(w), goes))
    // FP-23: without the tax or the discount, something else looks at least as much like it as what is right does.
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
/** By how much a part comes to beside the others: the least, in between, the most. */
const TURNS: Readonly<Record<string, number>> = { 0: 3, 1: 2, 2: 4 }
function fill(level: Level): Pool {
  const random = seededRandom(9100 + level)
  const first = FIRST[level]
  const seen = new Set<string>([saysOf(first)])
  const some = (step: Difficulty): Bill[] => {
    // FP-20: at level 1 it is a price as it stands on the paper that is close.
    const isClose = (w: Way): boolean => (level === 1 ? w.closePrice : w.close)
    const ways = Array.from({ length: BILLS }, () => waysToAsk(shapeOf(level, step, random)))
      .flat()
      .filter((w) => (step === 0 ? w.far : step === 2 || isClose(w)))
    // Each answer in turn, a discount or a tax that hides which it is twice as often as one that doesn't. And for each of
    // them every size in turn, not all from the same one on. TURNS evens out how often the most and the least are right.
    const rows = rowsOf(ways, (w) => `${w.where} ${step === 2 ? String(isClose(w)) : ''}`)
    const lines = rows.flatMap((row, i) => {
      const sizes = rowsOf(row, (w) => w.rank).flatMap((ws) =>
        split(ws, TURNS[ws[0]?.rank[0] ?? ''] ?? 1),
      )
      const from = i % sizes.length
      const line = turns([...sizes.slice(from), ...sizes.slice(0, from)])
      return split(line, level === 4 && step === 2 && row[0]?.close ? 2 : 1)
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
