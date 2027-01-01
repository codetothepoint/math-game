// Where the dog goes and where a find lands when the holes are dug (specs/stalls/w04-surveyors-tent.md §3, SV-11): in the field, and never on
// the compass that says why. `k` is how big they are drawn.
import { beside } from './field.ts'
import { along, apart, OUT, type Spot } from './lay.ts'
import type { Plan } from './plan.ts'

/** How big what jumps out is, at size 1. */
export const FIND = { w: 48, h: 49 } as const
/**
 * Where what jumps out of a chest lands, from the chest: beside it, or on its lid where there is no room. `named`: the landmark that the
 * compass comes to lie round after a miss. Where it would land on that, it goes on the lid or before the chest.
 */
export function lands(p: Plan, s: Spot, way: 1 | -1, k: number, named: Spot | null): Spot {
  const { field: q } = p
  const room = way > 0 ? q.x + q.w - s.x : s.x - q.x
  const lid = { x: 0, y: -40 * k }
  const first = room > 72 * k ? { x: way * Math.min(50 * k, room - 28 * k), y: 6 } : lid
  if (!named) return first
  /** How far it is over the compass, a landmark or the field's edge, as less than 0. */
  const over = ({ x, y }: Spot): number => {
    const [w, h] = [FIND.w * k, FIND.h * k]
    const box = { x: s.x + x - w / 2, y: s.y + y - h + 2, w, h }
    return Math.min(
      0,
      box.x - q.x,
      box.y - q.y,
      q.x + q.w - box.x - w,
      q.y + q.h - box.y - h,
      ...p.marks.map((m) => beside(box, m) - (m === named ? p.r + OUT + 2 : p.mark)),
    )
  }
  const low = 58 * k
  const tries = [first, lid, { x: way * 34 * k, y: low }, { x: -way * 34 * k, y: low }]
  return tries.reduce((a, b) => (over(b) > over(a) + 0.5 ? b : a))
}

/** As near to a landmark's string as there is room for the dog, and never on the compass. */
export function astray(p: Plan, mark: number, deg: number, k: number): Spot {
  const from = p.marks[mark] ?? { x: 0, y: 0 }
  const { field: q } = p
  const far = p.r + OUT + 44 * k
  const fits = (s: Spot): boolean =>
    s.x > q.x + 40 * k &&
    s.x < q.x + q.w - 40 * k &&
    s.y > q.y + 62 * k &&
    s.y < q.y + q.h - 8 &&
    p.marks.every((m) => apart(m, { x: s.x, y: s.y - 24 * k }) > p.mark + 34 * k)
  for (let off = 0; off <= 180; off += 8)
    for (const way of [-1, 1]) {
      const s = along(from, deg + way * off, far)
      const feet = { x: s.x, y: s.y + 24 * k }
      if (fits(feet)) return feet
    }
  return { x: q.x + q.w / 2, y: q.y + q.h / 2 }
}
