// The ground of Road Crew and the roads on it (specs/stalls/w04-road-crew.md RC-01, RC-02, RC-06, RC-18, RC-19).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { BANK, DEEP, meets, way, WIDE, wet, type Peg, type River, type Road } from './geo.ts'
import { apart, at, COLOR, DARK, n, stretch, type Spot } from './pen.ts'
import type { Plan } from './plan.ts'
import type { Job } from './rounds.ts'

const CLIP = 'rcf'
export const FIELD = `url(#${CLIP})`
/** Everything inside is cut off at the field's edge. */
export const inside = (inner: string): string => `<g clip-path="${FIELD}">${inner}</g>`

export function grass({ x, y, w, h }: Rect): string {
  let bands = ''
  for (let i = 0; i * 54 < w; i += 2) {
    const wide = Math.min(54, w - i * 54)
    bands += `M${n(x + i * 54)} ${n(y)}h${n(wide)}v${n(h)}h${n(-wide)}Z`
  }
  let tufts = ''
  const many = Math.round((w * h) / 7000)
  for (let i = 0; i < many; i++) {
    const [px, py] = [
      x + 14 + ((i * 0.618034 + 0.13) % 1) * (w - 28),
      y + 20 + ((i * 0.754878 + 0.31) % 1) * (h - 34),
    ]
    tufts += `M${n(px)} ${n(py)}l-3.2 -6M${n(px)} ${n(py)}v-8M${n(px)} ${n(py)}l3.4 -5.6`
  }
  return (
    box(x, y, w, h, 14, { fill: '#c9eda0', w: 0 }) +
    `<clipPath id="${CLIP}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="14"/></clipPath>` +
    inside(path(bands, { fill: '#c0e694', w: 0 }) + path(tufts, { ink: '#a5d578', w: 2 }))
  )
}
export const edge = ({ x, y, w, h }: Rect): string => box(x, y, w, h, 14, { ink: '#4f8a35', w: 4 })

/** The line through two spots, out past the field's edges. */
export function through(a: Spot, b: Spot, { x, y, w, h }: Rect, by = 40): readonly [Spot, Spot] {
  const d = apart(a, b) || 1
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d]
  const hit = (p: number, u: number, lo: number, hi: number): readonly [number, number] =>
    Math.abs(u) < 1e-9
      ? [-Infinity, Infinity]
      : [Math.min((lo - p) / u, (hi - p) / u), Math.max((lo - p) / u, (hi - p) / u)]
  const [x0, x1] = hit(a.x, ux, x, x + w)
  const [y0, y1] = hit(a.y, uy, y, y + h)
  const [from, to] = [Math.max(x0, y0) - by, Math.min(x1, y1) + by]
  const spot = (t: number): Spot => ({ x: a.x + ux * t, y: a.y + uy * t })
  return [spot(from), spot(to)]
}
export const unit = (a: Spot, b: Spot): Spot => {
  const d = apart(a, b) || 1
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }
}
/** Where a road is drawn from and to. */
export function course(r: Road, a: Spot, b: Spot, field: Rect): readonly [Spot, Spot] {
  if (r.sort === 'bridge') return [a, b]
  const [from, to] = through(a, b, field)
  return r.sort === 'ray' ? [a, to] : [from, to]
}

export const roadWide = (s: number): number => 19 * s
/** RC-02: a road, or the plan of one. `done`: how much of it is built, from its start. */
export function road(
  r: Road,
  a: Spot,
  b: Spot,
  p: Plan,
  done = r.built ? 1 : 0,
  lit = false,
): string {
  const { s, field } = p
  const [from, to] = course(r, a, b, field)
  const d = stretch(from, to)
  const wide = roadWide(s)
  if (r.sort === 'bridge') return bridge(from, to, s, done, lit)
  const mid = { x: from.x + (to.x - from.x) * done, y: from.y + (to.y - from.y) * done }
  const built = stretch(from, mid)
  const dark = DARK[r.hue]
  let out = lit ? path(d, { ink: '#fffdf4', w: wide + 15 * s }) : ''
  if (done < 1)
    out +=
      path(d, { ink: '#fffdf4', w: wide + 5 * s, more: 'stroke-opacity=".7"' }) +
      path(d, {
        ink: dark,
        w: wide + 5.4 * s,
        more: `stroke-dasharray="${n(9 * s)} ${n(9 * s)}" style="stroke-linecap:butt"`,
      })
  if (done > 0) out += path(built, { ink: INK, w: wide + 7 * s })
  out += path(d, { ink: COLOR[r.hue], w: wide })
  out += path(d, {
    ink: '#fffdf4',
    w: 2.8 * s,
    more: `stroke-dasharray="${n(9 * s)} ${n(11 * s)}"`,
  })
  return out + arrows(r, a, b, p)
}
/** It goes on and on: an arrow where it leaves the field. */
function arrows(r: Road, a: Spot, b: Spot, { s, field }: Plan): string {
  const [out0, out1] = through(a, b, field, 0)
  const u = unit(a, b)
  const deg = (Math.atan2(u.y, u.x) * 180) / Math.PI
  const head = (p: Spot, turn: number): string => {
    const back = 17 * s
    const q = {
      x: p.x - Math.cos((turn * Math.PI) / 180) * back,
      y: p.y - Math.sin((turn * Math.PI) / 180) * back,
    }
    return at(
      q.x,
      q.y,
      box(-11, -5, 13, 10, 0, { fill: COLOR[r.hue], w: 0 }) +
        path('M-6 -6.2L7 0L-6 6.2Z', { fill: '#fffdf4', ink: '#fffdf4', w: 1.6 }),
      s,
      turn,
    )
  }
  return head(out1, deg) + (r.sort === 'line' ? head(out0, deg + 180) : '')
}
/** RC-19: planks with a rail on either side. */
function bridge(a: Spot, b: Spot, s: number, done: number, lit: boolean): string {
  const long = apart(a, b)
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const wide = 21 * s
  let planks = ''
  const step = 7.6 * s
  for (let x = step; x < long - 1; x += step) planks += `M${n(x)} ${n(-wide / 2)}v${n(wide)}`
  const far = long * done
  const rail = (y: number): string =>
    (done < 1
      ? path(`M0 ${n(y)}H${n(long)}`, {
          ink: DARK.Bridge,
          w: 3.6 * s,
          more: `stroke-dasharray="${n(7 * s)} ${n(7 * s)}"`,
        })
      : '') +
    (done > 0
      ? path(`M0 ${n(y)}H${n(far)}`, { ink: INK, w: 6.4 * s }) +
        path(`M0 ${n(y)}H${n(far)}`, { ink: '#c07a3c', w: 2.6 * s })
      : '')
  return at(
    a.x,
    a.y,
    (lit ? path(`M0 0H${n(long)}`, { ink: '#fffdf4', w: wide + 15 * s }) : '') +
      path(`M0 0H${n(long)}`, {
        ink: '#8a5426',
        w: wide + 2 * s,
        more: 'style="stroke-linecap:butt"',
      }) +
      path(`M0 0H${n(long)}`, {
        ink: COLOR.Bridge,
        w: wide - 2 * s,
        more: 'style="stroke-linecap:butt"',
      }) +
      path(planks, { ink: '#a8672c', w: 1.8 * s }) +
      rail(-wide / 2) +
      rail(wide / 2),
    1,
    deg,
  )
}

// ── the river and the pond ──
export function water(r: River, p: Plan): string {
  const [a, b] = through(p.at(r.a), p.at(r.b), p.field)
  const d = stretch(a, b)
  const wide = BANK * 2 * p.k * 0.82
  return (
    path(d, { ink: '#e9d9a0', w: wide + 9 * p.s }) +
    path(d, { ink: '#3f8fb8', w: wide + 2.4 }) +
    path(d, { ink: '#74c9ee', w: wide - 2.4 }) +
    ripples(a, b, wide, p.s)
  )
}
/** RC-18: the water again, over whatever road is in it. */
export const flood = (r: River, p: Plan): string => {
  const [a, b] = through(p.at(r.a), p.at(r.b), p.field)
  const wide = BANK * 2 * p.k * 0.82
  return path(stretch(a, b), { ink: '#74c9ee', w: wide - 2.4, more: 'stroke-opacity=".78"' })
}
function ripples(a: Spot, b: Spot, wide: number, s: number): string {
  const long = apart(a, b)
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  let d = ''
  for (let i = 0; i * 34 * s < long; i++) {
    const y = ((i * 0.618034 + 0.2) % 1) * wide * 0.66 - wide * 0.33
    d += `M${n(i * 34 * s)} ${n(y)}q${n(4 * s)} ${n(-3.6 * s)} ${n(8 * s)} 0t${n(8 * s)} 0`
  }
  return at(a.x, a.y, path(d, { ink: '#d8f3fd', w: 2.2 * s }), 1, deg)
}
/** A small duck on the water, facing right. */
const duck = (body: string, k: number, x: number, y: number): string =>
  at(
    x,
    y,
    path('M-9 0Q-11 -6 -7 -6L-3 -4Q1 -6 3 -5Q8 -3 7 1Q5 5 -2 5Q-8 5 -9 0Z', { fill: body, w: 2 }) +
      oval(5.4, -7, 4.4, 4.2, { fill: body, w: 2 }) +
      path('M9 -7.6L14 -6.4L9 -4.8Z', { fill: '#f7a928', w: 1.6 }) +
      `<circle cx="6.4" cy="-8" r="1.1" fill="${INK}"/>`,
    k,
  )
export const POND = 23
export const pond = (c: Spot, s: number): string =>
  at(
    c.x,
    c.y,
    path('M-27 1Q-28 -13 -12 -16Q0 -21 12 -16Q28 -13 27 2Q26 15 10 17Q-2 21 -14 17Q-27 14 -27 1Z', {
      fill: '#e9d9a0',
      ink: '#9a8240',
      w: 2,
    }) +
      path('M-22 0Q-22 -10 -10 -12Q0 -16 11 -12Q22 -9 22 1Q21 11 9 13Q-2 16 -12 13Q-22 11 -22 0Z', {
        fill: '#74c9ee',
        ink: '#2f86b0',
        w: 2.2,
      }) +
      path('M-15 7q3.4 -3 7 0M4 9q3.4 -3 7 0', { ink: '#d8f3fd', w: 2 }) +
      duck('#ffd23f', 0.95, 1, -1) +
      duck('#fffdf4', 0.62, -12, -4),
    s,
  )

export function pegs(job: Job, p: Plan): string {
  let out = ''
  const r = Math.max(1.7, 2.9 * p.s)
  for (let x = 0; x <= WIDE; x++)
    for (let y = 0; y <= DEEP; y++) {
      if (wet(job.river, [x, y])) continue
      const c = p.at([x, y])
      out += `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}"/>`
    }
  return `<g fill="#6f9a48" stroke="#eefada" stroke-width="${n(1.3 * p.s)}">${out}</g>`
}

// ── what shows that a rule is kept ──
/** Where two roads cross, on the drawing. */
export function crossing(r: Road, s: Road, p: Plan): Spot | null {
  const x = meets(r, s)
  return x && p.at([x[0], x[1]] as Peg)
}
/** RC-06: a square in the corner of two roads, where their edges meet, and the middle of it. */
export function square(
  r: Road,
  t: Road,
  p: Plan,
  off: readonly Spot[] = [],
): { readonly svg: string; readonly at: Spot } | null {
  const c = crossing(r, t, p)
  if (!c) return null
  const o = p.at([0, 0])
  const turned = (q: Peg): Spot => {
    const e = p.at(q)
    return unit(o, e)
  }
  let [u, v] = [turned(way(r)), turned(way(t))]
  // The corner that has most room, in the field and off what stands on it.
  const { field } = p
  const room = (a: number, b: number): number => {
    const q = { x: c.x + (u.x * a + v.x * b) * 24 * p.s, y: c.y + (u.y * a + v.y * b) * 24 * p.s }
    return Math.min(
      q.x - field.x,
      field.x + field.w - q.x,
      q.y - field.y,
      field.y + field.h - q.y,
      ...off.map((o) => apart(o, q)),
      60 * p.s,
    )
  }
  // A ray has corners only on its own side.
  const ways = ([1, -1] as const).flatMap((a) =>
    ([1, -1] as const).flatMap((b) =>
      (a < 0 && r.sort === 'ray' && apart(c, p.at(r.a)) < 2) ||
      (b < 0 && t.sort === 'ray' && apart(c, p.at(t.a)) < 2)
        ? []
        : [[a, b] as const],
    ),
  )
  const [a, b] = ways.reduce((x, y) => (room(...y) > room(...x) + 1 ? y : x), ways[0] ?? [1, 1])
  u = { x: u.x * a, y: u.y * a }
  v = { x: v.x * b, y: v.y * b }
  const lo = roadWide(p.s) / 2 + 3.5 * p.s
  const hi = lo + 12 * p.s
  const q = (i: number, j: number): string =>
    `${n(c.x + u.x * i + v.x * j)} ${n(c.y + u.y * i + v.y * j)}`
  const d = `M${q(lo, hi)}L${q(hi, hi)}L${q(hi, lo)}`
  const mid = (lo + hi) / 2
  return {
    svg: path(d, { w: 6.4 * p.s }) + path(d, { ink: '#fffdf4', w: 3 * p.s }),
    at: { x: c.x + (u.x + v.x) * mid, y: c.y + (u.y + v.y) * mid },
  }
}
