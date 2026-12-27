// specs/stalls/w04-coin-counter.md §4: prices in hundredths of a dollar, and what is in the purse to pay them with.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export interface Coins {
  readonly dimes: number
  readonly pennies: number
}
export interface Price {
  readonly id: string
  readonly price: number
  /** Every coin there is, the ones in the machine among them. */
  readonly all: Coins
  /** What is in the machine when the round starts. */
  readonly start: Coins
}
export const worth = (c: Coins): number => c.dimes * 10 + c.pennies
const NONE: Coins = { dimes: 0, pennies: 0 }
const priced = (price: number, all: Coins, start: Coins = NONE): Price =>
  Object.freeze({
    id: `${String(price)};${String(all.dimes)}+${String(all.pennies)};${String(start.dimes)}+${String(start.pennies)}`,
    price,
    all,
    start,
  })
/** Every number of dimes that can be in a right answer. */
export const answers = (p: Price): number[] =>
  Array.from({ length: p.all.dimes + 1 }, (_, d) => d).filter((d) => {
    const rest = p.price - 10 * d
    return rest >= 0 && rest <= p.all.pennies
  })

/** CC-23: what the lessons work with is never a price. */
const LESSON = new Set([10, 60, 61])
const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => i + from).filter((n) => !LESSON.has(n))
/** The first dollar and more, in pennies at the most: a longer pour is only a longer wait. */
const POUR = 29

function rounds(level: Level): Price[] {
  if (level === 1)
    return range(20, 90)
      .filter((n) => n % 10 === 0)
      .map((n) => priced(n, { dimes: 9, pennies: 9 }))
  if (level === 2)
    return range(11, 99)
      .filter((n) => n % 10 !== 0)
      .map((n) => priced(n, { dimes: 9, pennies: 9 }))
  if (level === 3)
    return range(21, 79)
      .filter((n) => n % 10 !== 0)
      .flatMap((n) => {
        const tens = Math.floor(n / 10)
        return [tens - 1, tens - 2]
          .filter((dimes) => dimes >= 1)
          .map((dimes) => priced(n, { dimes, pennies: 30 }))
      })
  if (level === 4)
    return range(31, 99).flatMap((n) => {
      const tens = Math.floor(n / 10)
      return [1, 2, 3].flatMap((d) =>
        [2, 5, 8, 13]
          .map((pennies) => ({ dimes: d, pennies }))
          .filter((s) => n - worth(s) >= 11 && n - worth(s) <= 45)
          // Enough to go on with, but one dime short of doing it all with dimes when the pennies in make that no use.
          .map((s) => {
            const dimes = Math.max(s.dimes + 1, tens - 1)
            // All of it together is never more than the one dollar tray holds.
            return priced(n, { dimes, pennies: Math.min(30, 100 - 10 * dimes) }, s)
          }),
      )
    })
  return range(101, 149)
    .filter((n) => n % 10 !== 0)
    .flatMap((n) =>
      [9, 10, 11, 12]
        .filter((dimes) => n - 10 * dimes <= POUR)
        .map((dimes) => priced(n, { dimes, pennies: 30 })),
    )
}

const pools = new Map<Level, readonly Price[]>()
export const ROUNDS: Rounds<Price> = {
  fixed: {
    1: '30;9+9;0+0',
    2: '24;9+9;0+0',
    3: '35;2+30;0+0',
    4: '47;3+30;2+5',
    5: '112;12+30;0+0',
  },
  pool(level) {
    const kept = pools.get(level) ?? rounds(level).filter((p) => answers(p).length > 0)
    pools.set(level, kept)
    return kept
  },
}

export type Verdict = 'right' | 'short' | 'over'
export function judge(p: Price, paid: Coins): Verdict {
  const off = worth(paid) - p.price
  return off === 0 ? 'right' : off < 0 ? 'short' : 'over'
}
