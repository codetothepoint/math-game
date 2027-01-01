// Moving a road of Road Crew (specs/stalls/w04-road-crew.md RC-03, RC-19): which pegs a pull comes to, and how the road is drawn on the way there.
import { DEEP, far, inField, WIDE, way, wet, type Peg, type Road } from './geo.ts'
import { may, type Job } from './rounds.ts'

export type Two = readonly [Peg, Peg]
type Float = readonly [number, number]
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** Near a peg it is on the peg, and between two it follows the finger. */
const drawn = (t: number): number => {
  const whole = Math.round(t)
  const d = t - whole
  const a = Math.abs(d)
  return whole + (a < 0.22 ? 0 : (Math.sign(d) * (a - 0.22) * 0.5) / 0.28)
}
export interface Pull {
  /** The peg where it would stay. */
  readonly to: Peg
  /** Where it is drawn, in spaces. */
  readonly shown: Float
}
/** One end of a road, pulled to somewhere, while the other stays. */
export function pulled(job: Job, r: Road, end: 0 | 1, [x, y]: Float, was: Two): Pull {
  const u: Float = [clamp(x, 0, WIDE), clamp(y, 0, DEEP)]
  const can = (q: Peg): boolean => (end === 0 ? may(job, r, q, was[1]) : may(job, r, was[0], q))
  const near: Peg = [Math.round(u[0]), Math.round(u[1])]
  if (can(near)) return { to: near, shown: [drawn(u[0]), drawn(u[1])] }
  let best = was[end]
  let least = Infinity
  for (let i = 0; i <= WIDE; i++)
    for (let j = 0; j <= DEEP; j++) {
      const d = Math.hypot(i - u[0], j - u[1])
      if (d < least && can([i, j])) {
        best = [i, j]
        least = d
      }
    }
  return { to: best, shown: best }
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** The pegs of the field that a line runs over, in order. */
export function pegsOn(r: Pick<Road, 'a' | 'b'>): Peg[] {
  const [dx, dy] = way(r)
  const g = gcd(dx, dy) || 1
  const [ux, uy] = [dx / g, dy / g]
  const out: Peg[] = []
  for (let t = -40; t <= 40; t++) {
    const p: Peg = [r.a[0] + ux * t, r.a[1] + uy * t]
    if (inField(p)) out.push(p)
  }
  return out
}
/** The whole road, so many spaces over: its pegs there, or null where it can't be. A line may come to other pegs of its own. */
export function shifted(job: Job, r: Road, was: Two, [dx, dy]: Peg): Two | null {
  const to = (p: Peg): Peg => [p[0] + dx, p[1] + dy]
  const [a, b] = [to(was[0]), to(was[1])]
  if (may(job, r, a, b)) return [a, b]
  if (r.sort !== 'line') return null
  const all = pegsOn({ a, b })
  const nearest = (p: Peg, not: Peg | null): Peg | null =>
    all
      .filter((q) => !not || q[0] !== not[0] || q[1] !== not[1])
      .reduce<Peg | null>((m, q) => (!m || far(q, p) < far(m, p) ? q : m), null)
  const one = nearest(a, null)
  const two = one && nearest(b, one)
  if (!one || !two) return null
  // They keep the order that they had.
  const [u, v] = [way({ a, b }), way({ a: one, b: two })]
  return u[0] * v[0] + u[1] * v[1] > 0 ? [one, two] : [two, one]
}
export interface Slide {
  readonly to: Two
  /** How far over it is drawn, in spaces. */
  readonly shown: Float
  readonly by: Peg
}
export function slid(job: Job, r: Road, [x, y]: Float, was: Two, last: Peg): Slide {
  const by: Peg = [Math.round(x), Math.round(y)]
  const two = shifted(job, r, was, by)
  if (two) return { to: two, by, shown: [drawn(x), drawn(y)] }
  const stays = shifted(job, r, was, last)
  return stays ? { to: stays, by: last, shown: last } : { to: was, by: [0, 0], shown: [0, 0] }
}
/** By keys: the next peg that way where the end can be, or the next place for all of it. */
export function stepped(
  job: Job,
  r: Road,
  end: 0 | 1 | 'all',
  [dx, dy]: Peg,
  was: Two,
): Two | null {
  for (let k = 1; k <= WIDE; k++) {
    const by: Peg = [dx * k, dy * k]
    if (end === 'all') {
      const two = shifted(job, r, was, by)
      if (two) return two
      continue
    }
    const p = was[end]
    const q: Peg = [p[0] + by[0], p[1] + by[1]]
    const two: Two = end === 0 ? [q, was[1]] : [was[0], q]
    if (may(job, r, ...two)) return two
    if (!inField(q)) return null
    // It goes over the water, and over the road's other peg, but not past the bridge's reach.
    if (r.sort === 'bridge' && !wet(job.river, q) && far(...two) > job.most) return null
  }
  return null
}
