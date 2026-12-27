// The lie of World 9's map (specs/design/world-09/places.md §1, §2): the lake, the towns' ground, the roads, the channels and the
// line of the cable cars, as plain numbers. x runs east, z runs south. map-scenery.js draws it.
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

const inside = (line, x, z) => {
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
/** A platform, from the line of the cars outward: where it begins and ends, half its length, and where AST-3R waits on it. */
export const DECK = { from: 0.62, to: 1.8, half: 0.95, wait: 1.17 }
const LOW = 0.1 // how high a platform on the plain is
/**
 * The stops, in the order of the line round the lake. at: the middle of the car. out: the way from it over its platform. level: the
 * platform's top, which is the car's floor.
 */
export const STOPS = {
  spaceport: { at: [-10, 2.3], out: [-0.698, 0.716], level: LOW },
  growth: { at: [5.7, 5.9], out: [0.46, 0.888], level: LOW },
  functions: { at: [9.56, -4.01], out: [0.95, -0.312], level: ROCKS.functions.y + 0.02 },
  // the one stop with its platform inside the line, toward the lake, where a car doesn't hide it
  quadratics: { at: [-4.15, -7.2], out: [0, 1], level: LOW, inside: true },
  equations: { at: [-10.08, -4.15], out: [-0.86, -0.51], level: ROCKS.equations.y + 0.02 },
  // at the end of a line of its own, from the other side of the spaceport's platform
  data: { at: [-17.5, 10.12], out: [-0.95, 0.31], level: ROCKS.data.y + 0.02 },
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

// ── roads ──
/** Half of a road's width. */
export const ROAD = 0.32
export const SLOPE = 1 / 12
/**
 * A road up the side of a town's rock, cut into it as a ledge: from `turn` degrees (0 is east, 90 is south) to `end`, as steep as it
 * may be and no steeper. foot: the points before it on the plain. on: the points after it, on top.
 */
const ledge = (rock, turn, end, foot, on) => {
  const pts = foot.map((p) => [...p, 0])
  const n = 80,
    at = (deg) => {
      const i = (((deg % 360) + 360) % 360) / (360 / rock.line.length),
        a = rock.line[Math.floor(i) % rock.line.length],
        b = rock.line[(Math.floor(i) + 1) % rock.line.length],
        p = [lerp(a[0], b[0], i % 1), lerp(a[1], b[1], i % 1)],
        l = Math.hypot(p[0] - rock.x, p[1] - rock.z)
      return [p[0] + ((p[0] - rock.x) / l) * ROAD * 0.9, p[1] + ((p[1] - rock.z) / l) * ROAD * 0.9]
    }
  for (let i = 0; i <= n; i++) pts.push([...at(lerp(turn, end, i / n)), null])
  const line = smooth(
      pts.map(([x, z]) => [x, z]),
      2,
    ),
    far = [0]
  for (let i = 1; i < line.length; i++)
    far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const all = far.at(-1),
    begin = Math.max(0, all - rock.y / SLOPE)
  const up = line.map(([x, z], i) => [x, z, (rock.y * Math.max(0, far[i] - begin)) / (all - begin)])
  return { up, on: smooth([up.at(-1).slice(0, 2), ...on], 6).map((p) => [...p, rock.y]), all }
}
export const RAMPS = {
  // up from the east along the bluff's front, round its west end and in at the back
  equations: ledge(
    ROCKS.equations,
    60,
    312,
    [
      [-9.1, -1.27],
      [-8.72, -1.6],
      [-9.05, -1.93],
      [-10.1, -2.05],
      [-11.4, -2.12],
    ],
    [
      [-12.7, -6.6],
      [-13.4, -5.6],
      [-12.4, -4.9],
      [-11.5, -5],
    ],
  ),
  // along the mesa's front, round its east end and in at the back
  functions: ledge(
    ROCKS.functions,
    118,
    -128,
    [
      [9.4, -0.75],
      [11, -0.75],
    ],
    [
      [12.4, -6.7],
      [12.2, -5.6],
      [11.1, -4.6],
    ],
  ),
}
/** The ways up onto the platforms of the plain, [x, z, how high] at each end: from an end of the platform, or from its front. */
const RISE = LOW / SLOPE + 0.05
const up = (id, [u0, v0], [u1, v1]) => [
  [...atStop(STOPS[id], u0, v0), 0],
  [...atStop(STOPS[id], u1, v1), LOW],
]
const fromEnd = (id, end) =>
  up(id, [end * (DECK.half + RISE), DECK.wait], [end * DECK.half, DECK.wait])
export const RISERS = [
  fromEnd('spaceport', 1),
  fromEnd('growth', -1),
  fromEnd('growth', 1),
  up('quadratics', [0, DECK.to + RISE], [0, DECK.to]),
]
const foot = (i) => RISERS[i][0].slice(0, 2)
/** From the ship's ramp to the stop's. */
export const WALK = smooth([FOOT, [-8.75, 6.35], [-8.5, 5.7], foot(0)], 6)
const start = (id, i = 0) => RAMPS[id].up[i].slice(0, 2)
/** The roads on the plain. They go round the lake and out to every town, and the platforms and the ledges begin on them. */
export const ROADS = [
  WALK,
  // the ship's ramp ends past the edge of its floor
  [[PORT.x + 1.6, PORT.z - 0.3], FOOT, [-8.9, 6.42]],
  // the spaceport to Balance Bluff, under both ropes where they are high
  [
    [-13.4, 6.2],
    [-15.6, 5.2],
    [-15.2, 2.4],
    [-13.4, 0.3],
    [-12, -0.95],
    [-10.6, -1.25],
    start('equations'),
  ],
  // on to Vertex Falls, through the gap in the bluff's channel, to the foot of its platform's ramp
  [[-9.5, -1.27], [-8.4, -1.2], [-7.8, -1.95], [-7, -3.4], [-5.4, -4.1], foot(3)],
  // and from there into the town, where the rope is high
  [
    [-6.6, -3.65],
    [-7.4, -4.8],
    [-8, -6.05],
    [-7.5, -7.4],
    [-7, -8],
  ],
  // to Domain Mesa, under the running channel and through the gap in the mesa's own
  [
    foot(3),
    [-1.6, -4.75],
    [0.4, -5.62],
    [2.6, -5.8],
    [5.4, -5.7],
    [7, -4.9],
    [7.8, -3.4],
    [8.15, -1.7],
    [8.7, -0.9],
    start('functions'),
  ],
  // to the Hollow's stop, under its own channel
  [[8.9, -0.8], [9.9, 0], [10.6, 1.5], [10.75, 3.2], [10.3, 4.78], [9.3, 5.65], foot(2)],
  // the Hollow's own road down, and back along the south shore
  [foot(1), [3.8, 8.5], [4.05, 9.3], ...[-0.5, -0.42].map((i) => along.at(i, along.far(i)))],
  [
    [3.9, 8.6],
    [2.4, 9.3],
    [-1, 9.2],
    [-4.4, 8.4],
    [-6.9, 6.95],
    [-8, 6.1],
    [-8.5, 5.7],
  ],
  // to the lift at the foot of Outlier Butte
  [
    [-13.7, 7.6],
    [-15.2, 8.9],
    [-16.4, 10.4],
    [-16.95, 11.65],
  ],
].map((r) => (r === WALK ? r : smooth(r, 8)))
/** The lift up Outlier Butte: its shaft's foot, beside the rock. */
export const LIFT = { x: -17.65, z: 11.8 }

// ── the channels: from each town's own ground down to the lake ──
export const CHANNELS = {
  equations: { runs: [[[-10.9, 1.2, -3.15], [-5.7, 0.95, -1.2], { bay: 1.35, gap: [2] }]] },
  quadratics: { runs: [[[0.5, 1.68, -9], [0.3, 1.6, -3.6], { bay: 1.35, mended: [1] }]], wet: 1 },
  functions: { runs: [[[11.2, 1.2, -2.6], [6.1, 0.95, -0.75], { bay: 1.35, gap: [1, 2] }]] },
  growth: {
    runs: [
      [[19.2, 2.05, 7.9], [13, 1.9, 6.75], { bay: 1.25, mended: [1, 3] }],
      [[13, 1.9, 6.75], [6.5, 1.15, 2.05], { bay: 1.35, mended: [3] }],
    ],
    wet: 1,
  },
  data: { runs: [[[-18.5, 1.35, 13.4], [-2.7, 0.95, 4.75], { bay: 1.36, gap: [3, 8, 9] }]] },
}
