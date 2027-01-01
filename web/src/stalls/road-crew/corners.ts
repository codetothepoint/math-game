// The corners of Road Crew on the field while the player works (specs/stalls/w04-road-crew.md RC-06, RC-20): a white square where two roads cross
// squarely, and a slice of its own, in its road's color, for each corner at the pond that a rule is about.
import { path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import type { Rule } from './geo.ts'
import { gripOf, HOUSE, houseAt } from './grips.ts'
import { course, inside, square, unit } from './land.ts'
import { COLOR, DARK, n, name, nameWide, TERM, type Spot } from './pen.ts'
import { clamp } from './plan.ts'
import { around, centered, wordAt, type Things } from './room-for.ts'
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
/** RC-20: places for a slice's name, in it or over its arc, and not where the other slice lies in it. The middle first. */
function spotsIn(q: Slice, all: readonly Slice[], s: number): readonly Spot[] {
  const side = Math.sign(q.u.x * q.v.y - q.u.y * q.v.x) || 1
  const turn = (v: Spot): number =>
    Math.atan2(q.u.x * v.y - q.u.y * v.x, q.u.x * v.x + q.u.y * v.y) * side
  // From its own road as far as the next one that has a slice.
  const to = Math.min(
    q.wide,
    ...all.flatMap((o) => (o === q || turn(o.u) <= 0.01 ? [] : [turn(o.u)])),
  )
  const out: (Spot & { readonly off: number })[] = []
  const far = even(q) ? q.r * 0.8 : q.r
  for (let d = 24 * s; d <= far + 8 * s; d += 5 * s)
    for (let k = 0.1; k < 0.95; k += 0.1) {
      const a = k * to * side
      const [c, e] = [Math.cos(a), Math.sin(a)]
      out.push({
        x: q.o.x + (q.u.x * c - q.u.y * e) * d,
        y: q.o.y + (q.u.x * e + q.u.y * c) * d,
        off: Math.abs(d - far * 0.7) + Math.abs(k - 0.5) * to * d,
      })
    }
  return out.toSorted((x, y) => x.off - y.off)
}
/** What the corners at the pond are called, for as long as each is as the card has it, and where the names stand. */
export function cornerNames(
  scene: Scene,
  things: Things,
  size: number,
): readonly { readonly svg: string; readonly box: Rect }[] {
  const { s } = scene.plan
  const all = slicesOf(scene)
  const boxes = [...things.boxes]
  return all
    .filter((q) => q.kept)
    .flatMap((q) => {
      const text = q.rule.is === 'narrow' ? TAG.narrow : q.rule.is === 'wide' ? TAG.wide : TAG.right
      const hue = scene.roads[q.rule.who]?.hue ?? 'Red'
      const spots = spotsIn(q, all, s)
      const mid = spots[0] ?? q.o
      const less = Math.max(12, size * 0.84)
      const sizes = [size, less, less, less]
      const list = (of: number, spots: readonly Spot[], give = 0.5) => ({
        give,
        w: nameWide(text, of),
        h: of * 1.4,
        spots,
      })
      const lists = [
        list(size, spots),
        list(less, spots),
        // Rather over the edge of a house than outside its corner.
        list(less, spots, 9 * s),
        list(less, spots, 18 * s),
        list(size, [...spots, ...around(mid, 18 * s, 90 * s, 1.4)]),
      ]
      const found = wordAt({ ...things, boxes }, lists, 0.5)
      if (!found) return []
      const { at, list: i } = found
      const of = sizes[i] ?? size
      const box = centered(at, nameWide(text, of), of * 1.4)
      boxes.push(box)
      return [
        { svg: name(at.x, at.y, of, text, { ink: TERM, edge: DARK[hue], fill: '#fffef8' }), box },
      ]
    })
}
/** RC-20: the same while the player works, off the grips and the signs as well. */
export function sliceNames(scene: Scene): string {
  const { job, plan: p, seen, roads, signs } = scene
  const { s, field } = p
  const g = gripOf(s)
  const things: Things = {
    field,
    round: [
      ...job.homes.map((o) => ({ ...houseAt(p, o), r: HOUSE * s + 2 })),
      ...(job.pond ? [{ ...p.at(job.pond), r: 20 * s }] : []),
      ...roads.flatMap((r, i) => {
        const two = seen[i]
        return r.built || !two
          ? []
          : (r.sort === 'ray' ? [two[1]] : two).map((c) => ({ ...c, r: g + 3 }))
      }),
    ],
    boxes: signs.map((q) => q.box),
    lines: roads.flatMap((r, i) => {
      const two = seen[i]
      return two ? [{ ends: course(r, two[0], two[1], field), wide: 10 * s }] : []
    }),
  }
  return cornerNames(scene, things, clamp(14 * s, 12, 20))
    .map((q) => q.svg)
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
