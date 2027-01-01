// The river and the pond of Road Crew, and what becomes of a road in the water (specs/stalls/w04-road-crew.md RC-17, RC-18).
import { INK, oval, path } from '../../town-games/draw.ts'
import { BANK, type River, type Road } from './geo.ts'
import { course, through, unit } from './land.ts'
import { apart, at, mix, n, stretch, type Spot } from './pen.ts'
import type { Plan } from './plan.ts'

/** How wide the water is drawn. */
const wideOf = (p: Plan): number => BANK * 2 * p.k * 0.82
export function water(r: River, p: Plan): string {
  const [a, b] = through(p.at(r.a), p.at(r.b), p.field)
  const d = stretch(a, b)
  const wide = wideOf(p)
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
  const wide = wideOf(p)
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

/** "No road here": a red ring with a bar over a bit of road, its middle at 0, 0 and 24 wide. */
export const NO_ROAD =
  '<circle r="11.4" fill="#fff" stroke="#fff" stroke-width="4"/>' +
  path('M0 -7V7', { ink: '#8f8a96', w: 6.4 }) +
  path('M0 -4.6V4.6', { ink: '#fff', w: 1.5, more: 'stroke-dasharray="2.4 3"' }) +
  '<circle r="10" fill="none" stroke="#d92f22" stroke-width="3.4"/>' +
  path('M-6.8 -6.8L6.8 6.8', { ink: '#d92f22', w: 3.4 })
/** A splash on a bank, where the road goes in: up is away from the water. */
const SPLASH =
  path('M-13 1Q-9 -5 -5 -1Q-3 -9 0 -9Q3 -9 5 -1Q9 -5 13 1Q7 5 0 5Q-7 5 -13 1Z', {
    fill: '#f2fbff',
    ink: '#2f86b0',
    w: 1.8,
  }) +
  [
    [-11, -8],
    [-4, -14],
    [5, -13],
    [12, -7],
  ]
    .map(
      ([x = 0, y = 0]) =>
        `<circle cx="${String(x)}" cy="${String(y)}" r="2" fill="#f2fbff" stroke="#2f86b0" stroke-width="1.3"/>`,
    )
    .join('')
/** RC-18: the stretch of a road that is in the water, in the field; null where it is dry. */
export function soaked(
  river: River,
  r: Road,
  two: readonly [Spot, Spot],
  p: Plan,
): readonly [Spot, Spot] | null {
  if (r.sort === 'bridge') return null
  const { field: f } = p
  const inner = through(two[0], two[1], f, 0)
  const [from, to] = [r.sort === 'ray' ? course(r, two[0], two[1], f)[0] : inner[0], inner[1]]
  const [a, b] = [p.at(river.a), p.at(river.b)]
  const v = unit(a, b)
  const off = (c: Spot): number => (c.x - a.x) * -v.y + (c.y - a.y) * v.x
  const half = wideOf(p) / 2
  const [d0, d1] = [off(from), off(to)]
  if (Math.abs(d1 - d0) < 0.5) return Math.abs(d0) < half ? [from, to] : null
  const t = [-half, half].map((h) => (h - d0) / (d1 - d0)).sort((x, y) => x - y)
  const [t0, t1] = [Math.max(0, t[0] ?? 0), Math.min(1, t[1] ?? 1)]
  return t1 - t0 > 0.005 ? [mix(from, to, t0), mix(from, to, t1)] : null
}
/** RC-18: a road that goes into the river goes under with a splash at either bank, and has the sign on it. `off`: what the sign keeps clear of. */
export function splashes(
  river: River,
  r: Road,
  two: readonly [Spot, Spot],
  p: Plan,
  off: readonly Spot[],
): string {
  const wet = soaked(river, r, two, p)
  if (!wet) return ''
  const [a, b] = [p.at(river.a), p.at(river.b)]
  const v = unit(a, b)
  const side = (c: Spot): number => (c.x - a.x) * -v.y + (c.y - a.y) * v.x
  const { s, field: f } = p
  const inside = (c: Spot): boolean =>
    c.x > f.x + 3 && c.x < f.x + f.w - 3 && c.y > f.y + 3 && c.y < f.y + f.h - 3
  const turn = (Math.atan2(v.y, v.x) * 180) / Math.PI
  const spray = wet
    .filter((c) => inside(c) && Math.abs(side(c)) > wideOf(p) * 0.4)
    .map((c) => at(c.x, c.y, SPLASH, s, side(c) > 0 ? turn + 180 : turn))
    .join('')
  // In the middle of what is under water, or as near to it as it hides nothing.
  const clear = (c: Spot): number =>
    Math.min(
      0,
      ...off.map((o) => apart(o, c) - 34 * s),
      c.x - f.x - 17 * s,
      f.x + f.w - c.x - 17 * s,
      c.y - f.y - 17 * s,
      f.y + f.h - c.y - 17 * s,
    )
  const spots = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9].map((t) => mix(wet[0], wet[1], t))
  const [first] = spots
  const c = spots.reduce((m, q) => (clear(q) > clear(m) + 1 ? q : m), first ?? wet[0])
  return spray + at(c.x, c.y, NO_ROAD, s * 1.1)
}
