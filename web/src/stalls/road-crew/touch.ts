// RC-03, FR-04: what a finger takes hold of where it comes down (specs/stalls/w04-road-crew.md).
import type { Road } from './geo.ts'
import { gripOf, type Two } from './grips.ts'
import { course, roadWide, unit } from './land.ts'
import { apart, type Spot } from './pen.ts'
import type { Plan } from './plan.ts'

/** How far beside a grip, or a road, a finger may come down. */
const BY_GRIP = 16
const BY_ROAD = 10

/** The nearest grip there. `seen`: where each road's two are. */
export function gripUnder(
  roads: readonly Road[],
  seen: readonly Two[],
  p: Plan,
  a: Spot,
): { readonly road: number; readonly end: 0 | 1 } | null {
  const g = gripOf(p.s)
  let best: { road: number; end: 0 | 1; d: number } | null = null
  for (const [road, r] of roads.entries()) {
    const two = seen[road]
    if (r.built || !two) continue
    for (const end of [0, 1] as const) {
      if (r.sort === 'ray' && end === 0) continue
      const d = apart(two[end], a) - g
      if (d < BY_GRIP && (!best || d < best.d)) best = { road, end, d }
    }
  }
  return best
}

/** The nearest road there, of those that are built or of those that aren't. */
export function roadUnder(
  roads: readonly Road[],
  seen: readonly Two[],
  { s, field }: Plan,
  a: Spot,
  built: boolean,
): number | null {
  let best: { road: number; d: number } | null = null
  for (const [road, r] of roads.entries()) {
    const two = seen[road]
    if (r.built !== built || !two) continue
    const [from, to] = course(r, two[0], two[1], field)
    const u = unit(from, to)
    const t = Math.max(0, Math.min(apart(from, to), (a.x - from.x) * u.x + (a.y - from.y) * u.y))
    const d = apart(a, { x: from.x + u.x * t, y: from.y + u.y * t }) - roadWide(s) / 2
    if (d < BY_ROAD && (!best || d < best.d)) best = { road, d }
  }
  return best?.road ?? null
}
