// specs/stalls/w04-rope-and-tailor.md §4: what is ordered, how long that is on the ruler, and what comes of the ropes a player
// cuts. Everything is a whole number of inches or centimeters.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export type Unit = 'yard' | 'foot' | 'inch' | 'meter' | 'centimeter'
/** How many inches or centimeters each is. */
export const LONG: Readonly<Record<Unit, number>> = {
  yard: 36,
  foot: 12,
  inch: 1,
  meter: 100,
  centimeter: 1,
}
/** So many of a unit. Only a half is ever not whole. */
export interface Part {
  readonly n: number
  readonly unit: Unit
}
export interface Order {
  readonly parts: readonly Part[]
  /** In what the ruler is marked in. */
  readonly long: number
}
export interface Job {
  readonly id: string
  /** `one`: a rope for one order. `roll`: some from one roll (RO-17). `long`: longer than the ruler (RO-18). */
  readonly kind: 'one' | 'roll' | 'long'
  readonly unit: 'inch' | 'centimeter'
  readonly orders: readonly Order[]
}
/** RO-15: how far the ruler goes. */
export const reachOf = ({ unit }: Pick<Job, 'unit'>): number => (unit === 'inch' ? 84 : 250)
/** RO-17: what is on the roll at the start: exactly what the orders come to. */
export const rollOf = ({ orders }: Pick<Job, 'orders'>): number =>
  orders.reduce((sum, o) => sum + o.long, 0)

const order = (...parts: readonly (readonly [n: number, unit: Unit])[]): Order => ({
  parts: parts.map(([n, unit]) => ({ n, unit })),
  long: parts.reduce((sum, [n, unit]) => sum + n * LONG[unit], 0),
})
const LETTER: Readonly<Record<Unit, string>> = {
  yard: 'y',
  foot: 'f',
  inch: 'i',
  meter: 'm',
  centimeter: 'c',
}
const idOf = (o: Order): string =>
  o.parts.map(({ n, unit }) => `${String(n)}${LETTER[unit]}`).join('')
const job = (kind: Job['kind'], unit: Job['unit'], ...orders: readonly Order[]): Job =>
  Object.freeze({
    id: (kind === 'long' ? 'long:' : '') + orders.map(idOf).join('+'),
    kind,
    unit,
    orders,
  })

const feet = (n: number): Order => order([n, 'foot'])
const and = (f: number, i: number): Order => order([f, 'foot'], [i, 'inch'])
const yards = (y: number, f = 0): Order =>
  f ? order([y, 'yard'], [f, 'foot']) : order([y, 'yard'])
const meters = (m: number, c = 0): Order =>
  c ? order([m, 'meter'], [c, 'centimeter']) : order([m, 'meter'])
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1)

const POOLS: Readonly<Record<Level, readonly Job[]>> = {
  1: [3, 4, 5, 6, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5].map((n) => job('one', 'inch', feet(n))),
  // As many with a yard in them as without.
  2: [
    ...[yards(1, 2), yards(1), yards(2), yards(1, 1), yards(2, 1)],
    ...[and(1, 3), and(2, 5), and(3, 2), and(3, 9), and(4, 4), and(5, 7)],
  ].map((o) => job('one', 'inch', o)),
  3: (
    [
      [and(1, 6), yards(1), and(2, 2)],
      [and(1, 2), and(2, 3), yards(1)],
      [yards(1, 1), and(1, 4), feet(1.5)],
      [and(2, 7), yards(1)],
      [feet(3), and(1, 9), and(1, 1)],
      [yards(1, 2), and(1, 5)],
      [feet(2.5), and(2, 4), and(1, 3)],
      [and(3, 7), yards(1)],
      [feet(4), and(1, 7), and(1, 1)],
      [yards(1), feet(1.5), and(1, 10)],
      [and(4, 2), feet(2.5)],
      [yards(1, 1), and(2, 8)],
      [and(1, 8), and(2, 9), feet(3)],
      [feet(3.5), yards(1)],
    ] as const
  ).map((orders) => job('roll', 'inch', ...orders)),
  4: [
    ...upTo(19)
      .filter((n) => n !== 10)
      .map((n) => meters(1, n * 5)),
    ...upTo(9).map((n) => meters(2, n * 5)),
    ...[meters(0.5), meters(1.5)],
  ].map((o) => job('one', 'centimeter', o)),
  5: [...[3, 4, 5, 6].map((n) => yards(n)), ...upTo(10).map((n) => feet(n + 7))].map((o) =>
    job('long', 'inch', o),
  ),
}
export const ROUNDS: Rounds<Job> = {
  fixed: { 1: '3f', 2: '1y2f', 3: '1f6i+1y+2f2i', 4: '1m40c', 5: 'long:4y' },
  pool: (level) => POOLS[level],
}

// ── what a player made ──
export interface Work {
  /** How much rope is pulled along the ruler. */
  readonly out: number
  /** RO-17: the rope each order has been given. */
  readonly cuts: readonly (number | null)[]
  /** RO-18: the pulls that are added so far. */
  readonly held: readonly number[]
}
export const nothing = ({ orders, kind }: Job): Work => ({
  out: 0,
  cuts: kind === 'roll' ? orders.map(() => null) : [],
  held: [],
})
/** RO-18: so many can be added, and one more is on the ruler. */
export const HOLDS = 4
const sum = (all: readonly (number | null)[]): number =>
  all.reduce<number>((a, b) => a + (b ?? 0), 0)
/** What is left on the roll: a pull that isn't cut is still on it. */
export const leftOn = (j: Job, w: Work): number => rollOf(j) - sum(w.cuts)
/** How far the rope can be pulled. */
export const mostOut = (j: Job, w: Work): number =>
  j.kind === 'roll' ? (turnOf(j, w) === null ? 0 : Math.min(reachOf(j), leftOn(j, w))) : reachOf(j)
/** RO-17: whose turn it is: the first that has no rope. */
export function turnOf(j: Job, w: Work): number | null {
  if (j.kind !== 'roll') return 0
  const i = w.cuts.indexOf(null)
  return i < 0 ? null : i
}
/** RO-17: the roll is empty and somebody has no rope yet: one has to be put back. */
export const stuck = (j: Job, w: Work): boolean =>
  j.kind === 'roll' && turnOf(j, w) !== null && leftOn(j, w) === 0
/** The rope each order gets. */
export const ropesOf = (j: Job, w: Work): number[] =>
  j.kind === 'roll' ? w.cuts.map((c) => c ?? 0) : [sum(w.held) + w.out]
/** RO-05, RO-17, RO-18: whether there is a rope for everybody. */
export const complete = (j: Job, w: Work): boolean =>
  j.kind === 'roll' ? w.cuts.every((c) => c !== null) : ropesOf(j, w).every((n) => n > 0)
/** How much too long each rope is: below nothing, how much too short. */
export const offBy = (j: Job, w: Work): number[] =>
  ropesOf(j, w).map((n, i) => n - (j.orders[i]?.long ?? 0))

const whole = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi
/** What was kept, or null where this build can't read it. */
export function read(was: unknown, j: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { out, cuts, held } = was as Partial<Record<keyof Work, unknown>>
  const reach = reachOf(j)
  if (!whole(out, 0, reach) || !Array.isArray(cuts) || !Array.isArray(held)) return null
  if (cuts.length !== nothing(j).cuts.length || held.length > (j.kind === 'long' ? HOLDS : 0))
    return null
  if (!cuts.every((c) => c === null || whole(c, 1, reach))) return null
  if (!held.every((h) => whole(h, 1, reach))) return null
  const w: Work = { out, cuts: cuts as (number | null)[], held: held as number[] }
  return leftOn(j, w) >= 0 && out <= mostOut(j, w) ? w : null
}

/** RO-10: an order in the bigger unit's rulers laid end to end, and what is over. A half of one is over too. */
export interface Laid {
  readonly big: 'foot' | 'meter'
  /** How many whole ones, how long each is, and how much is over. */
  readonly many: number
  readonly each: number
  readonly rest: number
  /** How many of them are in yards, three by three. */
  readonly yards: number
}
export function laid(o: Order): Laid {
  const metric = o.parts.some((p) => p.unit === 'meter')
  const each = metric ? LONG.meter : LONG.foot
  return {
    big: metric ? 'meter' : 'foot',
    many: Math.floor(o.long / each),
    each,
    rest: o.long % each,
    yards: o.parts.reduce((y, p) => y + (p.unit === 'yard' ? p.n : 0), 0),
  }
}
