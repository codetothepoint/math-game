// What there is to fill in a round of Festival Planner, the tickets there are to fill it with, and what comes of what a player puts
// on (specs/stalls/w04-festival-planner.md §2 to §4). Every amount is a whole number of the smaller unit.
import { PER, type Amount, type Unit, type Way } from './amount.ts'

/** `stage`: levels 1 and 5. `day`: a stage with something in between (2). `race`: 3. The others are level 4's. */
export type Kind = 'stage' | 'day' | 'race' | 'tank' | 'cart' | 'prize'
export type Between = 'balloon' | 'parade' | 'dog'
/** One ticket. `who` is its picture and its name (names.ts). */
export interface Ticket extends Amount {
  readonly who: string
}
export interface Board {
  /** How much fills it. */
  readonly cap: number
  /** When it opens, in minutes from midnight, where it is a stage. */
  readonly from: number
}
/** FV-19: what is on the board already, and where. */
export interface Pin {
  readonly who: string
  readonly n: number
  readonly at: 'start' | 'middle' | 'end'
}
export interface Job {
  readonly id: string
  readonly kind: Kind
  readonly unit: Unit
  readonly boards: readonly Board[]
  readonly tickets: readonly Ticket[]
  readonly between: Between | null
  readonly pin: Pin | null
}

export const UNIT: Readonly<Record<Kind, Unit>> = {
  stage: 'min',
  day: 'min',
  race: 'm',
  tank: 'mL',
  cart: 'g',
  prize: 'cent',
}
/** FV-03. */
export const MOST = 5
/** A board that is half the day, or has a break on it, takes one fewer. */
export const mostOf = (j: Job): number => (j.boards.length > 1 || j.pin ? MOST - 1 : MOST)
/** FV-19: so many on each side of a break in its middle, which never moves for them. */
export const SIDE = 2

// ── a round as its id ──
const WAYS: Readonly<Record<string, Way>> = { '': 'small', b: 'big', p: 'part', t: 'tenth' }
const LETTER: Readonly<Record<Way, string>> = { small: '', big: 'b', part: 'p', tenth: 't' }
/** `stage@600:120|goose45,band75b`, `day@600:75+15+90/balloon|…`, `stage@825:145/tea20-middle|…`, `race:2000|…`. */
export const idOf = (j: Omit<Job, 'id' | 'unit'>): string => {
  const [a, b] = j.boards
  const from = UNIT[j.kind] === 'min' ? `@${String(a?.from ?? 0)}` : ''
  const caps =
    a && b ? [a.cap, b.from - a.from - a.cap, b.cap].map(String).join('+') : String(a?.cap ?? 0)
  const more = j.between ?? (j.pin ? `${j.pin.who}${String(j.pin.n)}-${j.pin.at}` : '')
  const all = j.tickets.map((t) => `${t.who}${String(t.n)}${LETTER[t.way]}`).join()
  return `${j.kind}${from}:${caps}${more ? `/${more}` : ''}|${all}`
}
export function jobOf(id: string): Job {
  const [, kind = 'stage', from = '0', caps = '', more = '', all = ''] =
    /^(\w+?)(?:@(\d+))?:([\d+]+)(?:\/([\w-]+))?\|(.*)$/.exec(id) ?? []
  const [a = 0, gap = 0, b = 0] = caps.split('+').map(Number)
  const start = Number(from)
  const [, who = '', n = '0', at = 'middle'] = /^([a-z]+)(\d+)-(\w+)$/.exec(more) ?? []
  return Object.freeze({
    id,
    kind: kind as Kind,
    unit: UNIT[kind as Kind],
    boards: b
      ? [
          { from: start, cap: a },
          { from: start + a + gap, cap: b },
        ]
      : [{ from: start, cap: a }],
    tickets: all.split(',').map((t) => {
      const [, name = '', v = '0', way = ''] = /^([a-z]+)(\d+)([bpt]?)$/.exec(t) ?? []
      return { who: name, n: Number(v), way: WAYS[way] ?? 'small' }
    }),
    between: b ? (more as Between) : null,
    pin: who ? { who, n: Number(n), at: at as Pin['at'] } : null,
  })
}

/** The first round of all. */
export const FIRST: Job = jobOf('stage@600:120|goose45,band75b,juggle30,pie60b,pigs50')

// ── what a player made ──
export interface Work {
  /** Which tickets are on each board, in order. */
  readonly on: readonly (readonly number[])[]
  /** FV-19: how many of them stand before what is pinned there. */
  readonly before: number
}
export const nothing = (j: Job): Work => ({ on: j.boards.map(() => []), before: 0 })
/** FV-05. */
export const complete = (w: Work): boolean => w.on.every((b) => b.length > 0)
export const isOn = (w: Work, i: number): boolean => w.on.some((b) => b.includes(i))

/** Takes a ticket off, wherever it is. */
export function takeOff(j: Job, w: Work, i: number): Work {
  const at = w.on[0]?.indexOf(i) ?? -1
  const before = at >= 0 && at < w.before ? w.before - 1 : w.before
  return held(j, { on: w.on.map((b) => b.filter((v) => v !== i)), before })
}
/**
 * Puts one on a board, before the `at`th of those that are there. `left`: on the left of what is pinned there, which the place alone
 * doesn't say where it is right beside it. `most`: how many go on it.
 */
export function putOn(
  j: Job,
  w: Work,
  i: number,
  b: number,
  at = MOST,
  left = false,
  most = mostOf(j),
): Work | null {
  const off = takeOff(j, w, i)
  const row = off.on[b] ?? []
  if (row.length >= most) return null
  const k = Math.max(0, Math.min(at, row.length))
  const before =
    j.pin && (k < off.before || (k === off.before && left)) ? off.before + 1 : off.before
  return held(j, {
    on: off.on.map((r, c) => (c === b ? [...r.slice(0, k), i, ...r.slice(k)] : r)),
    before,
  })
}
/** What is pinned at one end stays at that end, and what is in the middle has at most two on each side. */
function held(j: Job, w: Work): Work {
  const all = w.on[0]?.length ?? 0
  const at = j.pin?.at ?? 'start'
  const before =
    at === 'start' ? 0 : at === 'end' ? all : Math.min(SIDE, Math.max(all - SIDE, w.before))
  return { ...w, before }
}
/** Where a tap puts one: the board with the fewest on it. It says nothing of where it fits (EW-02). */
export const tapTo = (w: Work): number =>
  w.on.reduce((best, b, i) => (b.length < (w.on[best]?.length ?? 0) ? i : best), 0)

/** The same on a stage with a break in its middle: at the end of the side with fewer, the first one before it (FV-19). */
export function putByTap(j: Job, w: Work, i: number, most = mostOf(j)): Work | null {
  const b = tapTo(w)
  if (j.pin?.at !== 'middle') return putOn(j, w, i, b, MOST, false, most)
  const left = w.before * 2 <= (w.on[b]?.length ?? 0)
  return putOn(j, w, i, b, left ? w.before : MOST, left, most)
}

/** What stands on a board, in order: tickets by their number, and what is pinned there as null. */
export function rowOf(j: Job, w: Work, b: number): readonly (number | null)[] {
  const row = w.on[b] ?? []
  return j.pin ? [...row.slice(0, w.before), null, ...row.slice(w.before)] : row
}
export const sizeOf = (j: Job, i: number | null): number =>
  (i === null ? j.pin?.n : j.tickets[i]?.n) ?? 0

/** What was kept, if it is something this round can have (SH-50). */
export function read(was: unknown, j: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { on, before } = was as Record<string, unknown>
  if (!Array.isArray(on) || on.length !== j.boards.length) return null
  const all = (on as unknown[]).flat()
  const whole = (v: unknown, most: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most
  if (!(on as unknown[]).every((b) => Array.isArray(b) && b.length <= mostOf(j))) return null
  if (!all.every((v) => whole(v, j.tickets.length - 1)) || new Set(all).size !== all.length)
    return null
  if (!whole(before, (on as number[][])[0]?.length ?? 0)) return null
  return held(j, { on: on as number[][], before })
}

// ── what comes of it ──
export type End = 'just' | 'gap' | 'over'
export interface Verdict {
  readonly right: boolean
  readonly sums: readonly number[]
  readonly ends: readonly End[]
  /** The first board that didn't come out, or 0. */
  readonly hero: number
  /** What runs over there: what stands last, or more than that. */
  readonly runs: 'act' | 'break' | 'show'
}
export function judge(j: Job, w: Work): Verdict {
  const sums = j.boards.map((_, b) => rowOf(j, w, b).reduce<number>((n, i) => n + sizeOf(j, i), 0))
  const ends = sums.map((n, b): End => {
    const cap = j.boards[b]?.cap ?? 0
    return n === cap ? 'just' : n < cap ? 'gap' : 'over'
  })
  const hero = ends.findIndex((e) => e !== 'just')
  const b = Math.max(0, hero)
  const last = rowOf(j, w, b).at(-1) ?? null
  const off = (sums[b] ?? 0) - (j.boards[b]?.cap ?? 0)
  const runs = off > sizeOf(j, last) ? 'show' : last === null ? 'break' : 'act'
  return { right: hero < 0, sums, ends, hero: b, runs }
}
/** Every way to fill the boards, order aside: for each board, which tickets. */
export function answers(j: Job): (readonly number[])[][] {
  const need = j.boards.map((b) => b.cap - (j.pin?.n ?? 0))
  const all: (readonly number[])[][] = []
  const go = (i: number, on: readonly (readonly number[])[], left: readonly number[]): void => {
    if (left.every((v) => v === 0)) all.push([...on])
    const next = j.tickets[i]
    if (!next) return
    for (let k = i; k < j.tickets.length; k++)
      left.forEach((v, b) => {
        const n = j.tickets[k]?.n ?? 0
        if (n <= v)
          go(
            k + 1,
            on.map((r, c) => (c === b ? [...r, k] : r)),
            left.map((u, c) => (c === b ? u - n : u)),
          )
      })
  }
  go(
    0,
    need.map(() => []),
    need,
  )
  return all
}
/** FV-15: the same with an hour of 100 minutes, or a kilogram of 100 grams. */
const mistaken = (unit: Unit, { n, way }: Amount): number => {
  const per = PER[unit]
  if (way === 'small' || unit === 'cent') return n
  return way === 'big' ? Math.floor(n / per) * 100 + (n % per) : (n / per) * 100
}
/** FV-15: a choice that is right only by such a mistake, or nearly right, so that a guess won't do. */
export function tempts(j: Job): boolean {
  const pin = j.pin?.n ?? 0
  const count = 2 ** j.tickets.length
  return j.boards.some(({ cap }) => {
    const wrong = mistaken(j.unit, { n: cap, way: 'big' })
    for (let s = 1; s < count; s++) {
      const some = j.tickets.filter((_, i) => s & (1 << i))
      const n = pin + some.reduce((sum, t) => sum + t.n, 0)
      if (n === cap) continue
      if (Math.abs(n - cap) <= cap / 10) return true
      if (
        j.unit !== 'cent' &&
        pin + some.reduce((sum, t) => sum + mistaken(j.unit, t), 0) === wrong
      )
        return true
    }
    return false
  })
}
