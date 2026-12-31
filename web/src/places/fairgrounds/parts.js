import { ShapeUtils, Vector2 } from 'three'
import { ccw } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { arcOf } from './land.js'
// What Fourfair's things share: its colors, flat shapes of any outline, the band of tiles, what is chalked by a door, posts and fences
// (specs/design/world-04/fairgrounds/fourfair.md §2).

export const FAIR = {
  red: '#e4573d',
  redD: '#c8412a',
  redI: '#641709',
  blue: '#3f7fcb',
  blueD: '#2f68ad',
  blueI: '#12305a',
  yellow: '#fbc231',
  yellowD: '#e3a51c',
  yellowI: '#7a4c05',
  teal: '#2f9c93',
  tealD: '#227e77',
  tealI: '#0d403c',
  cream: '#fff6e0',
  creamD: '#ecdcb6',
  purple: '#8d63c9',
  purpleD: '#7048a8',
  purpleI: '#321a5a',
  brass: '#e8b23c',
  brassL: '#f7d06a',
  brassI: '#6e4606',
  sand: '#f6e3b9',
  sandL: '#cfa873',
  soil: '#9a6a42',
  soilI: '#5a3518',
  hay: '#e8bf5e',
  hayL: '#f8dc8c',
  hayI: '#8a5c17',
  rope: '#c99a5e',
  ropeI: '#6b4420',
  ink: '#4a2318',
}
/** The four colors of the tile band that every town of Tessera has. */
export const BAND = ['#2f9c93', '#fff3d9', '#d95b45', '#fbc84a']
/** What the flags on a string are, one after another. */
export const FLAGS = [FAIR.red, FAIR.yellow, FAIR.teal, FAIR.blue]

/** A flat patch of any outline, lying on the ground, at a height; holes: what is left out of it. */
export function fill(k, outline, y, c, holes = []) {
  const flat = (p) => p.map(([x, z]) => new Vector2(x, z)),
    p = ccw(outline),
    h = holes.map((q) => [...ccw(q)].reverse()),
    faces = ShapeUtils.triangulateShape(flat(p), h.map(flat))
  return k.solid(
    [...p, ...h.flat()].map(([x, z]) => [x, y, z]),
    faces.map(([a, b, d]) => {
      const all = [...p, ...h.flat()],
        [u, v, w] = [all[a], all[b], all[d]],
        up = (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]) < 0
      return up ? [a, b, d] : [d, b, a]
    }),
    { flat: 1, c },
  )
}
/** A line lying on the ground. */
export const rule = (k, p, y, c, w = 0.6, close = false) =>
  k.path(
    p.map(([x, z]) => [x, y, z]),
    c,
    w,
    close,
  )
/** A round patch, with a line round it. */
export function spot(k, x, z, r, y, c, ink, w = 0.6, n = 40) {
  const p = arcOf(x, z, r, 0, Math.PI * 2, n).slice(1)
  fill(k, p, y, c)
  if (ink) rule(k, p, y + 0.005, ink, w, true)
}

/**
 * A flat outline of any shape, pushed back in z from z1 to z0, as the kit's slab is for one whose corners all go out.
 */
export function cut(k, outline, z0, z1, { c, sc = c, ink, w = 0.85 }) {
  const p = ccw(outline),
    n = p.length,
    faces = ShapeUtils.triangulateShape(
      p.map(([x, y]) => new Vector2(x, y)),
      [],
    ).map(([a, b, d]) =>
      (p[b][0] - p[a][0]) * (p[d][1] - p[a][1]) > (p[b][1] - p[a][1]) * (p[d][0] - p[a][0])
        ? [a, b, d]
        : [d, b, a],
    ),
    sides = p.map((_, i) => [(i + 1) % n, i, n + i, n + ((i + 1) % n)])
  return k.solid(
    [...p.map(([x, y]) => [x, y, z1]), ...p.map(([x, y]) => [x, y, z0])],
    [...faces, ...faces.map((f) => f.map((i) => i + n).reverse()), ...sides],
    { ink, w, c: (i) => (i < faces.length * 2 ? c : sc) },
  )
}

/** The band of four-color tiles, round a middle: r to its inner edge. */
export function tileRound(k, x, z, r, y) {
  const n = Math.round((r * Math.PI * 2) / 0.27 / 4) * 4
  fill(k, arcOf(x, z, r + 0.31, 0, Math.PI * 2, 72).slice(1), y, '#7a5a3c')
  for (let i = 0; i < n; i++) {
    const at = (t, d) => {
      const a = ((i + t) / n) * Math.PI * 2
      return [x + Math.cos(a) * d, z + Math.sin(a) * d]
    }
    k.floor(
      [at(0.06, r + 0.04), at(0.94, r + 0.04), at(0.94, r + 0.27), at(0.06, r + 0.27)],
      y + 0.004,
      BAND[i % 4],
    )
  }
}

/** What is chalked on the sign by a door: short lines, one over another. */
export const chalk = (lines) => (c, w, h) => {
  const font = (s) => (c.font = `700 ${s}px Kalam, "Comic Sans MS", cursive`)
  c.fillStyle = '#fffaf0'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  // all its lines are as big as the longest of them allows
  const size = h * 0.25
  font(size)
  font(size * Math.min(1, ...lines.map((t) => (w * 0.88) / c.measureText(t).width)))
  lines.forEach((t, i) => c.fillText(t, w / 2, h * (0.5 + (i - (lines.length - 1) / 2) * 0.27)))
}

/** A wooden fence through some points: posts and two rails. It is solid. */
export function fence(town, k, p, { c = C.white, ink = C.woodI, h = 0.72, step = 1.15 } = {}) {
  p.slice(1).forEach((b, i) => {
    const a = p[i],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(L / step)),
      turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
    town.out.solids.push({
      ...{ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w: L / 2, d: 0.08, a: turn },
      fence: true,
    })
    for (let j = 0; j <= n; j++) {
      if (j === n && i < p.length - 2) continue
      const [x, z] = [0, 1].map((m) => a[m] + ((b[m] - a[m]) * j) / n)
      k.push().move(x, 0, z).ry(turn)
      k.box(0, 0, 0, 0.15, h + 0.12, 0.13, { c, ink, w: 0.75, edge: 0 })
      k.pop()
    }
    for (const y of [0.34, 0.8])
      k.rod([a[0], h * y, a[1]], [b[0], h * y, b[1]], 0.045, 4, { c, ink, w: 0.65 })
  })
}
/** A square bale of hay with its strings, w long. */
export function bale(k, x, y, z, a = 0, w = 0.92) {
  k.push().move(x, y, z).ry(a)
  k.box(0, 0, 0, w, 0.46, 0.52, { c: FAIR.hay, tc: FAIR.hayL, ink: FAIR.hayI, w: 0.85 })
  for (const u of [-w / 4, w / 4]) {
    k.seg([u, 0.464, -0.26], [u, 0.464, 0.26], '#a9743a', 0.55)
    for (const s of [-1, 1]) k.seg([u, 0, s * 0.264], [u, 0.46, s * 0.264], '#a9743a', 0.55)
  }
  for (const [u, v] of [[-0.3, 0.1], [0.05, -0.12], [0.33, 0.07]]) k.seg([u, 0.466, v], [u + 0.12, 0.466, v + 0.05], FAIR.hayI, 0.35) // prettier-ignore
  k.pop()
}
