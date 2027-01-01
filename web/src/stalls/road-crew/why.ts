// RC-11: what shows, in the end, that each rule is kept, with its proper word beside it (specs/stalls/w04-road-crew.md).
import { path } from '../../town-games/draw.ts'
import { cornerNames, cornersOf, squares } from './corners.ts'
import { HOUSE, houseAt } from './grips.ts'
import { course, roadWide, unit } from './land.ts'
import { point } from './icons.ts'
import { apart, at, mix, n, name, nameWide, TERM, type Spot } from './pen.ts'
import { clamp } from './plan.ts'
import { around, beside, centered, offLine, wordAt, type Things } from './room-for.ts'
import type { Scene } from './scene.ts'
import { atOne, TAG } from './words.ts'

/** A white arrow with two heads, as long as two roads are apart. */
const gap = (a: Spot, b: Spot, s: number): string => {
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const long = apart(a, b)
  const d = `M0 0H${n(long)}M${n(6 * s)} ${n(-5 * s)}L0 0L${n(6 * s)} ${n(5 * s)}M${n(long - 6 * s)} ${n(-5 * s)}L${n(long)} 0L${n(long - 6 * s)} ${n(5 * s)}`
  return at(a.x, a.y, path(d, { w: 7.6 * s }) + path(d, { ink: '#fffdf4', w: 3.6 * s }), 1, deg)
}

type Spots = (w: number, h: number) => readonly Spot[]
/** Places for a word with its edge right at a stretch of something, at either side of it, the ones at its middle first. */
const along =
  (a: Spot, b: Spot, by: number): Spots =>
  (w, h) => {
    const u = unit(a, b)
    const out = (Math.abs(u.y) * w + Math.abs(u.x) * h) / 2 + by
    return [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9].flatMap((t) =>
      [1, -1].map((k) => {
        const c = mix(a, b, t)
        return { x: c.x - u.y * k * out, y: c.y + u.x * k * out }
      }),
    )
  }
/** The same round one spot. */
const about =
  (c: Spot, by: readonly number[]): Spots =>
  (w, h) =>
    by.flatMap((gap) =>
      Array.from({ length: 24 }, (_, i) => {
        const [x, y] = [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]
        // So far out that the word's edge is so far from it.
        const out = Math.min(
          (w / 2 + gap) / Math.max(Math.abs(x), 0.01),
          (h / 2 + gap) / Math.max(Math.abs(y), 0.01),
        )
        return { x: c.x + x * out, y: c.y + y * out }
      }),
    )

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
    boxes: scene.signs.filter((q) => q.what === 'river').map((q) => q.box),
    lines,
  }
  const size = clamp(15 * s, 12, 21)
  let marks = ''
  /** All along every arrow. */
  const pulls: Spot[] = []
  let points = ''
  let tags = ''
  /** Right beside what it is about if it can be, in smaller letters if need be. */
  const tag = (text: string, c: Spot, from: number, first: Spots): void => {
    const less = Math.max(12, size * 0.84)
    const sizes = [size, less, size, less, less, size]
    const lists = sizes.map((of, i) => {
      const [w, h] = [nameWide(text, of), of * 1.4]
      const near = first(w, h)
      const spots = i < 5 ? near : [...near, ...around(c, from, from + 130 * s, 1.5)]
      // At first not so near to an arrow that it could be that one's word.
      const off = i < 2 && text !== TAG.beside ? pulls.map((q) => ({ ...q, r: 26 * s })) : []
      // Then rather over the edge of something than far away.
      return { w, h, spots, off, give: i === 4 ? 8 * s : 0.5 }
    })
    const found = wordAt(things, lists, 2.5)
    if (!found) return
    const { at: spot, list } = found
    const of = sizes[list] ?? size
    things.boxes = [...things.boxes, centered(spot, nameWide(text, of), of * 1.4)]
    tags += name(spot.x, spot.y, of, text, { ink: TERM, edge: TERM, fill: '#fffef8' })
  }
  const within = (c: Spot, by: number): boolean =>
    c.x > f.x + by && c.x < f.x + f.w - by && c.y > f.y + by && c.y < f.y + f.h - by

  // The corners at the pond and the bridge have their names first, in them and right at it, and the rest makes way.
  for (const { svg, box } of cornerNames(scene, things, size)) {
    tags += svg
    things.boxes = [...things.boxes, box]
  }
  for (const l of lines.filter((_, i) => roads[i]?.sort === 'bridge')) {
    // Its two points stay.
    l.ends.forEach((e, i) => {
      points += point(e.x, e.y, 'AB'[i] ?? '', 13 * s)
      round.push({ ...e, r: 15 * s })
    })
    tag(TAG.segment, mix(...l.ends, 0.5), 24 * s, along(...l.ends, 12 * s))
    // No other word comes so near that it could be the bridge's.
    for (let t = 0.1; t < 0.95; t += 0.1) round.push({ ...mix(...l.ends, t), r: 26 * s })
  }

  const angles = cornersOf(scene, false)
  const corners = angles.values()
  /** A square corner has the fewest places for its word, so that one is first. */
  const first: (() => void)[] = []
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
          // And not by a square corner, whose word needs its room.
          ...angles.map((q) => offLine([a, b], q.at) - 40 * s),
          ...things.boxes.flatMap((q) =>
            [0, 0.2, 0.4, 0.6, 0.8, 1].map((e) => beside(q, mix(a, b, e)) - 20 * s),
          ),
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
      const arrows: (readonly [Spot, Spot])[] = []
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
        for (let e = 0; e <= 1.01; e += 0.1) {
          pulls.push(mix(x, y, e))
          round.push({ ...mix(x, y, e), r: 11 * s })
        }
        arrows.push([x, y])
      }
      const [arrow] = arrows
      if (arrow)
        later.push(() => {
          // Right beside one of them.
          tag(TAG.beside, mix(...arrow, 0.5), 0, (w, h) =>
            arrows.flatMap((q) => along(...q, 12 * s)(w, h)),
          )
        })
    } else if (rule.is === 'square' && !atOne(r, t)) {
      const c = corners.next().value?.at
      if (c)
        first.push(() => {
          tag(TAG.square, c, 30 * s, about(c, [13 * s, 18 * s, 24 * s, 31 * s]))
        })
    }
    if (r.sort === 'ray' && t.sort !== 'ray') {
      later.push(() => {
        tag(TAG.ray, mix(...l.ends, 0.4), 20 * s, along(...l.ends, 13 * s))
      })
    }
  }
  for (const put of [...first, ...later]) put()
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
