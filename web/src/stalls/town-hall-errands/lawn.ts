// The lawn (specs/stalls/w04-town-hall-errands.md §3): what was bought and who was invited, all as big as they go together.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { loadArt, pieR, wareArt } from './art.ts'
import { pack, type Put } from './pack.ts'
import type { Festival, Plan } from './rounds.ts'

/** One thing on the lawn: something from the market, or a load of guests. */
export interface Thing {
  readonly ware?: number
  readonly load?: number
  /** Whether the player put it there, so that it can go back. */
  readonly own: boolean
}
export interface Placed extends Thing, Put {
  readonly w: number
  readonly h: number
  /** What it holds is on a tag over it. */
  readonly tag: boolean
}
/** Everything there, what holds the same side by side, and what was there already first. */
export function thingsOf(f: Festival, p: Plan, loads = true): Thing[] {
  const some = (n: number, t: Thing): Thing[] => Array.from({ length: n }, () => t)
  return [
    ...f.wares.flatMap((_, ware) => [
      ...some(f.have[ware] ?? 0, { ware, own: false }),
      ...some(p.buy[ware] ?? 0, { ware, own: true }),
    ]),
    ...(loads ? f.loads.flatMap((_, load) => some(p.ask[load] ?? 0, { load, own: true })) : []),
  ]
}
/** A table is as high as somebody who sits at it. */
const SEATED = 92
export const TAG = 24
function sizeOf(f: Festival, t: Thing, tag: boolean): { w: number; h: number } {
  const load = f.loads[t.load ?? -1]
  if (load) return loadArt(load)
  const ware = f.wares[t.ware ?? -1]
  if (!ware) return { w: 1, h: 1 }
  // Two tags side by side don't touch.
  const w = Math.max(wareArt(ware).w, tag ? 120 : 0)
  return ware.need === 'pie'
    ? { w, h: pieR(ware.size) * 2 + 18 + (tag ? TAG : 0) }
    : { w, h: tag ? 66 + TAG : SEATED }
}
/** `foot`: so much of it is taken, along its foot. `tags`: what was there already says so. */
export function place(
  f: Festival,
  things: readonly Thing[],
  { x, y, w, h }: Rect,
  foot = 0,
  tags = true,
): Placed[] {
  const all = things.map((t) => {
    const tag = tags && !t.own
    return { ...t, tag, ...sizeOf(f, t, tag) }
  })
  const where = pack(all, {
    x: x + 14,
    y: y + 10,
    w: w - 28,
    h: h - 20 - foot,
    gap: 12,
    most: 1.02,
  })
  return all.map((t, i) => ({ ...t, ...(where[i] ?? { x: x + w / 2, y: y + h, k: 0.02 }) }))
}
export const boxOf = (q: Placed): Rect => ({
  x: q.x - (q.w * q.k) / 2,
  y: q.y - q.h * q.k,
  w: q.w * q.k,
  h: q.h * q.k,
})
/** The nearest of them to a finger, where one is near enough. */
export function nearest(all: readonly Placed[], a: Point, by: number): Placed | null {
  let best: Placed | null = null
  let least = by
  for (const q of all) {
    const r = boxOf(q)
    const d = Math.hypot(
      Math.max(r.x - a.x, 0, a.x - r.x - r.w),
      Math.max(r.y - a.y, 0, a.y - r.y - r.h),
    )
    if (d < least || (d === 0 && least === 0)) [best, least] = [q, d]
  }
  return best
}
