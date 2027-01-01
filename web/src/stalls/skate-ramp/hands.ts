// Where each wedge of Skate Ramp is or is going, and which one a finger is on (specs/stalls/w04-skate-ramp.md SK-04, SK-08, FR-04).
import type { Point, View } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { clamp, tagOut, type Plan, type Ramp } from './plan.ts'
import { rampOf, wedge, type Job, type Work } from './rounds.ts'
import type { Show } from './show.ts'
import { out, type Pose } from './wedge.ts'

/** FR-04: so near is on it, and so near a ramp a wedge goes there, in dp. */
const NEAR = 16
const SNAP = 40
/** A wedge and its tag, as they are at this moment. */
export interface Seen extends Pose {
  readonly tx: number
  readonly ty: number
}
/** The round as it is now: all that there is to draw. */
export interface Scene {
  readonly plan: Plan
  readonly job: Job
  readonly work: Work
  readonly seen: readonly Seen[]
  /** The wedge that a finger holds, and where the finger is. */
  readonly held: { readonly i: number; readonly p: Point } | null
  /** SK-24: the wedge that the next tap puts on a ramp. */
  readonly picked: number | null
  /** SK-05: one that went past straight up, before it slides off. */
  readonly over: { readonly i: number; readonly ramp: number } | null
  readonly ended: boolean
  readonly show: Show
}
/** How far a point is from a box. */
const from = (r: Rect, p: Point): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
export const boxOf = ({ x, y, R, way }: Ramp): Rect => ({
  x: way > 0 ? x : x - R,
  y: y - R,
  w: R,
  h: R,
})
export const tagSize = ({ u, small }: Plan, onRamp: boolean): number =>
  onRamp ? clamp(19 * u, small ? 14 : 15, 26) : clamp(18 * u, small ? 14 : 15, 25)
/** What is under a wedge that lies on a ramp, or would. */
export function under(job: Job, w: Work, i: number, ramp: number): number {
  const pile = w.piles[ramp] ?? []
  const k = pile.indexOf(i)
  return job.rock + pile.slice(0, k < 0 ? pile.length : k).reduce((a, q) => a + wedge(job, q), 0)
}
function onRamp({ plan, job, work }: Scene, i: number, ramp: number): Seen {
  const q = plan.ramps[ramp] ?? plan.ramps[0]
  if (!q) throw new Error('no ramp')
  const a = under(job, work, i, ramp)
  const pose: Pose = { x: q.x, y: q.y, r: q.R, from: a, way: q.way }
  const [tx, ty] = out(pose, q.R + tagOut(plan.u), a + wedge(job, i) / 2)
  return { ...pose, tx, ty }
}
/** SK-08: over the finger, and all of it in the window. In the rack it is as long as there, and over it as long as on the ramp. */
function inHand({ plan: q, job }: Scene, i: number, p: Point, v: View): Seen {
  const w = wedge(job, i)
  const [a, b] = q.ramps
  const off = clamp((q.rack.y + 12 - p.y) / (44 * Math.max(1, q.u)), 0, 1)
  const r = q.r + ((a?.R ?? q.r) - q.r) * off
  // Between two ramps it turns the way of the nearer one.
  const way = a && b && p.x > (a.x + b.x) / 2 ? -1 : 1
  const reach = tagOut(q.u) + tagSize(q, true)
  const [lo, hi] = way > 0 ? [0, r + reach] : [r + reach, 0]
  const x = clamp(p.x - way * r * 0.36, v.left + 4 + lo, v.right - 4 - hi)
  const y = p.y - 14 + (r * Math.sin((w * Math.PI) / 180)) / 3
  const pose: Pose = { x, y, r, from: 0, way }
  const [tx, ty] = out(pose, r + tagOut(q.u), w / 2)
  return { ...pose, tx, ty }
}
/** Where a wedge belongs now: it goes there from wherever it is. */
export function goalOf(s: Scene, i: number, v: View): Seen {
  const { plan, work, held, over, picked } = s
  if (over?.i === i) return onRamp(s, i, over.ramp)
  if (held?.i === i) return inHand(s, i, held.p, v)
  const ramp = rampOf(work, i)
  if (ramp !== null) return onRamp(s, i, ramp)
  const slot = plan.slots[i]
  if (!slot) throw new Error('no slot')
  return {
    ...{ x: slot.x, y: slot.y - (picked === i ? 7 : 0), r: plan.r, from: 0, way: 1 },
    ...{ tx: slot.x + plan.r / 2, ty: slot.tag },
  }
}

/** The wedge at a point, in the rack or on a ramp. */
export function wedgeAt({ plan: q, job, work, seen }: Scene, a: Point): number | null {
  // On a ramp: by the angle it is at, or by its tag.
  for (const [k, ramp] of q.ramps.entries()) {
    const pile = work.piles[k] ?? []
    const byTag = pile
      .map((i) => ({ i, d: Math.hypot((seen[i]?.tx ?? 0) - a.x, (seen[i]?.ty ?? 0) - a.y) }))
      .sort((x, y) => x.d - y.d)[0]
    if (byTag && byTag.d < 20 * q.u) return byTag.i
    const [dx, dy] = [(a.x - ramp.x) * ramp.way, ramp.y - a.y]
    const d = Math.hypot(dx, dy)
    if (d > ramp.R + NEAR || dy < -NEAR || dx < -NEAR) continue
    const angle = (Math.atan2(Math.max(0, dy), Math.max(0, dx)) * 180) / Math.PI
    let low = job.rock
    for (const i of pile) {
      const up = low + wedge(job, i)
      // A little over the top of the last one is still on it.
      const slack = i === pile.at(-1) ? (NEAR / Math.max(30, d)) * 57 : 0
      if (angle >= low && angle <= up + slack) return i
      low = up
    }
  }
  const near1 = q.slots.map((s, i) => ({ i, d: from(s.cell, a) })).sort((x, y) => x.d - y.d)[0]
  return near1 && near1.d < NEAR ? near1.i : null
}
/** FR-04: the ramp that a wedge dropped here goes to. */
export function dropAt({ ramps }: Plan, a: Point): number | null {
  const all = ramps.map((r, k) => ({ k, d: from(boxOf(r), a) }))
  const best = all.sort((x, y) => x.d - y.d)[0]
  return best && best.d < SNAP ? best.k : null
}
