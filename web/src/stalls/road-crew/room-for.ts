// Finds room on the field of Road Crew for a sign or a word (specs/stalls/w04-road-crew.md RC-11, RC-27), off the houses and everything else that
// is looked at.
import type { Rect } from '../shop/kind.ts'
import { unit } from './land.ts'
import { apart, type Spot } from './pen.ts'
import { clamp, rect } from './plan.ts'

/** How far a spot is from a box. */
export const beside = (b: Rect, a: Spot): number =>
  Math.hypot(Math.max(b.x - a.x, 0, a.x - b.x - b.w), Math.max(b.y - a.y, 0, a.y - b.y - b.h))
export const centered = (c: Spot, w: number, h: number): Rect =>
  rect(c.x - w / 2, c.y - h / 2, w, h)
export const overlap = (a: Rect, b: Rect, by: number): boolean =>
  a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by
/** How far a spot is from a stretch of road. */
export function offLine([a, b]: readonly [Spot, Spot], c: Spot): number {
  const u = unit(a, b)
  const t = clamp((c.x - a.x) * u.x + (c.y - a.y) * u.y, 0, apart(a, b))
  return apart({ x: a.x + u.x * t, y: a.y + u.y * t }, c)
}
export interface Things {
  readonly field: Rect
  /** Never under it: each with how far round it is. */
  readonly round: readonly (Spot & { readonly r: number })[]
  readonly boxes: readonly Rect[]
  /** Rather not over it. */
  readonly lines: readonly { readonly ends: readonly [Spot, Spot]; readonly wide: number }[]
}
/** How much a box there would hide of what it mustn't: 0 where it hides nothing, and less the more that is. */
const hides = ({ field: f, round, boxes }: Things, b: Rect): number =>
  Math.min(0, b.x - f.x - 6, f.x + f.w - b.x - b.w - 6) +
  Math.min(0, b.y - f.y - 6, f.y + f.h - b.y - b.h - 6) +
  round.reduce((sum, o) => sum + Math.min(0, beside(b, o) - o.r), 0) +
  boxes.reduce((sum, o) => sum - (overlap(b, o, 5) ? 30 : 0), 0)
/** The best of some spots for the middle of a box so wide and so high. The first ones are liked best. */
export function roomFor(
  things: Things,
  w: number,
  h: number,
  spots: readonly Spot[],
  rather = 1,
): Spot | null {
  let best: { at: Spot; score: number } | null = null
  spots.forEach((c, i) => {
    const b = centered(c, w, h)
    const hard = hides(things, b)
    const soft = things.lines.reduce((sum, { ends, wide }) => {
      // Along its middle a word is as wide as it is long.
      const near = Math.min(
        ...[-0.4, -0.2, 0, 0.2, 0.4].map((k) => offLine(ends, { x: c.x + w * k, y: c.y })),
      )
      return sum + Math.max(0, h * 0.5 + wide - near)
    }, 0)
    const score = hard * 100 - soft * 2 - i * 0.12 * rather
    if (!best || score > best.score) best = { at: c, score }
  })
  return (best as { at: Spot } | null)?.at ?? null
}
/** The same for a word that belongs to a thing: in the first of some lists that has a spot where it hides nothing, or else in the last. */
export function wordAt(
  things: Things,
  lists: readonly {
    readonly w: number
    readonly h: number
    readonly spots: readonly Spot[]
    /** How much of something it may hide there. */
    readonly give?: number
    /** Only for these places: what it keeps off as well. */
    readonly off?: Things['round']
  }[],
  rather = 1,
): { readonly at: Spot; readonly list: number } | null {
  for (const [list, { w, h, spots, give = 0.5, off = [] }] of lists.entries()) {
    const on = off.length ? { ...things, round: [...things.round, ...off] } : things
    const free =
      list < lists.length - 1 ? spots.filter((c) => hides(on, centered(c, w, h)) > -give) : spots
    const at = roomFor(on, w, h, free, rather)
    if (at) return { at, list }
  }
  return null
}
/** Spots round a place, the nearest first. */
export const around = (c: Spot, from: number, to: number, flat = 1): Spot[] => {
  const out: Spot[] = []
  for (let r = from; r <= to; r += 9)
    for (const d of r
      ? [90, 270, 0, 180, 45, 135, 225, 315, 65, 115, 245, 295, 20, 160, 200, 340]
      : [0]) {
      const a = (d * Math.PI) / 180
      out.push({ x: c.x + Math.cos(a) * r * flat, y: c.y + Math.sin(a) * r })
    }
  return out
}
