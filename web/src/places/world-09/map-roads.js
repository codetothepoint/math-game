// The roads of World 9's map, as plain numbers (specs/design/world-09/places.md §1): smooth curves that meet
// (specs/towns-and-stalls.md TS-56). map-scenery.js draws them.
import { apart, curve, mouth, sides } from '../town/curves.js'
import { lerp } from './look.js'
import { DECK, FOOT, LIFT, PORT, ROCKS, STOPS, along, atStop } from './map-land.js'

const PI = Math.PI
/** Half of a road's width, and how wide the edging along both sides of it is. */
export const ROAD = 0.32
export const EDGING = 0.055
export const SLOPE = 1 / 12
/** How high the paving lies on top of a town's rock, over the rock's own edge. */
const LAID = 0.03
/** How far each side of a road's end turns along the edge of what it comes to. */
const ROUND = 0.5
/** From point to point of a curve: too little for a bend to show corners. */
const STEP = 0.16

const plain = (l) => l.map(({ p }) => p)

// ── the ways up onto the platforms of the plain ──
const LOW = STOPS.growth.level,
  RISE = LOW / SLOPE + 0.05,
  /** Half of such a way's width. A road widens to it. */
  WIDE = 0.42
/** The end of a platform that a way comes up to: [x, z, how high] at its foot and at its top. */
const fromEnd = (id, end, v = DECK.wait) => {
  const u = end * DECK.half
  return [
    [...atStop(STOPS[id], u + end * RISE, v), 0],
    [...atStop(STOPS[id], u, v), LOW],
  ]
}
export const RISERS = [
  fromEnd('spaceport', 1),
  fromEnd('growth', -1),
  fromEnd('growth', 1),
  // a little further from the cars, which come down toward the platform there
  fromEnd('quadratics', -1, DECK.to - WIDE - 0.06),
]
export { WIDE as RISER }
/** A road's end at the foot of one: up is which way it goes from there. */
const foot = (i) => {
  const [a, b] = RISERS[i],
    l = apart(a, b)
  return { p: a.slice(0, 2), d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
}
const from = ({ p, d }) => ({ p, d: [-d[0], -d[1]] })

// ── what a road can come to ──
/** Round stone floors: the spaceport's, and the court of Vertex Falls' fountain. */
const floorOf = (x, z, a, b) => {
  const at = (t, k = 1) => [x + Math.cos(t) * a * k, z + Math.sin(t) * b * k]
  return {
    edge: Array.from({ length: 145 }, (_, i) => at((i / 144) * 2 * PI + 0.3)),
    /** A road's beginning, a little in on the floor, straight out over its edge. deg: 0 is east, 90 is south. */
    out(deg) {
      const t = (deg * PI) / 180,
        n = [Math.cos(t) / a, Math.sin(t) / b],
        l = Math.hypot(...n)
      return { p: at(t, 0.86), d: n.map((v) => v / l) }
    },
  }
}
const port = floorOf(PORT.x, PORT.z, PORT.r, PORT.r * 0.92)
export const COURT = { x: 2.5, z: -7.55, r: 1 }
const court = floorOf(COURT.x, COURT.z, COURT.r, COURT.r)
/** The place of a road nearest to [x, z], and straight out of the road there, to its left (1) or its right (-1). */
const off = (road, at, side) => {
  const { p, d } = road.line.reduce((a, b) => (apart(b.p, at) < apart(a.p, at) ? b : a))
  return { p, d: [d[1] * side, -d[0] * side] }
}

/**
 * A road: a curve through some points. start and end: what each end comes to, where that is another road ({ road, side }) or a floor.
 * wide: which ends widen to the foot of a way up. mouths: the rounded corners at its ends, along the paving and along the edging.
 */
const road = (points, { start, end, wide = [], turn = ROUND, step = STEP } = {}) => {
  const l = curve(points, step),
    far = l.reduce((sum, { p }, i) => sum + (i ? apart(p, l[i - 1].p) : 0), 0),
    ease = (t) => t * t * (3 - 2 * t),
    w = (t) =>
      Math.max(
        ...[0, 1].map((e) =>
          wide.includes(e)
            ? lerp(WIDE, ROAD, ease(Math.min(1, ((e ? 1 - t : t) * far) / 0.9)))
            : ROAD,
        ),
      ),
    pave = sides(l, w),
    edge = sides(l, (t) => w(t) + EDGING)
  const mouths = [start, end].flatMap((to, e) => {
    if (!to) return []
    // each side as it runs to its end
    const run = (both) => (e ? both : both.map((s) => [...s].reverse())),
      host = (more) => to.edge ?? sides(to.road.line, ROAD + more)[to.side > 0 ? 0 : 1]
    return mouth(run(pave), host(0), turn).map((c, k) => {
      // the edging goes round outside the paving, and is as wide all the way
      const tip = c.base[c.base.length >> 1],
        s = Math.sign(
          c.line.reduce(
            (sum, { p, d }) => sum + (p[0] - tip[0]) * d[1] - (p[1] - tip[1]) * d[0],
            0,
          ),
        )
      return {
        k,
        base: c.base,
        pave: plain(c.line),
        edge: c.line.map(({ p, d }) => [p[0] + d[1] * EDGING * s, p[1] - d[0] * EDGING * s]),
      }
    })
  })
  return { line: l, points: plain(l), pave, edge, mouths }
}

// ── the roads on the plain ──
/** From the ship to its stop. It leaves the spaceport's floor where the ship's ramp ends. */
const walk = road(
  [
    { p: [PORT.x + 1.62, FOOT[1] + 0.16], d: [0.985, -0.17] },
    { p: FOOT, d: [0.985, -0.17] },
    { p: [-8.36, 5.6], d: [0, -1], bend: 0.5 },
    foot(0),
  ],
  { start: port, wide: [1] },
)
/** The one round the lake: past Balance Bluff, Vertex Falls and Domain Mesa to the Hollow's stop. */
const round = road(
  [
    port.out(196),
    { p: [-15.28, 4.8], d: [0.06, -1], bend: 0.5 },
    { p: [-13.3, 0.7], d: [0.64, -0.77] },
    { p: [-10.7, -1.15], d: [1, 0] },
    // through the gap in the bluff's channel
    { p: [-8.98, -2.67], d: [0.4, -0.92], bend: 0.5 },
    { p: [-6.9, -4.42], d: [0.98, -0.18] },
    { p: [-3.6, -4.8], d: [1, 0.05] },
    // under Vertex Falls' own, which runs
    { p: [0.33, -4.42], d: [1, 0.07] },
    { p: [4.6, -4.12], d: [1, 0.08] },
    // through the gap in the mesa's
    { p: [9.28, -1.9], d: [0.33, 0.94], bend: 0.5 },
    { p: [10.75, 2.3], d: [0.07, 1] },
    // under the Hollow's
    { p: [10.29, 4.79], d: [-0.586, 0.81] },
    foot(2),
  ],
  { start: port, wide: [1] },
)
/** From the Hollow's stop back along the south shore. */
const south = road(
  [
    from(foot(1)),
    { p: [1, 9.05], d: [-1, 0.03] },
    { p: [-4.4, 8.62], d: [-0.96, -0.28] },
    { p: [-6.95, 7.08], d: [-0.62, -0.78] },
    from(off(walk, [-8.36, 5.6], -1)),
  ],
  { wide: [0], end: { road: walk, side: -1 } },
)
/** To the foot of Vertex Falls' platform, to the town's fountain, and into the Hollow, where the Hollow's own road begins. */
const falls = road([off(round, [-0.95, -4.45], 1), foot(3)], {
  start: { road: round, side: 1 },
  wide: [1],
})
const fountain = road([off(round, [2.5, -4.2], 1), from(court.out(90))], {
  start: { road: round, side: 1 },
  end: court,
  turn: 0.32,
})
const down = (() => {
  const [a, b] = [-0.5, -0.46].map((i) => along.at(i, along.far(i))),
    l = apart(a, b)
  return road([off(south, [3.35, 8.4], 1), { p: a, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }], {
    start: { road: south, side: 1 },
  })
})()
/** To the lift at the foot of Outlier Butte. */
const lift = road(
  [
    port.out(150),
    { p: [-15.9, 11.2], d: [-0.93, 0.36] },
    { p: [LIFT.x + 0.5, LIFT.z - 0.3], d: [-1, 0] },
  ],
  { start: port },
)
export const WAYS = { walk, round, south, falls, fountain, down, lift }
/** The middle of each, from place to place. */
export const ROADS = Object.values(WAYS).map((r) => r.points)
/** The part of the first that AST-3R takes: from the ship's ramp to the stop's. */
export const WALK = walk.points.slice(walk.points.findIndex((p) => apart(p, FOOT) < 1e-9))

// ── the roads up a town's rock ──
/**
 * Cut into its side as a ledge, as steep as it may be and no steeper, and on over the top. It follows the rock from one place to
 * another, in degrees (0 is east, 90 is south). before: the points to there from the plain. after: the points on top.
 */
const ledge = (rock, [turn, end], start, before, after, round = ROUND) => {
  const at = (deg) => {
      const i = (((deg % 360) + 360) % 360) / (360 / rock.line.length),
        [a, b] = [0, 1].map((k) => rock.line[(Math.floor(i) + k) % rock.line.length]),
        p = [lerp(a[0], b[0], i % 1), lerp(a[1], b[1], i % 1)],
        l = Math.hypot(p[0] - rock.x, p[1] - rock.z),
        r = ROAD + EDGING
      return [p[0] + ((p[0] - rock.x) / l) * r, p[1] + ((p[1] - rock.z) / l) * r]
    },
    knots = Math.round(Math.abs(end - turn) / 24),
    side = Array.from({ length: knots + 1 }, (_, i) => {
      const deg = lerp(turn, end, i / knots),
        s = Math.sign(end - turn),
        [a, b] = [at(deg - 9 * s), at(deg + 9 * s)],
        l = apart(a, b)
      return { p: at(deg), d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], bend: 1 / 3 }
    }),
    first = [...before, ...side],
    l = road(first, { start, turn: round }),
    up = l.points,
    far = [0]
  for (let i = 1; i < up.length; i++) far.push(far[i - 1] + apart(up[i], up[i - 1]))
  const all = far.at(-1),
    top = rock.y + LAID,
    begin = all - top / SLOPE,
    high = (i) => Math.max(0, (far[i] - begin) * SLOPE)
  const flat = road([side.at(-1), ...after], { step: STEP / 2 })
  return {
    ...l,
    /** Its middle on the way up and on top, [x, z, how high]. */
    up: up.map((p, i) => [...p, high(i)]),
    // it lies over the rock's edge until it is close to the platform, and ends under it
    on: flat.points.map((p) => {
      const left = apart(p, flat.points.at(-1))
      return [...p, top - LAID * Math.min(1, Math.max(0, 1 - (left - 0.42) / 0.4))]
    }),
    top: flat,
    begin,
  }
}
/** Straight in over an end of a stop's platform, on the side that is farther from the cars. */
const onto = (id, end) => {
  const s = STOPS[id]
  return { p: atStop(s, end * 0.55, DECK.to - 0.38), d: s.way.map((v) => -v * end) }
}
const west = off(round, [-9.18, -2], 1),
  east = off(round, [9.6, -0.8], 1)
export const RAMPS = {
  // up along the bluff's front from its east, round its west end and in at the back
  equations: ledge(
    ROCKS.equations,
    [84, 330],
    { road: round, side: 1 },
    [west, { p: [-11.2, -2.3], d: [-1, -0.02] }],
    [onto('equations', -1)],
    0.4,
  ),
  // along the mesa's front, round its east end and in at the back
  functions: ledge(
    ROCKS.functions,
    [82, -138],
    { road: round, side: 1 },
    [east, { p: [12, -1], d: [1, -0.06] }],
    [onto('functions', 1)],
  ),
}
/** Every rounded corner where two roads or a road and a floor meet, as lines of points. */
export const CORNERS = [...Object.values(WAYS), ...Object.values(RAMPS)].flatMap((r) =>
  r.mouths.map((m) => m.edge),
)
