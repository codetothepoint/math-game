// The Luthier's rounds (specs/stalls/w09-luthier.md §4): a slot, what lies in it already and what is on the rack; at level 4 the
// squares a diamond is made from, and at level 5 jumps of frets. They are drawn once from a source with a seed and then checked
// against every set that can be made of them, so what LU-20 to LU-27 promise holds for each one.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import {
  CM,
  compare,
  marksOf,
  minus,
  NONE,
  plain,
  plus,
  rooted,
  sign,
  size,
  worth,
  written,
  type Length,
} from './lengths.ts'

/** LU-24: a square's side: a whole number, or the root of one. */
export interface Square {
  readonly root: boolean
  readonly n: number
}
interface Made {
  readonly id: string
}
/** Levels 1 to 3: the pearl is in the slot, and the rack fills the rest. */
export interface SlotRound extends Made {
  readonly kind: 'slot'
  readonly level: 1 | 2 | 3
  /** Centimeters. */
  readonly slot: number
  /** How wide the pearl is. It stays (LU-01). */
  readonly pearl: Length
  readonly rack: readonly Length[]
}
/** Level 4: the player picks the diamond. */
export interface TrayRound extends Made {
  readonly kind: 'tray'
  readonly level: 4
  readonly slot: number
  readonly squares: readonly Square[]
  readonly rack: readonly Length[]
}
/** Level 5: what `jumps` of the cards make of the string: halfway at 12 frets, a quarter of it at 24. */
export interface FretRound extends Made {
  readonly kind: 'frets'
  readonly level: 5
  readonly goal: 'half' | 'quarter'
  readonly jumps: 2 | 3
  /** Frets on each card. */
  readonly cards: readonly number[]
}
export type LuthierRound = SlotRound | TrayRound | FretRound
type Filled = SlotRound | TrayRound

export const WHOLE = 12
export const goalFrets = (r: FretRound): number => (r.goal === 'half' ? WHOLE : 2 * WHOLE)
/** LU-24: a diamond is as wide as its square's side times √2: √n × √2 is √(2n), which is a whole number for some roots and not for others. */
export function widthOf({ root, n }: Square): Length {
  if (!root) return rooted(0, n * CM)
  const whole = Math.round(Math.sqrt(2 * n))
  return whole * whole === 2 * n ? plain(whole * CM) : rooted(0, CM, 2 * n)
}
export const sideOf = ({ root, n }: Square): string => `${root ? '√' : ''}${String(n)}`

/** LU-03: a piece may stick out so far, and no farther. */
export const OVER = plain(CM)
/** What is less than this out looks right until the lens is there (§3). */
export const NEAR = plain(12)
/** LU-20: within a tenth of a centimeter. */
const TENTH = plain(6)

const list = (rack: readonly Length[]): string => rack.map((p) => written(marksOf(p))).join(', ')
const slotRound = (
  level: 1 | 2 | 3,
  slot: number,
  pearl: Length,
  rack: readonly Length[],
): SlotRound =>
  Object.freeze({
    kind: 'slot',
    level,
    slot,
    pearl,
    rack: Object.freeze(rack),
    id: `${String(slot)} cm, ${written(marksOf(pearl))}: ${list(rack)}`,
  })
const trayRound = (slot: number, squares: readonly Square[], rack: readonly Length[]): TrayRound =>
  Object.freeze({
    kind: 'tray',
    level: 4,
    slot,
    squares: Object.freeze(squares),
    rack: Object.freeze(rack),
    id: `${String(slot)} cm, squares ${squares.map(sideOf).join(', ')}: ${list(rack)}`,
  })
const fretRound = (
  goal: FretRound['goal'],
  jumps: FretRound['jumps'],
  cards: readonly number[],
): FretRound =>
  Object.freeze({
    kind: 'frets',
    level: 5,
    goal,
    jumps,
    cards: Object.freeze(cards),
    id: `${goal}, ${String(jumps)} jumps: ${cards.join(', ')}`,
  })

const whole = (n: number, d = 1): number => (n * CM) / d
const square = (n: number, root = false): Square => Object.freeze({ root, n })
/** LU-26. */
const FIRST: Readonly<Record<Level, LuthierRound>> = {
  1: slotRound(1, 5, rooted(0, CM), [
    plain(whole(18, 5)),
    plain(whole(1)),
    plain(whole(1, 2)),
    plain(whole(3)),
    plain(whole(7, 2)),
    rooted(whole(2), -CM),
    rooted(-CM, CM),
  ]),
  2: slotRound(2, 5, rooted(0, whole(3, 4)), [
    rooted(whole(2), -whole(1, 2)),
    rooted(whole(1), -whole(1, 4)),
    plain(whole(2)),
    plain(whole(3, 2)),
    rooted(whole(3), -CM),
    plain(whole(4)),
  ]),
  3: slotRound(3, 4, rooted(0, CM), [
    plain(whole(13, 5)),
    plain(whole(1)),
    plain(whole(3, 2)),
    rooted(whole(3), -whole(1, 2)),
    plain(whole(2)),
  ]),
  4: trayRound(
    5,
    [square(1), square(2, true), square(2)],
    [plain(whole(3)), plain(whole(7, 2)), plain(whole(2)), plain(whole(11, 5))],
  ),
  5: fretRound('half', 2, [3, 4, 5, 6, 7]),
}

/** LU-27: how hard, from 0 to 2: what is right is made of three and not two, then the near one is a hundredth out, not a tenth. */
export type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]
/** Sixtieths that the nearest set of plain pieces is out by. */
const OUT: Readonly<Record<Step, readonly [least: number, most: number]>> = {
  0: [2.1, 6],
  1: [2.1, 6],
  2: [0, 1.8],
}

// ── every set there is ──
/** One way to fill the slot: which square, at level 4, and which pieces of the rack, in the rack's order. */
export interface Filling {
  readonly square: number | null
  readonly placed: readonly number[]
  readonly sum: Length
}
const setsOf = new Map<number, readonly (readonly number[])[]>()
/** Every set of `n` things but the empty one. */
export function setsAmong(n: number): readonly (readonly number[])[] {
  const known = setsOf.get(n)
  if (known) return known
  const all = Array.from({ length: 2 ** n - 1 }, (_, m) =>
    Array.from({ length: n }, (_, i) => i).filter((i) => ((m + 1) >> i) & 1),
  )
  setsOf.set(n, all)
  return all
}
export function fillings(r: Filled): Filling[] {
  const from: readonly (readonly [number | null, Length])[] =
    r.kind === 'slot' ? [[null, r.pearl]] : r.squares.map((s, i) => [i, widthOf(s)] as const)
  return from.flatMap(([square, start]) =>
    setsAmong(r.rack.length).map((placed) => ({
      square,
      placed,
      sum: placed.reduce((sum, i) => plus(sum, r.rack[i] ?? NONE), start),
    })),
  )
}
/** LU-20: those that fill it exactly. */
export const exactOf = (r: Filled): Filling[] =>
  fillings(r).filter(({ sum }) => compare(sum, plain(r.slot * CM)) === 0)
const adds = (cards: readonly number[], at: readonly number[]): number =>
  at.reduce((sum, i) => sum + (cards[i] ?? 0), 0)

/** LU-21: pieces and slot are no more than this many times the slot, so that a rack drawn to its scale has room (LU-40). */
const MOST = 2.6
const kindsOf = (rack: readonly Length[]): number =>
  new Set(
    rack.flatMap((p) => {
      const d = [2, 3, 4, 5].find((n) => (p.a * n) % CM === 0)
      return p.a % CM && !p.r && d ? [d === 4 ? 2 : d] : []
    }),
  ).size
/** What a rack has to be before anything is made of it (LU-21). */
function tidy(slot: number, start: Length, rack: readonly Length[]): boolean {
  const most = minus(plus(plain(slot * CM), OVER), start)
  return (
    new Set(rack.map((p) => `${String(p.a)} ${String(p.r)}`)).size === rack.length &&
    kindsOf(rack) <= 2 &&
    rack.every((p) => compare(p, plain(15)) >= 0 && compare(p, most) <= 0) &&
    rack.reduce((sum, p) => sum + worth(p), 0) <= MOST * slot
  )
}
/**
 * LU-20, LU-23, LU-27: one or two sets are exact, or none; the nearest of plain pieces beside a root is as far out as its step
 * says; and where the roots are gone, a set is exact or plainly not, so that "so close" is only ever said of a root.
 */
function sound(r: Filled, step: Step, can: boolean): boolean {
  const goal = plain(r.slot * CM)
  let [exact, near] = [0, Infinity]
  const used = new Set<number>()
  for (const { square, placed, sum } of fillings(r)) {
    const out = size(minus(sum, goal))
    if (sum.r === 0) {
      if (!can) return false
      if (sign(out) === 0) {
        exact++
        if (exact > 2 || placed.length + (square === null ? 0 : 1) !== (step === 0 ? 2 : 3))
          return false
        placed.forEach((i) => used.add(i))
      } else if (compare(out, NEAR) < 0) return false
    } else if (placed.every((i) => r.rack[i]?.r === 0) && compare(out, TENTH) < 0)
      near = Math.min(near, worth(out) * CM)
  }
  const [least, most] = OUT[step]
  if (near < least || near > most) return false
  if (!can) return true
  // LU-20: a piece with a root in it that leads nowhere.
  return exact > 0 && (r.kind === 'tray' || r.rack.some((p, i) => p.r !== 0 && !used.has(i)))
}

/**
 * HS-15: whether, once the root is gone, always taking the longest piece that still goes in fills it. That is no math at all, so
 * every other of the harder rounds of levels 1 and 4 has a longer piece in the way.
 */
function byEye(r: Filled): boolean {
  const longest = r.rack.filter((p) => p.r === 0).sort((x, y) => compare(y, x))
  return exactOf(r).some(({ square, placed }) => {
    const picked = r.kind === 'tray' && square !== null ? r.squares[square] : undefined
    const start = picked ? widthOf(picked) : r.kind === 'slot' ? r.pearl : NONE
    const roots = placed.flatMap((i) => (r.rack[i]?.r ? [r.rack[i]] : []))
    const all = longest.reduce(
      (sum, p) => (compare(plus(sum, p), plain(r.slot * CM)) > 0 ? sum : plus(sum, p)),
      roots.reduce(plus, start),
    )
    return compare(all, plain(r.slot * CM)) === 0
  })
}

// ── drawing one ──
const between = (random: RandomSource, low: number, high: number): number =>
  low + Math.floor(random() * (high - low + 1))
function shuffled<T>(random: RandomSource, items: readonly T[]): T[] {
  const all = [...items]
  for (let i = all.length - 1; i > 0; i--) {
    const j = between(random, 0, i)
    const [x, y] = [all[i], all[j]]
    if (x === undefined || y === undefined) continue
    all[i] = y
    all[j] = x
  }
  return all
}
/** Halves to fifths, from a half up: LU-31's third, and the quarter and fifth beside it, are never pieces by themselves. */
const PLAIN: readonly number[] = Array.from({ length: 5 * CM + 1 }, (_, a) => a).filter(
  (a) => a >= CM / 2 && [2, 3, 4, 5].some((d) => (a * d) % CM === 0),
)
/** LU-21. A small slot has room for fewer sets that work, so they are drawn more often to be met as often. */
const SLOTS = [3, 3, 3, 4, 4, 4, 5, 5, 6, 7] as const
const QUARTER = CM / 4
/** How a root of a share can be taken away: at once, or by two pieces. */
const SPLITS: Readonly<Record<number, readonly (readonly number[])[]>> = {
  [4 * QUARTER]: [
    [2 * QUARTER, 2 * QUARTER],
    [3 * QUARTER, QUARTER],
  ],
  [3 * QUARTER]: [[2 * QUARTER, QUARTER]],
  [2 * QUARTER]: [[QUARTER, QUARTER]],
}
/** a − share√2, with a as small as it can be or a little more: whole, or at the harder steps a half now and then. */
function taken(random: RandomSource, share: number, slot: number, step: Step): Length {
  const half = step > 0 && random() < 0.3 ? CM / 2 : 0
  const least = Math.ceil((share * Math.SQRT2 + QUARTER) / CM)
  return rooted(between(random, least, Math.max(least, slot - 1)) * CM + half, -share)
}
/** So many plain pieces that come to `rest` together. */
function split(random: RandomSource, rest: number, into: number): number[] | null {
  if (into === 0) return rest === 0 ? [] : null
  if (into === 1) return PLAIN.includes(rest) ? [rest] : null
  const one = pick(random, PLAIN)
  const more = split(random, rest - one, into - 1)
  return more && [one, ...more]
}
/** One or two plain pieces that come close beside a root. */
function closeTo(random: RandomSource, gap: number, step: Step): number[] {
  const [least, most] = OUT[step]
  const near = (a: number): boolean => Math.abs(a - gap) >= least && Math.abs(a - gap) <= most
  if (random() < 0.4) {
    const one = PLAIN.filter(near)
    if (one.length > 0) return [pick(random, one)]
  }
  const first = pick(random, PLAIN)
  const second = PLAIN.filter((a) => near(a + first))
  return second.length > 0 ? [first, pick(random, second)] : []
}
/** What is there already, plain pieces to make it `n`, half of them whole numbers, and all of it in any order. */
function fillUp(random: RandomSource, some: readonly Length[], n: number): Length[] {
  const all = [...some]
  while (all.length < n)
    all.push(plain(random() < 0.5 ? between(random, 1, 4) * CM : pick(random, PLAIN)))
  return shuffled(random, all)
}

function drawSlot(
  level: 1 | 2 | 3,
  step: Step,
  can: boolean,
  n: number,
  random: RandomSource,
): SlotRound | null {
  const slot = pick(random, SLOTS)
  const share = level === 1 ? CM : pick(random, [2, 3, 4]) * QUARTER
  const pearl = rooted(0, share)
  const pieces: Length[] = []
  if (can) {
    const roots = level === 1 || random() < 0.5 ? [share] : pick(random, SPLITS[share] ?? [[share]])
    pieces.push(...roots.map((s) => taken(random, s, slot, step)))
    const rest = pieces.reduce((left, p) => left - p.a, slot * CM)
    const plains = split(random, rest, (step === 0 ? 2 : 3) - roots.length)
    if (!plains) return null
    pieces.push(...plains.map(plain))
  }
  const near = closeTo(random, slot * CM - share * Math.SQRT2, step).map(plain)
  if (near.length === 0) return null
  pieces.push(...near.filter((p) => !pieces.some((q) => q.r === 0 && q.a === p.a)))
  // LU-20: roots that lead nowhere. At level 1 five times out of six one of them has its √2 taken away too, so that what is
  // right isn't the only one of its kind. As many on a rack that can't be done as on one that can.
  const lone = level === 1 ? n % 6 === 0 : random() < 0.15
  const roots =
    level === 3 ? 2 + (Math.floor(n / 15) % 2) : level === 1 && lone ? 2 : between(random, 2, 3)
  while (pieces.filter((p) => p.r).length < roots) {
    const away = level === 1 ? CM : pick(random, [1, 2, 3, 4]) * QUARTER
    const last = pieces.filter((p) => p.r).length === roots - 1
    pieces.push(
      last && (lone || (level === 1 && roots === 3 && random() < 0.4))
        ? rooted(-pick(random, [CM / 2, CM]), CM)
        : taken(random, away, slot, step),
    )
  }
  // LU-23: as many pieces on those that can't be done as on those that can.
  const many = level === 3 ? 5 + (Math.floor(n / 5) % 3) : between(random, 5, 7)
  const rack = fillUp(random, pieces, many)
  if (rack.length > (level === 3 ? many : 7) || !tidy(slot, pearl, rack)) return null
  const r = slotRound(level, slot, pearl, rack)
  if (!sound(r, step, can) || (level === 1 && step > 0 && n % 2 > 0 && byEye(r))) return null
  if (level > 1 || lone) return r
  const used = new Set(exactOf(r).flatMap((f) => f.placed))
  return rack.some((p, i) => p.r < 0 && !used.has(i)) ? r : null
}

const roots = (...ns: number[]): Square[] => ns.map((n) => square(n, true))
/** LU-24: the sides: roots whose diamond is a whole number wide, roots whose isn't, and whole numbers, whose never is. */
const EVEN = roots(2, 8, 18)
const ODD = roots(5, 6, 7, 10, 13)
const WHOLES = [square(1), square(2)] as const
/**
 * HS-15: the slot and the diamond that goes in it, in turn. √2 is the smallest root of all, so it is what is right only two times in
 * five. At the harder steps two pieces go beside the diamond, which leaves no room for √18.
 */
const PAIRS: Readonly<
  Record<'one' | 'two', readonly (readonly [slots: number[], root: number])[]>
> = {
  one: [
    [[4, 5, 6], 2],
    [[5, 6], 8],
    [[6, 7], 2],
    [[7], 18],
    [[6, 7], 8],
  ],
  two: [
    [[4, 5, 6], 2],
    [[6], 8],
    [[6, 7], 2],
    [[7], 8],
    [[6, 7], 8],
  ],
}
function drawTray(step: Step, n: number, random: RandomSource): TrayRound | null {
  const pair = PAIRS[step === 0 ? 'one' : 'two'][n % 5]
  if (!pair) return null
  const slot = pick(random, pair[0])
  const right = square(pair[1], true)
  // Every diamond leaves room for a piece.
  const some = (of: readonly Square[]): Square[] =>
    shuffled(
      random,
      of.filter((s) => (s.n !== right.n || !s.root) && compare(widthOf(s), plain(slot * CM)) < 0),
    )
  // At least one root never comes out even, and in a third of the rounds two or three don't, so that taking a root is no way to be
  // right. Now and then one that is smaller than what is right is taken on purpose: left to chance most would be bigger.
  const odd = some(ODD)
  if (random() < 0.4) odd.sort((s, t) => Number(t.n < right.n) - Number(s.n < right.n))
  const many = n % 4 ? 4 : 3
  // Of two that come out even the smaller is right as often as the bigger. √2 has only bigger ones beside it and √18 only smaller
  // ones; √8 has √2 beside it, and now and then √18, which goes in only where √8 is right in the longest slot.
  const beside = Math.floor(n / 10) % 2 === 0 && n % 10 === (step === 0 ? 9 : 3) ? 18 : 2
  const even = some(EVEN).filter((s) => right.n !== 8 || s.n === beside)
  if (n % 2 && even.length === 0) return null
  const others = [
    ...odd.slice(0, 1),
    ...some(WHOLES).slice(0, n % 6 ? 1 : 0),
    ...(n % 2 ? even.slice(0, 1) : []),
  ]
  const squares = shuffled(random, [right, ...others, ...odd.slice(1)].slice(0, many))
  if (squares.length < many) return null
  const uneven = squares.filter((s) => widthOf(s).r !== 0)
  const rest = split(random, slot * CM - widthOf(right).a, step === 0 ? 1 : 2)
  const near = closeTo(random, slot * CM - worth(widthOf(pick(random, uneven))) * CM, step)
  if (!rest || near.length === 0) return null
  const both = [...new Set([...rest, ...near])].map(plain)
  const rack = fillUp(random, both, between(random, 4, 5))
  if (rack.length > 5 || !tidy(slot, NONE, rack)) return null
  const r = trayRound(slot, squares, rack)
  if (!sound(r, step, true) || (step > 0 && n % 2 > 0 && byEye(r))) return null
  // LU-24: every other time there is another whole number wide, and no pieces go with it.
  const fits = new Set(exactOf(r).map((f) => f.square))
  return n % 2 === 0 || fits.size === 1 ? r : null
}

function drawFrets(step: Step, random: RandomSource): FretRound | null {
  const goal = step === 2 ? 'quarter' : 'half'
  const jumps = step === 0 ? 2 : 3
  const [low, high] = step === 0 ? [2, 10] : step === 1 ? [1, 9] : [3, 11]
  const all = Array.from({ length: high - low + 1 }, (_, i) => low + i)
  const cards = shuffled(random, all).slice(0, between(random, 5, 7))
  const r = fretRound(goal, jumps, cards)
  const sums = setsAmong(cards.length)
    .filter((at) => at.length === jumps)
    .map((at) => adds(cards, at) - goalFrets(r))
  const right = sums.filter((v) => v === 0).length
  // A fret short, and a fret past.
  return right >= 1 && right <= 2 && sums.includes(-1) && sums.includes(1) ? r : null
}

function draw(level: Level, step: Step, n: number, random: RandomSource): LuthierRound | null {
  if (level === 4) return drawTray(step, n, random)
  if (level === 5) return drawFrets(step, random)
  // LU-23: two in five at level 3 can't be done.
  return drawSlot(level, step, level < 3 || n % 5 < 3, n, random)
}

/** The same things in another order are the same round to the player. */
function sameAs(r: LuthierRound): string {
  const things =
    r.kind === 'frets'
      ? r.cards.map(String)
      : [
          ...r.rack.map((p) => written(marksOf(p))),
          ...(r.kind === 'tray' ? r.squares.map((s) => `[${sideOf(s)}]`) : []),
        ]
  const what = r.kind === 'frets' ? `${r.goal} ${String(r.jumps)}` : String(r.slot)
  const pearl = r.kind === 'slot' ? written(marksOf(r.pearl)) : ''
  return [what, pearl, ...things.sort()].join(' | ')
}
/** So many to each step of a level. */
const MANY = 60
interface Pool {
  readonly all: readonly LuthierRound[]
  readonly steps: Readonly<Record<Step, readonly LuthierRound[]>>
}
function fill(level: Level): Pool {
  const random = seededRandom(7100 + level)
  const first = FIRST[level]
  const seen = new Map<string, LuthierRound>([[sameAs(first), first]])
  const some = (step: Step): LuthierRound[] => {
    const mine: LuthierRound[] = []
    while (mine.length < MANY) {
      const r = draw(level, step, mine.length, random)
      if (!r || seen.has(sameAs(r))) continue
      mine.push(r)
      seen.set(sameAs(r), r)
    }
    return mine
  }
  const [a = [], b = [], c = []] = STEPS.map(some)
  return { all: [...seen.values()], steps: { 0: a, 1: b, 2: c } }
}
const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}
export const ROUNDS: Rounds<LuthierRound> & Required<Pick<Rounds<LuthierRound>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // LU-27: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((r) => r.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
