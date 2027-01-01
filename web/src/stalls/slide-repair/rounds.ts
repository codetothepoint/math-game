// specs/stalls/w04-slide-repair.md §3 and §4: where each slide is broken, which pieces there are, and what comes of what a player
// does. Every direction and every corner is a whole number of degrees, counted the way a protractor does: 0 to the right, 90 up.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** SR-15: where the slide runs out, where the deck goes over into it, and where it turns back under itself. */
export type Spot = 'foot' | 'top' | 'hairpin'
/** `a`: the side START goes on; `deg` on from there, as the numbers run, is the other side. */
export interface Corner {
  readonly spot: Spot
  readonly a: number
  readonly deg: number
  /** The side the rider comes from. The other one is where they go on. */
  readonly from: number
  readonly to: number
}
export type Job = 'fit' | 'two' | 'build' | 'bend'
export interface Slide {
  readonly id: string
  readonly level: Level
  readonly job: Job
  readonly corners: readonly Corner[]
  /** The pieces on the cart, by their degrees. At level 5 they are for corner 1. */
  readonly rack: readonly number[]
  /** Level 3: how steep the plan is, how steep the slide is at first, and what is pulled. */
  readonly plan: number
  readonly start: number
  readonly pull: 'foot' | 'top'
  /** It goes down to the left. */
  readonly left: boolean
}
export const norm = (d: number): number => ((d % 360) + 360) % 360
/** How far one direction is from another, either way: 0 to 180. */
export const apart = (a: number, b: number): number => {
  const d = norm(a - b)
  return Math.min(d, 360 - d)
}
/** The corner between two sides, with START where the numbers reach the other one. */
export function corner(spot: Spot, from: number, to: number): Corner {
  const [f, t] = [norm(from), norm(to)]
  const on = norm(t - f)
  return on < 180
    ? { spot, a: f, deg: on, from: f, to: t }
    : { spot, a: t, deg: 360 - on, from: f, to: t }
}
/** The same slide seen from behind. */
const mirror = (c: Corner): Corner => corner(c.spot, 180 - c.from, 180 - c.to)
/** A slide that is `s` steep and runs out `e` up, a deck that goes over into one, and one that turns back `k` under it. */
export const foot = (s: number, e: number): Corner => corner('foot', 180 - s, e)
export const top = (s: number): Corner => corner('top', 180, -s)
const hairpin = (s: number, k: number): Corner => corner('hairpin', 180 - s, 180 + k)
/** One that comes down from the right, and runs out to the right (SR-16). */
const turn = (s: number, e: number): Corner => corner('hairpin', s, e)

// ── what a player has made ──
/** Where the protractor is: on a corner, or somewhere in the scene, as parts of its width and height. */
export interface Tool {
  readonly on: number | null
  readonly x: number
  readonly y: number
  readonly turn: number
}
export interface Work {
  /** For each corner that takes one, which piece on the cart. */
  readonly picks: readonly (number | null)[]
  readonly tool: Tool | null
  /** Level 3: how steep the slide is. */
  readonly steep: number
  /** Level 5: what the pipe is bent to, and whether the bench is open. */
  readonly bend: number
  readonly bench: boolean
  /** SR-12: given back after a miss. */
  readonly fell?: Fell
}
/** The corner where it didn't fit, and how many degrees what was there had. */
export interface Fell {
  readonly at: number
  readonly was: number
}
/** SR-20: a pipe that nobody has bent. */
export const STRAIGHT = 180
/** As far as a pipe goes. */
export const TIGHTEST = 20
/** How many corners take a piece from the cart. */
export const takes = (s: Slide): number => (s.job === 'build' ? 0 : s.job === 'two' ? 2 : 1)
export const fresh = (s: Slide): Work =>
  Object.freeze({
    picks: Object.freeze(Array.from({ length: takes(s) }, () => null)),
    tool: null,
    steep: s.start,
    bend: STRAIGHT,
    bench: false,
  })
/** SR-18: as flat and as steep as the slide goes. */
export const tilts = (s: Slide): readonly [least: number, most: number] => [
  Math.min(s.plan, s.start) - 5,
  Math.max(s.plan, s.start) + 5,
]
/** SR-06: a piece goes to one corner. Given to the one it has already, it goes back to the cart. */
export function give(w: Work, piece: number, to: number): Work {
  const same = w.picks[to] === piece
  return {
    ...w,
    picks: w.picks.map((p, i) => (i === to ? (same ? null : piece) : p === piece ? null : p)),
  }
}
export const takeBack = (w: Work, piece: number): Work => ({
  ...w,
  picks: w.picks.map((p) => (p === piece ? null : p)),
})
export const complete = (s: Slide, w: Work): boolean =>
  s.job === 'build'
    ? w.steep !== s.start
    : w.picks.every((p) => p !== null) && (s.job !== 'bend' || w.bend !== STRAIGHT)

/** What was kept of a round, or null where it isn't this round's. */
export function read(s: Slide, x: unknown): Work | null {
  if (typeof x !== 'object' || x === null) return null
  const o = x as Record<string, unknown>
  const whole = (v: unknown, a: number, b: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= a && v <= b
  const { picks, steep, bend, bench } = o
  if (!Array.isArray(picks) || picks.length !== takes(s)) return null
  if (!picks.every((p) => p === null || whole(p, 0, s.rack.length - 1))) return null
  const given = picks.filter((p) => p !== null)
  if (new Set(given).size !== given.length) return null
  const [least, most] = tilts(s)
  if (s.job === 'build' ? !whole(steep, least, most) || steep % 5 !== 0 : steep !== s.start)
    return null
  if (!whole(bend, TIGHTEST, STRAIGHT) || typeof bench !== 'boolean') return null
  if (s.job !== 'bend' && (bench || bend !== STRAIGHT)) return null
  return Object.freeze({
    picks: Object.freeze([...(picks as (number | null)[])]),
    tool: readTool(s, o['tool']),
    steep: steep as number,
    bend,
    bench,
    ...readFell(s, o['fell']),
  })
}
function readFell(s: Slide, x: unknown): Pick<Work, 'fell'> {
  if (typeof x !== 'object' || x === null) return {}
  const { at, was } = x as Record<string, unknown>
  if (typeof at !== 'number' || !s.corners[at] || typeof was !== 'number') return {}
  return { fell: Object.freeze({ at, was }) }
}
function readTool(s: Slide, x: unknown): Tool | null {
  if (typeof x !== 'object' || x === null) return null
  const { on, x: px, y, turn: t } = x as Record<string, unknown>
  const part = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1
  if (on !== null && !(typeof on === 'number' && s.corners[on])) return null
  if (!part(px) || !part(y) || typeof t !== 'number' || !Number.isInteger(t)) return null
  return Object.freeze({ on: on as number | null, x: px, y, turn: norm(t) })
}

// ── how the protractor lies ──
/** SR-05. `sides`: from START on, where the numbers reach the other side. */
export type Lies = 'off' | 'free' | 'away' | 'over' | 'good'
export function lies(c: Corner | undefined, t: Pick<Tool, 'on' | 'turn'>): Lies {
  if (t.on === null || !c) return 'off'
  const turned = norm(t.turn)
  if (turned === norm(c.a)) return 'good'
  if (turned === norm(c.a + c.deg)) return 'over'
  if (turned === norm(c.a + 180) || turned === norm(c.a + c.deg + 180)) return 'away'
  return 'free'
}
/** SR-04: within so many degrees of a side START goes onto it. */
export const SNAP = 7
/** Where START goes for a knob that is pulled to `to`. */
export function turned(c: Corner | undefined, to: number, step: number): number {
  const plain = norm(Math.round(to / step) * step)
  if (!c) return plain
  const sides = [c.a, c.a + c.deg, c.a + 180, c.a + c.deg + 180]
  const near = sides.toSorted((a, b) => apart(to, a) - apart(to, b))[0] ?? plain
  return apart(to, near) < SNAP ? norm(near) : plain
}
/** The side START goes to next, for a tap on the knob. */
export const nextSide = (c: Corner, t: number): number => {
  const other = norm(c.a + c.deg)
  return norm(t) === norm(c.a) ? other : norm(c.a)
}

// ── the judge ──
export type How = 'right' | 'sharp' | 'flat' | 'back'
/** SR-10: a piece in a corner. */
export function fitOf(c: Corner, piece: number): How {
  if (piece === c.deg) return 'right'
  if (piece === 180 - c.deg && Math.abs(piece - c.deg) >= 40) return 'back'
  return piece < c.deg ? 'sharp' : 'flat'
}
export interface End {
  readonly right: boolean
  readonly how: How | 'steep' | 'low'
  /** The first corner where it doesn't fit, or -1. */
  readonly at: number
}
/** What goes into a corner: its piece from the cart, or what the player bent for it. */
export const pieceAt = (s: Slide, w: Work, i: number): number =>
  s.job === 'bend' && i === 1 ? w.bend : (s.rack[w.picks[i] ?? -1] ?? 0)
const inIt = (s: Slide, w: Work, i: number): number =>
  s.job === 'build' ? w.steep : pieceAt(s, w, i)
/** SR-12: what is given back once it didn't fit in a corner. */
export const fallen = (s: Slide, w: Work, at: number): Work => ({
  ...w,
  fell: { at, was: inIt(s, w, at) },
})
/** SR-05: the corner that still has the very thing that didn't fit there, or -1. */
export const fellAt = (s: Slide, w: Work): number =>
  w.fell && inIt(s, w, w.fell.at) === w.fell.was ? w.fell.at : -1
/** The corner at the foot of the slide that is pulled (level 3), `steep` steep. */
export const footOfPulled = (steep: number): Corner => corner('foot', steep, 0)
export function judge(s: Slide, w: Work): End {
  if (s.job === 'build') {
    const how = w.steep === s.plan ? 'right' : w.steep < s.plan ? 'low' : 'steep'
    return { right: how === 'right', how, at: how === 'right' ? -1 : 0 }
  }
  const all = s.corners.map((c, i) => fitOf(c, pieceAt(s, w, i)))
  const at = all.findIndex((h) => h !== 'right')
  return { right: at < 0, how: all[at] ?? 'right', at }
}

// ── the rounds ──
const NONE = { rack: [], plan: 0, start: 0, pull: 'foot', left: false } as const
/** SR-26: what the lessons use. */
export const LESSON = [10, 20, 24, 90, 170] as const
const ours = (d: number): boolean =>
  d >= 30 && d <= 160 && !(LESSON as readonly number[]).includes(d)
/** The same few in another order, by their place in the list, so that a round is always the same. */
function mixed(list: readonly number[], by: number): number[] {
  const left = [...list]
  const out: number[] = []
  let k = by * 7 + 3
  while (left.length) {
    k = (k * 31 + 11) % 1009
    out.push(...left.splice(k % left.length, 1))
  }
  return out
}
const say = (s: Omit<Slide, 'id' | 'level'>): string =>
  [
    s.corners.map((c) => `${c.spot} ${String(c.from)}>${String(c.to)}`).join(', '),
    s.rack.join(' '),
  ].join(': ')
const make = (level: Level, job: Job, more: Partial<Slide> & Pick<Slide, 'corners'>): Slide => {
  const s = { ...NONE, job, ...more }
  return Object.freeze({
    ...s,
    level,
    id:
      job === 'build'
        ? `${s.pull} ${String(s.plan)} from ${String(s.start)}`
        : say(s) + (s.left ? ' left' : ''),
  })
}

const first1 = make(1, 'fit', { corners: [foot(40, 0)], rack: [120, 40, 140, 160] })
/** SR-16. */
function level1(): Slide[] {
  const corners = [
    ...[foot(20, 0), foot(30, -10), foot(40, 0), foot(50, -10), foot(30, 10), foot(60, 0)],
    ...[foot(50, 10), foot(40, 20), foot(60, 20)],
    ...[turn(40, 0), turn(30, -10), turn(50, 10), turn(60, 0), turn(50, -10), turn(60, -20)],
  ]
  const even = [40, 60, 80, 100, 120, 140, 160]
  return corners.flatMap((c, i) =>
    [0, 1].map((turnOf) => {
      const other = 180 - c.deg
      const rest = mixed(
        even.filter((d) => d !== c.deg && d !== other),
        i * 2 + turnOf,
      ).slice(0, other < 40 ? 3 : 2)
      const rack = [c.deg, ...(other < 40 ? [] : [other]), ...rest]
      return make(1, 'fit', { corners: [c], rack: mixed(rack, i * 5 + turnOf * 3 + 1) })
    }),
  )
}
const first2 = make(2, 'two', {
  corners: [top(50), foot(50, -10)],
  rack: [150, 130, 50, 140, 120, 40],
})
/** SR-17. */
function level2(): Slide[] {
  const all: Slide[] = []
  for (const s of [30, 40, 50, 60])
    for (const second of [
      ...[-20, -10, 10, 20].map((e) => foot(s, e)),
      ...[10, 20].map((k) => hairpin(s, k)),
    ]) {
      const one = top(s)
      const must = [one.deg, second.deg, 180 - one.deg, 180 - second.deg]
      // Nearly flat, or too near square to be told from what is read from the other end.
      if (!must.every(ours) || new Set(must).size < 4) continue
      const near = [second.deg + 10, second.deg - 10, one.deg + 10, one.deg - 10]
      const more = [...new Set(near)].filter((d) => ours(d) && !must.includes(d))
      const rack = [...must, ...mixed(more, all.length).slice(0, 2)]
      if (rack.length < 6) continue
      all.push(make(2, 'two', { corners: [one, second], rack: mixed(rack, all.length * 3 + 2) }))
    }
  return all
}
const built = (pull: 'foot' | 'top', plan: number, start: number): Slide =>
  make(3, 'build', { corners: [footOfPulled(plan)], plan, start, pull })
const first3 = built('foot', 40, 65)
/** SR-18. */
function level3(): Slide[] {
  const all: Slide[] = []
  for (const plan of [30, 40, 50, 60, 70])
    for (const start of [plan - 20, plan - 15, plan + 15, plan + 25])
      if (start >= 30 && start <= 75) all.push(built('foot', plan, start))
  for (const plan of [30, 40, 50])
    for (const start of [plan - 15, plan - 10, plan + 10, plan + 15])
      if (start >= 25 && start <= 60) all.push(built('top', plan, start))
  return all
}
const first4 = make(4, 'fit', {
  corners: [foot(35, 0)],
  rack: [140, 155, 130, 145, 135, 150],
})
/** SR-19. */
function level4(): Slide[] {
  const corners = [
    ...[25, 35, 45, 55].flatMap((s) => [foot(s, 0), top(s)]),
    ...[foot(30, 5), foot(40, -15), foot(50, -5), foot(45, 10), foot(40, 15)],
    ...[turn(35, 0), turn(45, 0), turn(55, 0), turn(50, 15), turn(60, -5), turn(65, 0)],
  ].filter((c) => c.deg % 10 !== 0)
  return corners.map((c, i) => {
    // The right one is the smallest, the biggest or any between, by turns.
    let low = c.deg - 5 * ((i * 5 + 2) % 6)
    while (low + 25 > 160) low -= 5
    while (low < 30) low += 5
    // None is square, or as steep as a lesson's.
    let rack = [0, 1, 2, 3, 4, 5].map((k) => low + k * 5)
    if (rack.includes(90)) rack = rack.map((d) => (d <= 90 ? d - 5 : d))
    const left = i % 2 === 1
    return make(4, 'fit', {
      corners: [left ? mirror(c) : c],
      rack: mixed(rack, i * 3 + 1),
      left,
    })
  })
}
/** SR-20: one that is 2 away, one that is 10 away, and one counted the wrong way from the nearest ten. */
function degrees(d: number, by: number): number[] {
  const back = 2 * Math.round(d / 10) * 10 - d
  const two = by % 2 ? d + 2 : d - 2
  return [d, two === back ? (by % 2 ? d - 2 : d + 2) : two, by % 4 < 2 ? d + 10 : d - 10, back]
}
const first5 = make(5, 'bend', {
  corners: [top(43), foot(43, -9)],
  rack: [143, 137, 147, 135],
})
function level5(): Slide[] {
  const all: Slide[] = []
  for (const s of [31, 33, 34, 36, 37, 38, 42, 44, 46, 47, 48, 52, 53, 54, 56, 57])
    for (const [k, second] of [
      foot(s, (s % 4) * 3 + 2),
      foot(s, -7 - (s % 5)),
      hairpin(s, 8 + (s % 7)),
    ].entries()) {
      const one = top(s)
      if (!ours(second.deg) || second.deg % 5 === 0 || second.deg === one.deg) continue
      if (k === all.length % 3) continue
      const rack = degrees(one.deg, all.length)
      if (new Set(rack).size < 4 || !rack.every(ours)) continue
      const left = all.length % 2 === 1
      const pair = [one, second]
      all.push(
        make(5, 'bend', {
          corners: left ? pair.map(mirror) : pair,
          rack: mixed(rack, all.length * 2 + 1),
          left,
        }),
      )
    }
  return all
}

const FIRSTS: Readonly<Record<Level, Slide>> = {
  1: first1,
  2: first2,
  3: first3,
  4: first4,
  5: first5,
}
const MORE: Readonly<Record<Level, () => Slide[]>> = {
  1: level1,
  2: level2,
  3: level3,
  4: level4,
  5: level5,
}
const pools = new Map<Level, readonly Slide[]>()
export const ROUNDS: Rounds<Slide> = {
  fixed: {
    1: first1.id,
    2: first2.id,
    3: first3.id,
    4: first4.id,
    5: first5.id,
  },
  pool(level) {
    const kept = pools.get(level)
    if (kept) return kept
    const all = new Map<string, Slide>()
    for (const s of [FIRSTS[level], ...MORE[level]()]) if (!all.has(s.id)) all.set(s.id, s)
    const list = Object.freeze([...all.values()])
    pools.set(level, list)
    return list
  },
}
/** The first round of all. */
export const FIRST = first1
