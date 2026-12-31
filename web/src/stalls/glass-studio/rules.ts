// The rules of the Glass Studio (specs/stalls/w09-glass-studio.md §2, §3): what a round is, what a player may do to a plan, and what
// a plan does to the glass. Nothing here draws or says anything.
import type { Level } from '../shop/climb.ts'

export type Piece = 'cup' | 'vase' | 'bowl' | 'bottle' | 'pitcher' | 'paperweight' | 'plate'
/** From `over` up to `under` degrees, each piece in the kiln may lose at most its own part of `each` in an hour. */
export interface Band {
  readonly over: number
  readonly under: number
  /** One for each piece, in the order of the round's pieces. */
  readonly each: readonly number[]
  /** The lowest of them. */
  readonly most: number
}
/** GL-22: what a piece does once the gas is off. */
export interface Gas {
  /** What is left after each hour of its heat over 100°, as a fraction. */
  readonly keeps: readonly [over: number, under: number]
  /** The hottest it can be left alone at. */
  readonly safe: number
  /** GL-23: the curve isn't drawn before the run, and its rule is written out in its place. */
  readonly ruled: boolean
  /** Where the gas goes off in the plan that the round opens with. */
  readonly opens: Spot
}
export interface Round {
  readonly id: string
  readonly level: Level
  /** What is in the kiln: one piece, or two. */
  readonly pieces: readonly Piece[]
  /** From the hottest down. In every round the lowest limit up high is below the one under it, and no piece has the same one twice. */
  readonly bands: readonly Band[]
  readonly bends: 0 | 1 | 2
  /** When the shop opens, or the gas runs out. At level 5 neither does: there the gas is to go off as early as it can. */
  readonly by: number | null
  /** The fewest hours that any plan can do it in: until it can be held, or the gas goes off. */
  readonly least: number
  /** The last hour on the graph. */
  readonly end: number
  readonly gas: Gas | null
}

export const HOT = 900
export const COOL = 100
/** GL-03: a dot goes by half hours, and by fifties. */
export const STEP = 0.5
export const NOTCH = 50

// ── the plan ──
/** So many hours in, so many degrees. */
export interface Spot {
  readonly h: number
  readonly t: number
}
/** The bends and the end, which is on the 100° line, or where the gas goes off. The start isn't in it. */
export type Plan = readonly Spot[]
export const START: Spot = { h: 0, t: HOT }
export const spotsOf = (plan: Plan): readonly Spot[] => [START, ...plan]
export const lastOf = (plan: Plan): Spot => plan.at(-1) ?? START
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const snap = (v: number, by: number): number => Math.round(v / by) * by

/** The latest that the last dot can be: at level 5 two hours of the curve are always on the graph. */
export const latest = (r: Round): number => (r.gas ? (r.by ?? r.end - 2) : r.end)
/** GL-05: what a round opens with: a straight way down, which looks sensible, and isn't right. */
export function openingOf(r: Round): Plan {
  const by = r.by ?? r.end
  if (r.bends === 0) return [{ h: Math.floor(by / 2), t: COOL }]
  const last: Spot = r.gas?.opens ?? { h: by, t: COOL }
  const n = r.bends + 1
  const bends = Array.from({ length: r.bends }, (_, i): Spot => {
    const k = (i + 1) / n
    return { h: snap(last.h * k, STEP), t: snap(HOT + (last.t - HOT) * k, NOTCH) }
  })
  const plan = [...bends, last]
  // Where straight down happens to be slow enough, the first stretch falls a bit further.
  return judge(r, plan).kind === 'whole'
    ? plan.map((s, i) => (i === 0 ? { h: s.h, t: s.t - 2 * NOTCH } : s))
    : plan
}
/** The plan with one dot where the player took it, or as near to that as it can go (GL-03). */
export function moved(r: Round, plan: Plan, i: number, to: Spot): Plan {
  const was = plan[i]
  if (!was) return plan
  const before = plan[i - 1] ?? START
  const after = plan[i + 1]
  const h = clamp(snap(to.h, STEP), before.h + STEP, after ? after.h - STEP : latest(r))
  const t = !after && !r.gas ? COOL : clamp(snap(to.t, NOTCH), after?.t ?? COOL, before.t)
  return was.h === h && was.t === t ? plan : plan.map((s, j) => (j === i ? { h, t } : s))
}

// ── the glass ──
/** The band that glass this hot is in on its way down. */
export function bandAt(r: Round, t: number): Band {
  const it = r.bands.find((b) => t > b.over) ?? r.bands.at(-1)
  if (!it) throw new Error('a round without bands')
  return it
}
/** How hot it is so many hours after it was left alone. */
export const alone = ({ keeps: [over, under] }: Gas, from: number, hours: number): number =>
  COOL + (from - COOL) * (over / under) ** hours

export interface Stretch {
  readonly from: Spot
  readonly to: Spot
  readonly drop: number
  readonly hours: number
}
export const stretchesOf = (plan: Plan): readonly Stretch[] =>
  plan.map((to, i) => {
    const from = plan[i - 1] ?? START
    return { from, to, drop: from.t - to.t, hours: to.h - from.h }
  })
export interface Broke {
  readonly who: number
  readonly most: number
  readonly where: 'up' | 'between' | 'down' | 'anywhere'
}
export type Verdict =
  | {
      readonly kind: 'cracked'
      /** Which stretch. */
      readonly at: number
      /** Which pieces, the first to crack first: the least it could take of the bands it had come to, and where that is. */
      readonly broke: readonly Broke[]
    }
  | {
      readonly kind: 'alone'
      readonly hour: number
      readonly from: number
      readonly to: number
      readonly most: number
    }
  | { readonly kind: 'late'; readonly ready: number }
  | {
      readonly kind: 'whole'
      readonly ready: number
      readonly fastest: boolean
      readonly most: number
    }

/** GL-10: how far into a stretch that was too steep the run stops: on a tick of the plan. */
export const stopIn = (s: Stretch): number => Math.min(s.hours, s.hours < 2 ? STEP : 1)
/**
 * GL-11: what has cracked in a stretch by where the run stops. The lowest limit of all only grows on the way down, so if anything
 * cracks in a stretch, something does so at its start; the other piece may crack at once too, or in the next band.
 */
function brokeIn(r: Round, s: Stretch): readonly Broke[] {
  const last = r.bands.length - 1
  const out: Broke[] = []
  const until = s.from.t - (s.drop * stopIn(s)) / s.hours
  for (const [n, band] of r.bands.entries()) {
    if (s.from.t <= band.over || until >= band.under) continue
    const where = last === 0 ? 'anywhere' : n === 0 ? 'up' : n === last ? 'down' : 'between'
    band.each.forEach((most, who) => {
      if (s.drop > most * s.hours && !out.some((b) => b.who === who)) out.push({ who, most, where })
    })
  }
  return out
}
/** GL-10 to GL-14. */
export function judge(r: Round, plan: Plan): Verdict {
  for (const [at, s] of stretchesOf(plan).entries()) {
    const broke = brokeIn(r, s)
    if (broke.length) return { kind: 'cracked', at, broke }
  }
  const off = lastOf(plan)
  const { gas } = r
  if (gas) {
    // As it is written on the graph: whole degrees.
    const heat = (k: number): number => Math.round(alone(gas, off.t, k))
    for (let hour = 0; hour < 40; hour++) {
      const [from, to] = [heat(hour), heat(hour + 1)]
      const { most } = bandAt(r, alone(gas, off.t, hour))
      if (from - to > most) return { kind: 'alone', hour, from, to, most }
    }
    // With no hour that it is due, any later than it has to be is late.
    return off.h > (r.by ?? r.least)
      ? { kind: 'late', ready: off.h }
      : { kind: 'whole', ready: off.h, fastest: r.by === null, most: heat(0) - heat(1) }
  }
  // It is ready the first time it is at 100°.
  const ready = plan.find((s) => s.t <= COOL)?.h ?? off.h
  return ready > (r.by ?? r.least)
    ? { kind: 'late', ready }
    : { kind: 'whole', ready, fastest: ready <= r.least, most: 0 }
}
export const isRight = (r: Round, plan: Plan): boolean => judge(r, plan).kind === 'whole'
/** How hot it is at an hour of the plan, and with no gas after it. */
export function heatAt(r: Round, plan: Plan, h: number): number {
  for (const s of stretchesOf(plan))
    if (h <= s.to.h) return s.from.t - (s.drop * Math.max(0, h - s.from.h)) / s.hours
  const off = lastOf(plan)
  return r.gas ? alone(r.gas, off.t, h - off.h) : COOL
}
