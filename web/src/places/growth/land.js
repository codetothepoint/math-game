// The lie of Halflife Hollow (specs/design/world-09/growth/halflife-hollow.md §3), as plain numbers. x runs east, z runs south, and
// (0, 0) is where its spiral would end if it ever did. Everything is counted in places along the one road.
import { frameAt } from '../town/parts.js'

/** The usual view looks north. */
export const YAW = 0
const DEG = Math.PI / 180
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t

/** Place 0 is so far from the middle, and four places on is always half as far. */
export const R0 = 32
/** One time round is so many places, at 75 degrees a place. */
export const TURN = 360 / 75
/** From the rim down to the floor. */
export const DROP = 4.7
/** The road: where it starts, on the rim; where it is down; and where the path it becomes comes to the glasshouse's door. */
export const START = -1.1,
  DOWN = 7.2,
  END = 10.36
/** Between these two places the road is its spiral. Before, it comes in from the cable car's platform, and after, it turns to the door. */
export const JOIN = -0.95,
  LAST = 9.7
export const FLOOR = -DROP
/** How far from the middle a place is, and the way to it from there. */
export const reach = (i) => R0 * 2 ** (-i / 4)
export const angle = (i) => (75 * i - 150) * DEG
/** How high the road is at a place: down by the same amount for every place. */
export const level = (i) => -DROP * clamp(i / DOWN, 0, 1)
/** Half the road's width. */
export const half = (i) =>
  i < 7 ? lerp(1.75, 1.2, clamp(i / 7, 0, 1)) : lerp(1.2, 0.8, clamp((i - DOWN) / 1.4, 0, 1))
/** A spot by the road: dr further out than its middle. */
export const beside = (i, dr = 0) => {
  const [r, t] = [reach(i) + dr, angle(i)]
  return [Math.cos(t) * r, -Math.sin(t) * r]
}

/** A smooth line through [place, distance] pairs. */
const line = (knots) => {
  const slope = knots.map((_, k) => {
    const [a, b] = [knots[Math.max(0, k - 1)], knots[Math.min(knots.length - 1, k + 1)]]
    return (b[1] - a[1]) / (b[0] - a[0])
  })
  return (i) => {
    let k = 0
    while (k < knots.length - 2 && i > knots[k + 1][0]) k++
    const [[a, p], [b, q]] = [knots[k], knots[k + 1]],
      h = b - a,
      t = clamp((i - a) / h, 0, 1),
      [t2, t3] = [t * t, t * t * t]
    return (
      p * (2 * t3 - 3 * t2 + 1) +
      slope[k] * h * (t3 - 2 * t2 + t) +
      q * (3 * t2 - 2 * t3) +
      slope[k + 1] * h * (t3 - t2)
    )
  }
}
/** The wall under the rim, as far as the top of the walk along it. */
export const rim = line([
  [0, 40.4],
  [1, 35.8],
  [2, 32.8],
  [2.6, 33.6],
  [3, 34.2],
  [3.2, 33.7],
  [3.5, 32.4],
  [3.85, 30.8],
])
/**
 * And the wall between each turn of the road and the next one in: a spiral as well. From the walk along the rim (WALK) it runs down
 * to the floor's own wall, which ends where the road does, a whole turn after place 7.2.
 */
export const wall = line([
  [3, 31.1],
  [3.2, 31.1],
  [3.5, 29.8],
  [3.85, 28.2],
  [4.1, 27],
  [4.4, 25],
  [4.8, 22.8],
  [5.4, 19.5],
  [6, 17.9],
  [7, 16.4],
  [7.8, 14],
  [8.8, 10.4],
  [9.4, 8.2],
  [9.8, 7.3],
  [10.2, 6.9],
  [10.5, 6],
  [10.8, 4.9],
  [11.3, 4.8],
  [11.7, 6.1],
  [12, reach(DOWN) - half(DOWN)],
])

/** The middle of a front that stands dr from the road's middle, turned this share of the way toward the road. */
const front = (i, dr, share) => {
  const [x, z] = beside(i, dr),
    a = dr > 0 ? Math.atan2(-x, -z) : Math.atan2(x, z)
  return frameAt(x, z, a * share, 0)
}
/** Where each stall stands: its place along the road, and how far from the road's middle its front is (inward is less than 0). */
export const STALLS = {
  luthier: { i: 0, f: front(0, -3.8, 0.38) },
  print: { i: 0.72, f: front(0.72, -4.1, 0.4) },
  savings: { i: 2, f: front(2, 4.6, 0.55) },
  culture: { i: 3, f: front(3, 7.4, 0.4) },
  timber: { i: 4, f: front(4, 4.8, 0.42) },
  rumor: { i: 5.1, f: front(5.1, -2.5, 0.6) },
  seeds: { i: 6.02, f: front(6.06, -1.8, 1) },
  studio: { i: 7, f: front(7, 2.8, 0.52) },
}
/** Its terrace: level with the green at its east end, where it runs out into it, and so only a hand higher than the road at its door. */
export const TERRACE = { y: -1.75, x0: -9.2, x1: 6.9, z1: 3.5, fade: 2.4 }
/** The way up to it, in front of the door. */
export const RAMP = { x0: 0.7, x1: 4.5, z0: TERRACE.z1, z1: 6 }
/** The walk down from the rim to the terrace, along the wall: a second way, for whoever has come by cable car. */
export const WALK = { i0: 3, down: 3.27, i1: 3.85 }
const walk = (i) => TERRACE.y * (1 - clamp((i - WALK.down) / (WALK.i1 - WALK.down), 0, 1))

/** Which place of the outermost turn lies that way from the middle. */
export const placeAt = (x, z) => {
  const i = (Math.atan2(-z, x) / DEG + 150) / 75
  return i - TURN * Math.floor((i - START) / TURN)
}
/** The ground without the terrace. */
function ground(r, i) {
  if (i >= 0) {
    if (r > rim(i)) return 0
    if (i > WALK.i0 && r > wall(i)) return walk(i)
  }
  const j = i + TURN
  if (r > wall(j)) return j < WALK.i1 && r < rim(j) ? walk(j) : level(i)
  return j > DOWN ? FLOOR : r > wall(j + TURN) ? level(j) : FLOOR
}
const { culture } = STALLS,
  [cc, cs] = [Math.cos(culture.f.a), Math.sin(culture.f.a)]
export function height(x, z) {
  const r = Math.hypot(x, z),
    i = placeAt(x, z)
  if (r > 19 && r < 36 && i > 2.4 && i < 3.6) {
    const [dx, dz] = [x - culture.f.x, z - culture.f.z],
      [u, v] = [dx * cc - dz * cs, dx * cs + dz * cc]
    if (u > TERRACE.x0 && u < TERRACE.x1 && v < TERRACE.z1 && r < rim(i))
      return lerp(TERRACE.y, ground(r, i), clamp((u - TERRACE.x1) / TERRACE.fade + 1, 0, 1))
    if (u > RAMP.x0 && u < RAMP.x1 && v >= RAMP.z0 && v < RAMP.z1)
      return lerp(TERRACE.y, ground(r, i), (v - RAMP.z0) / (RAMP.z1 - RAMP.z0))
  }
  return ground(r, i)
}

/** The land as the view goes over it: the same hollow without its walls, so that nothing jumps where one is passed over. */
export const lie = (() => {
  const S = 0.5,
    N = 200,
    M = N / 2
  let g = null
  const make = () => {
    g = Float32Array.from({ length: N * N }, (_, k) =>
      height(((k % N) - M) * S, (Math.floor(k / N) - M) * S),
    )
    // each spot takes the middle of those beside it, twice each way
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [1, 0],
      [0, 1],
    ]) {
      const from = g
      g = from.map((_, k) => {
        let sum = 0
        for (let n = -3; n < 4; n++)
          sum +=
            from[
              clamp(Math.floor(k / N) + dz * n, 0, N - 1) * N + clamp((k % N) + dx * n, 0, N - 1)
            ]
        return sum / 7
      })
    }
  }
  return (x, z) => {
    if (!g) make()
    const [u, v] = [x, z].map((p) => clamp(p / S + M, 0, N - 1.001)),
      [a, b] = [Math.floor(u), Math.floor(v)],
      row = (z) => lerp(g[z * N + a], g[z * N + a + 1], u - a)
    return lerp(row(b), row(b + 1), v - b)
  }
})()

/**
 * Where the cable car stops: at the end of the road. Its own x runs back up the line and its z faces the town. r: how far it is from
 * the middle, a little nearer than the road there, so that the road comes to the end of its platform and not to a corner.
 */
export const STOP = (() => {
  const i = START - 0.09,
    r = reach(i) - 0.7,
    [x, z] = beside(i, r - reach(i)),
    a = Math.atan2(-x, -z)
  return { i, r, f: frameAt(x, z, a, 0), w: 4.4, back: -2.3 }
})()
/** How far from the middle anyone goes: over the rim and a little way round it. */
export const EDGE = 43
export const GRID = { x0: -EDGE - 1, z0: -EDGE - 1, nx: (EDGE + 1) * 8 + 1, nz: (EDGE + 1) * 8 + 1 }
/** Past the edge, or where the cable car hangs. The walls are in the way as everything solid is (./ground.js). */
export const blocked = (x, z, m) => {
  if (Math.hypot(x, z) > EDGE - m) return true
  const { f, w, back } = STOP,
    [c, s] = [Math.cos(f.a), Math.sin(f.a)],
    [dx, dz] = [x - f.x, z - f.z],
    [u, v] = [dx * c - dz * s, dx * s + dz * c]
  return Math.abs(u) < w / 2 + 0.3 + m && v < back + m && v > back - 4
}

/** The small hillside under the rim, where the gates and gardens of Share the water are (./games/share-water.js): the middle of it. */
export const HILLSIDE = { x: 24.5, z: -17.1, a: -0.12 }

/** The glasshouse at the heart: its middle, and how wide it is from there. Its door faces south. */
export const GLASS = { x: -0.2, z: -2.5, r: 4 }
/** Where one stands at its door. */
export const AT_GLASS = [GLASS.x, GLASS.z + GLASS.r + 2]
/** A good open spot, on the road at the foot of the Culture Room's ramp. */
export const SQUARE = beside(2.95).map((v) => Math.round(v * 100) / 100)
