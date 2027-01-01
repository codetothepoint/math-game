// Where each wedge of Skate Ramp is or is going, and which one a finger is on (specs/stalls/w04-skate-ramp.md SK-04, SK-08, FR-04).
import type { Point, View } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { clamp, type Plan, type Ramp } from './plan.ts'
import { rampOf, wedge, type Job, type Work } from './rounds.ts'
import type { Show } from './show.ts'
import { spread, tagHigh, tagOut, tagSize, tagWide } from './tags.ts'
import { out, type Pose } from './wedge.ts'

/** FR-04: so near is on it, in dp. */
const NEAR = 16
/** A wedge is drawn so far over the finger that one on the ground is held from here. */
const LOW = 12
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
  /** SK-05: one that leaned back too far, before it slides off. */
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
  const pile = work.piles[ramp] ?? []
  const all = pile.includes(i) ? pile : [...pile, i]
  const size = tagSize(plan, true)
  // Past the wedges, the rock's own tag is under theirs.
  const low = plan.rock && plan.tags > q.R ? plan.rock.y + plan.rock.h / 2 + 2 : 0
  const at = spread(
    all.map((k) => under(job, work, k, ramp) + wedge(job, k) / 2),
    plan.tags,
    [tagWide('45°', size), tagHigh(size)],
    low,
  )
  const [tx, ty] = out(pose, plan.tags, at[all.indexOf(i)] ?? 0)
  return { ...pose, tx, ty }
}
/** SK-08: over the finger, and all of it in the window. In the rack it is as long as there, and over it as long as on the ramp. */
function inHand({ plan: q, job }: Scene, i: number, p: Point, v: View): Seen {
  const w = wedge(job, i)
  const [a, b] = q.ramps
  const off = clamp((q.rack.y + LOW - p.y) / (44 * Math.max(1, q.u)), 0, 1)
  const r = q.r + ((a?.R ?? q.r) - q.r) * off
  // Between two ramps it turns the way of the nearer one.
  const way = a && b && p.x > (a.x + b.x) / 2 ? -1 : 1
  // Its tag comes onto it as it grows.
  const far = tagOut(q.u) + (q.tags - (a?.R ?? 0) - tagOut(q.u)) * off
  const reach = Math.max(4, far + tagSize(q, true))
  const [lo, hi] = way > 0 ? [0, r + reach] : [r + reach, 0]
  const x = clamp(p.x - way * r * 0.36, v.left + 4 + lo, v.right - 4 - hi)
  const y = p.y - 14 + (r * Math.sin((w * Math.PI) / 180)) / 3
  const pose: Pose = { x, y, r, from: 0, way }
  const [tx, ty] = out(pose, r + far, w / 2)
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
    if (d > ramp.R + NEAR || dy < -NEAR) continue
    const angle = (Math.atan2(Math.max(0, dy), dx) * 180) / Math.PI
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
/** SK-04: the ramp that a wedge dropped here goes to, the nearer one of two: none in the rack, or on the ground before it. */
export function dropAt({ ramps, rack }: Plan, a: Point): number | null {
  const [one, two] = ramps
  if (!one || a.y > rack.y + LOW) return null
  return two && a.x > (one.x + two.x) / 2 ? 1 : 0
}
/** SK-24: the ramp that a finger is on, whatever lies there. */
export function rampAt({ ramps, rack }: Plan, a: Point): number | null {
  const k = a.y > rack.y ? -1 : ramps.findIndex((r) => from(boxOf(r), a) < NEAR)
  return k < 0 ? null : k
}
