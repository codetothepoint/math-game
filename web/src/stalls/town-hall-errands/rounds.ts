// specs/stalls/w04-town-hall-errands.md §4: the errands on Maryam's list, and the tally's sums. Everything is a whole number, and
// what is left over is kept beside it.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** TE-17: what is wanted. People need plates, tables and rides; pumpkins go in crates, and apples in pies. */
export type Kind = 'plates' | 'tables' | 'wagons' | 'crates' | 'pies'
/** What matters of a sum with something left over: a place for all, only the full ones, or what is left (TE-08). */
export type Ask = 'all' | 'full' | 'left'
/** What they come in. */
export type By = 'wagon' | 'boat' | 'row' | 'basket'
/** Things in the story that nobody needs (TE-18). */
export type Spare = 'songs' | 'flags' | 'kites'
export type Op = '+' | '-' | 'x' | '/'
export const OPS: readonly Op[] = ['+', '-', 'x', '/']
/** What one of them is. */
export type Unit = 'people' | 'pumpkins' | 'apples'

export type Come =
  | { readonly way: 'groups'; readonly by: By; readonly many: number; readonly each: number }
  | { readonly way: 'two'; readonly a: number; readonly b: number }
  | { readonly way: 'lot'; readonly a: number }
/** What a card of the story says, beside its number. */
export type What = By | 'first' | 'second' | 'lot' | 'more' | 'fewer' | 'size' | Spare
/** TE-02: a part of the story. What comes in equal groups is one card, with how many are in each. */
export interface Card {
  readonly n: number
  readonly what: What
  readonly each: number | null
}
export interface Errand {
  readonly id: string
  readonly kind: Kind
  readonly ask: Ask
  readonly come: Come
  /** Some more, or some fewer. */
  readonly then: { readonly op: '+' | '-'; readonly n: number } | null
  /** How many one of what is wanted holds. A plate is for one. */
  readonly size: number
  readonly spare: { readonly what: Spare; readonly n: number } | null
  /** TE-02: the story, in the order it happened. */
  readonly cards: readonly Card[]
}

// ── the tally's sums (TE-05) ──
/** An answer: how many, and what is left over. */
export interface Answer {
  readonly n: number
  readonly rest: number
}
const MOST = 999
/** The two numbers in the order they are written: the bigger one goes first where that makes a difference. */
export const inOrder = (a: number, op: Op | null, b: number): readonly [number, number] =>
  (op === '-' || op === '/') && b > a ? [b, a] : [a, b]
/** One line of the tally, or null for a sign that makes no number there. */
export function sum(a: number, op: Op, b: number): Answer | null {
  const [p, q] = inOrder(a, op, b)
  const n = { '+': p + q, '-': p - q, x: p * q, '/': q > 0 ? Math.floor(p / q) : 0 }[op]
  return n < 1 || n > MOST ? null : { n, rest: op === '/' ? p % q : 0 }
}

// ── what the story comes to ──
export const unitOf = (kind: Kind): Unit =>
  kind === 'crates' ? 'pumpkins' : kind === 'pies' ? 'apples' : 'people'
/** How many came, before any more did or some left. */
export const cameOf = ({ come }: Errand): number =>
  come.way === 'groups' ? come.many * come.each : come.way === 'two' ? come.a + come.b : come.a
/** How many there are in the end. */
export const allOf = (e: Errand): number =>
  cameOf(e) + (e.then ? (e.then.op === '+' ? e.then.n : -e.then.n) : 0)
export const fullOf = (e: Errand): number => Math.floor(allOf(e) / e.size)
export const restOf = (e: Errand): number => allOf(e) % e.size
export function rightOf(e: Errand): number {
  const [full, rest] = [fullOf(e), restOf(e)]
  return e.ask === 'left' ? rest : e.ask === 'full' ? full : full + (rest ? 1 : 0)
}
export type Verdict = 'right' | 'few' | 'many'
/** TE §3: only the number counts, however it was worked out (TE-18). */
export const judge = (e: Errand, n: number): Verdict => {
  const right = rightOf(e)
  return n === right ? 'right' : n < right ? 'few' : 'many'
}
export interface Line {
  readonly a: number
  readonly op: Op
  readonly b: number
  readonly to: Answer
}
/** The errand's own steps, for its picture of why (TE-12). */
export function stepsOf(e: Errand): Line[] {
  const out: Line[] = []
  const { come, then } = e
  const add = (a: number, op: Op, b: number): void => {
    const to = sum(a, op, b)
    if (to) out.push({ a, op, b, to })
  }
  if (come.way === 'groups') add(come.many, 'x', come.each)
  if (come.way === 'two') add(come.a, '+', come.b)
  if (then) add(cameOf(e), then.op, then.n)
  if (e.size > 1) add(allOf(e), '/', e.size)
  return out
}

// ── making them ──
const NAMES: Readonly<Record<By, string>> = { wagon: 'w', boat: 'b', row: 'r', basket: 'k' }
function errand(e: Omit<Errand, 'id' | 'cards'>, at = 0): Errand {
  const { come, then, size, spare } = e
  const card = (n: number, what: What, each: number | null = null): Card => ({ n, what, each })
  const cards: Card[] =
    come.way === 'groups'
      ? [card(come.many, come.by, come.each)]
      : come.way === 'two'
        ? [card(come.a, 'first'), card(come.b, 'second')]
        : [card(come.a, 'lot')]
  const how =
    come.way === 'groups'
      ? `${NAMES[come.by]}${String(come.many)}x${String(come.each)}`
      : come.way === 'two'
        ? `${String(come.a)}+${String(come.b)}`
        : String(come.a)
  if (then) cards.push(card(then.n, then.op === '+' ? 'more' : 'fewer'))
  if (size > 1) cards.push(card(size, 'size'))
  const places = [0, cards.length - 1, cards.length]
  const place = places[at % places.length] ?? 0
  if (spare) cards.splice(place, 0, card(spare.n, spare.what))
  const id =
    `${e.kind}:${e.ask}:${how}` +
    (then ? `${then.op}${String(then.n)}` : '') +
    (size > 1 ? `/${String(size)}` : '') +
    // Counted in numbers, as the first version of this stall did: an errand that both have has one id (TE-11).
    (spare
      ? `~${spare.what}${String(spare.n)}@${String(place && come.way === 'groups' ? place + 1 : place)}`
      : '')
  return Object.freeze({ ...e, id, cards })
}

const from = (random: RandomSource, lo: number, hi: number): number =>
  lo + Math.floor(random() * (hi - lo + 1))
const one = <T>(random: RandomSource, all: readonly [T, ...T[]]): T =>
  all[Math.floor(random() * all.length)] ?? all[0]

/**
 * TE-15: the other plans that bring in every card of a story of three numbers, with nothing left over on the way, and still come
 * to what is right, by luck.
 */
export function lucky(e: Errand): string[] {
  const right = rightOf(e)
  const all = e.cards.flatMap((c) => (c.each === null ? [c.n] : [c.n, c.each]))
  const key = (a: number, op: Op, b: number): string =>
    [...(op === '-' || op === '/' ? inOrder(a, op, b) : [a, b].sort((p, q) => p - q))].join(op)
  const reads = (a: Answer): number[] => (a.rest ? [a.n, a.n + 1, a.rest] : [a.n])
  const own = stepsOf(e)
    .map((s) => key(s.a, s.op, s.b))
    .join(', ')
  // What is in equal groups is worked out by itself first.
  const grouped = e.cards.some((c) => c.each !== null)
  const pairs = grouped ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 1], [1, 2, 0]] // prettier-ignore
  const out = new Set<string>()
  for (const [i = 0, j = 0, k = 0] of pairs) {
    const [a = 0, b = 0, c = 0] = [all[i], all[j], all[k]]
    for (const op of OPS) {
      const first = sum(a, op, b)
      if (!first || first.rest) continue
      for (const then of OPS) {
        const last = sum(first.n, then, c)
        const plan = `${key(a, op, b)}, ${key(first.n, then, c)}`
        if (last && plan !== own && reads(last).includes(right)) out.add(plan)
      }
    }
  }
  return [...out]
}

/** TE-15 to TE-18, TE-24: whether a round keeps every promise of its level. */
export function fair(e: Errand, level: Level): boolean {
  const [came, all, full, rest] = [cameOf(e), allOf(e), fullOf(e), restOf(e)]
  const right = rightOf(e)
  const numbers = e.cards.flatMap((c) => (c.each === null ? [c.n] : [c.n, c.each]))
  // Few enough to stand on the grass and be counted.
  if (came > 60 || all > 60 || all < 8) return false
  if ([...numbers, came, all, full, right].some((v) => v < 2)) return false
  if (new Set([...numbers, right]).size !== numbers.length + 1) return false
  if ([came, all].includes(17)) return false
  if (e.come.way === 'groups' && e.come.many === 3 && e.come.each === 5) return false
  // Some more of them are fewer than there were, and so are some fewer.
  if (e.then && e.then.n * 3 > came) return false
  if (level === 1) return e.size === 1 && lucky(e).length === 0
  if (full > 12 || right > 12) return false
  if (level === 2) return rest === 0 && lucky(e).length === 0
  if (rest < 2 || rest === full || rest === full + 1) return false
  return level < 5 || full > 2 || e.ask === 'left'
}

const PEOPLE: readonly Kind[] = ['tables', 'wagons']
const CROPS: readonly Kind[] = ['crates', 'pies']
function groups(random: RandomSource, kind: Kind): Come {
  // A wagon for the ride home is another sort of wagon, so whoever needs one comes by boat.
  const by: By =
    kind === 'crates'
      ? 'row'
      : kind === 'pies'
        ? 'basket'
        : kind === 'wagons' || random() < 0.4
          ? 'boat'
          : 'wagon'
  const [lo, hi] = by === 'boat' ? [3, 7] : [4, 9]
  return { way: 'groups', by, many: from(random, 2, 9), each: from(random, lo, hi) }
}
/** One of a level's rounds, or something near one. `i` goes round what the level asks and how they come, so that all come up. */
function draws(level: Level, i: number, random: RandomSource): Errand {
  const some = (op: '+' | '-') => ({ op, n: from(random, 2, 9) })
  if (level === 1)
    return errand({
      kind: 'plates',
      ask: 'all',
      come: groups(random, 'plates'),
      then: some(i % 2 ? '-' : '+'),
      size: 1,
      spare: null,
    })
  const asks: Readonly<Record<2 | 3 | 4 | 5, readonly [Ask, ...Ask[]]>> = {
    2: ['all', 'full'],
    3: ['all'],
    4: ['all', 'full', 'left'],
    5: ['all', 'full', 'left'],
  }
  const ask = asks[level][i % asks[level].length] ?? 'all'
  const turn = Math.floor(i / asks[level].length)
  const kind = (ask === 'all' ? PEOPLE : CROPS)[turn % 2] ?? 'tables'
  const size = from(random, 3, 9)
  if (level === 5) {
    const what = one<Spare>(random, ['songs', 'flags', 'kites'])
    return errand(
      {
        kind,
        ask,
        come: groups(random, kind),
        then: some(random() < 0.5 ? '+' : '-'),
        size,
        // TE-18: about one in three.
        spare: Math.floor(turn / 2) % 3 === 1 ? { what, n: from(random, 2, 9) } : null,
      },
      from(random, 0, 2),
    )
  }
  const rest = { kind, ask, size, spare: null } as const
  const way = Math.floor(turn / 2) % 3
  if (way === 0) return errand({ ...rest, come: groups(random, kind), then: null })
  if (way === 1)
    return errand({
      ...rest,
      come: { way: 'two', a: from(random, 8, 34), b: from(random, 8, 34) },
      then: null,
    })
  return errand({ ...rest, come: { way: 'lot', a: from(random, 20, 60) }, then: some('-') })
}

const none = { then: null, spare: null } as const
const FIRST: Readonly<Record<Level, Errand>> = {
  1: errand({
    kind: 'plates',
    ask: 'all',
    come: { way: 'groups', by: 'wagon', many: 4, each: 6 },
    then: { op: '+', n: 3 },
    size: 1,
    spare: null,
  }),
  2: errand({ kind: 'tables', ask: 'all', come: { way: 'two', a: 19, b: 13 }, size: 4, ...none }),
  3: errand({ kind: 'wagons', ask: 'all', come: { way: 'two', a: 23, b: 27 }, size: 8, ...none }),
  4: errand({
    kind: 'crates',
    ask: 'left',
    come: { way: 'groups', by: 'row', many: 7, each: 6 },
    size: 8,
    ...none,
  }),
  5: errand({
    kind: 'tables',
    ask: 'all',
    come: { way: 'groups', by: 'wagon', many: 5, each: 8 },
    then: { op: '+', n: 6 },
    size: 4,
    spare: null,
  }),
}
const MANY = 144
function rounds(level: Level): readonly Errand[] {
  const first = FIRST[level]
  const all = new Map<string, Errand>([[first.id, first]])
  const random = seededRandom(7100 + level)
  // Where a sort of round has no more to give, the next sort has its turn.
  for (let i = 0, tries = 0; all.size < MANY; tries++) {
    const e = draws(level, i, random)
    const found = fair(e, level) && !all.has(e.id)
    if (found) all.set(e.id, e)
    if (found || tries > 300) [i, tries] = [i + 1, 0]
  }
  return Object.freeze([...all.values()])
}
const pools = new Map<Level, readonly Errand[]>()
export const ROUNDS: Rounds<Errand> = {
  fixed: { 1: FIRST[1].id, 2: FIRST[2].id, 3: FIRST[3].id, 4: FIRST[4].id, 5: FIRST[5].id },
  pool(level) {
    const kept = pools.get(level) ?? rounds(level)
    pools.set(level, kept)
    return kept
  },
}
