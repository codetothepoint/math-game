// RC-11: what shows, in the end, that each rule is kept, with its proper word beside it (specs/stalls/w04-road-crew.md).
import { path } from '../../town-games/draw.ts'
import { cornersOf, squares } from './corners.ts'
import { HOUSE, houseAt } from './grips.ts'
import { course, crossing, roadWide, unit } from './land.ts'
import { point } from './icons.ts'
import { apart, at, mix, n, name, nameWide, TERM, type Spot } from './pen.ts'
import { clamp } from './plan.ts'
import { around, centered, offLine, roomFor, type Things } from './room-for.ts'
import type { Scene } from './scene.ts'
import { atOne, TAG } from './words.ts'

/** A white arrow with two heads, as long as two roads are apart. */
const gap = (a: Spot, b: Spot, s: number): string => {
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const long = apart(a, b)
  const d = `M0 0H${n(long)}M${n(6 * s)} ${n(-5 * s)}L0 0L${n(6 * s)} ${n(5 * s)}M${n(long - 6 * s)} ${n(-5 * s)}L${n(long)} 0L${n(long - 6 * s)} ${n(5 * s)}`
  return at(a.x, a.y, path(d, { w: 7.6 * s }) + path(d, { ink: '#fffdf4', w: 3.6 * s }), 1, deg)
}

export interface Why {
  readonly svg: string
  /** Where the snail has its place, and which way it goes. */
  readonly snail: (Spot & { readonly left: boolean; readonly from: Spot }) | null
}
export function why(scene: Scene): Why {
  const { job, plan: p, roads, seen } = scene
  const { s, field: f } = p
  const wide = roadWide(s)
  const lines = roads.map((r, i) => {
    const [a, b] = seen[i] ?? [p.at(r.a), p.at(r.b)]
    return { ends: course(r, a, b, f), wide: wide * 0.5 + 4 * s }
  })
  const round: (Spot & { r: number })[] = [
    ...job.homes.map((h) => ({ ...houseAt(p, h), r: (HOUSE + 2) * s })),
    ...(job.pond ? [{ ...p.at(job.pond), r: 24 * s }] : []),
    // A square corner is there to be seen.
    ...cornersOf(scene, false).map((q) => ({ ...q.at, r: 12 * s })),
    // Nothing goes through the river's name.
    ...scene.signs
      .filter((q) => q.what === 'river')
      .flatMap(({ box: b }) =>
        [0.2, 0.5, 0.8].map((k) => ({ x: b.x + b.w * k, y: b.y + b.h / 2, r: b.h * 0.6 })),
      ),
  ]
  const things: { -readonly [K in keyof Things]: Things[K] } = {
    field: f,
    round,
    boxes: scene.signs.filter((q) => q.what === 'river' || q.text === 'Pond').map((q) => q.box),
    lines,
  }
  const size = clamp(15 * s, 12, 21)
  let marks = ''
  let points = ''
  let tags = ''
  const tag = (text: string, c: Spot, from = 0, first: readonly Spot[] = []): void => {
    const [w, h] = [nameWide(text, size), size * 1.4]
    const spot = roomFor(things, w, h, [...first, ...around(c, from, from + 130 * s, 1.5)], 2.5)
    if (!spot) return
    things.boxes = [...things.boxes, centered(spot, w, h)]
    tags += name(spot.x, spot.y, size, text, { ink: TERM, edge: TERM, fill: '#fffef8' })
  }
  const within = (c: Spot, by: number): boolean =>
    c.x > f.x + by && c.x < f.x + f.w - by && c.y > f.y + by && c.y < f.y + f.h - by

  const later: (() => void)[] = []
  for (const rule of job.rules) {
    const [r, t] = [roads[rule.who], roads[rule.to]]
    const [l, m] = [lines[rule.who], lines[rule.to]]
    if (!r || !t || !l || !m) continue
    if (rule.is === 'beside') {
      // Two places where both are in sight, far from each other and clear of the rest.
      const u = unit(l.ends[0], l.ends[1])
      const o = m.ends[0]
      const k = (l.ends[0].x - o.x) * -u.y + (l.ends[0].y - o.y) * u.x
      const over = { x: u.y * Math.sign(k), y: -u.x * Math.sign(k) }
      const far = Math.abs(k)
      const free: { t: number; room: number }[] = []
      for (let d = 0; d < apart(...l.ends); d += 7) {
        const a = { x: l.ends[0].x + u.x * d, y: l.ends[0].y + u.y * d }
        const b = { x: a.x + over.x * far, y: a.y + over.y * far }
        if (!within(a, 22 * s) || !within(b, 22 * s) || offLine(m.ends, b) > 1) continue
        const room = Math.min(
          40 * s,
          ...round.map((q) => offLine([a, b], q) - q.r),
          ...lines.flatMap((q) =>
            q === l || q === m
              ? []
              : [0.2, 0.5, 0.8].map((e) => offLine(q.ends, mix(a, b, e)) - wide),
          ),
        )
        free.push({ t: d, room })
      }
      free.sort((a, b) => b.room - a.room)
      const [one] = free
      const two = one && free.find((q) => Math.abs(q.t - one.t) > 84 * s)
      const mids: Spot[] = []
      for (const q of [one, two]) {
        // A second one only where nothing is in its way.
        if (!q || (q === two && q.room < 0)) continue
        const a = { x: l.ends[0].x + u.x * q.t, y: l.ends[0].y + u.y * q.t }
        const edge = wide / 2 + 4.4 * s
        const [x, y] = [
          { x: a.x + over.x * edge, y: a.y + over.y * edge },
          { x: a.x + over.x * (far - edge), y: a.y + over.y * (far - edge) },
        ]
        marks += gap(x, y, s)
        for (let e = 0; e <= 1; e += 0.1) round.push({ ...mix(x, y, e), r: 11 * s })
        mids.push(mix(x, y, 0.5))
      }
      const [mid] = mids
      if (mid)
        later.push(() => {
          // Right beside one of them.
          const by = nameWide(TAG.beside, size) / 2 + 16 * s
          const next = mids.flatMap((c) => [by, -by].map((dx) => ({ x: c.x + dx, y: c.y })))
          tag(TAG.beside, mid, 0, next)
        })
    } else if (rule.is === 'square' && !atOne(r, t)) {
      const c = crossing(r, t, p)
      if (c)
        later.push(() => {
          tag(TAG.square, c, 30 * s)
        })
    } else if (rule.is === 'joins') {
      const c = mix(...l.ends, 0.5)
      // Its two points stay.
      l.ends.forEach((e, i) => {
        points += point(e.x, e.y, 'AB'[i] ?? '', 13 * s)
        round.push({ ...e, r: 15 * s })
      })
      later.push(() => {
        tag(TAG.segment, c, 24 * s)
      })
    } else {
      const [a, b] = [unit(...l.ends), unit(...m.ends)]
      const o = l.ends[0]
      const mid = unit({ x: 0, y: 0 }, { x: a.x + b.x, y: a.y + b.y })
      // Between the two roads, if need be further out.
      const out = Array.from({ length: 16 }, (_, i) => {
        const d = (76 + i * 8) * s
        return { x: o.x + mid.x * d, y: o.y + mid.y * d }
      })
      later.push(() => {
        const text = rule.is === 'narrow' ? TAG.narrow : rule.is === 'wide' ? TAG.wide : TAG.right
        tag(text, out[0] ?? o, 0, out)
      })
    }
    if (r.sort === 'ray' && t.sort !== 'ray') {
      const c = mix(l.ends[0], l.ends[1], 0.4)
      later.push(() => {
        tag(TAG.ray, c, 20 * s)
      })
    }
  }
  for (const put of later) put()
  return {
    svg: squares(scene, false) + marks + points + tags,
    snail: place(scene, lines, { ...things, round }),
  }
}

/** A stretch of a new road with nothing on it, as near to where the road comes in as there is one. */
function place({ job, roads, plan: p }: Scene, lines: Things['lines'], on: Things): Why['snail'] {
  const { s, field: f } = p
  const pond = job.pond && p.at(job.pond)
  const mine = roads
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r.sort !== 'bridge')
    .sort(
      (a, b) =>
        Number(a.r.built) - Number(b.r.built) ||
        Number(a.r.sort === 'ray') - Number(b.r.sort === 'ray'),
    )
  for (const { i, r } of mine) {
    const l = lines[i]
    if (!l) continue
    let [a, b] = l.ends
    // It goes to the right where it can.
    if (r.sort !== 'ray' && a.x > b.x) [a, b] = [b, a]
    const u = unit(a, b)
    for (let d = 46 * s; d < apart(a, b); d += 6) {
      const c = { x: a.x + u.x * d, y: a.y + u.y * d }
      const box = centered({ x: c.x, y: c.y - 8 * s }, 46 * s, 38 * s)
      if (
        c.x < f.x + 34 * s ||
        c.x > f.x + f.w - 34 * s ||
        c.y < f.y + 40 * s ||
        c.y > f.y + f.h - 16 * s
      )
        continue
      if (pond && apart(pond, c) < 104 * s) continue
      if (on.round.some((q) => apart(q, { x: c.x, y: c.y - 6 * s }) < q.r + 22 * s)) continue
      if (
        on.boxes.some(
          (q) =>
            q.x < box.x + box.w && box.x < q.x + q.w && q.y < box.y + box.h && box.y < q.y + q.h,
        )
      )
        continue
      if (lines.some((q) => q !== l && offLine(q.ends, c) < 26 * s)) continue
      return {
        ...c,
        left: u.x < -0.02,
        from: r.sort === 'ray' ? a : { x: c.x - u.x * 90 * s, y: c.y - u.y * 90 * s },
      }
    }
  }
  return null
}
