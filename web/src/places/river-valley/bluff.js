// The bluff that Eulerwick stands on, on World 4's map (specs/design/world-04/places.md §1), as plain numbers: a hill that rises gently
// from the west and ends in a white cliff over the sea. land.js puts the coast and the roads to it, and eulerwick.js draws it.
import { curve } from '../town/curves.js'

/** Its middle, and how high the town on it lies. */
export const BLUFF = { x: 17.2, z: -0.9, high: 0.75 }
/** A place on it, from its middle, and a way to go there. */
export const on = (u, v, ...d) => ({ p: [BLUFF.x + u, BLUFF.z + v], d })
/** One curve through some points, round and round. */
const round = (points, step) => {
  const n = points.length,
    all = points.map(([u, v], i) => {
      const [a, b] = [points[(i + n - 1) % n], points[(i + 1) % n]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return { ...on(u, v, (b[0] - a[0]) / l, (b[1] - a[1]) / l), bend: 0.36 }
    })
  return curve([...all, all[0]], step)
}
/** The edge of its level top, from the north round by the east. */
export const EDGE = round(
  [
    [0, -2.7],
    [1.55, -2.62],
    [2.52, -1.75],
    [2.66, -0.3],
    [2.24, 1],
    [1.5, 1.95],
    [0.2, 2.5],
    [-1.25, 2.2],
    [-2.35, 1.3],
    [-2.78, 0],
    [-2.6, -1.4],
    [-1.5, -2.42],
  ],
  0.12,
)
const inside = (x, z) => {
  let y = false
  for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) {
    const [a, b] = [EDGE[i].p, EDGE[j].p]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) y = !y
  }
  return y
}
/** How far a place is out from that edge. On the top it is nothing. */
export const offTop = (x, z) =>
  inside(x, z) ? 0 : Math.min(...EDGE.map(({ p }) => Math.hypot(p[0] - x, p[1] - z)))
/** How much of a cliff its side is, at a place on the edge: all of one toward the sea, and none on the land's side. */
export const sheer = ([x, z]) => {
  // 0 is east, 90 is south
  const a = (Math.atan2(z - BLUFF.z, x - BLUFF.x) * 180) / Math.PI,
    t = Math.max(0, Math.min(1, (70 - Math.abs(a - 8)) / 11))
  return t * t * (3 - 2 * t)
}

/**
 * The three lanes that go round the outside, past the Lighthouse, Skate Ramp and the Surveyor's Tent, and make one ring. The roads to
 * the town begin and end on it.
 */
export const SHELL = 0.11 // half a lane's width
export const ROUND = curve(
  [
    on(1.34, -1.18, 0.93, 0.37), // Lighthouse
    on(2.2, -0.05, 0.02, 1),
    on(0.72, 1.84, -1, 0.06), // Skate Ramp
    on(-1.3, 1.36, -0.75, -0.66),
    on(-1.82, 0.08, 0.47, -0.88), // Surveyor's Tent
    on(-1.28, -1.3, 0.6, -0.8),
    on(-0.3, -1.86, 1, 0.04),
    on(1.34, -1.18, 0.93, 0.37),
  ],
  0.06,
)
/** A road's beginning on that ring, square on and straight out from it. deg: 0 is east, 90 is south. */
export const fromRound = (deg, far) => {
  const t = (deg * Math.PI) / 180,
    off = ({ p }) => {
      const a = Math.atan2(p[1] - BLUFF.z, p[0] - BLUFF.x) - t
      return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
    },
    { p, d } = ROUND.reduce((a, b) => (off(b) < off(a) ? b : a))
  return { p: [p[0] + d[1] * far, p[1] - d[0] * far], d: [d[1], -d[0]] }
}
