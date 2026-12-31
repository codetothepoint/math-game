// specs/stalls/w04-town-hall-errands.md §4: the festivals, what one plan for one comes to, and what it costs. Everything is a
// whole number. A festival's id is all of it, so the same id is the same festival in every build.
import type { Climb, Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { FESTIVALS } from './festivals.ts'

/** HF-01: buy for those who come, invite those there is room and pie for, or both on one purse. */
export type Job = 'shop' | 'invite' | 'both'
export type Need = 'seat' | 'pie'
/** A table with so many seats, or a pie of so many slices. What is not for sale costs nothing. */
export interface Ware {
  readonly need: Need
  readonly size: number
  readonly cost: number
}
export type How = 'wagon' | 'boat' | 'foot' | 'grown' | 'child'
export interface Group {
  readonly how: How
  readonly many: number
  readonly each: number
}
/** A load of people to invite: each eats so many slices, and so many loads are waiting. */
export interface Load {
  readonly how: 'wagon' | 'boat'
  readonly who: 'grown' | 'child'
  readonly size: number
  readonly eats: number
  readonly wait: number
}
export interface Festival {
  readonly id: string
  readonly job: Job
  readonly groups: readonly Group[]
  /** How many of them bring their own chair, and how many don't want pie. */
  readonly chairs: number
  readonly noPie: number
  /** How many stay at home. */
  readonly away: number
  /** Slices for each guest, or none at all; and for each child, where that is another number. */
  readonly slices: number
  readonly child: number
  readonly loads: readonly Load[]
  /** Two tables, the smaller first, and two pies. */
  readonly wares: readonly Ware[]
  /** How many of each ware are there from the start. */
  readonly have: readonly number[]
  readonly purse: number
  /** How many came last year, where more have to come now. */
  readonly last: number
}
/** What the player has made: how many of each ware, and of each load. */
export interface Plan {
  readonly buy: readonly number[]
  readonly ask: readonly number[]
}

// ── ids ──
const HOWS: Readonly<Record<string, How>> = {
  w: 'wagon',
  b: 'boat',
  f: 'foot',
  g: 'grown',
  c: 'child',
}
const letter = (how: How): string => Object.keys(HOWS).find((k) => HOWS[k] === how) ?? ''
const JOBS: Readonly<Record<string, Job>> = { s: 'shop', i: 'invite', b: 'both' }
/** What this game's ids look like: the shop had other games before it (SH-51). */
export const OURS = /^fest-/
export function idOf(f: Omit<Festival, 'id'>): string {
  const wares = (need: Need): string =>
    f.wares
      .flatMap((w, i) => (w.need === need ? [[w.size, w.cost, f.have[i] ?? 0].join('.')] : []))
      .join('+')
  return [
    `fest-${f.job.charAt(0)}`,
    f.groups.map((g) => `${String(g.many)}${letter(g.how)}${String(g.each)}`).join('+'),
    [f.chairs, f.noPie, f.away, f.slices, f.child].join('.'),
    f.loads
      .map((l) => [l.how.charAt(0) + l.who.charAt(0), l.size, l.eats, l.wait].join('.'))
      .join('+'),
    wares('seat'),
    wares('pie'),
    `${String(f.purse)}.${String(f.last)}`,
  ].join('_')
}
const numbers = (s = ''): number[] => s.split('.').map(Number)
export function readId(id: string): Festival {
  const [job = '', groups = '', wants, loads = '', seats = '', pies = '', money] = id
    .replace(OURS, '')
    .split('_')
  const [chairs = 0, noPie = 0, away = 0, slices = 0, child = 0] = numbers(wants)
  const [purse = 0, last = 0] = numbers(money)
  const wares: Ware[] = []
  const have: number[] = []
  for (const [need, all] of [
    ['seat', seats],
    ['pie', pies],
  ] as const)
    for (const w of all.split('+').filter(Boolean)) {
      const [size = 0, cost = 0, here = 0] = numbers(w)
      wares.push({ need, size, cost })
      have.push(here)
    }
  return {
    id,
    job: JOBS[job] ?? 'shop',
    groups: groups
      .split('+')
      .filter(Boolean)
      .map((g) => {
        const [, many, how = '', each] = /^(\d+)([a-z])(\d+)$/.exec(g) ?? []
        return { how: HOWS[how] ?? 'foot', many: Number(many), each: Number(each) }
      }),
    ...{ chairs, noPie, away, slices, child },
    loads: loads
      .split('+')
      .filter(Boolean)
      .map((l) => {
        const [size = 0, eats = 0, wait = 0] = numbers(l.slice(3))
        return {
          how: l.startsWith('w') ? 'wagon' : 'boat',
          who: l.charAt(1) === 'c' ? 'child' : 'grown',
          ...{ size, eats, wait },
        }
      }),
    ...{ wares, have, purse, last },
  }
}

// ── what a plan comes to ──
export const NOTHING: Plan = { buy: [0, 0, 0, 0], ask: [0, 0] }
const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)
/** Those who come by themselves, and the children among them, where that matters. */
export const headsOf = (f: Festival): number => sum(f.groups.map((g) => g.many * g.each)) - f.away
export const childrenOf = (f: Festival): number =>
  sum(f.groups.map((g) => (g.how === 'child' ? g.many * g.each : 0)))
export const costOf = (f: Festival, p: Plan): number =>
  sum(f.wares.map((w, i) => w.cost * (p.buy[i] ?? 0)))
/** All the seats or slices there are, bought or there from the start. */
export const gotOf = (f: Festival, p: Plan, need: Need): number =>
  sum(f.wares.map((w, i) => (w.need === need ? w.size * ((p.buy[i] ?? 0) + (f.have[i] ?? 0)) : 0)))
export interface End {
  readonly guests: number
  /** What they need, and what there is. No slices are needed where the job says nothing of pie. */
  readonly seats: number
  readonly slices: number
  readonly gotSeats: number
  readonly gotSlices: number
}
export function endOf(f: Festival, p: Plan): End {
  const asked = f.loads.map((l, i) => l.size * (p.ask[i] ?? 0))
  const guests = f.job === 'shop' ? headsOf(f) : sum(asked)
  const slices =
    f.job === 'shop'
      ? (guests - childrenOf(f) - f.noPie) * f.slices + childrenOf(f) * f.child
      : sum(f.loads.map((l, i) => (asked[i] ?? 0) * l.eats))
  return {
    guests,
    seats: guests - f.chairs,
    slices,
    gotSeats: gotOf(f, p, 'seat'),
    gotSlices: gotOf(f, p, 'pie'),
  }
}
/** HF-20: what came of it. The first that holds, of what is short. */
export type Result = 'happy' | 'full' | 'more' | 'seats' | 'pie' | 'neither' | 'empty' | 'fewer'
export function judge(f: Festival, p: Plan): Result {
  const e = endOf(f, p)
  const [seats, pie] = [e.gotSeats >= e.seats, e.gotSlices >= e.slices]
  if (!seats && !pie) return 'neither'
  if (!seats) return 'seats'
  if (!pie) return 'pie'
  if (f.job === 'shop') return 'happy'
  if (f.job === 'invite') return e.gotSeats === e.seats ? 'full' : 'empty'
  return e.guests > f.last ? 'more' : 'fewer'
}
export const isRight = (r: Result): boolean => r === 'happy' || r === 'full' || r === 'more'

/** The cheapest way to have so many seats or slices, beside what is there. */
export function cheapest(f: Festival, need: Need, amount: number): { cost: number; buy: number[] } {
  const all = f.wares.flatMap((w, i) => (w.need === need ? [{ ...w, i }] : []))
  const buy = f.wares.map(() => 0)
  const short = Math.max(0, amount - gotOf(f, NOTHING, need))
  const best: { cost: number; by: number; from: number }[] = [{ cost: 0, by: -1, from: 0 }]
  for (let n = 1; n <= short; n++)
    for (const w of all) {
      const from = Math.max(0, n - w.size)
      const cost = w.cost + (best[from]?.cost ?? 0)
      if (cost < (best[n]?.cost ?? Infinity)) best[n] = { cost, by: w.i, from }
    }
  for (let n = short; n > 0;) {
    const b = best[n]
    if (!b) break
    buy[b.by] = (buy[b.by] ?? 0) + 1
    n = b.from
  }
  return { cost: best[short]?.cost ?? 0, buy }
}
/** The cheapest plan that has a seat and enough pie for these loads, or for those who come by themselves. */
export function bestFor(
  f: Festival,
  ask: readonly number[] = NOTHING.ask,
): Plan & { cost: number } {
  const e = endOf(f, { buy: NOTHING.buy, ask })
  const [a, b] = [cheapest(f, 'seat', e.seats), cheapest(f, 'pie', e.slices)]
  return { ask, buy: a.buy.map((n, i) => n + (b.buy[i] ?? 0)), cost: a.cost + b.cost }
}
/** Every way to invite, up to so many loads of each. */
export function invitesOf(f: Festival, most = 9): number[][] {
  const [a, b] = f.loads.map((l) => Math.min(l.wait, most))
  const out: number[][] = []
  for (let i = 0; i <= (a ?? 0); i++) for (let j = 0; j <= (b ?? 0); j++) out.push([i, j])
  return out
}
/** Those among them that come out right, each with the cheapest plan for it. */
export const winsOf = (f: Festival): Plan[] =>
  f.job === 'shop'
    ? [bestFor(f)]
    : invitesOf(f)
        .map((ask) => (f.job === 'both' ? bestFor(f, ask) : { ask, buy: NOTHING.buy }))
        .filter((p) => costOf(f, p) <= f.purse && isRight(judge(f, p)))

// ── the pools ──
const pools = new Map<Level, readonly Festival[]>()
function pool(level: Level): readonly Festival[] {
  const was = pools.get(level)
  if (was) return was
  const all = FESTIVALS[level].flat().map(readId)
  pools.set(level, all)
  return all
}
/** HF-34: at the last level a few easy ones come first, and harder ones as the player goes on getting them right. */
export const gradeAt = (climb: Climb['climb']): number => (climb < 1 ? 0 : climb < 3 ? 1 : 2)
const id = (level: Level): string => FESTIVALS[level][0]?.[0] ?? ''
export const ROUNDS: Rounds<Festival> = {
  fixed: { 1: id(1), 2: id(2), 3: id(3), 4: id(4), 5: id(5) },
  pool,
  among(level, climb) {
    const grades = FESTIVALS[level]
    const own = grades[Math.min(gradeAt(climb), grades.length - 1)]
    return own && grades.length > 1 ? pool(level).filter((f) => own.includes(f.id)) : pool(level)
  },
  ours: OURS,
}
