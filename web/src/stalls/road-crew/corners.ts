// The corners of Road Crew on the field while the player works (specs/stalls/w04-road-crew.md RC-06, RC-20): a white square where two roads cross
// squarely, and a slice of its own, in its road's color, for each corner at the pond that a rule is about.
import { path } from '../../town-games/draw.ts'
import type { Rule } from './geo.ts'
import { gripOf, HOUSE, houseAt } from './grips.ts'
import { course, inside, square, unit } from './land.ts'
import { COLOR, DARK, n, name, nameWide, TERM, type Spot } from './pen.ts'
import { clamp } from './plan.ts'
import { around, centered, roomFor } from './room-for.ts'
import type { Scene } from './scene.ts'
import { atOne, TAG } from './words.ts'

interface Slice {
  readonly rule: Rule
  readonly kept: boolean
  readonly o: Spot
  /** Along the road that it is about, and along the one that it is held against. */
  readonly u: Spot
  readonly v: Spot
  /** How wide it is, and how far out it goes. */
  readonly wide: number
  readonly r: number
}
/** The slices that a round has now, the one that goes out furthest first. */
function slicesOf({ job, plan: p, seen, now, roads }: Scene): readonly Slice[] {
  const all = job.rules.flatMap((rule, i): Slice[] => {
    const [r, t] = [roads[rule.who], roads[rule.to]]
    const [a, b] = [seen[rule.who], seen[rule.to]]
    if (!r || !t || !a || !b || !atOne(r, t)) return []
    const o = a[0]
    const [u, v] = [unit(o, a[1]), unit(o, b[1])]
    const wide = Math.acos(clamp(u.x * v.x + u.y * v.y, -1, 1))
    // A narrow one has to go further out to be seen between its roads.
    const r0 = clamp(40 / Math.max(wide, 0.01), 62, 128) * p.s
    return [{ rule, kept: now.rules[i] ?? false, o, u, v, wide, r: r0 }]
  })
  // No two end at the same place.
  const [x, y] = all.toSorted((a, b) => a.wide - b.wide)
  const two = x && y && Math.abs(x.r - y.r) < 24 * p.s ? [x, { ...y, r: x.r + 26 * p.s }] : all
  return two.toSorted((a, b) => b.r - a.r)
}
const even = ({ wide }: Slice): boolean => Math.abs(wide - Math.PI / 2) < 0.002
export function slices(scene: Scene): string {
  const { s } = scene.plan
  return inside(
    slicesOf(scene)
      .map((q) => {
        const { o, u, v, r } = q
        const hue = scene.roads[q.rule.who]?.hue ?? 'Red'
        const at = (w: Spot, by = r): string => `${n(o.x + w.x * by)} ${n(o.y + w.y * by)}`
        const side = r * 0.72
        const rim = even(q)
          ? `L${at({ x: u.x + v.x, y: u.y + v.y }, side)}L${at(v, side)}`
          : `A${n(r)} ${n(r)} 0 0 ${u.x * v.y - u.y * v.x > 0 ? '1' : '0'} ${at(v)}`
        const from = at(u, even(q) ? side : r)
        const whole = `M${n(o.x)} ${n(o.y)}L${from}${rim}Z`
        return (
          path(whole, { fill: '#fffdf4', w: 0, more: 'fill-opacity=".6"' }) +
          path(whole, {
            fill: COLOR[hue],
            w: 0,
            more: `fill-opacity="${q.kept ? '.55' : '.34'}"`,
          }) +
          path(`M${from}${rim}`, { ink: DARK[hue], w: 3.6 * s })
        )
      })
      .join(''),
  )
}
/** RC-20: what a corner is called, beside it, for as long as it is as the card has it. */
export function sliceNames(scene: Scene): string {
  const { job, plan: p, seen, roads, signs } = scene
  const { s, field } = p
  const size = clamp(14 * s, 12, 20)
  const g = gripOf(s)
  const boxes = signs.map((q) => q.box)
  return slicesOf(scene)
    .filter((q) => q.kept)
    .map((q) => {
      const text = q.rule.is === 'narrow' ? TAG.narrow : q.rule.is === 'wide' ? TAG.wide : TAG.right
      const hue = roads[q.rule.who]?.hue ?? 'Red'
      const [w, h] = [nameWide(text, size), size * 1.4]
      // Between its two roads, a little nearer the one or the other where something is in the way.
      const cross = q.u.x * q.v.y - q.u.y * q.v.x
      const lean = (by: number): Spot => {
        const a = by * q.wide * Math.sign(cross || 1)
        const [c, d] = [Math.cos(a), Math.sin(a)]
        return { x: q.u.x * c - q.u.y * d, y: q.u.x * d + q.u.y * c }
      }
      const spots = Array.from({ length: 12 }, (_, i) => q.r + (i * 9 - 6) * s).flatMap((d) =>
        [0.5, 0.35, 0.65].map((by) => {
          const m = lean(by)
          return { x: q.o.x + m.x * d, y: q.o.y + m.y * d }
        }),
      )
      const out = { x: q.o.x + lean(0.5).x * q.r, y: q.o.y + lean(0.5).y * q.r }
      const spot = roomFor(
        {
          field,
          round: [
            ...job.homes.map((o) => ({ ...houseAt(p, o), r: HOUSE * s + 2 })),
            ...roads.flatMap((r, i) => {
              const two = seen[i]
              return r.built || !two ? [] : [{ ...two[1], r: g + 3 }]
            }),
          ],
          boxes,
          lines: roads.flatMap((r, i) => {
            const two = seen[i]
            return two ? [{ ends: course(r, two[0], two[1], field), wide: 10 * s }] : []
          }),
        },
        w,
        h,
        // Or anywhere near it.
        [...spots, ...around(out, 18 * s, 90 * s, 1.4)],
      )
      if (!spot) return ''
      boxes.push(centered(spot, w, h))
      return name(spot.x, spot.y, size, text, { ink: TERM, edge: DARK[hue], fill: '#fffef8' })
    })
    .join('')
}
/** RC-06: the square corners that are so, and where each is. */
export const cornersOf = (
  { job, plan: p, roads, seen, now }: Scene,
  held = true,
): readonly { readonly svg: string; readonly at: Spot }[] => {
  const off = [
    ...job.homes.map((h) => houseAt(p, h)),
    ...(held ? roads.flatMap((r, i) => (r.built ? [] : (seen[i] ?? []))) : []),
  ]
  return job.rules.flatMap((rule, i) => {
    const [r, t] = [roads[rule.who], roads[rule.to]]
    if (rule.is !== 'square' || !now.rules[i] || !r || !t || atOne(r, t)) return []
    return square(r, t, p, off) ?? []
  })
}
export const squares = (s: Scene, held = true): string =>
  inside(
    cornersOf(s, held)
      .map((c) => c.svg)
      .join(''),
  )
