// Draws the festivals of the Town Hall by the rules of specs/stalls/w04-town-hall-errands.md §4, and writes
// src/stalls/town-hall-errands/festivals.ts. They are kept as a list, so that a festival is the same in every build. To draw them
// anew: `node tests/festival-maker.ts`, from web/.
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { Level } from '../src/stalls/shop/climb.ts'
import {
  bestFor,
  costOf,
  endOf,
  gotOf,
  headsOf,
  idOf,
  invitesOf,
  isRight,
  judge,
  NOTHING,
  readId,
  winsOf,
  type Festival,
  type Group,
  type Need,
  type Plan,
  type Ware,
} from '../src/stalls/town-hall-errands/rounds.ts'

const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)

// ── players who always do the same thing, whatever the numbers are (HF-30) ──
type Player = (f: Festival) => Plan
const pick = (f: Festival, need: Need, by: (w: Ware) => number): number =>
  f.wares
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => w.need === need)
    .sort((a, b) => by(a.w) - by(b.w))[0]?.i ?? 0
/** Counts everybody, works out what is needed, and buys all of it in one way: `first`, and `rest` for what is over. */
const buys =
  (first: (w: Ware) => number, rest: ((w: Ware) => number) | null): Player =>
  (f) => {
    const e = endOf(f, NOTHING)
    const buy = f.wares.map(() => 0)
    for (const [need, all] of [
      ['seat', e.seats],
      ['pie', e.slices],
    ] as const) {
      let left = Math.max(0, all - gotOf(f, NOTHING, need))
      const i = pick(f, need, first)
      const size = f.wares[i]?.size ?? 1
      const n = rest ? Math.floor(left / size) : Math.ceil(left / size)
      buy[i] = n
      left -= n * size
      const j = pick(f, need, rest ?? first)
      if (left > 0) buy[j] = (buy[j] ?? 0) + Math.ceil(left / (f.wares[j]?.size ?? 1))
    }
    return { buy, ask: NOTHING.ask }
  }
export const SHOPPERS: Readonly<Record<string, Player>> = {
  'the biggest of each': buys((w) => -w.size, null),
  'the smallest of each': buys((w) => w.size, null),
  'the best value': buys((w) => w.cost / w.size, null),
  'big ones, and a small one for the rest': buys(
    (w) => -w.size,
    (w) => w.size,
  ),
  'the best value, and a small one for the rest': buys(
    (w) => w.cost / w.size,
    (w) => w.size,
  ),
}
/** Invites in one order until something runs out, and then buys as cheaply as can be. */
const hosts =
  (order: (f: Festival) => readonly number[], turns = false): Player =>
  (f) => {
    const ask = [0, 0]
    const fits = (): boolean => {
      const p = f.job === 'both' ? bestFor(f, ask) : { ask, buy: NOTHING.buy }
      const e = endOf(f, p)
      return (
        ask.every((n, i) => n <= (f.loads[i]?.wait ?? 0)) &&
        costOf(f, p) <= f.purse &&
        e.gotSeats >= e.seats &&
        e.gotSlices >= e.slices
      )
    }
    const one = (i: number): boolean => {
      ask[i] = (ask[i] ?? 0) + 1
      if (fits()) return true
      ask[i]--
      return false
    }
    if (turns) while (one(0) && one(1));
    else for (const i of order(f)) while (one(i));
    return f.job === 'both' ? bestFor(f, [...ask]) : { ask: [...ask], buy: NOTHING.buy }
  }
const by = (f: Festival, n: 'size' | 'eats', way: 1 | -1): number[] =>
  [0, 1].sort((a, b) => way * ((f.loads[a]?.[n] ?? 0) - (f.loads[b]?.[n] ?? 0)))
export const HOSTS: Readonly<Record<string, Player>> = {
  'only grown-ups': hosts(() => [0]),
  'only children': hosts(() => [1]),
  'one of each in turn': hosts(() => [], true),
  'the biggest load first': hosts((f) => by(f, 'size', -1)),
  'who eats least first': hosts((f) => by(f, 'eats', 1)),
}
export const wins = (f: Festival, player: Player): boolean => {
  const p = player(f)
  return costOf(f, p) <= f.purse && isRight(judge(f, p))
}
const players = (f: Festival): Player[] => Object.values(f.job === 'shop' ? SHOPPERS : HOSTS)

/** How many different plans come out right with nothing in them that could go back. Up to 9, and that is enough to know. */
export function waysOf(f: Festival): number {
  let ways = 0
  const e = endOf(f, NOTHING)
  const pairs = (need: Need, all: number): number[] => {
    const own = f.wares.flatMap((w, i) => (w.need === need ? [{ ...w, i }] : []))
    const left = all - gotOf(f, NOTHING, need)
    const out: number[] = []
    const [a, b] = own
    if (!a || !b) return [0]
    for (let i = 0; i <= 24; i++)
      for (let j = 0; j <= 24; j++) {
        const got = i * a.size + j * b.size
        if (got >= left && (!i || got - a.size < left) && (!j || got - b.size < left))
          out.push(i * a.cost + j * b.cost)
      }
    return out
  }
  for (const s of pairs('seat', e.seats))
    for (const q of pairs('pie', e.slices)) if (s + q <= f.purse && ++ways > 8) return ways
  return ways
}

// ── drawing them ──
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const EMPTY: Omit<Festival, 'id'> = {
  ...{ job: 'shop', groups: [], chairs: 0, noPie: 0, away: 0, slices: 0, child: 0 },
  ...{ loads: [], wares: [], have: [], purse: 0, last: 0 },
}
/** Everything that every festival keeps to (HF-31 to HF-33). */
export function keeps(level: Level, f: Festival): boolean {
  const heads = headsOf(f)
  // The lessons' own numbers (HF-45).
  if (f.groups.some((g) => g.many === 3 && g.each === 5) || heads === 17) return false
  if (new Set(f.wares.map((w) => `${w.need}${String(w.size)}`)).size !== f.wares.length)
    return false
  if (f.job === 'shop') {
    const best = bestFor(f)
    const spare = f.purse - best.cost
    const [low, high] = { 1: [2, 5], 2: [3, 6], 3: [0, 0], 4: [1, 3], 5: [0, 0] }[level]
    return (
      heads >= 12 &&
      heads <= (level < 4 ? 28 : 32) &&
      spare >= (low ?? 0) &&
      spare <= (high ?? 0) &&
      f.purse < 100 &&
      waysOf(f) > 1 &&
      f.wares.every((_, i) => (best.buy[i] ?? 0) < 8) &&
      sum(best.buy) + sum(f.have) < 15
    )
  }
  const won = winsOf(f)
  if (!won.length) return false
  if (f.job === 'invite') {
    const seats = gotOf(f, NOTHING, 'seat')
    const full = invitesOf(f).filter((ask) => endOf(f, { ask, buy: NOTHING.buy }).guests === seats)
    return (
      seats >= 12 &&
      seats <= 32 &&
      won.length < 3 &&
      // Another way fills every seat, and runs out of pie.
      full.length > won.length &&
      won.every((p) => p.ask.every((n) => n > 0) && sum(p.ask) < 8) &&
      won.some((p) => {
        const e = endOf(f, p)
        return e.gotSlices - e.slices < 5
      })
    )
  }
  const guests = won.map((p) => endOf(f, p).guests)
  const everybody = sum(f.loads.map((l) => l.size * l.wait))
  return (
    Math.max(...guests) < everybody &&
    Math.max(...guests) <= 30 &&
    won.every((p) => p.ask.every((n) => n > 0) && sum(p.ask) + sum(p.buy) < 20) &&
    won.some((p) => costOf(f, p) <= f.purse - 2)
  )
}
/** HF-34: which of the last level's three it is. */
export function gradeOf(f: Festival): number {
  const won = winsOf(f)
  const spare = Math.max(...won.map((p) => f.purse - costOf(f, p)))
  if (f.last <= 15 && won.length > 2 && spare > 5) return 0
  if (won.length > 1 && spare > 3) return 1
  return 2
}
export function draw(level: Level, random: () => number): Festival | null {
  const int = (a: number, b: number): number => a + Math.floor(random() * (b - a + 1))
  const one = <T>(all: readonly T[]): T => all[Math.floor(random() * all.length)] as T
  const two = (need: Need, a: readonly number[], b: readonly number[]): Ware[] => {
    const [s, l] = [int(a[0] ?? 0, a[1] ?? 0), int(b[0] ?? 0, b[1] ?? 0)]
    const each = (need === 'seat' ? 1.15 : 0.85) * (0.85 + random() * 0.3)
    // Now the small one is the better buy, and now the big one.
    const tilt = (random() < 0.6 ? 1.12 : 0.82) + random() * 0.14
    return [
      { need, size: s, cost: Math.max(2, Math.round(s * each * tilt)) },
      { need, size: l, cost: Math.max(3, Math.round(l * each)) },
    ]
  }
  const done = (f: Omit<Festival, 'id'>): Festival => ({ ...f, id: idOf(f) })
  if (level === 3) {
    const flip = random() < 0.5
    const wares = [int(2, 4), int(5, 8)]
      .map((size): Ware => ({ need: 'seat', size, cost: 0 }))
      .concat([int(5, 7), int(8, 12)].map((size): Ware => ({ need: 'pie', size, cost: 0 })))
    return done({
      ...EMPTY,
      job: 'invite',
      wares,
      have: [int(0, 4), int(1, 3), int(0, 3), int(1, 3)],
      loads: [
        { how: flip ? 'boat' : 'wagon', who: 'grown', size: int(2, 5), eats: 2, wait: 9 },
        { how: flip ? 'wagon' : 'boat', who: 'child', size: int(3, 7), eats: 1, wait: 9 },
      ],
    })
  }
  if (level === 5) {
    const f = {
      ...EMPTY,
      job: 'both' as const,
      wares: [...two('seat', [2, 4], [6, 9]), ...two('pie', [4, 6], [8, 12])],
      have: [0, 0, 0, 0],
      loads: [
        { how: 'wagon', who: 'grown', size: int(3, 5), eats: 2, wait: int(3, 5) },
        { how: 'boat', who: 'child', size: int(3, 6), eats: 1, wait: int(1, 3) },
      ] as const,
      purse: int(7, 13) * 5,
    }
    const can = new Set(
      invitesOf(done(f))
        .map((ask) => ({ ask, cost: bestFor(done(f), ask).cost }))
        .filter(({ cost }) => cost <= f.purse)
        .map(({ ask }) => endOf(done(f), { ask, buy: NOTHING.buy }).guests),
    )
    const tops = [...can].sort((a, b) => b - a)
    const last = (tops[int(0, 3)] ?? 0) - 1
    return last > 8 ? done({ ...f, last }) : null
  }
  const shape = one(
    level === 1
      ? (['more', 'two'] as const)
      : level === 2
        ? (['more', 'two', 'away'] as const)
        : (['more', 'two', 'ages'] as const),
  )
  const way = one(['wagon', 'boat'] as const)
  const g = (how: Group['how'], many: number, each: number): Group => ({ how, many, each })
  const groups = {
    more: () => [g(way, int(2, 6), int(3, 7)), g('foot', int(2, 9), 1)],
    two: () => [g('wagon', int(2, 4), int(4, 7)), g('boat', int(2, 4), int(2, 5))],
    ages: () => [g('grown', int(8, 20), 1), g('child', int(5, 16), 1)],
    away: () => [g(way, int(3, 6), int(4, 7))],
  }[shape]()
  const wares = [...two('seat', [2, 4], [6, 9]), ...(level > 1 ? two('pie', [4, 6], [8, 12]) : [])]
  const twist =
    level < 4
      ? null
      : shape === 'ages'
        ? one(['child', 'chairs'] as const)
        : one(['chairs', 'noPie', 'have'] as const)
  const slices =
    level === 1 ? 0 : twist === 'child' ? 2 : twist === 'chairs' || twist === 'have' ? int(1, 2) : 1
  const bare = {
    ...EMPTY,
    ...{ groups, wares, slices },
    child: twist === 'child' ? 1 : slices,
    away: shape === 'away' ? int(2, 6) : 0,
    chairs: twist === 'chairs' ? int(4, 11) : 0,
    noPie: twist === 'noPie' ? int(4, 11) : 0,
    have: wares.map((_, i) => (twist === 'have' && i === 1 ? int(1, 2) : 0)),
  }
  const [low, high] = { 1: [2, 5], 2: [3, 6], 4: [1, 3] }[level]
  return done({ ...bare, purse: bestFor(done(bare)).cost + int(low ?? 0, high ?? 0) })
}
/** What is new about a festival of level 4 (HF-33). */
export const twistOf = (f: Festival): string =>
  f.chairs ? 'chairs' : f.noPie ? 'noPie' : f.have.some(Boolean) ? 'here' : 'ages'
/** The first of each level, chosen by hand to show what is new in it (HF-35). */
export const FIRST: Readonly<Record<Level, string>> = {
  1: 'fest-s_3w4+2f1_0.0.0.0.0__3.4.0+8.8.0__20.0',
  2: 'fest-s_3b4+3f1_0.0.0.1.1__4.5.0+7.7.0_5.4.0+8.7.0_33.0',
  3: 'fest-i__0.0.0.0.0_bg.2.2.9+wc.4.1.9_4.0.2+6.0.1_5.0.0+10.0.2_0.0',
  4: '',
  5: '',
}
/** How many of a level's there are, for each of its grades. */
const MANY: Readonly<Record<Level, readonly number[]>> = {
  1: [24],
  2: [36],
  3: [36],
  4: [40],
  5: [14, 14, 14],
}
/** So few of those that a player with one habit wins. */
const HABIT: Readonly<Record<Level, number>> = { 1: 1, 2: 0.2, 3: 0.25, 4: 0.03, 5: 0.01 }
export function make(
  levels: readonly Level[] = [1, 2, 3, 4, 5],
): Partial<Record<Level, string[][]>> {
  const out: Partial<Record<Level, string[][]>> = {}
  for (const level of levels) {
    const random = seeded(20261230 + level)
    const grades: string[][] = MANY[level].map(() => [])
    if (FIRST[level]) grades[0]?.push(FIRST[level])
    const seen = new Set<string>()
    for (let tries = 0; tries < 3e6; tries++) {
      const f = draw(level, random)
      if (!f || !keeps(level, f)) continue
      const own = grades[level === 5 ? gradeOf(f) : 0]
      if (!own || own.length >= (MANY[level][level === 5 ? gradeOf(f) : 0] ?? 0)) continue
      if (
        players(f).some((p) => wins(f, p)) &&
        !(level === 5 && own === grades[0]) &&
        random() > HABIT[level]
      )
        continue
      // The easiest habit of all has to fail often from the start.
      if (level < 3 && wins(f, SHOPPERS['the biggest of each'] as Player) && random() > 0.3)
        continue
      // One load of those who eat most, and children for the rest, would soon be a habit too.
      if (f.job === 'invite' && winsOf(f).every((p) => p.ask[0] === 1) && random() > 0.12) continue
      const what = f.id
        .split('_')
        .slice(0, f.job === 'invite' ? 6 : 4)
        .join()
      if (own.includes(f.id) || seen.has(what)) continue
      // As many of each of level 4's four.
      const kind = level === 4 ? twistOf(f) : ''
      if (kind && own.filter((id) => twistOf(readId(id)) === kind).length >= 10) continue
      seen.add(what)
      own.push(f.id)
      if (grades.every((g, i) => g.length >= (MANY[level][i] ?? 0))) break
    }
    // The first of all is the smallest there is.
    if (!FIRST[level])
      grades[0]?.sort((a, b) => {
        const size = (id: string): number => {
          const f = readId(id)
          return (f.job === 'both' ? f.last : headsOf(f)) + (level === 4 && !f.chairs ? 100 : 0)
        }
        return size(a) - size(b)
      })
    out[level] = grades
  }
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = make() as Record<Level, string[][]>
  const text = `// The festivals of each level, drawn by tests/festival-maker.ts: a level's first one is the first in it. The last level has
// three grades of them (specs/stalls/w04-town-hall-errands.md HF-34).
import type { Level } from '../shop/climb.ts'

export const FESTIVALS: Readonly<Record<Level, readonly (readonly string[])[]>> = ${JSON.stringify(all, null, 2)}
`
  writeFileSync(new URL('../src/stalls/town-hall-errands/festivals.ts', import.meta.url), text)
  for (const level of [1, 2, 3, 4, 5] as const) {
    const fs = all[level].flat().map(readId)
    const best = players(fs[0] as Festival).map((p) => fs.filter((f) => wins(f, p)).length)
    console.log(
      level,
      all[level].map((g) => g.length).join(),
      'won by one habit:',
      best.join(),
      'of',
      fs.length,
    )
  }
}
