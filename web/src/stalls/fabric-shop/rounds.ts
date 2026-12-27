// specs/stalls/w04-fabric-shop.md §4: how long each scarf has to be, what is in the basket, and what the twin has on.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** The lengths of a scarf's pieces, longest first: the same scarf whichever piece comes first (FB-08). */
export type Way = readonly number[]
export interface Order {
  readonly id: string
  /** The scarf is `parts` parts of a yard cut in `yard`. */
  readonly parts: number
  readonly yard: number
  /** How many parts there are on the board: one yard of them, or two (FB-02). */
  readonly board: number
  readonly scraps: readonly number[]
  /** What the twin has on already (FB-08). */
  readonly twin: Way | null
  /** FB-07: a line on the board at the length wanted, from the start. */
  readonly line: boolean
}

export const total = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)
export const inOrder = (all: readonly number[]): Way => [...all].sort((a, b) => b - a)
export const same = (a: readonly number[], b: readonly number[]): boolean =>
  inOrder(a).join('+') === inOrder(b).join('+')

/** Every lot of `size` lengths out of `from`, longest first and each once, with no more than `alike` of a length. */
function lots(from: readonly number[], size: number, alike: number): Way[] {
  const [first, ...rest] = from
  if (size === 0) return [[]]
  if (first === undefined) return []
  return Array.from({ length: Math.min(size, alike) + 1 }, (_, i) => Math.min(size, alike) - i)
    .map((k) => lots(rest, size - k, alike).map((lot) => [...Array<number>(k).fill(first), ...lot]))
    .flat()
}
/** Every scarf of `parts` that the scraps can make, of two pieces or more. */
export function ways(scraps: Way, parts: number): Way[] {
  const found = new Map<string, Way>()
  const go = (i: number, left: number, on: Way): void => {
    if (left === 0 && on.length > 1) found.set(on.join('+'), on)
    for (let j = i; j < scraps.length; j++) {
      const n = scraps[j] ?? 0
      if (n <= left) go(j + 1, left - n, [...on, n])
    }
  }
  go(0, parts, [])
  return [...found.values()]
}
/** FB-15: what comes of taking the longest scrap that still fits, again and again. */
export function greedy(scraps: Way, parts: number): Way {
  let left = parts
  return scraps.filter((n) => {
    if (n > left) return false
    left -= n
    return true
  })
}
/**
 * How the scraps lie in the basket: in two rows as even as can be, neither longer than the board. Null where they don't go in.
 */
export function rows(
  scraps: readonly number[],
  board: number,
): readonly (readonly number[])[] | null {
  const all = scraps.map((_, i) => i)
  let best: number[][] | null = null
  let least = Infinity
  for (let mask = 1; mask < 2 ** (scraps.length - 1); mask++) {
    const two = [0, 1].map((r) => all.filter((i) => ((mask >> i) & 1) === r))
    const [a = 0, b = 0] = two.map((row) => total(row.map((i) => scraps[i] ?? 0)))
    if (Math.max(a, b) <= board && Math.abs(a - b) < least) [best, least] = [two, Math.abs(a - b)]
  }
  return best
}

const order = (
  parts: number,
  yard: number,
  scraps: Way,
  { twin = null, line = false }: { twin?: Way | null; line?: boolean } = {},
): Order =>
  Object.freeze({
    id: [
      `${String(parts)}/${String(yard)}`,
      scraps.join('+'),
      ...(twin ? [twin.join('+')] : []),
      ...(line ? ['line'] : []),
    ].join(':'),
    parts,
    yard,
    board: parts > yard ? yard * 2 : yard,
    scraps,
    twin,
    line,
  })
/** Up to this many baskets for each length, spread over all there are, so that no length comes up more than its share. */
const EACH = 24
const spread = (all: readonly Order[]): Order[] =>
  all.length <= EACH
    ? [...all]
    : Array.from({ length: EACH }, (_, i) => all[Math.floor((i * all.length) / EACH)]).filter(
        (o) => o !== undefined,
      )
const upTo = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** The baskets for a scarf that could be drawn at a level (FB-15). */
function baskets(level: Level, parts: number, yard: number): Order[] {
  const long = parts > yard
  const board = long ? yard * 2 : yard
  const lengths = upTo(1, long ? yard : yard - 1)
    .filter((n) => n !== parts)
    .reverse()
  const [least, most] = ({ 1: [3, 4], 2: [4, 5], 3: [4, 6], 4: [4, 5], 5: [4, 6] } as const)[level]
  return upTo(least, most)
    .flatMap((size) => lots(lengths, size, 3))
    .filter(
      (s) =>
        total(s) > parts &&
        rows(s, board) !== null &&
        // Thirds of a yard come in only one length.
        (new Set(s).size > 1 || yard === 3) &&
        // One whole yard, where a scarf is longer than one.
        (!long || s.filter((n) => n === yard).length === 1),
    )
    .flatMap((s) => {
      const all = ways(s, parts)
      const quick = greedy(s, parts)
      const quickOne = all.some((w) => same(w, quick))
      if (level === 1) return all.length > 0 ? [order(parts, yard, s, { line: true })] : []
      if (level === 2) return all.length > 0 && !quickOne ? [order(parts, yard, s)] : []
      if (level === 4) return all.some((w) => w.includes(yard)) ? [order(parts, yard, s)] : []
      return all
        .filter((twin) => {
          const others = all.filter((w) => w !== twin)
          return (
            twin.length < 4 &&
            others.length > 0 &&
            (level === 5
              ? // The twin has the whole yard on, and nobody else can.
                twin.includes(yard) && others.every((w) => !w.includes(yard))
              : !quickOne || same(twin, quick))
          )
        })
        .map((twin) => order(parts, yard, s, { twin }))
    })
}
const FIXED: Readonly<Record<Level, string>> = {
  1: '3/4:2+1+1:line',
  2: '5/6:4+3+2+2',
  3: '5/8:4+3+2+1:4+1',
  4: '6/4:4+3+1+1',
  5: '5/4:4+3+2+1:4+1',
}
function rounds(level: Level): readonly Order[] {
  const lengths: readonly (readonly [number, number])[] =
    level === 1
      ? [3, 4, 5, 6].flatMap((d) => upTo(2, Math.min(4, d - 1)).map((n) => [n, d] as const))
      : level < 4
        ? [5, 6, 8].flatMap((d) => upTo(4, Math.min(7, d - 1)).map((n) => [n, d] as const))
        : [3, 4].flatMap((d) => upTo(d + 1, 2 * d - 1).map((n) => [n, d] as const))
  return lengths.flatMap(([n, d]) => {
    const all = baskets(level, n, d)
    const first = all.filter((o) => o.id === FIXED[level])
    return [...first, ...spread(all.filter((o) => o.id !== FIXED[level]))]
  })
}

const pools = new Map<Level, readonly Order[]>()
export const ROUNDS: Rounds<Order> = {
  fixed: FIXED,
  ours: /^\d+\/\d+:/,
  pool(level) {
    const all = pools.get(level) ?? rounds(level)
    pools.set(level, all)
    return all
  },
}

export type Verdict = 'right' | 'short' | 'long' | 'twin'
/** What came of the scarf that was sewn. */
export function judge(o: Order, on: readonly number[]): Verdict {
  const n = total(on)
  if (n !== o.parts) return n < o.parts ? 'short' : 'long'
  return o.twin && same(o.twin, on) ? 'twin' : 'right'
}
