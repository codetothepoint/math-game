// Where the grips rest and the signs stand in Road Crew (specs/stalls/w04-road-crew.md RC-03, RC-27): a grip is on its road, at the peg where it
// was let go or at the nearest place along the road that hides no house, no sign and no other grip.
import type { Rect } from '../shop/kind.ts'
import { pegsIn, wet, type Peg, type Road } from './geo.ts'
import { course, HEAD, headsOf, through, unit } from './land.ts'
import { apart, nameWide, type Spot } from './pen.ts'
import { clamp, type Plan } from './plan.ts'
import { around, beside, centered, roomFor, type Things } from './room-for.ts'
import type { Job } from './rounds.ts'
import { POND } from './water.ts'
import { SIGN } from './words.ts'

/** Round a grip, and round a house with its doorstep, whose middle is over its peg. */
const GRIP = 15
export const HOUSE = 17.5
const LIFT = 14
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
  const free = (a: Spot, heads: readonly Spot[]): number =>
    Math.min(
      // Its road's own arrows stay in sight.
      ...heads.map((h) => apart(h, a) - g - (HEAD - 1) * p.s),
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
    const heads = headsOf(r, a, b, p)
    const spot = (t: number): Spot => ({ x: a.x + u.x * t, y: a.y + u.y * t })
    const find = (from: number, ok: (t: number) => boolean): number => {
      let best = { t: from, room: -Infinity }
      for (let by = 0; by < 420 * p.s; by += 4)
        for (const t of by ? [from + by, from - by] : [from]) {
          if (!ok(t)) continue
          const room = Math.min(free(spot(t), heads), 0)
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
  readonly what: 'built' | 'pond' | 'river' | 'drag'
  /** The handle that it is about. */
  readonly to?: Spot
}
/** What a sign keeps off as the round begins. */
function begins(
  job: Job,
  p: Plan,
): { readonly grips: readonly Spot[]; readonly on: Omit<Things, 'boxes'> } {
  const { s, field } = p
  const start = rests(job, job.roads, p, [])
  const g = gripOf(s)
  const grips = job.roads.flatMap((r, i) => {
    const two = start[i]
    return r.built || !two ? [] : r.sort === 'ray' ? [two[1]] : [...two]
  })
  const ends = job.roads.map((r, i) => start[i] ?? ([p.at(r.a), p.at(r.b)] as const))
  const on = {
    field,
    round: [
      ...job.homes.map((h) => ({ ...houseAt(p, h), r: HOUSE * s + 2 })),
      ...grips.map((o) => ({ ...o, r: g + 4 })),
      // RC-02: no arrow is hidden.
      ...job.roads.flatMap((r, i) => {
        const [a, b] = ends[i] ?? [p.at(r.a), p.at(r.b)]
        return headsOf(r, a, b, p).map((o) => ({ ...o, r: HEAD * s + 3 }))
      }),
      ...job.homes.filter((h) => wet(job.river, h)).map((h) => ({ ...p.at(h), r: 24 * s })),
      ...(job.pond ? [{ ...p.at(job.pond), r: 17 * s }] : []),
    ],
    lines: job.roads.map((r, i) => {
      const [a, b] = ends[i] ?? [p.at(r.a), p.at(r.b)]
      return { ends: course(r, a, b, field), wide: 14 * s }
    }),
  }
  return { grips, on }
}
const sizeOf = (p: Plan): number => clamp(14.5 * p.s, p.small ? 11 : 13.2, 20)
/** RC-27: the signs on the field, where they hide nothing of how the round begins, nor an end of the bridge where it is now. */
export function signsOf(job: Job, p: Plan, ends: readonly Spot[] = []): readonly Sign[] {
  const { s, field: f } = p
  const size = sizeOf(p)
  const { on } = begins(job, p)
  const out: Sign[] = []
  const wets = pegsIn((q) => wet(job.river, q)).map((q) => ({ ...p.at(q), r: 1.5 * s }))
  const put = (what: Sign['what'], text: string, spots: readonly Spot[]): void => {
    const [w, h] = [nameWide(text, size), size * 1.45]
    const c = roomFor(
      {
        ...on,
        // The river's name is between its pegs.
        round: [
          ...on.round,
          ...ends.map((q) => ({ ...q, r: gripOf(s) + 4 })),
          ...(what === 'river' ? wets : []),
        ],
        boxes: out.map((o) => o.box),
        lines: on.lines.filter((_, i) => what !== 'built' || job.roads[i]?.hue !== 'Red'),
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
    const all = around({ x: c.x, y: c.y }, 34 * s, 76 * s, 2)
    // Every corner at the pond has Red at one side, so behind Red there is none, or the edge of a wide one.
    const back = rays.find((r) => r.built)
    const u = back && unit(p.at(back.a), p.at(back.b))
    const behind = (q: Spot): boolean =>
      !!u && (q.x - c.x) * u.x + (q.y - c.y) * u.y < -0.7 * apart(q, c)
    const spots = [...all.filter(behind), ...all.filter((q) => !behind(q))]
    put('pond', rays.length === 1 && only ? SIGN.starts(only.hue) : SIGN.pond, spots)
  }
  const red = job.roads.find((r) => r.built)
  if (red) {
    const all = along(p.at(red.a), p.at(red.b))
    const o = p.at(red.a)
    const u = unit(o, p.at(red.b))
    const past = (by: number): readonly Spot[] =>
      red.sort === 'ray' ? all.filter((c) => (c.x - o.x) * u.x + (c.y - o.y) * u.y > by * s) : all
    // Right beside it where there is no room on it, and off the corners at the pond where that can be.
    const next = (on: readonly Spot[]): Spot[] =>
      on.flatMap((c) =>
        [26, -26, 40, -40].map((d) => ({ x: c.x - u.y * d * 1.5 * s, y: c.y + u.x * d * s })),
      )
    const [far, near] = [past(150), past(30)]
    put('built', SIGN.built, [...far, ...next(far), ...next(near), ...near])
  }
  if (job.river) put('river', SIGN.river, along(p.at(job.river.a), p.at(job.river.b)))
  return out
}
/** RC-03: how to move a road, by one of its handles, until the player has moved one. */
export function dragSign(job: Job, p: Plan, signs: readonly Sign[]): Sign | null {
  const { grips, on } = begins(job, p)
  const size = sizeOf(p)
  const [w, h] = [nameWide(SIGN.drag, size), size * 1.5]
  const from = h / 2 + gripOf(p.s) + 9
  // Over or under one of them, or else at its side.
  const spots = grips.flatMap((g) =>
    [0, 10, 22, 36].flatMap((more) =>
      [0, -0.3, 0.3, -0.5, 0.5].flatMap((k) =>
        [-1, 1].map((up) => ({ x: g.x + k * w, y: g.y + up * (from + more) })),
      ),
    ),
  )
  const c = roomFor({ ...on, boxes: signs.map((q) => q.box) }, w, h, spots)
  if (!c) return null
  const to = grips.reduce((m, g) =>
    beside(centered(c, w, h), g) < beside(centered(c, w, h), m) ? g : m,
  )
  return { what: 'drag', text: SIGN.drag, size, at: c, box: centered(c, w, h), to }
}
