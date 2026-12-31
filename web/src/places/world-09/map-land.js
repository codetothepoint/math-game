// The lie of World 9's map (specs/design/world-09/places.md §1, §2): the lake, the towns' ground, the stops of the cable cars and the
// channels, as plain numbers. x runs east, z runs south. Its roads are map-roads.js; map-scenery.js draws it.
import { blob } from './land.js'
import { lerp, smooth } from './look.js'

const PI = Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** The plain. Everything on it is measured from 0. */
export const PLAIN = -0.02

// ── the lake ──
export const LAKE = { x: 0.2, z: 1.2, a: 8.6, b: 5.6 }
const wave = (t) =>
  1 + 0.06 * Math.sin(2 * t + 0.8) + 0.045 * Math.sin(3 * t + 2) + 0.03 * Math.sin(5 * t + 0.5)
/** The lake's old waterlines: line 0 is the highest, and today's water stands a little inside line 3. */
export const shore = (k, n = 96) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * PI,
      r = wave(t) * (1 - 0.085 * k)
    return [LAKE.x + Math.cos(t) * LAKE.a * r, LAKE.z + Math.sin(t) * LAKE.b * r]
  })
/** How far down each waterline is. */
export const bed = (k) => PLAIN - 0.26 * k
export const WATER = bed(3) + 0.02
/** How far out from the lake's middle a place is: 1 on its highest shore. */
export const inLake = (x, z) => {
  const [u, v] = [(x - LAKE.x) / LAKE.a, (z - LAKE.z) / LAKE.b]
  return Math.hypot(u, v) / wave(Math.atan2(v, u))
}

// ── the towns ──
/** Balance Bluff's, Domain Mesa's and Outlier Butte's rocks: an outline, and how high it is. */
export const ROCKS = {
  equations: { x: -15.6, z: -5.4, a: 4.9, b: 2.75, y: 1.9, seed: 52, wild: 0.06 },
  functions: { x: 15.9, z: -5, a: 5.5, b: 3.35, y: 1.7, seed: 63, wild: 0.045 },
  data: { x: -20.6, z: 11.6, a: 2.75, b: 1.95, y: 2.95, seed: 74, wild: 0.05 },
}
for (const r of Object.values(ROCKS)) r.line = blob(r.x, r.z, r.a, r.b, r.seed, 48, r.wild)

/**
 * Halflife Hollow in small: the town's own road (growth/halflife-hollow.md §3), place by place from 0, each 75 degrees further round,
 * every fourth half as far from the middle. A road seen from this far away is drawn steeper than the town's.
 */
export const HOLLOW = {
  x: 9.7,
  z: 10.7,
  deep: 1.85,
  squash: 0.92,
  size: 0.182,
  from: -0.5,
  to: 7.6,
}
/** Places along the road to one turn of it. */
export const TURN = 360 / 75
export const along = {
  /** From the middle of the Hollow to the middle of the road there. */
  far: (i) => 26 * 2 ** (-i / 4) * HOLLOW.size,
  half: (i) => lerp(1.75, 1.3, clamp(i / 7, 0, 1)) * HOLLOW.size,
  // the same slope all the way: the road's length to a place goes with how much nearer the middle it is
  y: (i) =>
    (-HOLLOW.deep * (along.far(0) - along.far(clamp(i, 0, 7.2)))) / (along.far(0) - along.far(7.2)),
  /** The foot of the wall outside the road, and the height of its top: the road one turn earlier, or the plain. */
  wall: (i) => {
    const o = i - TURN
    return o >= 0
      ? lerp(along.far(i), along.far(o) - along.half(o), 0.66)
      : Math.min(
          5.35,
          along.far(i) +
            along.half(i) +
            (i < 3 ? lerp(0.62, 1.5, i / 3) : lerp(1.5, 1.15, (i - 3) / 1.8)),
        )
  },
  top: (i) => (i - TURN >= 0 ? along.y(i - TURN) : 0),
  /** A place on the map: i along the road, r from the middle. */
  at: (i, r) => {
    const t = ((-150 + 75 * i) * PI) / 180
    return [HOLLOW.x + Math.cos(t) * r, HOLLOW.z - Math.sin(t) * r * HOLLOW.squash]
  },
}
/** The edge of the plain round it. */
export const RIM = Array.from({ length: 96 }, (_, i) => {
  const t = (i / 96) * 2 * PI
  return [HOLLOW.x + Math.cos(t) * 5.42, HOLLOW.z + Math.sin(t) * 5.42 * HOLLOW.squash]
})
/** How deep the Hollow is at a place: the road's own height there, out to the wall. */
const hollowAt = (x, z) => {
  const [u, v] = [x - HOLLOW.x, (z - HOLLOW.z) / HOLLOW.squash],
    r = Math.hypot(u, v),
    turn = (Math.atan2(-v, u) * 180) / PI
  let best = null
  for (let m = -3; m < 6; m++) {
    const i = (turn + 150) / 75 + m * TURN
    if (i < 0 || i > HOLLOW.to) continue
    const w = along.wall(i)
    if (r <= w && (!best || w < best[1])) best = [along.y(i), w]
  }
  return best ? best[0] : r < along.wall(HOLLOW.to) ? -HOLLOW.deep : 0
}

/** Whether a place is inside an outline. */
export const inside = (line, x, z) => {
  let on = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [a, b] = [line[i], line[j]]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) on = !on
  }
  return on
}
/** How high the land is at a place, without its roads. */
export const ground = (x, z) => {
  for (const r of Object.values(ROCKS)) if (inside(r.line, x, z)) return r.y
  if (Math.hypot(x - HOLLOW.x, (z - HOLLOW.z) / HOLLOW.squash) < 5.42) return hollowAt(x, z)
  const d = inLake(x, z)
  return d > 1 ? PLAIN : d > 0.915 ? bed(1) : d > 0.83 ? bed(2) : bed(3)
}

/** The northern scarp's edge, and how high the upland behind it is. */
export const UPLAND = 3.5
export const SCARP = smooth(
  [
    [-70, -13],
    [-34, -12.6],
    [-27, -14],
    [-21, -15.2],
    [-14, -13.8],
    [-8.5, -15],
    [-5, -14.6],
    [-3.4, -13.6],
    [-1.6, -12.9],
    [0.4, -12.7],
    [2.2, -13],
    [3.6, -14],
    [6, -15],
    [10, -14.4],
    [16, -15.6],
    [22, -14.4],
    [28, -15.2],
    [36, -13],
    [70, -13.4],
  ],
  4,
)

// ── the cable cars ──
/** From a car's floor up to the rope it hangs on, and the car's own room: half its length and width, and its height. */
export const CAR = { hang: 1.98, u: 0.54, v: 0.49, high: 1.43, under: 0.06 }
/**
 * A platform, from the line of the cars outward: where it begins and ends, where AST-3R waits on it, and where the middle of a road
 * comes in at its end. gate: half of the way aboard, between its two rails. round: its corners.
 */
export const DECK = { from: 0.62, to: 1.9, wait: 1.17, mid: 1.26, gate: 0.52, round: 0.12 }
// how high a platform is above the plain, and above the rock that it lies on: more there, because the road to it covers the rock's edge
const LOW = 0.06,
  UP = 0.08
/**
 * The stops, in the order of the line round the lake. at: the middle of the car. out: the way from it over its platform. level: the
 * platform's top, which is the car's floor. ends: how far the platform goes along the line, each way.
 */
export const STOPS = {
  // its other end is where the car to Outlier Butte stands
  spaceport: { at: [-10, 2.3], out: [-0.698, 0.716], level: LOW, ends: [-0.95, 1.4] },
  growth: { at: [5.7, 5.9], out: [0.46, 0.888], level: LOW, ends: [-1.4, 1.4] },
  functions: {
    at: [9.56, -4.01],
    out: [0.95, -0.312],
    level: ROCKS.functions.y + UP,
    ends: [-1, 1.2],
  },
  // the one stop with its platform inside the line, toward the lake, where a car doesn't hide it
  quadratics: { at: [-4.15, -7.2], out: [0, 1], level: LOW, inside: true, ends: [-1.4, 1.2] },
  equations: {
    at: [-10.08, -4.15],
    out: [-0.86, -0.51],
    level: ROCKS.equations.y + UP,
    ends: [-1.05, 1.2],
  },
  // at the end of a line of its own, from the other side of the spaceport's platform
  data: { at: [-17.5, 10.12], out: [-0.95, 0.31], level: ROCKS.data.y + UP, ends: [-1.2, 1] },
}
for (const s of Object.values(STOPS)) {
  const l = Math.hypot(...s.out)
  s.out = s.out.map((v) => v / l)
  /** Along the line, the way it runs round the lake: at right angles to out. */
  s.way = s.inside ? [-s.out[1], s.out[0]] : [s.out[1], -s.out[0]]
}
/** A place at a stop: u along the line, v outward from it over the platform. */
export const atStop = (s, u, v) => [
  s.at[0] + s.way[0] * u + s.out[0] * v,
  s.at[1] + s.way[1] * u + s.out[1] * v,
]

// ── the spaceport, and the way from the ship to its stop ──
export const PORT = { x: -12.1, z: 7.1, turn: 1.75, r: 1.95 }
/** The ship's ramp ends here. */
export const FOOT = [PORT.x + Math.sin(PORT.turn) * 2.65, PORT.z + Math.cos(PORT.turn) * 2.65]

/** The lift up Outlier Butte: its shaft's foot, beside the rock. */
export const LIFT = { x: -17.65, z: 11.8 }

// ── the platforms' outlines ──
/** A shape with its corners rounded, each [x, z, how far from the corner the curve begins]. */
const rounded = (corners) =>
  corners.flatMap(([x, z, r], i) => {
    const [a, b] = [corners.at(i - 1), corners[(i + 1) % corners.length]].map(([u, v]) => {
      const k = r / Math.hypot(u - x, v - z)
      return [lerp(x, u, k), lerp(z, v, k)]
    })
    return Array.from({ length: 7 }, (_, n) => {
      const t = n / 6,
        w = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
      return [0, 1].map((c) => a[c] * w[0] + [x, z][c] * w[1] + b[c] * w[2])
    })
  })
/** Each stop's platform, as it lies: a long shape with rounded corners. Outlier Butte's goes on round to the lift's door. */
export const DECKS = Object.fromEntries(
  Object.entries(STOPS).map(([id, s]) => {
    const [a, b] = s.ends,
      { from, to, round: r } = DECK,
      at = (u, v, r) => [...atStop(s, u, v), r],
      door = LIFT.x - 0.46
    return [
      id,
      rounded(
        id === 'data'
          ? [
              ...[at(a, from, r), at(a, to, r)],
              ...[at(b - 0.1, to, 0.2), [door - 0.76, LIFT.z + 0.4, 0.3]],
              ...[[door, LIFT.z + 0.4, 0.02], [door, LIFT.z - 0.4, 0.02], at(b, from, r)],
            ]
          : [at(a, from, r), at(a, to, r), at(b, to, r), at(b, from, r)],
      ),
    ]
  }),
)

// ── the channels: from each town's own ground down to the lake ──
export const CHANNELS = {
  equations: { runs: [[[-10.95, 1.2, -3.6], [-5.7, 0.95, -1.2], { bay: 1.35, gap: [1] }]] },
  quadratics: { runs: [[[0.5, 1.68, -9], [0.3, 1.6, -3.6], { bay: 1.35, mended: [1] }]], wet: 1 },
  functions: { runs: [[[11.2, 1.2, -2.6], [6.1, 0.95, -0.75], { bay: 1.35, gap: [1, 2] }]] },
  growth: {
    runs: [
      [[19.2, 2.05, 7.9], [13, 1.9, 6.75], { bay: 1.25, mended: [1, 3], open: [-1, 0, 0.42] }],
      [[13, 1.9, 6.75], [6.5, 1.15, 2.05], { bay: 1.35, mended: [3], open: [-1, 0.26, 0] }],
      // the arm that lets some of its water go, over the Hollow's green
      [[12.94, 1.89, 6.92], [12.62, 1.84, 7.86], { bay: 1, off: true }],
    ],
    wet: 1,
  },
  data: { runs: [[[-18.5, 1.35, 13.4], [-2.7, 0.95, 4.75], { bay: 1.36, gap: [3, 8, 9] }]] },
}
/** How wide every channel is, and half of the water in it. */
export const CHANNEL = 0.46,
  STREAM = CHANNEL / 2 - 0.1
/** Where the water leaves a channel's end: it falls the way it was going, as wide as it ran (look.js `pour`). */
const over = ([a, b], out, to) => {
  const [u, v] = [b[0] - a[0], b[2] - a[2]],
    l = Math.hypot(u, v)
  return { from: [b[0], b[1] + 0.05, b[2]], way: [u / l, v / l], out, to, wide: STREAM }
}
export const SPILLS = [
  over(CHANNELS.quadratics.runs[0], 0.75, WATER),
  over(CHANNELS.growth.runs[1], 0.75, WATER),
  over(CHANNELS.growth.runs[2], 0.56, ground(12.43, 8.43) + 0.08),
]
