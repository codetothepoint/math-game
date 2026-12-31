// specs/stalls/w04-juice-stand.md §4: what is in the clay jug already, what the order says, and what came of a pour. Everything
// is counted in parts of a cup.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export interface Order {
  readonly id: string
  /** How many parts the full measuring cup has. */
  readonly jug: number
  /** What is in the clay jug already, one juice after another. */
  readonly have: readonly number[]
  /** Whether more goes in, or some comes out (JC-04). */
  readonly way: 'in' | 'out'
  readonly want: number
}
const total = (have: readonly number[]): number => have.reduce((a, b) => a + b, 0)
export const answer = (o: Order): number => Math.abs(o.want - total(o.have))
/** The most the player can pour or let out: the measuring cup is full once, and the clay jug holds what it holds. */
export const most = (o: Order): number => (o.way === 'in' ? o.jug : total(o.have))
/** What is in the clay jug after `poured` parts. */
export const holds = (o: Order, poured: number): number =>
  total(o.have) + (o.way === 'in' ? poured : -poured)

const order = (jug: number, have: readonly number[], way: 'in' | 'out', want: number): Order =>
  Object.freeze({
    id: `${have.join('+')}${way === 'in' ? '+' : '-'}_=${String(want)}/${String(jug)}`,
    jug,
    have,
    way,
    want,
  })
const upTo = (n: number, from = 1): number[] =>
  Array.from({ length: Math.max(0, n - from + 1) }, (_, i) => i + from)

/** An order's most parts: more are too thin to count in the customer's glass. */
const PARTS = 13

function rounds(level: Level): Order[] {
  const make = (jugs: readonly number[], f: (jug: number) => Order[]): Order[] =>
    jugs.flatMap(f).filter((o) => {
      const n = answer(o)
      // JC-15. At the first three levels the answer isn't lying on the slip.
      return n >= 1 && n <= o.jug && o.want <= PARTS && !(level <= 3 && o.have.includes(n))
    })
  if (level === 1)
    return make([4, 5, 6], (d) =>
      upTo(d - 1).flatMap((a) => upTo(d, a + 1).map((c) => order(d, [a], 'in', c))),
    )
  if (level === 2)
    return make([6, 8, 10], (d) =>
      upTo(d - 2).flatMap((a) =>
        upTo(d - 1 - a).flatMap((b) => upTo(d, a + b + 1).map((c) => order(d, [a, b], 'in', c))),
      ),
    )
  if (level === 3)
    return make([4, 5, 6, 8], (d) =>
      upTo(d - 1, 2).flatMap((a) => upTo(a + d, d + 1).map((c) => order(d, [a], 'in', c))),
    )
  if (level === 4)
    return make([4, 5, 6, 8], (d) =>
      upTo(2 * d - 1, d + 1).flatMap((a) => upTo(d - 1, 2).map((c) => order(d, [a], 'out', c))),
    )
  return make([5, 6, 8, 10], (d) =>
    upTo(d - 1, 2).flatMap((a) =>
      upTo(d - 1, 2).flatMap((b) => [
        ...upTo(2 * d - 1, Math.max(d, a + b) + 1).map((c) => order(d, [a, b], 'in', c)),
        ...(a + b > d ? upTo(a + b - 1, 2).map((c) => order(d, [a, b], 'out', c)) : []),
      ]),
    ),
  )
}

const pools = new Map<Level, readonly Order[]>()
export const ROUNDS: Rounds<Order> = {
  fixed: {
    1: '1+_=3/4',
    2: '1+4+_=7/8',
    3: '3+_=5/4',
    4: '10-_=7/8',
    5: '5+6-_=7/8',
  },
  pool(level) {
    const kept = pools.get(level) ?? rounds(level)
    pools.set(level, kept)
    return kept
  },
}

export type Verdict = 'right' | 'little' | 'short' | 'over'
export function judge(o: Order, poured: number): { verdict: Verdict; off: number } {
  const off = holds(o, poured) - o.want
  return {
    verdict: off === 0 ? 'right' : off > 0 ? 'over' : off < -2 ? 'short' : 'little',
    off,
  }
}
