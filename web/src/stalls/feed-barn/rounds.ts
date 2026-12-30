// specs/stalls/w04-feed-barn.md §4: who eats in Feed Barn, what their signs say, and how many bales each comes to.
import { pickIndex, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { BIG, SMALL } from './animals.ts'
import type { Animal } from './face.ts'

export type By = 'times' | 'more'
/** FE-02: `on` is the trough it hangs over, and `of` the one it is measured against, both by their place from the top. */
export interface Sign {
  readonly on: number
  readonly of: number
  readonly by: By
  readonly n: number
}
export interface Eater {
  readonly who: Animal
  /** How many bales it should have. */
  readonly n: number
  readonly given: boolean
}
export interface Dinner {
  readonly id: string
  /** From the top. The given one comes first, and every other is measured against one over it. */
  readonly eaters: readonly Eater[]
  readonly signs: readonly Sign[]
  /** FE-03: whether there are nets of ten to serve with, beside the bundles. */
  readonly tens: boolean
  /** How many bales every trough has room for. */
  readonly room: number
}

/** FE-03: how many bales there are in each thing to serve with, in the order they lie in: the same in every round. */
export const TEN = 10
const BUNDLES = [1, 2, 3, 4, 5] as const
const WITH_TENS = [...BUNDLES, TEN] as const
export const bundlesOf = (d: Dinner): readonly number[] => (d.tens ? WITH_TENS : BUNDLES)

export const result = (of: number, by: By, n: number): number => (by === 'times' ? of * n : of + n)
/** How a trough is worked out: from which other one, by which sign, and whether that one is the bigger. */
export interface Way {
  readonly from: number
  readonly sign: Sign
  readonly cut: boolean
}
export function wayTo(d: Dinner, i: number): Way {
  for (const sign of d.signs) {
    if (sign.on === i && sign.of < i) return { from: sign.of, sign, cut: false }
    if (sign.of === i && sign.on < i) return { from: sign.on, sign, cut: true }
  }
  throw new Error('nothing says how much it gets')
}
/** The math that says how a trough is worked out, in two parts: the last is what it comes to (FE-10). */
export function mathOf(d: Dinner, i: number): readonly [sum: string, is: string] {
  const { sign, cut, from } = wayTo(d, i)
  const base = String(d.eaters[from]?.n ?? 0)
  const by = String(sign.n)
  const is = String(d.eaters[i]?.n ?? 0)
  if (cut) return [`${base} ${sign.by === 'times' ? '÷' : '−'} ${by} =`, is]
  return [sign.by === 'times' ? `${by} × ${base} =` : `${base} + ${by} =`, is]
}
/** FE-02: whether a sign hangs over the trough that is given, and so says what is there, not what to put there. */
export const hangsOnGiven = (d: Dinner): boolean => d.signs.some((s) => s.on === 0)
export type Came = 'just' | 'short' | 'over'
export const came = (got: number, want: number): Came =>
  got === want ? 'just' : got < want ? 'short' : 'over'
export const wanted = (d: Dinner): number[] =>
  d.eaters.map((_, i) => i).filter((i) => !d.eaters[i]?.given)
/** FE-10: the one the reason is about: the first that didn't come out, or else the last. */
export function shown(d: Dinner, got: readonly number[]): number {
  const all = wanted(d)
  return all.find((i, k) => got[k] !== d.eaters[i]?.n) ?? all.at(-1) ?? 0
}

/** FE-15: a trough has a good few places more than anybody here should get, so that a full one is no answer. */
const ROOMS = [24, 36, 46]
const roomFor = (most: number): number => ROOMS.find((r) => r >= most * 1.15) ?? 46

/** No dinner is bigger: so many bales in one row can still be told apart on a phone held upright (FE-15). */
export const MOST = 40

/** Every way to put a round together ends here; whatever breaks a promise of §4 is nothing. */
function make(level: Level, eaters: readonly Eater[], signs: readonly Sign[]): Dinner | null {
  const early = level < 3
  const at = (i: number): Eater | undefined => eaters[i]
  const most = Math.max(...eaters.map((e) => e.n))
  if (most > (early ? 30 : MOST)) return null
  if (new Set(eaters.map((e) => e.n)).size !== eaters.length) return null
  for (const s of signs) {
    const [big, less] = [at(s.on), at(s.of)]
    if (!big || !less || result(less.n, s.by, s.n) !== big.n) return null
    // FE-23, and a number that comes out the same whichever way its sign is read teaches nothing.
    if (less.n === 7 || less.n < 3 || less.n * s.n === less.n + s.n) return null
    if (s.by === 'times' && (less.n > (early ? 9 : 12) || (!early && less.n < 4))) return null
    if (big.n / s.n === big.n - s.n) return null
  }
  // FE-16: the bigger animal eats more.
  const size = (who: Animal): number => (SMALL.includes(who) ? SMALL.indexOf(who) : SMALL.length)
  for (const a of eaters)
    for (const b of eaters) if (size(a.who) > size(b.who) && a.n <= b.n) return null
  const id =
    `${eaters.map((e) => `${e.who}${e.given ? String(e.n) : ''}`).join('-')}:` +
    signs
      .map((s) => `${String(s.on)}${s.by === 'times' ? 'x' : '+'}${String(s.n)}.${String(s.of)}`)
      .join(',')
  return Object.freeze({
    id,
    eaters,
    signs,
    tens: !early,
    room: roomFor(most),
  })
}
const gets = (who: Animal, n: number, given = false): Eater => ({ who, n, given })

/** Levels 1 to 3: a small dinner is given, and the signs over the others are all about it. */
function up(
  level: 1 | 2 | 3,
  small: Animal,
  n: number,
  others: readonly (readonly [who: Animal, by: By, n: number])[],
): Dinner | null {
  return make(
    level,
    [gets(small, n, true), ...others.map(([who, by, k]) => gets(who, result(n, by, k)))],
    others.map(([, by, k], i) => ({ on: i + 1, of: 0, by, n: k })),
  )
}
/** Level 4: the big dinner is given, with a sign for each small one. */
function back(
  big: Animal,
  n: number,
  signs: readonly (readonly [who: Animal, by: By, n: number])[],
): Dinner | null {
  if (signs.some(([, by, k]) => by === 'times' && n % k !== 0)) return null
  return make(
    4,
    [gets(big, n, true), ...signs.map(([who, by, k]) => gets(who, by === 'times' ? n / k : n - k))],
    signs.map(([, by, k], i) => ({ on: 0, of: i + 1, by, n: k })),
  )
}
/** Level 5: each measured against the one before it, from the small end or from the big one. */
function chain(
  who: readonly [Animal, Animal, Animal],
  n: number,
  first: readonly [By, number],
  second: readonly [By, number],
  fromBig: boolean,
): Dinner | null {
  const mid = result(n, ...first)
  const sizes = [n, mid, result(mid, ...second)] as const
  if (mid === 7) return null
  const links: Sign[] = [
    { on: 1, of: 0, by: first[0], n: first[1] },
    { on: 2, of: 1, by: second[0], n: second[1] },
  ]
  const eaters = who.map((w, i) => gets(w, sizes[i] ?? 0, i === (fromBig ? 2 : 0)))
  if (!fromBig) return make(5, eaters, links)
  return make(
    5,
    eaters.toReversed(),
    links.toReversed().map((s) => ({ ...s, on: 2 - s.on, of: 2 - s.of })),
  )
}

const FIXED: Readonly<Record<Level, Dinner | null>> = {
  1: up(1, 'goat', 6, [['horse', 'times', 3]]),
  2: up(2, 'goat', 6, [
    ['horse', 'times', 3],
    ['cow', 'more', 3],
  ]),
  3: up(3, 'goat', 8, [
    ['horse', 'times', 4],
    ['cow', 'more', 14],
  ]),
  4: back('horse', 24, [
    ['goat', 'times', 4],
    ['pig', 'more', 6],
  ]),
  5: chain(['goat', 'pig', 'horse'], 6, ['times', 3], ['more', 12], false),
}

const from = (random: RandomSource, lo: number, hi: number): number =>
  lo + pickIndex(random, hi - lo + 1)
/** Two of them, not the same one twice. */
function two<T>(random: RandomSource, all: readonly T[]): [T, T] {
  const i = pickIndex(random, all.length)
  const j = (i + 1 + pickIndex(random, all.length - 1)) % all.length
  return [all[i] as T, all[j] as T]
}
const one = <T>(random: RandomSource, all: readonly T[]): T =>
  all[pickIndex(random, all.length)] as T

/** `small`: how big the dinner that is given may be, at levels 2 and 3. */
function draw(
  level: 2 | 3 | 4 | 5,
  random: RandomSource,
  small: readonly [lo: number, hi: number],
): Dinner | null {
  const flip = random() < 0.5
  if (level < 4) {
    const early = level === 2
    const k = from(random, 2, early ? 5 : 6)
    // FE-16: the same number on both signs.
    const same = random() < (early ? 0.5 : 0.25)
    const more = same ? k : from(random, 2, early ? 9 : 20)
    if (!same && more === k) return null
    const [a, b] = two(random, BIG)
    const signs = [
      [a, 'times', k],
      [b, 'more', more],
    ] as const
    return up(
      level as 2 | 3,
      one(random, SMALL),
      from(random, ...small),
      flip ? signs.toReversed() : signs,
    )
  }
  const [k, more] = [from(random, 2, 6), from(random, 2, 20)]
  const [a, b] = two(random, SMALL)
  if (level === 4) {
    const signs = [
      [a, 'times', k],
      [b, 'more', more],
    ] as const
    return back(one(random, BIG), k * from(random, 4, 12), flip ? signs.toReversed() : signs)
  }
  return chain(
    [a, b, one(random, BIG)],
    from(random, 3, 12),
    flip ? ['times', k] : ['more', more],
    flip ? ['more', more] : ['times', k],
    random() < 0.5,
  )
}

const MANY = 160
function rounds(level: Level): readonly Dinner[] {
  const all = new Map<string, Dinner>()
  const add = (d: Dinner | null | undefined): void => {
    if (d) all.set(d.id, d)
  }
  if (level === 1) {
    for (const small of SMALL)
      for (const big of BIG)
        for (let n = 3; n <= 9; n++)
          for (let k = 2; k <= 5; k++) add(up(1, small, n, [[big, 'times', k]]))
    return [...all.values()]
  }
  const random = seededRandom(7100 + level)
  if (level === 2) {
    // First every round there was before dinners went up to 9, so that one left unfinished is still found (SH-08).
    add(
      up(2, 'goat', 5, [
        ['horse', 'times', 3],
        ['cow', 'more', 3],
      ]),
    )
    while (all.size < MANY) add(draw(2, random, [3, 6]))
    add(FIXED[2])
    while (all.size < 2 * MANY) add(draw(2, random, [6, 9]))
    return [...all.values()]
  }
  add(FIXED[level])
  while (all.size < MANY) add(draw(level, random, [4, 12]))
  return [...all.values()]
}
const once = <T>(of: (level: Level) => T): ((level: Level) => T) => {
  const known = new Map<Level, T>()
  return (level) => {
    const it = known.get(level) ?? of(level)
    known.set(level, it)
    return it
  }
}
const pool = once(rounds)
/** The dinner that "times" brings again and again. */
export const repeated = (d: Dinner): number =>
  d.eaters[d.signs.find((s) => s.by === 'times')?.of ?? 0]?.n ?? 0
/**
 * What a level draws from. Only a few of the rounds in which a bundle is just that dinner's size are among them, so that in
 * three of four none is (FE-15), whichever numbers were the last. At level 4 it is never seen: there it is an answer.
 */
const drawn = once((level): readonly Dinner[] => {
  const all = pool(level)
  if (level === 4) return all
  const ready = (d: Dinner): boolean => bundlesOf(d).includes(repeated(d))
  const most = all.filter((d) => !ready(d))
  const few = all.filter(ready)
  const random = seededRandom(7200 + level)
  while (few.length > most.length * 0.3) few.splice(pickIndex(random, few.length), 1)
  return [...most, ...few]
})
/** A round's numbers, whoever eats. */
export const sums = (d: Dinner): string =>
  `${String(d.eaters[0]?.n ?? 0)}:${d.signs
    .map((s) => `${s.by}${String(s.n)}`)
    .toSorted()
    .join()}`
const idOf = (level: Level): string => FIXED[level]?.id ?? ''
export const ROUNDS: Rounds<Dinner> = {
  fixed: { 1: idOf(1), 2: idOf(2), 3: idOf(3), 4: idOf(4), 5: idOf(5) },
  pool,
  /** The same numbers with other animals would feel like the same round again. */
  among(level, _climb, lastId) {
    const last = pool(level).find((d) => d.id === lastId)
    return last ? drawn(level).filter((d) => sums(d) !== sums(last)) : drawn(level)
  },
}
