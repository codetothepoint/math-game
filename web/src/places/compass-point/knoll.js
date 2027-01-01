import { arch } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { KNOLL, before, inland } from './land.js'
import { EW, seeded } from './parts.js'
// The knoll on Eulerwick's headland (specs/design/world-04/compass-point/eulerwick.md §3): three bands of chalk with grass on top, its back
// at the very edge of the cliff, and a cave in its front. What is in the cave belongs to a game.

/** The cave's mouth. */
export const CAVE = { w: 2.3, h: 2.05 }
const N = 30
/** The outline of one band: round, but flat in front where the mouth is, and never out over the cliff. */
function outline(r, front, seed) {
  const C0 = [0, -3.5],
    p = []
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2
    let d = r * (1 + 0.06 * Math.sin(t * 3 + seed) + 0.035 * Math.sin(t * 7 + seed * 2))
    const at = () => [C0[0] + Math.sin(t) * d * 1.1, Math.min(front, C0[1] + Math.cos(t) * d)]
    while (d > 1 && inland(...before(KNOLL, ...at())) < 0.12) d -= 0.05
    p.push(at())
  }
  return p
}
export const BANDS = [
  { r: 4.3, y0: 0, y1: 1, c: EW.chalkS, front: 0 },
  { r: 4, y0: 1, y1: 1.95, c: EW.chalk, front: -0.06 },
  { r: 3.66, y0: 1.95, y1: 2.8, c: EW.chalkS, front: -0.16 },
]

export function buildKnoll(town) {
  const { zone, put, spotFrame, out, vol } = town,
    k = zone(),
    q = seeded(509),
    f = spotFrame(KNOLL.x, KNOLL.z, KNOLL.a, 0),
    ink = '#8a7d63'
  put(f, () => {
    BANDS.forEach(({ r, y0, y1, c, front }, j) => {
      const p = outline(r, front, j + 1),
        // flat on top: a flat floor would be out of sight, but for the ledge
        foot = p.map(([u, v]) => [u * 1.02, v])
      k.solid(
        [...foot.map(([u, v]) => [u, y0, v]), ...p.map(([u, v]) => [u, y1, v])],
        [
          ...p.map((_, i) => [i, (i + 1) % N, N + ((i + 1) % N), N + i]),
          p.map((_, i) => N + i),
        ],
        { c: (i) => (i === N ? '#fffdf3' : i % 3 === 1 ? EW.chalk : c), ink, w: 0.9 },
      )
      // the lines the sea once left in it
      for (const y of [0.36, 0.7]) k.path(p.map(([u, v]) => [u * 1.012, y0 + (y1 - y0) * y, v + (v > front - 0.01 ? 0.012 : (v + 3.5) * 0.012)]), '#d6ccb2', 0.5, true) // prettier-ignore
    })
    // the grass on top: a low round of it, in two steps, with tongues over the edge
    const top = outline(3.78, -0.02, 3)
    k.solid(
      [...top.map(([u, v]) => [u, 2.76, v]), ...top.map(([u, v]) => [u * 0.9, 3.02, -3.5 + (v + 3.5) * 0.9]), ...top.map(([u, v]) => [u * 0.5, 3.36, -3.5 + (v + 3.5) * 0.5])], // prettier-ignore
      [
        ...[0, 1].flatMap((j) => top.map((_, i) => [j * N + i, j * N + ((i + 1) % N), (j + 1) * N + ((i + 1) % N), (j + 1) * N + i])), // prettier-ignore
        top.map((_, i) => 2 * N + i),
      ],
      { c: (i) => (i < N ? '#8fc578' : '#a5d48c'), ink: C.leafI, smooth: 1 },
    )
    top.forEach((a, i) => {
      const b = top[(i + 1) % N],
        l = 0.14 + q() * 0.26,
        m = [0, 1].map((e) => (a[e] + b[e]) / 2),
        o = [(m[0] / 3.8) * 0.06, ((m[1] + 3.5) / 3.8) * 0.06]
      const p = [[a[0], 2.78, a[1]], [a[0] * 0.7 + b[0] * 0.3 + o[0], 2.78 - l, a[1] * 0.7 + b[1] * 0.3 + o[1]], [a[0] * 0.3 + b[0] * 0.7 + o[0], 2.78 - l * 0.8, a[1] * 0.3 + b[1] * 0.7 + o[1]], [b[0], 2.78, b[1]]] // prettier-ignore
      k.solid(p, [[0, 1, 2, 3], [3, 2, 1, 0]], { flat: 1, c: '#8fc578' }) // prettier-ignore
      k.path(p, C.leafI, 0.55)
    })
    // the mouth, with a rim of flints round it and the dark inside
    const { w, h } = CAVE
    k.slab(arch(w + 0.5, h + 0.28, 12), -0.3, 0.07, { c: '#e6ddc6', ink })
    k.face(arch(w, h, 12), 0.075, '#3a2b3f')
    k.face(arch(w * 0.72, h * 0.78, 12), 0.079, '#271b2e')
    k.face([[-w / 2, 0], [w / 2, 0], [w * 0.34, 0.3], [-w * 0.34, 0.3]], 0.083, '#6b5a5e') // prettier-ignore
    k.path(arch(w, h, 12).map((p) => [...p, 0.085]), ink, 0.9, true) // prettier-ignore
    for (const [u, v, s] of [[-1.9, 0.35, 0.34], [1.85, 0.3, 0.3], [2.5, 0.1, 0.22], [-2.6, -0.05, 0.26]]) k.ball(u, s * 0.3, v, s, { c: '#f4eedd', ink, n: 8, m: 5, sy: 0.7, sx: 1.2 }) // prettier-ignore
    for (const [u, v, s] of [[-1.5, -2.6, 0.5], [1.3, -3.6, 0.42]]) {
      // gorse on top
      k.ball(u, 3.34, v, s, { c: '#5f9a4c', ink: C.leafI, n: 8, m: 5, sy: 0.8 })
      for (let i = 0; i < 9; i++) k.ball(u + Math.cos(i * 2.4) * s * 0.66, 3.5 + Math.sin(i * 5) * 0.12 + 0.1, v + Math.sin(i * 2.4) * s * 0.6, 0.08, { c: EW.yellow, ink: '#9a6a10', n: 5, m: 3, w: 0.45 }) // prettier-ignore
    }
  })
  for (const [u, v, r] of [
    [0, -3.5, 3.8],
    [-2.6, -2.2, 2.1],
    [2.6, -2.2, 2.1],
    [0, -1.6, 1.6],
    [-1.9, 0.35, 0.36],
    [1.85, 0.3, 0.33],
  ]) {
    const [x, z] = f.w(u, v)
    out.solids.push({ x, z, r, of: KNOLL })
  }
  vol(f, -3.6, 3.6, -6.6, -0.2, 0, 2.9)
}
