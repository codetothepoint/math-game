// RC-03 (specs/stalls/w04-road-crew.md): one end of a road in the hand: where it would stay, and where the road and its two grips are drawn.
import type { Peg, Road } from './geo.ts'
import type { Two as Spots } from './grips.ts'
import { pulled, type Two } from './hold.ts'
import { unit } from './land.ts'
import { apart, type Spot } from './pen.ts'
import { clamp, type Plan } from './plan.ts'
import type { Job } from './rounds.ts'

/** What a finger has hold of, as it was when it came down. */
export interface Grasp {
  readonly end: 0 | 1
  readonly start: Spot
  /** From the finger to the grip. */
  readonly grab: Spot
  /** How far each of the two rests from its own peg along the road, on past it where that is more than 0. */
  readonly past: readonly [number, number]
  /** It is a ray, taken somewhere else than by its grip. */
  readonly body: boolean
  readonly was: Two
}
export function drag(
  job: Job,
  r: Road,
  { end, start, grab, past, body, was }: Grasp,
  a: Spot,
  { at: spot, back, k, field: f }: Plan,
): { readonly two: Two; readonly seen: Spots } {
  const gone = apart(a, start)
  // A little over the finger, so that it isn't hidden by it.
  const lift = body ? 0 : Math.min(8, gone * 0.3)
  const to = { x: a.x + grab.x, y: a.y + grab.y - lift }
  const other = end === 0 ? 1 : 0
  const foot = spot(was[other])
  // It goes from its own peg, as far as the finger does, and a small touch leaves it there. Only then the grip comes off the place where it
  // rested, until it is right where the road's end is.
  const rest = past[end]
  const left = 1 - clamp(gone / k - 0.5, 0, 1)
  const u = unit(foot, spot(was[end]))
  const from = back({ x: to.x - u.x * rest * left, y: to.y - u.y * rest * left })
  const near = pulled(job, r, end, from, was)
  const stays = body && gone < k / 2
  const peg: Peg = stays ? was[end] : near.to
  const here = stays ? a : spot(near.shown)
  const v = unit(foot, here)
  const more = body ? 0 : rest * left
  // Neither goes past the other, or off the field.
  const clear = apart(foot, here) + more + past[other] > k * 0.6
  const on = (c: Spot, by: number): Spot => {
    const q = { x: c.x + v.x * by, y: c.y + v.y * by }
    const inside = q.x > f.x && q.x < f.x + f.w && q.y > f.y && q.y < f.y + f.h
    return clear && inside ? q : c
  }
  const [mine, its] = [on(here, more), on(foot, -past[other])]
  return end === 0
    ? { two: [peg, was[1]], seen: [mine, its] }
    : { two: [was[0], peg], seen: [its, mine] }
}
