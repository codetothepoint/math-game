// specs/stalls/w04-produce-scale.md §4: what is on the rack, and which of it balances. Weights are kept as they are written,
// since 0.5 and 0.50 look different on a rack; everything is worked out in hundredths of a pound.
import { seededRandom } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import { shuffled } from '../shop/say.ts'
import type { Rounds } from '../shop/state.ts'

export interface Rack {
  readonly id: string
  /** As they stand on the rack when the round starts. */
  readonly weights: readonly string[]
  /** Which of them the thing weighs. */
  readonly answer: number
  readonly tries: 1 | 2
}
export const worth = (w: string): number => {
  const [whole = '0', part = ''] = w.split('.')
  return Number(whole) * 100 + Number(part.padEnd(2, '0'))
}
/** PS-15: as many tries as the middle one each time needs. */
const triesFor = (n: number): 1 | 2 => (n <= 3 ? 1 : 2)
const rack = (weights: readonly string[], answer: number): Rack =>
  Object.freeze({
    id: `${weights.join(',')};${weights[answer] ?? ''}`,
    weights: Object.freeze([...weights]),
    answer,
    tries: triesFor(weights.length),
  })

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => i + from)
const NINE = range(1, 9)
/** PS-23: what the lessons compare is never on one rack. */
function lesson(weights: readonly string[]): boolean {
  const has = new Set(weights.map(worth))
  return has.has(60) && ([40, 58, 64].some((w) => has.has(w)) || (has.has(50) && has.has(51)))
}

function racks(level: Level): string[][] {
  const s = String
  if (level === 1)
    return NINE.flatMap((a) =>
      range(a + 1, 9).flatMap((b) =>
        range(b + 1, 9).map((c) => [`0.${s(a)}`, `0.${s(b)}`, `0.${s(c)}`]),
      ),
    )
  if (level === 2)
    return NINE.flatMap((a) =>
      NINE.filter((b) => b !== a).flatMap((b) =>
        NINE.filter((c) => c !== a && c !== b && (a + b + c) % 3 === 0).map((c) => [
          `0.${s(a)}${s(b)}`,
          `0.${s(b)}${s(a)}`,
          `0.${s(b)}${s(b)}`,
          `0.${s(a)}0`,
          `0.${s(c)}0`,
        ]),
      ),
    )
  if (level === 3)
    return range(1, 8).flatMap((a) =>
      NINE.flatMap((d) =>
        NINE.filter((c) => c !== a && c !== a + 1 && (a + d + c) % 3 === 0).map((c) => [
          `0.${s(a)}`,
          `0.${s(a)}${s(d)}`,
          `0.${s(a + 1)}`,
          `0.0${s(a + 1)}`,
          `0.${s(c)}`,
        ]),
      ),
    )
  if (level === 4)
    return range(2, 8).flatMap((a) =>
      NINE.filter((p) => p !== a).flatMap((p) =>
        NINE.filter((q) => q !== a && q !== p).map((q) => [
          `0.${s(a)}`,
          `0.${s(a)}${s(p)}`,
          `0.0${s(a)}`,
          `0.${s(p)}${s(a)}`,
          `0.${s(a)}${s(a)}`,
          `0.${s(a + 1)}`,
          `0.${s(a)}${s(q)}`,
        ]),
      ),
    )
  return NINE.flatMap((a) =>
    NINE.filter((d) => d !== a).map((d) => [
      `1.${s(a)}`,
      `1.0${s(d)}`,
      `0.9${s(d)}`,
      `1.1${s(d)}`,
      `1.${s(d)}`,
      `0.${s(d)}`,
      `1.0${s(a)}`,
    ]),
  )
}
const FIRST: Readonly<Record<Level, readonly [string[], string]>> = {
  1: [['0.3', '0.8', '0.5'], '0.8'],
  2: [['0.25', '0.52', '0.55', '0.20', '0.70'], '0.55'],
  3: [['0.8', '0.08', '0.75', '0.9', '0.7'], '0.75'],
  4: [['0.3', '0.31', '0.03', '0.13', '0.33', '0.4', '0.35'], '0.33'],
  5: [['1.2', '1.05', '0.95', '1.15', '1.5', '0.5', '1.02'], '1.05'],
}
const first = (level: Level): Rack => {
  const [weights, answer] = FIRST[level]
  return rack(weights, weights.indexOf(answer))
}
const pools = new Map<Level, readonly Rack[]>()
export const ROUNDS: Rounds<Rack> = {
  fixed: {
    1: first(1).id,
    2: first(2).id,
    3: first(3).id,
    4: first(4).id,
    5: first(5).id,
  },
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const random = seededRandom(level)
      const all = new Map([[first(level).id, first(level)]])
      racks(level).forEach((set, i) => {
        if (new Set(set.map(worth)).size !== set.length || lesson(set)) return
        // Each set comes up three times with something else to find, in an order of its own.
        for (const k of [0, 1, 2]) {
          const order = shuffled(set, random)
          const r = rack(order, (i + k * 2) % set.length)
          all.set(r.id, r)
        }
      })
      kept = [...all.values()]
      pools.set(level, kept)
    }
    return kept
  },
}

export type Verdict = 'right' | 'light' | 'heavy'
/** What a weight does against the thing. */
export function judge(r: Rack, i: number): Verdict {
  const off = worth(r.weights[i] ?? '0') - worth(r.weights[r.answer] ?? '0')
  return off === 0 ? 'right' : off < 0 ? 'light' : 'heavy'
}
/** The weights' places from the lightest to the heaviest. */
export const inOrder = (r: Rack): number[] =>
  r.weights
    .map((w, i) => ({ i, n: worth(w) }))
    .sort((a, b) => a.n - b.n)
    .map(({ i }) => i)
