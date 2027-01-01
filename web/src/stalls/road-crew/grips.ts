// Where the grips rest and the signs stand in Road Crew (specs/stalls/w04-road-crew.md RC-03, RC-27): a grip is on its road, at the peg where it
// was let go or at the nearest place along the road that hides no house, no sign and no other grip.
import type { Rect } from '../shop/kind.ts'
import type { Peg, Road } from './geo.ts'
import { course, POND, through, unit } from './land.ts'
import { apart, nameWide, type Spot } from './pen.ts'
import { clamp, type Plan } from './plan.ts'
import { around, beside, centered, roomFor } from './room-for.ts'
import type { Job } from './rounds.ts'
import { SIGN } from './words.ts'

/** Round a grip, and round a house, whose middle is a little over its peg. */
const GRIP = 15.5
export const HOUSE = 21
const LIFT = 6
export const gripOf = (s: number): number => Math.max(11, GRIP * s)
export type Two = readonly [Spot, Spot]

export const houseAt = (p: Plan, h: Peg): Spot => {
  const c = p.at(h)
  return { x: c.x, y: c.y - LIFT * p.s }
}
export function rests(
  job: Job,
  roads: readonly Road[],
  p: Plan,
  signs: readonly Rect[],
): readonly Two[] {
  const g = gripOf(p.s)
  const { field: f } = p
  const homes = job.homes.map((h) => houseAt(p, h))
  const taken: Spot[] = []
  const pond = job.pond && p.at(job.pond)
  const free = (a: Spot): number =>
    Math.min(
      a.x - f.x - g - 5,
      f.x + f.w - a.x - g - 5,
      a.y - f.y - g - 5,
      f.y + f.h - a.y - g - 5,
      ...homes.map((h) => apart(h, a) - HOUSE * p.s - g - 1),
      ...taken.map((t) => apart(t, a) - 2 * g - 5),
      ...signs.map((b) => beside(b, a) - g - 2),
      pond ? apart(pond, a) - (POND + 2) * p.s - g : 99,
    )
  const out: Two[] = roads.map((r) => [p.at(r.a), p.at(r.b)])
  // The ends of the bridge are where it ends, so the others make way for them.
  const order = roads
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => !r.built)
    .sort((a, b) => Number(b.r.sort === 'bridge') - Number(a.r.sort === 'bridge'))
  for (const { r, i } of order) {
    const [a, b] = [p.at(r.a), p.at(r.b)]
    if (r.sort === 'bridge') {
      taken.push(a, b)
      continue
    }
    const u = unit(a, b)
    const long = apart(a, b)
    const spot = (t: number): Spot => ({ x: a.x + u.x * t, y: a.y + u.y * t })
    const find = (from: number, ok: (t: number) => boolean): number => {
      let best = { t: from, room: -Infinity }
      for (let by = 0; by < 420 * p.s; by += 4)
        for (const t of by ? [from + by, from - by] : [from]) {
          if (!ok(t)) continue
          const room = Math.min(free(spot(t)), 0)
          if (room === 0) return t
          if (room > best.room + 0.5) best = { t, room }
        }
      return best.t
    }
    const between = 2 * g + 12 * p.s
    const tb = find(long, (t) => t > between)
    const ta = r.sort === 'ray' ? 0 : find(0, (t) => t < tb - between)
    if (r.sort !== 'ray') taken.push(spot(ta))
    taken.push(spot(tb))
    out[i] = [spot(ta), spot(tb)]
  }
  return out
}

export interface Sign {
  readonly text: string
  readonly at: Spot
  readonly size: number
  readonly box: Rect
  readonly what: 'built' | 'pond' | 'river'
}
/** RC-27: the signs on the field, where they hide nothing of how the round begins. */
export function signsOf(job: Job, p: Plan): readonly Sign[] {
  const { s, field: f } = p
  const size = clamp(14.5 * s, p.small ? 11 : 13.2, 20)
  const start = rests(job, job.roads, p, [])
  const g = gripOf(s)
  const homes = job.homes.map((h) => houseAt(p, h))
  const grips = job.roads.flatMap((r, i) =>
    r.built ? [] : r.sort === 'ray' ? [start[i]?.[1]] : [...(start[i] ?? [])],
  )
  const out: Sign[] = []
  const lines = job.roads.map((r, i) => {
    const [a, b] = start[i] ?? [p.at(r.a), p.at(r.b)]
    return { hue: r.hue, ends: course(r, a, b, f), wide: 14 * s }
  })
  const put = (what: Sign['what'], text: string, spots: readonly Spot[]): void => {
    const [w, h] = [nameWide(text, size), size * 1.45]
    const c = roomFor(
      {
        field: f,
        round: [
          ...homes.map((o) => ({ ...o, r: HOUSE * s + 2 })),
          ...grips.flatMap((o) => (o ? [{ ...o, r: g + 4 }] : [])),
          ...(job.pond ? [{ ...p.at(job.pond), r: 17 * s }] : []),
        ],
        boxes: out.map((o) => o.box),
        lines: lines.filter((l) => what !== 'built' || l.hue !== 'Red'),
      },
      w,
      h,
      spots,
      what === 'pond' ? 1 : 0.1,
    )
    if (c) out.push({ what, text, size, at: c, box: centered(c, w, h) })
  }
  const along = (a: Spot, b: Spot): Spot[] => {
    const [from, to] = through(a, b, f, 0)
    const long = apart(from, to)
    const u = unit(from, to)
    return Array.from({ length: Math.ceil(long / 9) }, (_, i) => ({
      x: from.x + u.x * i * 9,
      y: from.y + u.y * i * 9,
    }))
  }
  if (job.pond) {
    const c = p.at(job.pond)
    const rays = job.roads.filter((r) => r.sort === 'ray')
    const [only] = rays
    const spots = around({ x: c.x, y: c.y }, 34 * s, 76 * s, 2)
    put('pond', rays.length === 1 && only ? SIGN.starts(only.hue) : SIGN.pond, spots)
  }
  const red = job.roads.find((r) => r.built)
  if (red) {
    const all = along(p.at(red.a), p.at(red.b))
    const o = p.at(red.a)
    const u = unit(o, p.at(red.b))
    const on =
      red.sort === 'ray' ? all.filter((c) => (c.x - o.x) * u.x + (c.y - o.y) * u.y > 20 * s) : all
    // Right beside it where there is no room on it.
    const beside1 = on.flatMap((c) =>
      [26, -26, 40, -40].map((d) => ({ x: c.x - u.y * d * 1.5 * s, y: c.y + u.x * d * s })),
    )
    put('built', SIGN.built, [...on, ...beside1])
  }
  if (job.river) put('river', SIGN.river, along(p.at(job.river.a), p.at(job.river.b)))
  return out
}
