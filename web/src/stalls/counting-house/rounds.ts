// specs/stalls/w04-counting-house.md §4: how many crates the ship wants, how it says so, and which hook is broken. Everything is
// counted in whole crates.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { SIZES, WORTH, type Size } from '../shop/tens.ts'

/** So many of one size. */
export type Part = readonly [count: number, size: Size]
/** How many of each size, from single crates up: a load's zeros are its place in the list. */
export type Loads = readonly [ones: number, tens: number, hundreds: number, thousands: number]
export interface Order {
  readonly id: string
  readonly target: number
  /** The hook that is broken, if one is (CH-05). Never the one for single crates (CH-18). */
  readonly broken: Size | null
  /** CH-16: the flag says this in place of a number. */
  readonly list?: readonly Part[]
  /** CH-17: what the small ship took. The big one wants ten times as many. */
  readonly small?: number
}

/** CH-06: how many of each size the ship has room for. */
export const ROOM: Loads = [99, 99, 99, 9]
export const NONE: Loads = [0, 0, 0, 0]

export const total = (l: Loads): number =>
  SIZES.reduce<number>((sum, s) => sum + l[s] * (WORTH[s] ?? 0), 0)
export const lifts = (l: Loads): number => l.reduce((sum, n) => sum + n, 0)
/** What makes a number in the fewest lifts: the biggest load that still fits, again and again. */
export function fewest(target: number, broken: Size | null): Loads {
  let left = target
  const out: [number, number, number, number] = [0, 0, 0, 0]
  for (const s of SIZES) {
    if (s === broken) continue
    const worth = WORTH[s] ?? 1
    out[s] = Math.floor(left / worth)
    left %= worth
  }
  return out
}

export type Verdict = 'right' | 'tide' | 'few' | 'many'
export function judge(o: Order, aboard: Loads): Verdict {
  const off = total(aboard) - o.target
  if (off !== 0) return off < 0 ? 'few' : 'many'
  return lifts(aboard) === lifts(fewest(o.target, o.broken)) ? 'right' : 'tide'
}
/** The sizes of which there are ten or more that one bigger load could have carried (CH-10). */
export const tradable = (o: Order, aboard: Loads): Size[] =>
  ([0, 1, 2] as const).filter((s) => aboard[s] >= 10 && s + 1 !== o.broken)

const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => i + from)
const digits = (n: number): number[] => [...String(n)].map(Number)
const digitOf = (n: number, s: Size): number => Math.floor(n / (WORTH[s] ?? 1)) % 10
const sum = (n: number): number => digits(n).reduce((a, b) => a + b, 0)
/** CH-23: what the lessons count. */
const lesson = (n: number): boolean => n === 236 || n === 2360
const PLACES = ['ones', 'tens', 'hundreds', 'thousands'] as const

const plain = (n: number, broken: Size | null): Order =>
  Object.freeze({
    id: `${String(n)}${broken === null ? '' : `, no ${PLACES[broken]}`}`,
    target: n,
    broken,
  })
const tenTimes = (n: number, broken: Size | null): Order =>
  Object.freeze({
    id: `10 x ${String(n)}${broken === null ? '' : `, no ${PLACES[broken]}`}`,
    target: n * 10,
    broken,
    small: n,
  })
const listed = (list: readonly Part[]): Order =>
  Object.freeze({
    id: list.map(([n, s]) => `${String(n)} ${PLACES[s]}`).join(', '),
    target: list.reduce((all, [n, s]) => all + n * (WORTH[s] ?? 0), 0),
    broken: null,
    list: Object.freeze([...list]),
  })
/** CH-15: a round nobody has to hold too long for. */
const fair = (o: Order): boolean => {
  const best = fewest(o.target, o.broken)
  return lifts(best) <= 60 && Math.max(...best) <= 50 && o.target < 10_000 && !lesson(o.target)
}

/** CH-16: three sizes, one or two of them ten or more. */
function lists(): Order[] {
  const out = [
    listed([
      [3, 2],
      [14, 1],
      [5, 0],
    ]),
  ]
  const threes: readonly (readonly [Size, Size, Size])[] = [
    [2, 1, 0],
    [3, 2, 1],
    [3, 2, 0],
    [3, 1, 0],
  ]
  const ways = [
    [0, 1, 2],
    [2, 1, 0],
    [1, 0, 2],
    [0, 2, 1],
    [1, 2, 0],
  ] as const
  threes.forEach((sizes, k) => {
    for (const a of range(1, k === 0 ? 9 : 4))
      for (const b of range(1, 19))
        for (const c of range(1, 19)) {
          if ((b < 10 && c < 10) || (a * 5 + b * 3 + c) % (k === 0 ? 7 : 5) !== 0) continue
          const parts: Part[] = [
            [a, sizes[0]],
            [b, sizes[1]],
            [c, sizes[2]],
          ]
          const way = ways[(a + b + c) % ways.length] ?? ways[0]
          out.push(listed(way.flatMap((i) => (parts[i] ? [parts[i]] : []))))
        }
  })
  const seen = new Set<string>()
  return out.filter((o) => {
    if (seen.has(o.id)) return false
    seen.add(o.id)
    return fair(o) && o.target < 5000
  })
}

function orders(level: Level): Order[] {
  if (level === 1)
    return range(111, 999)
      .filter((n) => !digits(n).includes(0) && sum(n) <= 16)
      .map((n) => plain(n, null))
      .filter(fair)
  if (level === 2)
    return range(1000, 9999)
      .filter((n) => {
        const zeros = digits(n).filter((d) => d === 0).length
        return (zeros === 1 || zeros === 2) && sum(n) <= 16
      })
      .map((n) => plain(n, null))
      .filter(fair)
  // One hook in three, and its digit is never 0, or nothing would come of it. A long hold is fun, but not every time.
  const hooks: readonly Size[] = [1, 2, 3]
  if (level === 3)
    return hooks.flatMap((b) =>
      range(1001, 9999)
        .filter((n) => digitOf(n, b) > 0)
        .map((n) => plain(n, b))
        .filter((o) => {
          const most = Math.max(...fewest(o.target, o.broken))
          const rare = most > 30 ? 28 : 7
          return fair(o) && most >= 10 && (o.target === 1230 || (o.target * 3 + b) % rare === 0)
        }),
    )
  if (level === 4) return lists()
  const small = range(101, 999).filter((n) => sum(n) <= 16)
  return [
    ...small.map((n) => tenTimes(n, null)),
    ...hooks.flatMap((b) =>
      small.filter((n) => digitOf(n * 10, b) > 0 && (n + b) % 5 === 0).map((n) => tenTimes(n, b)),
    ),
  ].filter(fair)
}

const pools = new Map<Level, readonly Order[]>()
export const ROUNDS: Rounds<Order> = {
  fixed: {
    1: '243',
    2: '2034',
    3: '1230, no hundreds',
    4: '3 hundreds, 14 tens, 5 ones',
    5: '10 x 132',
  },
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      kept = orders(level)
      pools.set(level, kept)
    }
    return kept
  },
}
