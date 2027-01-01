// Surveyor's Tent's lessons (specs/stalls/w04-surveyors-tent.md SV-25, SV-26): a flagpole and a pond, and directions no round has.
import { INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { sign, TERM } from '../shop/look.ts'
import { badge, dial, marks, sweep } from './compass.ts'
import { glow, string } from './field.ts'
import { along, cross, type Spot } from './lay.ts'
import { at, n, name, see, SLICE } from './pen.ts'

const POLE =
  path('M-7 20H9', { ink: '#6b5a45', w: 5 }) +
  path('M0 19V-22', { ink: '#4c2a10', w: 6 }) +
  path('M0 19V-22', { ink: '#e9cf9a', w: 2.6 }) +
  path('M2 -21Q11 -26 20 -20Q13 -14 20 -8Q11 -13 2 -8Z', {
    fill: '#1fa08f',
    ink: '#0c4f46',
    w: 2.6,
  })
const POND =
  path('M-23 4Q-24 -8 -8 -9Q4 -15 15 -8Q26 -4 22 7Q16 17 0 15Q-20 16 -23 4Z', {
    fill: '#6cc5ea',
    ink: '#1d5f80',
    w: 2.8,
  }) +
  path('M-12 3q5 -4 10 0M3 8q5 -4 10 0', { ink: '#e3f6fd', w: 2.6 }) +
  oval(7, -3, 6, 3.4, { fill: '#6fbf4a', ink: '#2c5f1e', w: 1.8 })
const plate = (p: Spot, r: number, art: string, title = ''): string =>
  `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(r)}" fill="#fffdf0" stroke="${INK}" stroke-width="3"/>` +
  at(p.x, p.y - (title ? r * 0.1 : 0), art, r / 30) +
  (title ? name(p.x, p.y + r * 0.86, Math.max(13, r * 0.52), title) : '')
/** A small plane that flies to the right. */
export const PLANE =
  path('M-20 -3L-28 -14L-21 -14L-12 -5Z', { fill: '#e4573d', ink: '#6b1c10', w: 2.4 }) +
  path('M-26 -2Q-10 -9 12 -7Q25 -5 26 0Q25 5 12 6Q-10 7 -26 -2Z', { fill: '#fffaf0', w: 2.8 }) +
  path('M12 -6Q20 -5 22 -1H11Z', { fill: '#8fd0ea', w: 2 }) +
  path('M-4 0L-13 15H-5L9 2Z', { fill: '#e4573d', ink: '#6b1c10', w: 2.4 }) +
  path('M27 -9V9', { w: 3 })
/** What a turn comes to, beside where it ends. */
const tagWide = (size: number, text: string): number => widthOf(text, size, 700) + size * 0.8
const tag = (x: number, y: number, size: number, text: string, ink = TERM): string => {
  const w = tagWide(size, text)
  return (
    `<rect x="${n(x - w / 2)}" y="${n(y - size * 0.72)}" width="${n(w)}" height="${n(size * 1.44)}" rx="8" fill="#fffef8" stroke="${ink}" stroke-width="2.6"/>` +
    sign(x, y, text, size, ink)
  )
}
/** Where the arrow round the rim ends: before the letter that it comes to, not under it. */
const short = (deg: number | null, r: number): number | null => {
  if (deg === null) return null
  const near = Math.round(deg / 90) * 90
  const half = ((badge(r) + 1) / r) * 57.3
  return deg <= near && near - deg < half ? near - half : deg
}
/** The middle of a tag right outside a compass's rim, where `deg` is on it, and past the letter there if there is one. */
const outside = (c: Spot, r: number, deg: number, size: number, text: string): Spot => {
  const p = along(c, deg, r + (deg % 90 ? 7 : badge(r) + 7))
  const u = along({ x: 0, y: 0 }, deg, 1)
  const side = (v: number): number => (Math.abs(v) < 0.01 ? 0 : Math.sign(v))
  return { x: p.x + (side(u.x) * tagWide(size, text)) / 2, y: p.y + side(u.y) * size * 0.72 }
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const run = (from: number, ms: number): number =>
    calm ? 1 : Math.max(0, Math.min(1, (t - from) / ms))
  const size = Math.max(16, Math.min(26, a.w * 0.05, a.h * 0.085))
  const c = { x: a.x + a.w / 2, y: a.y + a.h / 2 }
  const r = Math.min(a.w / 2 - size * 3.4, a.h / 2 - size * 1.1, 190)
  const compass = (p: Spot, q: number, deg: number | null): string =>
    dial(p.x, p.y, q, deg) + sweep(p.x, p.y, q, short(deg, q)) + marks(p.x, p.y, q, 10, null)
  const inner = r * 0.34

  if (book === 0 && page < 2) {
    // As big as it can be with a tag over N or under S, and one on each side.
    const high = size * 1.44 + 7
    const q = Math.max(
      38,
      Math.min(a.w / 2 - tagWide(size, '270°') - 24, (a.h - high) / 2 - 17, 190),
    )
    const o = { x: c.x, y: c.y + (page ? -high / 2 : high / 2) }
    const put = (d: number, text: string, k: number, ink?: string): string => {
      const p = outside(o, q, d, size, text)
      return see(k, tag(p.x, p.y, size, text, ink))
    }
    if (page === 0)
      return (
        compass(o, q, 359.9 * run(300, 1900)) +
        plate(o, q * 0.34, POLE) +
        put(0, '360°', step(3.6), SLICE.edge)
      )
    const stops = [45, 90, 180, 270] as const
    // From one stop to the next, and a moment's rest at each.
    const k = calm ? 4 : Math.min(4, Math.max(0, (t - 300) / 560))
    const i = Math.min(3, Math.floor(k))
    const from = i ? (stops[i - 1] ?? 0) : 0
    const deg = k >= 4 ? 270 : from + ((stops[i] ?? 0) - from) * Math.min(1, (k - i) / 0.7)
    return (
      compass(o, q, deg) +
      plate(o, q * 0.34, POLE) +
      stops.map((d) => put(d, `${String(d)}°`, deg >= d - 0.5 ? 1 : 0)).join('')
    )
  }
  if (book === 0) {
    const q = Math.min(a.w * 0.19, a.h * 0.27, 96)
    const [one, two] = [
      { x: a.x + q + 18, y: a.y + a.h - q - 16 },
      { x: a.x + a.w - q - 18, y: a.y + a.h - q - 16 },
    ]
    const x = cross(one, 45, two, 315)
    const spot = along(one, 45, x?.[0] ?? 0)
    const long = Math.min((x?.[0] ?? 0) * 1.25, (one.y - a.y - 4) * Math.SQRT2)
    const [k1, k2] = [run(300, 700), run(1250, 700)]
    return (
      compass(one, q, 45 * Math.min(1, run(200, 500))) +
      see(run(1100, 300), compass(two, q, 315 * Math.min(1, run(1100, 500)))) +
      string(one, 45, Math.max(q * 0.3, long * k1), 0) +
      (k2 > 0 ? string(two, 315, Math.max(q * 0.3, long * k2), 1) : '') +
      see(run(1950, 250), glow(spot.x, spot.y, 0)) +
      plate(one, q * 0.36, POLE) +
      plate(two, q * 0.36, POND) +
      see(k1, tag(one.x + q * 0.5, one.y - q * 1.42, size, '45°', '#8c2413')) +
      see(k2, tag(two.x - q * 0.5, two.y - q * 1.42, size, '315°', '#154c80'))
    )
  }
  if (page === 2) {
    // What it is called goes ahead of the plane, out along its own direction.
    const q = Math.max(
      38,
      Math.min(
        (a.w / 2 - tagWide(size, '045') + 6) / 1.06,
        (a.h / 2 - size * 1.44 + 2) / 1.06,
        190,
      ),
    )
    const big = Math.max(0.8, q / 120)
    const far = q * 0.2 + (q * 0.84 + big * 24) * run(900, 1300)
    const p = along(c, 45, far)
    const o = along(c, 45, q * 1.04 + big * 54)
    const edge = q * 0.34
    return (
      compass(c, q, 45 * run(250, 500)) +
      plate(c, edge, POLE) +
      (far > edge
        ? path(`M${n(along(c, 45, edge).x)} ${n(along(c, 45, edge).y)}L${n(p.x)} ${n(p.y)}`, {
            ink: TERM,
            w: 4,
            more: 'stroke-dasharray="3 9"',
          }) + at(p.x, p.y, PLANE, big, -45)
        : '') +
      see(step(3.2), tag(o.x + tagWide(size, '045') / 2, o.y - size * 0.72, size, '045'))
    )
  }
  // The turn between two directions.
  if (page === 0) {
    const k = run(700, 1000)
    const o = { x: a.x + a.w * 0.34, y: a.y + a.h * 0.56 }
    const long = Math.min(a.w * 0.5, a.h * 0.56)
    const s = long * 0.62
    const [from, to] = [45, 45 + 60 * k]
    const [p1, p2] = [along(o, from, s), along(o, to, s)]
    const word = along(o, 75, long * 0.9)
    return (
      (k > 0
        ? path(
            `M${n(o.x)} ${n(o.y)}L${n(p1.x)} ${n(p1.y)}A${n(s)} ${n(s)} 0 0 1 ${n(p2.x)} ${n(p2.y)}Z`,
            {
              fill: '#ffd27c',
              ink: '#c98a1a',
              w: 2.4,
            },
          )
        : '') +
      string(o, from, long, 0) +
      string(o, to, long, 1) +
      plate(o, long * 0.25, POLE) +
      see(step(2.9), sign(word.x, word.y, 'angle', size * 1.25, TERM))
    )
  }
  const k = run(700, 1000)
  const end = 45 + 90 * k
  const s = r * 0.66
  const [p1, p2] = [along(c, 45, s), along(c, end, s)]
  const corner = inner * 1.22
  const [q1, q2] = [along(c, 45, corner), along(c, 135, corner)]
  return (
    compass(c, r, null) +
    (k > 0
      ? path(
          `M${n(c.x)} ${n(c.y)}L${n(p1.x)} ${n(p1.y)}A${n(s)} ${n(s)} 0 0 1 ${n(p2.x)} ${n(p2.y)}Z`,
          {
            fill: 'rgba(255, 180, 40, .5)',
            w: 0,
          },
        )
      : '') +
    string(c, 45, r * 0.98, 0) +
    string(c, end, r * 0.98, 1) +
    (k >= 1
      ? path(
          `M${n(q1.x)} ${n(q1.y)}L${n(q1.x + q2.x - c.x)} ${n(q1.y + q2.y - c.y)}L${n(q2.x)} ${n(q2.y)}`,
          { ink: TERM, w: 4 },
        )
      : '') +
    plate(c, inner * 0.9, POLE) +
    see(step(2.9), tag(c.x + r + size * 2, c.y, size, '90°'))
  )
}
