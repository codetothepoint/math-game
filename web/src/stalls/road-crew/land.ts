// The ground of Road Crew and the roads on it (specs/stalls/w04-road-crew.md RC-01, RC-02, RC-06, RC-18, RC-19).
import { box, INK, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { meets, pegsIn, way, wet, type Peg, type Road } from './geo.ts'
import { apart, at, COLOR, DARK, n, stretch, type Spot } from './pen.ts'
import { rect, type Plan } from './plan.ts'
import type { Job } from './rounds.ts'

/** A peg, on the field and on the card. */
export const PEG = { fill: '#6f9a48', ring: '#eefada' } as const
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

export const roadWide = (s: number): number => 16 * s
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
  let out = lit ? path(d, { ink: '#fffdf4', w: wide + 13 * s }) : ''
  if (done < 1)
    out +=
      path(d, { ink: '#fffdf4', w: wide + 5 * s, more: 'stroke-opacity=".7"' }) +
      cut(d, dark, wide + 5.4 * s, [9 * s, 9 * s])
  if (done > 0) out += path(built, { ink: INK, w: wide + 6 * s })
  const heads = headsOf(r, a, b, p)
  const [end, start] = heads
  return (
    out +
    path(d, { ink: COLOR[r.hue], w: wide }) +
    path(stretch(start ?? from, end ?? to), {
      ink: '#fffdf4',
      w: 2.6 * s,
      more: `stroke-dasharray="${n(9 * s)} ${n(10 * s)}"`,
    }) +
    heads
      .map(({ x, y, deg }) =>
        at(
          x,
          y,
          box(-12, -4, 13, 8, 0, { fill: COLOR[r.hue], w: 0 }) +
            path('M-5.6 -5.8L6.6 0L-5.6 5.8Z', { fill: '#fffdf4', ink: '#fffdf4', w: 1.6 }),
          s,
          deg,
        ),
      )
      .join('')
  )
}
/** A dashed line whose dashes have square ends. */
const cut = (d: string, ink: string, w: number, dash: readonly [number, number]): string =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${n(w)}" stroke-dasharray="${n(dash[0])} ${n(dash[1])}" stroke-linecap="butt"/>`
/** RC-02: it goes on and on, so an arrow is painted on it where it leaves the field, all of it in the field. How big that is, around its middle. */
export const HEAD = 9
export function headsOf(
  r: Road,
  a: Spot,
  b: Spot,
  { s, field: f }: Plan,
): readonly (Spot & { readonly deg: number })[] {
  if (r.sort === 'bridge') return []
  const by = HEAD * s + 4
  const [out0, out1] = through(a, b, rect(f.x + by, f.y + by, f.w - 2 * by, f.h - 2 * by), 0)
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  return [{ ...out1, deg }, ...(r.sort === 'line' ? [{ ...out0, deg: deg + 180 }] : [])]
}
/** RC-19: planks with a rail on either side. */
function bridge(a: Spot, b: Spot, s: number, done: number, lit: boolean): string {
  const long = apart(a, b)
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const wide = 19 * s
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
      box(0, -wide / 2 - s, long, wide + 2 * s, 0, { fill: '#8a5426', w: 0 }) +
      box(0, -wide / 2 + s, long, wide - 2 * s, 0, { fill: COLOR.Bridge, w: 0 }) +
      path(planks, { ink: '#a8672c', w: 1.8 * s }) +
      rail(-wide / 2) +
      rail(wide / 2),
    1,
    deg,
  )
}

/** RC-01: the pegs, or those in the river alone, so that the spaces over it can be counted. */
export function pegs(job: Job, p: Plan, inRiver = false): string {
  const r = Math.max(1.8, 2.9 * p.s)
  const out = pegsIn((q) => wet(job.river, q) === inRiver)
    .map((q) => p.at(q))
    .map((c) => `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}"/>`)
    .join('')
  const [fill, ring] = inRiver ? ['#1f6c96', '#f2fbff'] : [PEG.fill, PEG.ring]
  return `<g fill="${fill}" stroke="${ring}" stroke-width="${n(Math.max(0.9, 1.3 * p.s))}">${out}</g>`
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
