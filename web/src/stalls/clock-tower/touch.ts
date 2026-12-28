// Which minute a finger is at (specs/stalls/w04-clock-tower.md CL-02): the marks are too close together to be touched one by one,
// so it goes by the way from the middle of the face.
import type { Point } from '../../town-games/stage.ts'
import type { Clock } from './plan.ts'
import { FACE, onFace } from './rounds.ts'

/** How far from the middle a touch still means the rim: when it comes down, and once it is being dragged. */
export const FACE_SPOT = { tap: [0.3, 1.16], drag: [0.2, 1.5] } as const

/** The mark that way, wherever the finger is. */
export const angle = (c: Clock, a: Point): number =>
  onFace(Math.round((Math.atan2(a.x - c.x, c.y - a.y) / (Math.PI * 2)) * FACE))
export function markAt(
  c: Clock,
  a: Point,
  [lo, hi]: readonly [number, number] = FACE_SPOT.tap,
): number | null {
  const far = Math.hypot(a.x - c.x, a.y - c.y) / c.r
  return far < lo || far > hi ? null : angle(c, a)
}
