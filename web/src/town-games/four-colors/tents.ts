// Four colors' pieces (specs/games/w04-fairgrounds.md FF-101 to FF-104): tents seen from above, pots, a brush, and what is behind.
import { box as rect, INK, line, oval, path } from '../draw.ts'
import { lawn, n } from '../fair.ts'
import { fill } from '../scene.ts'
import type { View } from '../stage.ts'

export type Spot = readonly [x: number, y: number]
/** Each paint: its canvas in light and shade, its darkest, its name, its mark. */
export const PAINTS = [
  ['#f0694f', '#d9482f', '#8f2413', 'Red', 'heart'],
  ['#4f97de', '#2f74bd', '#174477', 'Blue', 'square'],
  ['#ffd85a', '#f0b424', '#8f6206', 'Yellow', 'triangle'],
  ['#5fbd6c', '#3b9850', '#1c5a2c', 'Green', 'diamond'],
] as const
const BARE = ['#fffdf6', '#dfcfae', '#a8987a'] as const

/** The mark of a paint, about 26 across. */
export function mark(color: number, x: number, y: number, k = 1): string {
  const look = { fill: '#fffdf6', w: 4.5 }
  const d = [
    'M0 13C-24 -3 -12 -19 0 -7C12 -19 24 -3 0 13Z',
    'M-11 -11H11V11H-11Z',
    'M0 -13L14 11H-14Z',
    'M0 -15L13 0L0 15L-13 0Z',
  ][color]
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${path(d ?? '', look)}</g>`
}

/** The same shape with every side moved in by so much; its middle is at 0, 0. */
function inset(corners: readonly Spot[], by: number): Spot[] {
  // each side as a line: which way it faces from the middle, and how far off it is
  const sides = corners.map(([ax, ay], i): readonly [number, number, number] => {
    const [bx, by] = corners[(i + 1) % corners.length] as Spot
    const long = Math.hypot(bx - ax, by - ay) || 1
    const [x, y] = [(by - ay) / long, (ax - bx) / long]
    const d = x * ax + y * ay
    return d < 0 ? [-x, -y, -d] : [x, y, d]
  })
  return sides.map(([x, y, d], i): Spot => {
    const [u, v, e] = sides[(i + sides.length - 1) % sides.length] as readonly [number, number, number] // prettier-ignore
    const k = x * v - y * u || 1e-6
    const [p, q] = [d - by, e - by]
    return [(p * v - q * y) / k, (x * q - u * p) / k]
  })
}

/** How far inside a roof a place is from the nearest of its sides; less than nothing outside it. */
export function inside(corners: readonly Spot[], [x, y]: Spot): number {
  const turn = Math.sign(
    corners.reduce((sum, [ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % corners.length] as Spot
      return sum + ax * by - bx * ay
    }, 0),
  )
  return Math.min(
    ...corners.map(([ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % corners.length] as Spot
      const long = Math.hypot(bx - ax, by - ay) || 1
      return (turn * ((bx - ax) * (y - ay) - (by - ay) * (x - ax))) / long
    }),
  )
}

/** A roof's outline with its corners rounded off: each corner's beginning, tip and end. */
type Corner = readonly [from: Spot, tip: Spot, to: Spot]
function rounded(corners: readonly Spot[], by: number): Corner[] {
  const all = inset(corners, by)
  return all.map((c, i): Corner => {
    const part = (to: Spot): Spot => {
      const long = Math.hypot(to[0] - c[0], to[1] - c[1]) || 1
      const t = Math.min(0.42, 20 / long)
      return [c[0] + (to[0] - c[0]) * t, c[1] + (to[1] - c[1]) * t]
    }
    const [before, after] = [all[(i + all.length - 1) % all.length], all[(i + 1) % all.length]]
    return [part(before ?? c), c, part(after ?? c)]
  })
}
const at = ([x, y]: Spot, k = 1): string => `${n(x * k)} ${n(y * k)}`
const between = (a: Spot, b: Spot): Spot => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const round = (all: readonly Corner[], k = 1): string =>
  `${all.map(([p, c, q], i) => `${i ? 'L' : 'M'}${at(p, k)}Q${at(c, k)} ${at(q, k)}`).join('')}Z`
/** How far a roof stops short of the line it shares with the next: their outlines are one. */
const EDGE = 1.6
/** All of a tent's roof, for the light on it while a brush is over it. */
export const roofOf = (corners: readonly Spot[]): string => round(rounded(corners, EDGE))

/** A tent from above: one sloping face of canvas to each side, a hem all round, and the cap where they meet under the pole. The pole
 *  is at 0, 0. */
export function tent(corners: readonly Spot[], color: number | null): string {
  const [light, dark, ink] = color === null ? BARE : (PAINTS[color] ?? BARE)
  const all = rounded(corners, EDGE)
  const tips = all.map(([p, c, q]) => between(between(p, c), between(c, q)))
  const faces = all.map(([, c, q], i) => {
    const [p2, c2] = all[(i + 1) % all.length] as Corner
    const [m, m2] = [tips[i] as Spot, tips[(i + 1) % all.length] as Spot]
    const face = `M0 0L${at(m)}Q${at(between(c, q))} ${at(q)}L${at(p2)}Q${at(between(p2, c2))} ${at(m2)}Z`
    // which way it slopes: toward the sun, up and to the left, or away
    const [x, y] = between(m, m2)
    const sun = -(x * 0.55 + y * 0.84) / (Math.hypot(x, y) || 1)
    return path(face, { fill: sun > 0 ? `rgba(255,255,255,${(sun * 0.32).toFixed(2)})` : `rgba(80,35,10,${(-sun * 0.24).toFixed(2)})`, w: 0 }) // prettier-ignore
  })
  const ridges = tips.map((m) => `M0 0L${at(m, 0.97)}`).join('')
  const hem = round(rounded(corners, EDGE + 7))
  const cap = Array.from({ length: 16 }, (_, i): Spot => {
    const [a, r] = [(i / 16) * Math.PI * 2, i % 2 ? 19 : 22]
    return [Math.cos(a) * r, Math.sin(a) * r * 0.92]
  })
  return (
    path(round(all), { fill: light, w: 0 }) +
    faces.join('') +
    // the hem, striped as on a fair's tents
    path(hem, { ink: dark, w: 9 }) +
    `<path d="${hem}" fill="none" stroke="#fffdf6" stroke-width="9" stroke-dasharray="13 13"/>` +
    path(ridges, { ink, w: 3.5 }) +
    path(round(all), { w: 5.5 }) +
    oval(5, 8, 23, 20, { fill: 'rgba(60,25,10,.25)', w: 0 }) +
    path(line(cap), { fill: dark, w: 4 })
  )
}
/** A tent's pole with its small flag, `up` as far as it has gone when all is done. */
export function pole(up: number, wave = 0): string {
  const high = 34 + 24 * up
  const k = 0.86 + 0.24 * up
  return (
    path(`M3 3l${n(high * 0.5)} ${n(high * 0.36)}`, { ink: 'rgba(60,25,10,.28)', w: 6 }) +
    path(`M0 0V${n(-high)}`, { w: 7.5 }) +
    path(`M0 0V${n(-high)}`, { ink: '#f3d39a', w: 3 }) +
    `<g transform="translate(1 ${n(-high)}) scale(${k.toFixed(2)})">${path(`M0 -2q14 ${n(-4 + wave * 5)} 20 ${n(3 - wave * 2)}t20 ${n(5 + wave * 3)}q-11 6 -19 8t-21 ${n(4 - wave * 3)}Z`, { fill: '#fffaf0', w: 4.5 })}</g>` + // prettier-ignore
    oval(0, 0, 6.5, 6, { fill: '#fbc231', w: 4 })
  )
}
/** The lock on a tent that keeps its color (FF-103), its middle at 0, 0, about 28 high. */
export const lock = (x: number, y: number, k = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${
    path('M-7 -3V-8A7 7 0 0 1 7 -8V-3', { w: 9.5 }) +
    path('M-7 -3V-8A7 7 0 0 1 7 -8V-3', { ink: '#cfd8df', w: 4 }) +
    rect(-12, -4, 24, 18, 5, { fill: '#fbc231', w: 4 }) +
    oval(0, 3, 2.6, 2.6, { fill: INK, w: 0 }) +
    path('M0 4V8', { w: 3 })
  }</g>`

/** A pot of paint, its bottom on 0, 0, about 84 high and 84 wide. */
export function pot(color: number, brushIn: boolean): string {
  const [light, dark] = PAINTS[color] ?? PAINTS[0]
  return (
    (brushIn ? `<g transform="translate(16 -66) rotate(24)">${brush(color)}</g>` : '') +
    path('M-37 -66L-31 -6Q0 5 31 -6L37 -66Z', { fill: '#dfe6ec', w: 5 }) +
    path('M-28 -52L-24 -10', { ink: '#ffffff', w: 6 }) +
    oval(0, -66, 38, 12, { fill: '#b9c4ce', w: 5 }) +
    (brushIn
      ? path('M-31 -66A31 8 0 0 0 31 -66', { fill: dark, w: 0 }) +
        path('M-31 -65A31 8.500 0 0 0 31 -65Q0 -60 -31 -65Z', { fill: light, w: 0 })
      : oval(0, -65, 31, 8, { fill: light, w: 0 })) +
    // it has run over
    path('M-34 -60q3 15 8 15t5 -10q3 6 7 6t6 -7Z', { fill: light, w: 3.5 }) +
    mark(color, 3, -26, 1.15)
  )
}
/** A brush, its wet end at 0, 0, its handle up. */
export function brush(color: number): string {
  const [light, , ink] = PAINTS[color] ?? PAINTS[0]
  return (
    path('M-5 -40L-6 -92Q0 -100 6 -92L5 -40Z', { fill: '#e6a65c', w: 4.5 }) +
    path('M-10 -42H10V-26H-10Z', { fill: '#cfd8df', w: 4.5 }) +
    path('M-11 -27H11Q14 -8 0 3Q-14 -8 -11 -27Z', { fill: light, w: 4.5 }) +
    path('M-4 -20q0 8 3 14', { ink, w: 2.5 })
  )
}

/** The seam between two that match: a zigzag with a "!" on it (FF-102). */
export function zigzag(a: Spot, b: Spot, k = 1): string {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const long = Math.hypot(dx, dy)
  const many = Math.max(5, Math.round(long / 15) | 1)
  const at = (i: number): Spot => {
    const [t, s] = [i / many, i === 0 || i === many ? 0 : i % 2 ? 10 : -10]
    return [a[0] + dx * t - (dy / long) * s, a[1] + dy * t + (dx / long) * s]
  }
  const d = line(Array.from({ length: many + 1 }, (_, i) => at(i)), false) // prettier-ignore
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return (
    path(d, { w: 18 }) +
    path(d, { ink: '#fffdf6', w: 9 }) +
    `<g transform="translate(${n(mx)} ${n(my)}) scale(${k.toFixed(2)})">` +
    oval(0, 0, 21, 21, { fill: '#fffdf6', w: 5 }) +
    path('M-4.500 -12H4.500L3 3H-3Z', { fill: '#d3372a', ink: '#d3372a', w: 2 }) +
    oval(0, 10, 3.6, 3.6, { fill: '#d3372a', w: 0 }) +
    '</g>'
  )
}

/** Behind it: the tiled map on its wall, the flower bed at its foot, and the lawn. The wall's foot is at `y`. */
export function behind(v: View, y: number): string {
  const [x, w] = [v.left - 10, v.right - v.left + 20]
  const pale = ['#f6b9ab', '#b3cdea', '#fde3a0', '#b8dfb4']
  const step = 74
  const top = v.top - 10
  const tiles = Array.from({ length: Math.ceil(w / step) + 1 }, (_, i) =>
    Array.from({ length: Math.ceil((y - top) / 62) + 1 }, (_, j) => {
      const jig = (a: number, b: number): number => ((Math.abs(Math.sin(a * 12.9 + b * 78.2)) * 437) % 1) * 26 - 13 // prettier-ignore
      const at = (a: number, b: number): Spot => [x + a * step + jig(a, b) - 20, y - 18 - b * 62 + (b ? jig(b, a) : 0)] // prettier-ignore
      return path(line([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]), {
        fill: pale[(i + (j % 2) * 2) % 4] ?? '',
        ink: '#fffaf0',
        w: 6,
      })
    }).join(''),
  ).join('')
  const flowers = Array.from({ length: Math.ceil(w / 46) }, (_, i) => {
    const [fx, fy] = [x + i * 46 + ((i * 17) % 20), y + 6 + ((i * 7) % 12)]
    const c = ['#f7c3d0', '#fff3c2', '#d9c6ee', '#ffffff'][i % 4] ?? ''
    return (
      [0, 1, 2, 3, 4]
        .map((k) =>
          oval(fx + Math.cos(k * 1.257) * 8, fy + Math.sin(k * 1.257) * 8, 6, 6, { fill: c, w: 0 }),
        ) // prettier-ignore
        .join('') + oval(fx, fy, 5, 5, { fill: '#f2cf6b', w: 0 })
    )
  }).join('')
  return (
    lawn(v, y - 4) +
    fill(v, '#fffaf0', top, y - 10) +
    tiles +
    rect(x, y - 18, w, 14, 0, { fill: '#e8c79a', w: 0 }) +
    rect(x, y - 6, w, 34, 0, { fill: '#a5d48b', w: 0 }) +
    flowers
  )
}
