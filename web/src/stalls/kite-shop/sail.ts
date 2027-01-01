// The kites of the Kite Shop (specs/stalls/w04-kite-shop.md KS-01, KS-11): a plain shape with a face and a tail, and what an answer
// says of it, marked on it. As SVG text, with the kite's middle at 0, 0.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { at, clamp, foot, n, right, text } from './pen.ts'
import type { Hung } from './rounds.ts'
import { alike, corners, holds, pairs, type Ask } from './shapes.ts'

export type Color = readonly [fill: string, edge: string, pale: string]
export const COLORS: readonly Color[] = [
  ['#ef5d43', '#7d1f10', '#ff9a80'],
  ['#4a94e6', '#153f73', '#93c4fa'],
  ['#ffc93c', '#7a5200', '#ffe594'],
  ['#67bb54', '#1f5417', '#a8e08f'],
  ['#9a70d8', '#432279', '#c9adf2'],
  ['#ff9640', '#7c3a00', '#ffc48c'],
  ['#2fb0a4', '#0c4d47', '#82dcd2'],
  ['#f57fb0', '#85204c', '#ffbcd6'],
  ['#a8cf3f', '#47600b', '#d5ee8c'],
  ['#6fc7ea', '#1b5470', '#b5e6f8'],
]
export const FACES = 8

/** Its corners as they lie on its card, as big as `w` by `h` lets them be, round the middle of that. */
export const laid = (h: Hung, w: number, high: number): Point[] => [...fit(h, w, high).p]
/** The same, and how long a step of its own grid is there. */
function fit(
  { shape, turn }: Hung,
  w: number,
  h: number,
): { readonly p: Point[]; readonly k: number } {
  const a = (turn * Math.PI) / 180
  const down = Math.sqrt(shape.k)
  const raw = shape.p.map(([x, y]) => ({
    x: x * Math.cos(a) - y * down * Math.sin(a),
    y: x * Math.sin(a) + y * down * Math.cos(a),
  }))
  const [xs, ys] = [raw.map((p) => p.x), raw.map((p) => p.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const k = Math.min(w / (x1 - x0), h / (y1 - y0))
  return { k, p: raw.map((p) => ({ x: (p.x - (x0 + x1) / 2) * k, y: (p.y - (y0 + y1) / 2) * k })) }
}
/**
 * KS-01: the faint squares on its card, over the box `r` with the kite's middle at 0, 0. They are about `near` wide, and lie so that
 * the sides of a kite that isn't askew run along them, or through their corners.
 */
export function squares(h: Hung, w: number, high: number, r: Rect, near: number): string {
  const { p, k } = fit(h, w, high)
  const straight = h.turn % 90 === 0
  const many = k > near ? 1 / Math.round(k / near) : Math.round(near / k)
  const s = straight ? k * many : near
  const low = straight ? [...p].sort((a, b) => b.y - a.y || a.x - b.x)[0] : null
  const first = (v: number, edge: number): number => v + Math.ceil((edge - v) / s) * s
  let d = ''
  for (let x = first(low?.x ?? 0, r.x + 2); x < right(r) - 1; x += s)
    d += `M${n(x)} ${n(r.y)}V${n(foot(r))}`
  for (let y = first(low?.y ?? 0, r.y + 2); y < foot(r) - 1; y += s)
    d += `M${n(r.x)} ${n(y)}H${n(right(r))}`
  return path(d, { ink: '#d5e6f0', w: 1.5 })
}
const turnOf = (a: Point, b: Point, p: Point): number =>
  ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y)
/** The roomiest place inside, and how far it is from there to the nearest side. */
export function inner(p: readonly Point[]): Point & { readonly r: number } {
  let best = { x: 0, y: 0, r: 0, good: -Infinity }
  const [xs, ys] = [p.map((q) => q.x), p.map((q) => q.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const STEPS = 24
  for (let i = 1; i < STEPS; i++)
    for (let j = 1; j < STEPS; j++) {
      const q = { x: x0 + ((x1 - x0) * i) / STEPS, y: y0 + ((y1 - y0) * j) / STEPS }
      const r = Math.min(...p.map((a, k) => turnOf(a, p[(k + 1) % p.length] ?? a, q)))
      // In the middle, where there are more such places.
      const good = r - Math.hypot(q.x, q.y) * 0.04
      if (good > best.good) best = { ...q, r, good }
    }
  return best
}
export const outline = (p: readonly Point[]): string =>
  `M${p.map((q) => `${n(q.x)} ${n(q.y)}`).join('L')}Z`

export type Mood = 'calm' | 'glad' | 'rude' | 'shut'
/** A face about 40 wide and 30 high, its middle at 0, 0. */
function face(kind: number, mood: Mood): string {
  const eye = (x: number, r = 4.6): string =>
    oval(x, -5, r + 2.4, r + 3, { fill: '#fff', w: 2.4 }) +
    oval(x + 0.6, -4, r * 0.56, r * 0.7, { fill: INK, w: 0 }) +
    oval(x + 1.6, -5.6, r * 0.2, r * 0.24, { fill: '#fff', w: 0 })
  const smiling = 'M-14 -4q4.6 -7 9 0M5 -4q4.6 -7 9 0'
  const asleep = 'M-14 -5q4.6 5 9 0M5 -5q4.6 5 9 0'
  const grin = path('M-10 5Q0 8 10 5Q9 17 0 17T-10 5Z', { fill: '#8f2430', w: 2.4 })
  const tongue = path('M-4 13q-2 13 4 13t5 -13Z', { fill: '#ff8f97', w: 2.4 })
  const mustache = path(
    'M0 5Q-6 0 -15 7Q-18 9 -20 5Q-17 15 -8 13Q-2 12 0 8Q2 12 8 13Q17 15 20 5Q18 9 15 7Q6 0 0 5Z',
    { fill: INK, w: 0 },
  )
  if (mood === 'glad') return path(smiling, { w: 3 }) + grin
  if (mood === 'rude')
    return (
      path('M-15 -9L-5 -3L-15 1M15 -9L5 -3L15 1', { w: 3 }) +
      path('M-10 7Q0 13 10 7', { w: 2.8 }) +
      tongue
    )
  if (mood === 'shut') return path(asleep, { w: 3 }) + path('M-5 9q5 3 10 0', { w: 2.8 })
  switch (kind % FACES) {
    case 0:
      return eye(-9.5) + eye(9.5) + path('M-8 8Q0 15 8 8', { w: 2.8 })
    case 1:
      return eye(-9.5) + eye(9.5) + path('M-8 7Q0 12 8 7', { w: 2.8 }) + at2(0, -5, tongue, 0.8)
    case 2:
      return path(asleep, { w: 3 }) + oval(0, 9, 3.6, 4.4, { fill: '#8f2430', w: 2.2 })
    case 3:
      return eye(-9.5) + eye(9.5) + mustache
    case 4:
      return eye(0, 7.4) + path('M-8 11Q0 16 8 11', { w: 2.8 })
    case 5:
      return (
        eye(-9.5) +
        eye(9.5) +
        grin +
        path('M-6.6 6.4l2.4 5l2.6 -4.4M6.6 6.4l-2.4 5l-2.6 -4.4', { fill: '#fff', w: 1.6 })
      )
    case 6:
      return eye(-9.5, 5.6) + eye(9.5, 5.6) + oval(0, 11, 4, 5, { fill: '#8f2430', w: 2.4 })
    default:
      return eye(-9.5) + path('M5 -4q4.6 -6 9 0', { w: 3 }) + path('M-7 8Q2 14 9 6', { w: 2.8 })
  }
}
const at2 = (x: number, y: number, s: string, k: number): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${s}</g>`

/** The tail, from 0, 0 down, `long` and waved by `t`. `side`: to which side it bends first. */
export function tail(long: number, c: Color, t = 0, side: 1 | -1 = 1): string {
  const w = side * long * 0.17 * Math.cos(t * 5)
  const y = (k: number): number => long * k
  const bow = (k: number, off: number): string => {
    const [x, s] = [w * off, Math.max(3, long * 0.13)]
    return path(
      `M${n(x)} ${n(y(k))}l${n(-s)} ${n(-s * 0.7)}v${n(s * 1.4)}ZM${n(x)} ${n(y(k))}l${n(s)} ${n(-s * 0.7)}v${n(s * 1.4)}Z`,
      { fill: c[2], ink: c[1], w: Math.max(1.4, long * 0.045) },
    )
  }
  return (
    path(
      `M0 0C${n(w * 1.6)} ${n(y(0.2))} ${n(w * 1.4)} ${n(y(0.35))} 0 ${n(y(0.5))}S${n(-w * 1.6)} ${n(y(0.8))} 0 ${n(y(1))}`,
      { ink: INK, w: Math.max(1.6, long * 0.05) },
    ) +
    bow(0.3, 1.1) +
    bow(0.72, -1.05)
  )
}
/** Where its tail hangs: from its lowest corner, or from the middle of a side that lies level at its foot. */
export function lowest(p: readonly Point[]): Point {
  const y = Math.max(...p.map((q) => q.y))
  const low = p.filter((q) => q.y > y - 0.5)
  return { x: low.reduce((sum, q) => sum + q.x, 0) / low.length, y }
}
export interface Sail {
  readonly color: Color
  readonly face: number
  readonly mood?: Mood
  /** How long its tail is, and how it waves. */
  readonly tail?: number
  readonly t?: number
  /** Whether it hangs towards the middle from a corner at the side, as on a card that has no room beside it. */
  readonly tucked?: boolean
}
/** A kite, big as its corners lie. */
export function sail(p: readonly Point[], s: Sail): string {
  const low = lowest(p)
  const c = s.color
  const in1 = inner(p)
  const size = Math.max(...p.map((q) => q.y)) - Math.min(...p.map((q) => q.y))
  const edge = Math.max(2.6, Math.min(5, size * 0.045))
  const high = s.tail ?? 0
  const half = Math.max(...p.map((q) => Math.abs(q.x)))
  const lean = s.tucked ? clamp(low.x / half, -1, 1) * 26 : 0
  // A light along two of its sides, inside the edge.
  return (
    (high > 0
      ? at(
          low.x,
          low.y,
          tail(high / Math.cos((lean * Math.PI) / 180), c, s.t ?? 0, lean > 9 ? -1 : 1),
          1,
          lean,
        )
      : '') +
    path(outline(p), { fill: c[0], ink: c[1], w: edge }) +
    at2(in1.x, in1.y, face(s.face, s.mood ?? 'calm'), (in1.r / 21) * 0.86)
  )
}
/** Its outline on the back of its card. */
export const ghost = (p: readonly Point[]): string =>
  path(outline(p), { ink: '#a98355', w: 2.6, more: 'stroke-dasharray="7 7"' })

// ── what an answer says of it ──
const LANES = ['#1463c8', '#c2255c', '#2b8a3e'] as const
const unit = (a: Point, b: Point): Point => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }
}
/** KS-11: the marks of an answer on a kite whose corners lie so. `k`: how big they are. */
export function marks(h: Hung, p: readonly Point[], ask: Ask, k = 1): string {
  const many = p.length
  const q = (i: number): Point => p[(i + many) % many] ?? { x: 0, y: 0 }
  const yes = holds(h.shape, ask)
  const lit = (i: number, ink: string): string =>
    path(`M${n(q(i).x)} ${n(q(i).y)}L${n(q(i + 1).x)} ${n(q(i + 1).y)}`, {
      ink: '#fff',
      w: 9 * k,
    }) + path(`M${n(q(i).x)} ${n(q(i).y)}L${n(q(i + 1).x)} ${n(q(i + 1).y)}`, { ink, w: 5.6 * k })
  const corner = (i: number): string => {
    const [a, b] = [unit(q(i), q(i - 1)), unit(q(i), q(i + 1))]
    const s = 15 * k
    return path(
      `M${n(q(i).x + a.x * s)} ${n(q(i).y + a.y * s)}l${n(b.x * s)} ${n(b.y * s)}l${n(-a.x * s)} ${n(-a.y * s)}L${n(q(i).x)} ${n(q(i).y)}Z`,
      { fill: '#fff', ink: LANES[0], w: 3.2 * k },
    )
  }
  const arc = (i: number): string => {
    const [a, b] = [unit(q(i), q(i - 1)), unit(q(i), q(i + 1))]
    const s = 16 * k
    return path(
      `M${n(q(i).x)} ${n(q(i).y)}L${n(q(i).x + a.x * s)} ${n(q(i).y + a.y * s)}A${n(s)} ${n(s)} 0 0 0 ${n(q(i).x + b.x * s)} ${n(q(i).y + b.y * s)}Z`,
      { fill: '#fff', ink: LANES[0], w: 3.2 * k },
    )
  }
  const strokes = (i: number, count: number): string => {
    const [a, b] = [q(i), q(i + 1)]
    const u = unit(a, b)
    let d = ''
    for (let j = 0; j < count; j++) {
      const off = (j - (count - 1) / 2) * 7 * k
      const [x, y] = [(a.x + b.x) / 2 + u.x * off, (a.y + b.y) / 2 + u.y * off]
      d += `M${n(x - u.y * 9 * k)} ${n(y + u.x * 9 * k)}L${n(x + u.y * 9 * k)} ${n(y - u.x * 9 * k)}`
    }
    return path(d, { ink: '#fff', w: 8 * k }) + path(d, { ink: LANES[1], w: 4 * k })
  }
  const c = corners(h.shape)
  switch (ask) {
    case 'P':
    case 'D': {
      // Each lot of sides that run side by side has a color, and as many arrowheads.
      const lots: number[][] = []
      for (const [a, b] of pairs(h.shape)) {
        const lot = lots.find((l) => l.includes(a) || l.includes(b))
        if (!lot) lots.push([a, b])
        else for (const i of [a, b]) if (!lot.includes(i)) lot.push(i)
      }
      return lots
        .map((lot, l) => {
          const ink = LANES[l % LANES.length] ?? LANES[0]
          const first = unit(q(lot[0] ?? 0), q((lot[0] ?? 0) + 1))
          return lot
            .map((i) => {
              const u = unit(q(i), q(i + 1))
              // All point the same way.
              const way = u.x * first.x + u.y * first.y > 0 ? 1 : -1
              const [x, y] = [(q(i).x + q(i + 1).x) / 2, (q(i).y + q(i + 1).y) / 2]
              const s = 9 * k
              let heads = ''
              for (let j = 0; j <= l; j++) {
                const off = (j - l / 2) * 10 * k
                const [hx, hy] = [x + u.x * (way * s * 0.5 + off), y + u.y * (way * s * 0.5 + off)]
                heads += `M${n(hx - way * u.x * s - u.y * s)} ${n(hy - way * u.y * s + u.x * s)}L${n(hx)} ${n(hy)}L${n(hx - way * u.x * s + u.y * s)} ${n(hy - way * u.y * s - u.x * s)}`
              }
              return (
                lit(i, ink) +
                path(heads, { ink: '#fff', w: 8 * k }) +
                path(heads, { ink, w: 4.4 * k })
              )
            })
            .join('')
        })
        .join('')
    }
    case 'R': {
      const i = c.indexOf(0)
      return i < 0 ? '' : lit((i - 1 + many) % many, LANES[0]) + lit(i, LANES[1]) + corner(i)
    }
    case 'S':
      return c.map((v, i) => (v === 0 ? corner(i) : '')).join('')
    case 'W':
      return c.map((v, i) => (v > 0 ? arc(i) : '')).join('')
    case 'N':
      return yes
        ? c.map((_, i) => arc(i)).join('')
        : c.map((v, i) => (v > 0 ? arc(i) : v === 0 ? corner(i) : '')).join('')
    case 'E':
    case 'I':
      return alike(h.shape)
        .filter((lot) => lot.length > 1)
        .map((lot, l) => lot.map((i) => strokes(i, l + 1)).join(''))
        .join('')
    case 'T':
    case 'M':
      return p
        .map((a, i) => {
          const b = q(i + 1)
          const u = unit(a, b)
          const out = 17 * k
          const size = Math.max(13.2, 15 * k)
          const [x, y] = [(a.x + b.x) / 2 + u.y * out, (a.y + b.y) / 2 - u.x * out]
          return (
            oval(x, y, size * 0.74, size * 0.74, { fill: '#fff', ink: LANES[0], w: 2.4 * k }) +
            text(x, y, size, String(i + 1))
          )
        })
        .join('')
  }
}

// ── the small drawing on a question ──
/** KS-02: what it asks about, in 34 by 28, its middle at 0, 0. `threes`: it asks about triangles. */
export function glyph(ask: Ask, threes = false, ink = '#1463a8'): string {
  const w = 3.6
  const fill = '#fff'
  const dot = (x: number, y: number): string => oval(x, y, 3, 3, { fill: '#c2255c', w: 0 })
  switch (ask) {
    case 'P':
      return path('M-15 -6H15M-15 7H15', { ink, w: 4.4 })
    case 'D':
      return (
        path('M-9 -11H15M-15 11H9', { ink, w: 4 }) +
        path('M-9 -11L-15 11M15 -11L9 11', { ink: '#c2255c', w: 4 })
      )
    case 'R':
      return (
        path('M-11 -13V11', { ink, w: 4.4 }) +
        path('M-11 11H15', { ink: '#c2255c', w: 4.4 }) +
        path('M-11 3h8v8', { ink, w: 2.4 })
      )
    case 'S':
      return path('M-11 -13V11H15', { ink, w: 4.4 }) + path('M-11 2h9v9', { ink, w: 2.8 })
    case 'W':
      return (
        path('M-16 -11L-5 10H16', { ink, w: 4.4 }) + path('M-10 0.4Q1 -4 5 10', { ink, w: 2.8 })
      )
    case 'N':
      return path('M8 -13L-13 10H15', { ink, w: 4.4 }) + path('M-4 0.4Q1 3 1 10', { ink, w: 2.8 })
    case 'E':
      if (threes)
        return (
          path('M0 -13L14 11H-14Z', { fill, ink, w }) +
          path('M-11 -4l8 4.6M11 -4l-8 4.6M0 6.6v9', { ink: '#c2255c', w: 3 })
        )
      return (
        path('M-10 -10H10V10H-10Z', { fill, ink, w }) +
        path('M0 -14v8M0 6v8M-14 0h8M6 0h8', { ink: '#c2255c', w: 3 })
      )
    case 'I':
      return (
        path('M0 -13L12 12H-12Z', { fill, ink, w }) +
        path('M-10 -3.6l8 4M10 -3.6l-8 4', { ink: '#c2255c', w: 3 })
      )
    case 'T':
      return path('M0 -12L14 11H-14Z', { fill, ink, w }) + dot(-7, 0) + dot(7, 0) + dot(0, 11)
    case 'M':
      return (
        path('M0 -13L13 -3L8 11H-8L-13 -3Z', { fill, ink, w }) +
        dot(-6.5, -8) +
        dot(6.5, -8) +
        dot(10.6, 4) +
        dot(0, 11) +
        dot(-10.6, 4)
      )
  }
}
/** The peg that a card hangs by. */
export const peg = (x: number, y: number, k: number): string =>
  box(x - 4.4 * k, y - 9 * k, 8.8 * k, 19 * k, 2.6 * k, {
    fill: '#e9b876',
    ink: '#6e3c17',
    w: 2.2 * k,
  }) + path(`M${n(x - 4.4 * k)} ${n(y)}h${n(8.8 * k)}`, { ink: '#6e3c17', w: 2 * k })
