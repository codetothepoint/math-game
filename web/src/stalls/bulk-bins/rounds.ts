// specs/stalls/w04-bulk-bins.md §4: who is waiting, how much each of them wants, and how long the trough is. Everything is
// counted in the helping's own parts of a pound.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** So many customers who each want n parts. */
export interface Kind {
  readonly count: number
  readonly n: number
}
export interface Order {
  readonly id: string
  /** The parts of a pound: halves, thirds and so on. Never sevenths (BB-23). */
  readonly d: number
  readonly kinds: readonly Kind[]
  /** The trough's length, in pounds. */
  readonly pounds: number
}
export const total = (o: Order): number => o.kinds.reduce((sum, k) => sum + k.count * k.n, 0)
/** Every customer's helping, in the order they stand. */
export const helpings = (o: Order): number[] =>
  o.kinds.flatMap((k) => Array.from({ length: k.count }, () => k.n))
const idOf = (d: number, kinds: readonly Kind[]): string =>
  kinds.map((k) => `${String(k.count)}*${String(k.n)}/${String(d)}`).join('+')
const order = (d: number, pounds: number, kinds: readonly Kind[]): Order =>
  Object.freeze({ id: idOf(d, kinds), d, kinds: Object.freeze([...kinds]), pounds })

const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => i + from)
const whole = (o: Order): boolean => total(o) % o.d === 0

function orders(level: Level): Order[] {
  if (level === 1)
    return range(2, 6).flatMap((d) =>
      range(3, 8)
        .filter((k) => k < 3 * d)
        .map((count) => order(d, count < 2 * d ? 2 : 3, [{ count, n: 1 }])),
    )
  if (level === 2)
    return range(3, 6).flatMap((d) =>
      range(2, d - 1).flatMap((n) =>
        range(3, 5)
          .filter((count) => count * n < 4 * d)
          .map((count) => order(d, 4, [{ count, n }])),
      ),
    )
  if (level === 3)
    return [3, 4, 5, 6, 8].flatMap((d) =>
      range(2, d - 1).flatMap((n) =>
        range(5, 9)
          .filter((count) => count * n > 2 * d && count * n <= 7 * d)
          .map((count) => order(d, 8, [{ count, n }])),
      ),
    )
  if (level === 4)
    return [3, 4, 5, 6]
      .flatMap((d) =>
        range(1, d - 1).flatMap((a) =>
          range(1, d - 1)
            .filter((b) => b !== a)
            .flatMap((b) =>
              range(2, 4).flatMap((m) =>
                range(2, 4).map((n) =>
                  order(d, 6, [
                    { count: m, n: a },
                    { count: n, n: b },
                  ]),
                ),
              ),
            ),
        ),
      )
      .filter((o) => total(o) < 6 * o.d && total(o) > o.d)
  const one = [5, 6, 8, 9, 10].flatMap((d) =>
    range(2, d - 1).flatMap((n) => range(6, 9).map((count) => order(d, 8, [{ count, n }]))),
  )
  const two = [5, 6, 8, 9, 10].flatMap((d) =>
    range(2, d - 1).flatMap((a) =>
      range(2, d - 1)
        .filter((b) => Math.abs(b - a) > 1 && (a + b * 2) % 3 === 0)
        .map((b) =>
          order(d, 8, [
            { count: 3 + ((a + b) % 2), n: a },
            { count: 3 + ((a * b) % 3), n: b },
          ]),
        ),
    ),
  )
  return [...one, ...two].filter((o) => total(o) < 8 * o.d && total(o) > 3 * o.d)
}

const pools = new Map<Level, readonly Order[]>()
export const ROUNDS: Rounds<Order> = {
  fixed: {
    1: '5*1/4',
    2: '3*2/3',
    3: '6*3/4',
    4: '3*1/4+2*3/4',
    5: '8*5/6',
  },
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const all = orders(level)
      // BB-15: from level 3, a whole number of pounds at most one time in five.
      const plain = all.filter((o) => !whole(o))
      kept =
        level < 3 ? all : [...plain, ...all.filter(whole).slice(0, Math.floor(plain.length / 5))]
      pools.set(level, kept)
    }
    return kept
  },
}

export type Verdict = 'right' | 'short' | 'over'
export function judge(o: Order, at: number): Verdict {
  const off = at - total(o)
  return off === 0 ? 'right' : off < 0 ? 'short' : 'over'
}
/** What each customer gets of so many parts, first come first served. */
export function served(o: Order, at: number): number[] {
  let left = at
  return helpings(o).map((n) => {
    const got = Math.min(n, left)
    left -= got
    return got
  })
}
