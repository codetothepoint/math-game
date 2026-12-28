// The Seed Bank's rounds (specs/stalls/w09-seed-bank.md §4): the rule on a label and four cards to choose from, or at level 5 a
// label with one number that isn't true and what really grew. Which card lies where is part of the round, and of its id.
import { pickIndex, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { bedsOf, FULL, ruleText, sameSeason, seasonOf, type Season } from './grow.ts'

export interface Rule {
  readonly start: number
  readonly season: Season
}
/** `of` is what a share is one of: 5 is a fifth. */
export type Share = 2 | 4 | 5 | 10
export type Card =
  /** Each plant turns into n; each plant stays and adds n; the whole patch gets n more. */
  | { readonly what: 'turns' | 'stays' | 'patch'; readonly n: number }
  /** SB-24: n more come up; mice eat n of them. */
  | { readonly what: 'come' | 'eat'; readonly n: number }
  /** SB-24: a share of them more; mice eat a share; mice leave a share. */
  | { readonly what: 'moreShare' | 'eatShare' | 'leaveShare'; readonly of: Share }

/** Levels 1 to 4: plant what the rule says, and pick what happens. */
export interface Grow {
  readonly kind: 'grow'
  readonly id: string
  readonly level: 1 | 2 | 3 | 4
  readonly rule: Rule
  /** SB-01: the start is written last, `2 × seasons + 3`. */
  readonly turned: boolean
  /** How many seasons go by: 2 or 3 (SB-20). */
  readonly seasons: number
  readonly cards: readonly Card[]
  /** Where the bed has holes: eight, one bean to each. Level 4's is planted from two bags, up to a hundred. */
  readonly bed: 'holes' | 'bags'
}
/** Level 5: one number on the label is off. */
export interface Fix {
  readonly kind: 'fix'
  readonly id: string
  readonly level: 5
  readonly label: Rule
  readonly grew: Rule
  readonly seasons: number
  /** SB-25: the first bed is under straw until the round is over. */
  readonly covered: boolean
}
export type Seed = Grow | Fix

const times = (n: number, d = 1): Season => ({ by: 'times', n, d })
const plus = (add: number): Season => ({ by: 'plus', add })
const rule = (start: number, season: Season): Rule => ({ start, season })

/** SB-20: no bed the rule asks for has more plants than a bed can have, or a part of one, or none. */
const fits = (r: Rule, seasons: number): boolean =>
  bedsOf(r.start, r.season, seasons).every((b) => b.exact && b.count > 0 && b.count <= FULL)
/** SB-20: three seasons, or two where a third wouldn't fit. */
const seasonsOf = (r: Rule): number => (fits(r, 3) ? 3 : 2)

const cardId = (c: Card): string => `${c.what} ${'of' in c ? `1/${String(c.of)}` : String(c.n)}`
function grow(level: Grow['level'], r: Rule, cards: readonly Card[], turned = false): Grow {
  const seasons = seasonsOf(r)
  const id = `${ruleText(r, turned)}, ${String(seasons)}: ${cards.map(cardId).join(', ')}`
  const bed = level === 4 ? 'bags' : 'holes'
  return Object.freeze({ kind: 'grow', id, level, rule: r, turned, seasons, cards, bed })
}
function fix(label: Rule, grew: Rule, covered: boolean): Fix {
  const seasons = seasonsOf(grew)
  const id = `${ruleText(label)}, grew ${ruleText(grew)}, ${String(seasons)}${covered ? ', covered' : ''}`
  return Object.freeze({ kind: 'fix', id, level: 5, label, grew, seasons, covered })
}

const turns = (n: number): Card => ({ what: 'turns', n })
const stays = (n: number): Card => ({ what: 'stays', n })
const patch = (n: number): Card => ({ what: 'patch', n })
/** SB-26. */
const FIRST: Readonly<Record<Level, Seed>> = {
  1: grow(1, rule(3, times(2)), [turns(2), turns(3), patch(2), patch(3)]),
  2: grow(2, rule(2, plus(3)), [turns(2), patch(2), turns(3), patch(3)]),
  3: grow(3, rule(3, times(2)), [patch(2), stays(2), stays(1), patch(1)]),
  4: grow(4, rule(50, times(4, 5)), [
    { what: 'eat', n: 10 },
    { what: 'eatShare', of: 5 },
    { what: 'eat', n: 8 },
    { what: 'leaveShare', of: 5 },
  ]),
  5: fix(rule(4, times(2)), rule(4, times(3)), false),
}

/** SB-27: how hard, from 0 to 2. */
type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]
/** Rounds to a step: half of them multiply and half add, except as SB-24 has it. */
const HALF = 24
const SHARES = 30
const NUMBERS = 20

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)
/** SB-21: the two numbers are never the same one, so that it shows which was taken for which. */
const pairs = (starts: readonly number[], bys: readonly number[], by: (n: number) => Season) =>
  starts.flatMap((a) => bys.filter((b) => b !== a).map((b) => rule(a, by(b))))
const last = (r: Rule): number => bedsOf(r.start, r.season, seasonsOf(r)).at(-1)?.count ?? 0
/** SB-27: smaller numbers first. */
const bySize = (rules: readonly Rule[]): Rule[] =>
  rules.filter((r) => fits(r, 2)).sort((a, b) => last(a) - last(b))
const third = (rules: readonly Rule[], step: Step): readonly Rule[] =>
  rules.slice(Math.round((step * rules.length) / 3), Math.round(((step + 1) * rules.length) / 3))

const SMALL = {
  times: bySize(pairs(range(2, 8), range(2, 4), times)),
  plus: bySize(pairs(range(2, 8), range(2, 6), plus)),
}
const PAIRED = {
  times: bySize(pairs(range(2, 5), range(2, 5), times)),
  plus: bySize(pairs(range(2, 5), range(2, 5), plus)),
}
export const isTimes = (r: Rule): boolean => r.season.by === 'times'
/** The whole number that repeats in it. */
const number = ({ season }: Rule): number => (season.by === 'times' ? season.n : season.add)

type Cards = (r: Rule, turn: number) => readonly Card[]
const CARDS: Readonly<Record<1 | 2 | 3, Cards>> = {
  // SB-21: never "turns into 1", so 2 has only the 3 beside it. The others have the one below it more often to make up for that.
  1: (r, turn) => {
    const n = number(r)
    const m = n === 2 || (turn % 2 === 1 && !isTimes(r)) || turn % 4 === 3 ? n + 1 : n - 1
    return [turns(n), turns(m), patch(n), patch(m)]
  },
  2: (r) => [turns(r.start), turns(number(r)), patch(r.start), patch(number(r))],
  // SB-23: neither the smallest number, nor the one that grows a little less than the trap, is right every time.
  3: (r, turn) => {
    const n = number(r)
    if (n > 2 && turn % 2 === 1) return [stays(n - 2), stays(n - 1), stays(n), patch(n)]
    if (turn % 4 === 2)
      return isTimes(r)
        ? [stays(n - 1), stays(n), stays(n + 1), patch(n)]
        : [stays(n), stays(n + 1), patch(n), patch(n + 1)]
    return [stays(n - 1), stays(n), patch(n - 1), patch(n)]
  },
}

/** SB-24: a label's share, by step: halves, then quarters, then fifths and a tenth. Each list takes its turn. */
type Part = readonly [n: number, d: Share]
const PARTS: Readonly<Record<Step, readonly (readonly Part[])[]>> = {
  0: [[[1, 2]], [[3, 2]]],
  1: [[[3, 4]], [[5, 4]], [[1, 4]]],
  2: [
    [
      [4, 5],
      [9, 10],
    ],
    [[6, 5]],
    [[1, 5]],
  ],
}
/** The share, and the share turned round. Half eaten and half left are one thing, so half has "half more" instead. */
function shareCards([n, d]: Part): readonly [right: Card, round: Card] {
  const eat: Card = { what: 'eatShare', of: d }
  const leave: Card = { what: 'leaveShare', of: d }
  const more: Card = { what: 'moreShare', of: d }
  if (n > d) return [more, eat]
  if (d === 2) return [eat, more]
  return n === 1 ? [leave, eat] : [eat, leave]
}
interface Shared {
  readonly rule: Rule
  readonly cards: readonly Card[]
  /** What comes or goes in the first season, and in the second, as numbers of plants. */
  readonly moves: readonly number[]
}
/** Half of nearly anything comes out whole, so halves keep to numbers that are easy to halve twice. */
const easy = (start: number, [, d]: Part): boolean => d > 2 || start % 8 === 0 || start % 10 === 0
const sharedOf = (part: Part): readonly Shared[] =>
  range(10, 100)
    .filter((start) => easy(start, part))
    .map((start) => rule(start, times(...part)))
    .filter((r) => fits(r, 2))
    .map((r) => {
      const [a = 0, b = 0, c = 0] = bedsOf(r.start, r.season, 2).map((v) => v.count)
      const moves = [b - a, c - b]
      const what = b > a ? 'come' : 'eat'
      const plants = moves.map((v): Card => ({ what, n: Math.abs(v) }))
      return { rule: r, cards: [...shareCards(part), ...plants], moves }
    })

/** Always the same shuffle for the same source. */
function shuffled<T>(random: RandomSource, items: readonly T[]): T[] {
  const rest = [...items]
  return items.flatMap(() => rest.splice(pickIndex(random, rest.length), 1))
}
/** Takes turns among the lists, each from its start again once it is through. */
const inTurn = <T>(lists: readonly (readonly T[])[], i: number): T => {
  const list = lists[i % lists.length] ?? []
  const item = list[Math.floor(i / lists.length) % list.length]
  if (item === undefined) throw new Error('nothing to take')
  return item
}

class Dealt {
  readonly rounds = new Map<string, Seed>()
  private readonly taken: ReadonlySet<string>
  private readonly random: RandomSource
  constructor(taken: ReadonlySet<string>, random: RandomSource) {
    this.taken = taken
    this.random = random
  }
  /** The right card at place `at`, and the rest in any order (HS-15). */
  deal(
    level: Grow['level'],
    r: Rule,
    cards: readonly Card[],
    at: number,
    turned: boolean | undefined,
  ): void {
    const right = cards.find((c) => sameSeason(seasonOf(c), r.season))
    if (!right) throw new Error(`no right card for ${ruleText(r)}`)
    for (let tries = 0; tries < 50; tries++) {
      const others = shuffled(
        this.random,
        cards.filter((c) => c !== right),
      )
      others.splice(at, 0, right)
      if (this.add(grow(level, r, others, turned))) return
    }
    throw new Error(`no more ways to lay out ${ruleText(r)}`)
  }
  add(s: Seed): boolean {
    if (this.taken.has(s.id) || this.rounds.has(s.id)) return false
    this.rounds.set(s.id, s)
    return true
  }
}

/** Each of the four places as often as the others, in no order that goes with anything else about the round (HS-15). */
const places = (random: RandomSource, many: number): readonly number[] =>
  shuffled(
    random,
    Array.from({ length: many }, (_, i) => i % 4),
  )
/**
 * SB-01: how many of a hundred rules are written the other way round, by whether they multiply or add, so that the first number is the
 * start in about three of five at every level from the second on.
 */
const TURNED: Readonly<Record<Grow['level'], readonly [times: number, plus: number]>> = {
  1: [0, 0],
  2: [0, 75],
  3: [33, 50],
  4: [45, 75],
}
const turnedOf = (random: RandomSource, many: number, percent: number): readonly boolean[] =>
  shuffled(
    random,
    Array.from({ length: many }, (_, i) => i < Math.round((many * percent) / 100)),
  )
function dealSmall(to: Dealt, level: 1 | 2 | 3, step: Step, random: RandomSource): void {
  const { times: many, plus: more } = level === 2 ? PAIRED : SMALL
  for (const [k, rules] of [third(many, step), third(more, step)].entries()) {
    const turned = turnedOf(random, HALF, TURNED[level][k] ?? 0)
    places(random, HALF).forEach((at, i) => {
      const r = inTurn([rules], i)
      to.deal(level, r, CARDS[level](r, i + Math.floor(i / rules.length)), at, turned[i])
    })
  }
}
function dealShares(to: Dealt, step: Step, random: RandomSource): void {
  const lists = PARTS[step].map((parts) => shuffled(random, parts.flatMap(sharedOf)))
  const each = (
    from: readonly (readonly Omit<Shared, 'moves'>[])[],
    many: number,
    percent: number,
  ): void => {
    const turned = turnedOf(random, many, percent)
    places(random, many).forEach((at, i) => {
      const s = inTurn(from, i)
      // What is taken away can't stand first.
      const less = s.rule.season.by === 'plus' && s.rule.season.add < 0
      to.deal(4, s.rule, s.cards, at, !less && turned[i])
    })
  }
  each(lists, SHARES, TURNED[4][0])
  // The same four cards, with a label that adds or takes away one of the two numbers on them.
  const numbered = lists.map((list) =>
    list.flatMap(({ rule: { start }, cards, moves }) =>
      moves.map((v) => ({ rule: rule(start, plus(v)), cards })).filter((s) => fits(s.rule, 2)),
    ),
  )
  each(numbered, NUMBERS, TURNED[4][1])
}
/** SB-25: how far off the number on the label is. */
const OFF = [1, -1, 2, -2] as const
/** Not the lesson's own rule (SB-31), and never two numbers that are the same. */
const canBeLabel = (r: Rule): boolean => {
  const n = number(r)
  return (
    r.start >= 2 &&
    r.start <= 9 &&
    n >= 2 &&
    n <= (isTimes(r) ? 5 : 8) &&
    n !== r.start &&
    !(r.start === 6 && n === 7)
  )
}
function dealFixes(to: Dealt, step: Step, random: RandomSource): void {
  for (const all of [SMALL.times, SMALL.plus]) {
    const middle = Math.ceil(all.length / 2)
    const rules = shuffled(random, step === 2 ? all.slice(middle) : all.slice(0, middle))
    let next = 0
    // The next rule in turn that has room for this number to be off by so much.
    const one = (start: boolean, off: number): boolean =>
      rules.some(() => {
        const grew = inTurn([rules], next++)
        const n = number(grew)
        const label = start
          ? rule(grew.start + off, grew.season)
          : rule(grew.start, isTimes(grew) ? times(n + off) : plus(n + off))
        return canBeLabel(label) && to.add(fix(label, grew, step > 0))
      })
    for (let i = 0; i < HALF; i++) {
      const off = OFF[Math.floor(i / 2) % OFF.length] ?? 1
      // Off the same way by the other amount, and then the other way, where the multipliers have run out.
      const offs = [off, off * 2, off / 2, -off, off * -2, off / -2]
      const fit = offs.filter((v) => OFF.some((o) => o === v))
      if (!fit.some((v) => one(i % 2 === 0, v))) throw new Error('no label left')
    }
  }
}

interface Pool {
  readonly all: readonly Seed[]
  readonly steps: Readonly<Record<Step, readonly Seed[]>>
}
function fill(level: Level): Pool {
  const random = seededRandom(9600 + level)
  const first = FIRST[level]
  const taken = new Set([first.id])
  const [a = [], b = [], c = []] = STEPS.map((step) => {
    const to = new Dealt(taken, random)
    if (level === 5) dealFixes(to, step, random)
    else if (level === 4) dealShares(to, step, random)
    else dealSmall(to, level, step, random)
    for (const id of to.rounds.keys()) taken.add(id)
    return [...to.rounds.values()]
  })
  return { all: [first, ...a, ...b, ...c], steps: { 0: a, 1: b, 2: c } }
}
const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}
/** Two rounds with the same rule and the cards laid out otherwise feel like one round twice. */
const asked = (s: Seed): string => ruleText(s.kind === 'grow' ? s.rule : s.grew)

export const ROUNDS: Rounds<Seed> & Required<Pick<Rounds<Seed>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // HS-14: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { all, steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((r) => r.id === lastId))
    const next = steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
    const before = all.find((r) => r.id === lastId)
    return before ? next.filter((r) => asked(r) !== asked(before)) : next
  },
}
export const isFirstEver = (round: Seed): boolean => round === FIRST[1]
