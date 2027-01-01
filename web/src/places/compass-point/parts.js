import { ShapeUtils, Vector2 } from 'three'
import { ccw } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
// What Eulerwick's things share: its colors, and walls and strips that follow a line (specs/design/world-04/compass-point/eulerwick.md
// §2). Lines on the ground, the band of tiles and chalk are Fourfair's.
export { chalk, cut, rule, spot, tileRound } from '../fairgrounds/parts.js'

export const EW = {
  white: '#fffdf6',
  whiteS: '#efe7d6',
  whiteI: '#5a4a44',
  sea: '#4fa9d0',
  seaD: '#35839f',
  seaI: '#123f54',
  slate: '#5b7796',
  slateD: '#46607d',
  slateL: '#7391b0',
  slateI: '#1c2c3f',
  coral: '#f0785a',
  coralD: '#d65c3e',
  coralI: '#6b2212',
  brass: '#e8b23c',
  brassL: '#f7d06a',
  brassI: '#6e4606',
  teal: '#2f9c93',
  tealD: '#227e77',
  tealI: '#0d403c',
  orange: '#f28a35',
  orangeD: '#d06d1b',
  orangeI: '#6b3206',
  cream: '#fff6e0',
  creamD: '#ecdcb6',
  honey: '#f6c869',
  honeyD: '#e0a945',
  honeyI: '#734a0c',
  violet: '#8d63c9',
  violetI: '#321a5a',
  blue: '#3f7fcb',
  blueD: '#2f68ad',
  blueI: '#12305a',
  red: '#e4573d',
  redI: '#641709',
  yellow: '#fbc231',
  yellowI: '#7a4c05',
  green: '#5aa552',
  greenI: '#1d4a22',
  pink: '#f27fa0',
  pinkI: '#6b2036',
  shell: '#f7e6c6',
  shellL: '#bd9f72',
  grass: '#a5d48c',
  sand: '#f7e2ae',
  sandD: '#ecd093',
  wet: '#d9b981',
  sandL: '#c79f63',
  chalk: '#fffdf3',
  chalkS: '#f0e9d6',
  chalkD: '#dfd5bd',
  chalkL: '#ab9d80',
  iron: '#5f7480',
  ironI: '#26333c',
  rope: '#c99a5e',
  ropeI: '#6b4420',
  ink: '#4a2318',
}
export const WOOD = { c: C.wood, ink: C.woodI },
  PALE = { c: C.woodL, ink: C.woodI },
  WHITE = { c: EW.white, ink: EW.whiteI },
  BRASS = { c: EW.brass, ink: EW.brassI, w: 0.8 },
  IRON = { c: EW.iron, ink: EW.ironI }

/** A flat patch of any outline, lying at a height; holes: what is left out of it. Made for outlines as long as a town's lanes. */
export function fill(k, outline, y, c, holes = []) {
  const p = ccw(outline),
    h = holes.map((q) => [...ccw(q)].reverse()),
    all = [...p, ...h.flat()],
    flat = (p) => p.map(([x, z]) => new Vector2(x, z)),
    up = ([u, v, w]) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]) < 0
  return k.solid(
    all.map(([x, z]) => [x, y, z]),
    ShapeUtils.triangulateShape(flat(p), h.map(flat)).map((f) => (up(f.map((i) => all[i])) ? f : [...f].reverse())), // prettier-ignore
    { flat: 1, c },
  )
}

/** The flat stone before a door, level with the ground on both sides of it. */
export function sill(k, w, d = 0.56) {
  const p = [[-w / 2, 0.02], [w / 2, 0.02], [w / 2, d], [-w / 2, d]] // prettier-ignore
  k.floor(p, 0.012, '#efe4cc')
  k.path(p.map(([x, z]) => [x, 0.018, z]), '#8a7d63', 0.75, true) // prettier-ignore
}
/** One flat face, turned so that it looks the way `out` points, [x, y, z]. */
export function face3(k, p, out, c) {
  const [a, b, d] = p,
    [u, v] = [b.map((n, i) => n - a[i]), d.map((n, i) => n - a[i])],
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    on = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0,
    all = p.map((_, i) => i)
  return k.solid(p, [on ? all : all.reverse()], { flat: 1, c })
}
/** A line through places [x, y, z] of a strip: joins two rows of them, as long as each other, with flat faces that look `out(i)`. */
export function strip(k, a, b, out, c) {
  for (let i = 1; i < a.length; i++) {
    const p = [a[i - 1], a[i], b[i], b[i - 1]]
    if (Math.hypot(...p[0].map((v, m) => v - p[3][m])) < 1e-4) p.splice(3, 1)
    else if (Math.hypot(...p[1].map((v, m) => v - p[2][m])) < 1e-4) p.splice(2, 1)
    face3(k, p, typeof out === 'function' ? out(i) : out, typeof c === 'function' ? c(i) : c)
  }
}
/** A color between two others. */
export const blend = (a, b, t) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}` // prettier-ignore
/** The same numbers every time. */
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
