// The lie of World 4's map (specs/design/world-04/places.md §1): the river, the towns' places, the roads and the wilderness, as plain
// numbers. x runs east, z runs south. river-valley.js draws it.
import { findTown, findWorld, WORLDS } from '../../data/worlds.ts'
import { curve, mouth, sides } from '../town/curves.js'
import { BLUFF, SHELL, fromRound, offTop } from './bluff.js'
import { GATES } from './fog.js'

const lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// clear: how far from its middle a town keeps the woods, where that is more than the others do; close: how near the view comes, for one
// with something tall (../world-map/world-map.js)
const AT = [
  { id: 'hearthbake', x: -14.6, z: -5.2, built: true },
  { id: 'port-ledger', x: 10.5, z: 7.8, built: true },
  { id: 'cogsworth', x: -1.8, z: -9.6, built: true },
  { id: 'fairgrounds', x: 10.6, z: -9.6, built: true, clear: 2.75 },
  {
    id: 'compass-point',
    x: BLUFF.x,
    z: BLUFF.z,
    built: true,
    clear: 3.3,
    close: [7.4, 7.6, 10, 40],
  },
]
// Names and subjects are data (specs/worlds/world-04.yaml).
export const TOWNS = AT.map((t) => {
  const { name, subject } = findTown(findWorld(WORLDS, 4), t.id)
  return { ...t, name, line: subject }
})
/** The middle of the landing pad, and the way that the ship's ramp points. */
export const PORT = { x: -15.4, z: 6, turn: 1.2 }

/** A smooth line through some points, each `step` or less apart. Anything after x and z is carried along. */
const smooth = (pts, step) => {
  const o = [],
    end = pts.length - 1
  for (let i = 0; i < end; i++) {
    const P = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(end, i + 2)]],
      // spaced by the root of the distance, so that it never loops or overshoots
      gap = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-3,
      t1 = gap(P[0], P[1]),
      t2 = t1 + gap(P[1], P[2]),
      t3 = t2 + gap(P[2], P[3]),
      n = Math.ceil(Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) / step)
    for (let j = 0; j < n; j++) {
      const t = lerp(t1, t2, j / n),
        mix = (a, b, u, v) => a.map((x, k) => lerp(x, b[k], (t - u) / (v - u))),
        [a, b, c] = [mix(P[0], P[1], 0, t1), mix(P[1], P[2], t1, t2), mix(P[2], P[3], t2, t3)]
      o.push(mix(mix(a, b, 0, t2), mix(b, c, t1, t3), t1, t2))
    }
  }
  o.push(pts[end].slice())
  return o
}
/** Some points of a line, each with the way the line goes there (curves.js). */
const heading = (points) =>
  points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return { p: p.slice(0, 2), d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  })
/** The nearest point of a line: [how far, which]. */
const nearest = (line, x, z) => {
  let [d, i] = [1e9, 0]
  for (let k = 0; k < line.length; k++) {
    const e = (line[k][0] - x) ** 2 + (line[k][1] - z) ** 2
    if (e < d) [d, i] = [e, k]
  }
  return [Math.sqrt(d), i]
}

/**
 * How far a place is from the nearest of many rounds, [x, z, how far across from the middle]. Past 4 it only says that it is far:
 * the woods and the hills ask this thousands of times as the map opens, so only what is near is looked at.
 */
const around = (rounds) => {
  const squares = new Map(),
    of = (v) => Math.floor(v / 4)
  for (const c of rounds) {
    const [x, z, r = 0] = c
    for (let i = of(x - r) - 1; i <= of(x + r) + 1; i++)
      for (let j = of(z - r) - 1; j <= of(z + r) + 1; j++) {
        const k = i * 1000 + j
        if (!squares.has(k)) squares.set(k, [])
        squares.get(k).push(c)
      }
  }
  return (x, z) => {
    let far = 4
    for (const [a, b, r = 0] of squares.get(of(x) * 1000 + of(z)) ?? [])
      far = Math.min(far, Math.sqrt((a - x) ** 2 + (b - z) ** 2) - r)
    return far
  }
}

// The water, as lines of [x, z, half its width]. The steamer's own river comes down out of Octus Valley, past the spaceport and
// east to Port Myriad; the great river comes down the middle of the land, past Evenwheel, and takes it to the sea.
const OWN = [
    [-11, -44, 0.6],
    [-11.4, -27, 0.7],
    [-9.8, -19.5, 0.8],
    [-10.3, -14.6, 0.85],
    [-9.6, -10.6, 0.9],
    [-9, -7.6, 0.95],
    [-9.15, -5.2, 1],
    [-9.1, -2.4, 1],
    [-9.7, 0.6, 1.02],
    [-9.8, 3.2, 1],
    [-9.1, 5.9, 1.15],
    [-6.2, 7.5, 1.25],
    [-2.6, 6.9, 1.25],
    [0.8, 5.3, 1.3],
    [3.8, 4.7, 1.4],
    [5.6, 5.9, 1.2],
    [5.95, 7.8, 1],
    [5.98, 10, 1],
    [6.2, 13, 1],
  ],
  MAIN = [
    [5, -44, 1],
    [3.4, -28, 1.05],
    [5.2, -19, 1.1],
    [3.6, -13, 1.15],
    [4, -9.2, 1.2],
    [4.8, -7, 1.22],
    [5.05, -4.8, 1.27],
    [5.1, -3.2, 1.33],
    [5.08, -1.4, 1.42],
    [4.6, 0.4, 1.68],
    [3.9, 2.1, 2.05],
    [3.45, 3.9, 2.45],
    [3.4, 6, 2.6],
    [4.1, 9.2, 2.95],
    [4.3, 10.4, 3.3],
    [4.7, 12, 3.9],
    [5, 14, 4.8],
    [5.2, 16.5, 6.4],
  ],
  CHANNEL = smooth(OWN, 0.2),
  GREAT = smooth(MAIN, 0.2),
  RIVERS = [CHANNEL, GREAT]
/** The shore, from the south-west round to the north-east: the sea is to the south and the east of it. */
const SHORE = smooth(
    [
      [-70, 17],
      [-42, 15.6],
      [-28, 14.2],
      [-19, 14.6],
      [-9, 13.3],
      [-1, 13.8],
      [6, 14.6],
      [12, 13.9],
      [16.4, 12],
      [18.7, 9],
      // a bay, close under Eulerwick's cliff
      [19.12, 6.9],
      [18.92, 5.2],
      [18.87, 3.4],
      [19, 1.8],
      [19.72, 0.3],
      [20.14, -1.2],
      [20.56, -3.2],
      [22.3, -7],
      [26, -10.4],
      [33, -14],
      [46, -17],
      [70, -18],
    ],
    0.4,
  ),
  SEA = [...SHORE, [70, 70], [-70, 70]]
const inSea = (x, z) => {
  let y = false
  for (let i = 0, j = SEA.length - 1; i < SEA.length; j = i++) {
    const [a, b] = [SEA[i], SEA[j]]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) y = !y
  }
  return y
}
/** A river's two edges, or lines `more` outside them. */
const banksOf = (river, more = 0) => {
  const way = heading(river)
  return [1, -1].map((s) =>
    way.map(({ p, d }, i) => {
      const w = s * (river[i][2] + more)
      return [p[0] + d[1] * w, p[1] - d[0] * w]
    }),
  )
}
/**
 * Where one water runs into another, the land between them ends in rounded corners (curves.js): where the steamer's river comes to the
 * great one, and where that comes to the sea. Of the water's edge, or of a line `more` outside it.
 */
const corners = (more = 0) => {
  const [east, west] = banksOf(GREAT, more).sort((a, b) => b[0][0] - a[0][0]),
    coast = sides(heading(SHORE), more)[0],
    own = banksOf(CHANNEL, more),
    // the last of the steamer's river's own bank, up from the quay to the great one's
    last = own[0].filter((p) => p[0] > 5 && p[1] < 7.5).toReversed()
  return [
    ...mouth(own, west, 0.9, 24),
    ...mouth([west, east], coast, 0.9, 24),
    mouth([last, last], east.toReversed(), 1.2, 24)[0],
  ]
}
/** How far from a river's water, or how far into it where that is less than nothing. */
const offRiver = (river, x, z) => {
  const [d, i] = nearest(river, x, z)
  return d - river[i][2]
}
const offWater = (x, z) =>
  Math.min(
    ...RIVERS.map((r) => offRiver(r, x, z)),
    nearest(SHORE, x, z)[0] * (inSea(x, z) ? -1 : 1),
  )

/** Half a road's width: with its edge line, and of the way itself. */
const ROAD = 0.34,
  WAY = 0.29

/** Where a river is at z, along the part of it that the steamer goes. */
const riverAt = (river, z) => {
  const i = river.findIndex((p, k) => p[1] >= -8 && p[1] <= z && river[k + 1][1] > z),
    [a, b] = [river[i], river[i + 1]]
  return a.map((v, k) => lerp(v, b[k], (z - a[1]) / (b[1] - a[1])))
}
// Where the steamer stops: the end of a level stage on the west bank (side -1) or the east one (side 1), and the corners of the
// way that leads to it, or where that begins and which way it goes there, for one that is a single curve. Each is where the river runs
// almost straight, so that the steamer lies along the stage.
const stop = ([x, z, wide], side, way, from) => {
  const at = [x + side * (wide + 0.05), z]
  return { at, side, from, way: [...way, [at[0] + side * 0.7, z]] }
}
/** Evenwheel's floor, under its four cogs: its middle, and half of its length each way. */
const YARD = { x: -1.85, z: -9.65, a: 2.35, b: 2.05 }
/** A road's beginning on that floor, a little in from its edge and straight out over it. deg: 0 is east, 90 is south. */
const fromYard = (deg) => {
  const t = (deg * Math.PI) / 180,
    [u, v] = [Math.cos(t), Math.sin(t)],
    l = Math.hypot(u / YARD.a, v / YARD.b)
  return {
    p: [YARD.x + u * YARD.a * 0.86, YARD.z + v * YARD.b * 0.86],
    d: [u / YARD.a / l, v / YARD.b / l],
  }
}
/**
 * Fourfair's lanes: three run round the outside, past the front of three tents, and make one ring; three more come in to the middle
 * (specs/design/world-04/fairgrounds/fourfair.md §3). Its roads begin and end on the ring.
 */
const LANE = { ring: 0.17, x: 10.6, z: -9.6 }
/** A place in Fourfair, from its middle. */
const inFair = (u, v, ...d) => ({ p: [LANE.x + u, LANE.z + v], d })
const RING = curve(
  [
    inFair(0.05, -1.12, 1, 0), // Science Fair
    inFair(1.06, -0.2, 0.05, 1),
    inFair(1.24, 0.98, -0.25, 0.97), // Rope and Tailor
    inFair(0.05, 1.5, -1, 0),
    inFair(-1.12, 0.98, -0.45, -0.89), // Paddock Builder
    inFair(-1.22, -0.2, 0.03, -1),
    inFair(0.05, -1.12, 1, 0),
  ],
  0.06,
)
/** Further along a straight line. */
const outFrom = ({ p, d }, far) => ({ p: [p[0] + d[0] * far, p[1] + d[1] * far], d })
/** A road's beginning on the ring, square on and straight out from it. deg: 0 is east, 90 is south. */
const fromFair = (deg) => {
  const t = (deg * Math.PI) / 180,
    way = ({ p }) => Math.atan2(p[1] - LANE.z, p[0] - LANE.x) - t,
    off = (at) => Math.abs(Math.atan2(Math.sin(way(at)), Math.cos(way(at)))),
    { p, d } = RING.reduce((a, b) => (off(b) < off(a) ? b : a))
  // so far out that its round end reaches just over the lane
  return outFrom({ p, d: [d[1], -d[0]] }, ROAD - LANE.ring - 0.02)
}
const [WEST, SOUTH_EAST] = [fromFair(186), fromFair(50)]
/** The same on Eulerwick's: to Fourfair, to Port Myriad, and down to its stage. */
const [NORTH_WEST, SOUTH_WEST, SOUTH] = [226, 131, 97].map((a) => fromRound(a, SHELL - 0.01))
/** The foot of the ship's ramp. */
const fromPad = (d) => [PORT.x + Math.sin(PORT.turn) * d, PORT.z + Math.cos(PORT.turn) * d],
  FOOT = fromPad(2.58)
const STOPS = {
  // from the pad, by the foot of the ship's ramp
  spaceport: stop(riverAt(CHANNEL, 3.2), -1, [
    fromPad(1.7),
    [...fromPad(3.65), 0.85],
    [-12.6, 3.2, 0.85],
  ]),
  // from Octus Valley's square
  hearthbake: stop(riverAt(CHANNEL, -5.2), -1, [[-13.4, -5.2]]),
  // from the stone of Port Myriad's quay
  'port-ledger': stop([5.95, 7.8, 1], 1, [[9.4, 7.8]]),
  // from Evenwheel's floor, below the bridge
  cogsworth: stop(riverAt(GREAT, -5.6), -1, [], fromYard(58)),
  // from Fourfair's ring of lanes, down the other bank
  fairgrounds: stop(riverAt(GREAT, -2.4), 1, [], fromFair(98)),
  // from Eulerwick's, down to the bay. The sea is as good as a river here, with the land to its west
  'compass-point': stop([19.85, 4, 0.95], -1, [], SOUTH),
}
const each = (f) => Object.fromEntries(Object.entries(STOPS).map(([id, s]) => [id, f(s, id)]))
// Raised ways: two bridges and the stages. Each has a level deck, and the road rises to it in one easy slope.
const DECK = 0.23, // how far a bridge's deck is above the roads
  PIER = 0.246, // level with the steamer's deck
  BRIDGES = [
    [CHANNEL, -10.6],
    [GREAT, -9.2],
  ].map(([river, z]) => {
    const [x, , wide] = river.reduce((a, b) => (Math.abs(b[1] - z) < Math.abs(a[1] - z) ? b : a))
    return { x, z, w: wide + 0.5 }
  }),
  SLOPE = 1.7,
  STAGE = 1.65, // how much road rises to a stage
  CLIMB = 4.7, // and up to Eulerwick, on its bluff
  rise = (d, len) => (d <= 0 ? 1 : d >= len ? 0 : ease(1 - d / len))
/** A way through some corners, [x, z, radius], with every corner rounded: a road never turns sharply. */
const way = (pts) => {
  const o = [],
    line = (a, b) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12))
      for (let i = 0; i < n; i++) o.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)])
    }
  let at = pts[0]
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]],
      u = Math.atan2(a[1] - b[1], a[0] - b[0]),
      v = Math.atan2(c[1] - b[1], c[0] - b[0]),
      half = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) / 2,
      t = b[2] / Math.tan(half),
      from = [b[0] + Math.cos(u) * t, b[1] + Math.sin(u) * t],
      to = [b[0] + Math.cos(v) * t, b[1] + Math.sin(v) * t],
      m = u + Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2,
      d = b[2] / Math.sin(half),
      mid = [b[0] + Math.cos(m) * d, b[1] + Math.sin(m) * d],
      a0 = Math.atan2(from[1] - mid[1], from[0] - mid[0]),
      a1 = Math.atan2(to[1] - mid[1], to[0] - mid[0]),
      da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)),
      n = Math.max(3, Math.ceil(Math.abs(da) / 0.13))
    line(at, from)
    for (let j = 0; j < n; j++) {
      const f = a0 + (da * j) / n
      o.push([mid[0] + Math.cos(f) * b[2], mid[1] + Math.sin(f) * b[2]])
    }
    at = to
  }
  line(at, pts[pts.length - 1])
  o.push(pts[pts.length - 1].slice(0, 2))
  return o
}
/** A road in one curve after another (curves.js). */
const bend = (...points) => curve(points, 0.12).map(({ p }) => p)
/** The road to a stage. */
const toStage = ({ side, way: corners, from }) =>
  from ? bend(from, { p: corners[0], d: [-side, 0] }) : way(corners)
// The roads: one long road round the land, from the spaceport through every town to Port Myriad, over the two bridges. It crosses the
// steamer's river above the highest place that the steamer goes to.
const ROADS = [
  ...[
    // up the valley to Octus Valley
    [
      [-15.3, 4.4],
      [-15.4, 2.6],
      [-16.2, -0.2],
      [-15.6, -2.6],
      [-14.8, -4],
    ],
    // on up it, over the river, and through a gap in the hills to Evenwheel
    [
      [-14.4, -6.4],
      [-14.2, -8.4],
      [-13.1, -10.1],
      [-11.8, -10.6],
      [-9.6, -10.6],
      [-7.4, -10.6],
      [-5.6, -10.2],
      [-3.4, -9.6],
      [-2.6, -9.6],
    ],
    // over the great river to Fourfair
    [
      [-1, -9.4],
      [0.6, -9.5],
      [1.8, -9.2],
      [4, -9.2],
      ...bend({ p: [6.4, -9.2], d: [1, 0] }, { p: WEST.p, d: WEST.d.map((v) => -v) }),
    ],
    // to Eulerwick, out on its bluff
    bend(
      SOUTH_EAST,
      { p: [13.45, -5.3], d: [0.27, 0.96] },
      { p: NORTH_WEST.p, d: NORTH_WEST.d.map((v) => -v) },
    ),
    // and round to Port Myriad
    [
      ...bend(SOUTH_WEST, { p: [14.9, 4.6], d: [-0.2, 0.98] }),
      [14.8, 7],
      [14.2, 9.6],
      [12.5, 11.3],
      [11.2, 11],
      [10.6, 10.1],
      [10.5, 9.2],
    ],
  ].map((r) => smooth(r, 0.12)),
  // to the landing stages
  ...Object.values(STOPS).map(toStage),
]
// Each stage's road, and how far each point of it still has to go to the stage
const STAGES = Object.values(STOPS).map((stop) => {
  const { side } = stop,
    road = (stop.road = toStage(stop)),
    left = road.map(() => 0)
  for (let i = road.length - 2; i >= 0; i--)
    left[i] = left[i + 1] + Math.hypot(road[i + 1][0] - road[i][0], road[i + 1][1] - road[i][1])
  // how high it is, so far from the stage. Eulerwick's goes down to its stage, and every other one goes up
  const top = offTop(...road[0]) ? 0 : BLUFF.high,
    on = road.findLastIndex((p) => !offTop(...p)),
    high = top
      ? (d) => lerp(PIER, top, ease(clamp(d / left[on], 0, 1)))
      : (d) => PIER * rise(d, STAGE)
  return { road, left, side, high, end: road[road.length - 1] }
})
/**
 * The steamer, in its own terms: u across, v along it. Both its ends are bows, like a ferry's, so it goes either way and never
 * turns round. Its deck is level with the stages. AST-3R rolls aboard over a guard rail deck that reaches as far out as the paddle
 * wheels do, and rides on the open deck at one end (v more than 0).
 */
const BOAT = {
  y: 0.06,
  deck: 0.24,
  hull: [
    [0, -1.5],
    [-0.3, -1.24],
    [-0.46, -0.72],
    [-0.46, 0.72],
    [-0.3, 1.24],
    [0, 1.5],
    [0.3, 1.24],
    [0.46, 0.72],
    [0.46, -0.72],
    [0.3, -1.24],
  ],
  wheels: { u: 0.54, v: 0, r: 0.38, w: 0.08 },
  guard: { u: 0.64, v0: 0.42, v1: 1.06 },
  seat: 0.74,
}
/** One way for the steamer to go, down the middle of some points: how it lies when it has come `s` along it. */
const line = (points) => {
  const far = [0]
  for (let i = 1; i < points.length; i++)
    far.push(
      far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    )
  const at = (s) => {
      let i = far.findIndex((f) => f > s) - 1
      if (i < 0) i = s <= 0 ? 0 : far.length - 2
      const f = (s - far[i]) / (far[i + 1] - far[i])
      return [0, 1].map((k) => lerp(points[i][k], points[i + 1][k], f))
    },
    /** The steamer's middle, and the way it points. Both its ends keep to the middle of the way. */
    boatAt = (s) => {
      const [a, b] = [at(s - 0.9), at(s + 0.9)]
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1])]
    }
  return {
    boatAt,
    /** A place on the steamer, on the map. */
    aboard(s, u, v) {
      const [x, z, a] = boatAt(s)
      return [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]
    },
    /** How far along it is where its middle is nearest to a place. */
    near(x, z) {
      let s = far[nearest(points, x, z)[1]]
      for (let i = 0; i < 20; i++) {
        const [u, v, a] = boatAt(s)
        s += (x - u) * Math.sin(a) + (z - v) * Math.cos(a)
      }
      return s
    },
  }
}
// The ways that the steamer goes: down its own river to Port Myriad; down it and up the great river to Fourfair and Evenwheel; from
// those two down the great river to Port Myriad; and from both rivers out to sea, round the land's south-east corner and north into
// the bay under Eulerwick. Where two of them share a river they are the same line.
const UPPER = MAIN.slice(2, 10), // from above the bridge down to where the ways part
  ROUND_BY_SEA = [
    [7.9, 15.7],
    [10.9, 16.9],
    [14.3, 16.2],
    [17.5, 14],
    [19.8, 10.9],
    [20.45, 7.9],
    [20, 5.4],
    [19.85, 3.2],
    [19.85, 1.6],
  ],
  sail = (points, last = 12.5) => line(smooth(points, 0.2).filter((p) => p[1] > -9 && p[1] < last))
export const WAYS = {
  down: sail(OWN),
  up: sail([...OWN.slice(0, 13), [0.4, 5.6], [2.3, 3.9], ...UPPER.toReversed()]),
  past: sail([...UPPER, [4.2, 3.4], ...OWN.slice(-4)]),
  sea: sail([...OWN, ...ROUND_BY_SEA], 99),
  out: sail([...UPPER, [4.2, 3.4], ...OWN.slice(-4), ...ROUND_BY_SEA], 99),
}
/** How far along a way the steamer is when its deck lies beside a stage. */
const berth = ({ boatAt, aboard, near }, { at }) => {
  let s = near(...at)
  for (let i = 0; i < 20; i++)
    s += (at[1] - aboard(s, 0, BOAT.seat)[1]) * Math.sign(Math.cos(boatAt(s)[2]))
  return s
}
/** The stops on each way, and how far along it each is. AST-3R rides at the same end all the way. */
const BERTHS = Object.fromEntries(
    Object.entries({
      down: ['hearthbake', 'spaceport', 'port-ledger'],
      up: ['hearthbake', 'spaceport', 'fairgrounds', 'cogsworth'],
      past: ['cogsworth', 'fairgrounds', 'port-ledger'],
      sea: ['hearthbake', 'spaceport', 'port-ledger', 'compass-point'],
      out: ['cogsworth', 'fairgrounds', 'compass-point'],
    }).map(([way, ids]) => [
      way,
      Object.fromEntries(ids.map((id) => [id, berth(WAYS[way], STOPS[id])])),
    ]),
  ),
  /** The way that goes from one stop to another. The first that has both. */
  wayOf = (...ids) => Object.keys(BERTHS).find((way) => ids.every((id) => id in BERTHS[way])),
  /** The steamer never goes past the first or the last stop on a way. */
  REACH = Object.fromEntries(
    Object.entries(BERTHS).map(([way, stops]) => {
      const all = Object.values(stops)
      return [way, [Math.min(...all), Math.max(...all)]]
    }),
  )
/** The steamer's outline, wheels and guards included, as points close together. */
const SIDES = [
  BOAT.hull,
  ...[-1, 1].flatMap((s) => {
    const { wheels: w, guard: g } = BOAT,
      out = s * (w.u + w.w)
    return [
      [
        [0, w.v - w.r],
        [out, w.v - w.r],
        [out, w.v + w.r],
        [0, w.v + w.r],
      ],
      ...[-1, 1].map((e) => [
        [0, e * g.v0],
        [s * g.u, e * g.v0],
        [s * g.u, e * g.v1],
        [0, e * g.v1],
      ]),
    ]
  }),
].flatMap((line) =>
  line.slice(1).flatMap((b, i) => {
    const a = line[i],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03)
    return Array.from({ length: n + 1 }, (_, k) => [
      lerp(a[0], b[0], k / n),
      lerp(a[1], b[1], k / n),
    ])
  }),
)
const DEEP = 0.4 // half a stage's width
/** A stage's river end, from north to south: it follows the steamer's side, as near as it can be and clear of it the whole way past. */
const quay = ({ at, side }, id) => {
  // how near its side comes, in thin slices of the stage: how far out, and where
  const n = 8,
    near = new Map()
  for (const [way, stops] of Object.entries(BERTHS)) {
    // the ways out to sea go past every other stage as the older ones do, and into the bay both as one
    if (!(id in stops) || (way === 'sea' && id !== 'compass-point') || way === 'out') continue
    const [from, to] = [
      Math.max(REACH[way][0], stops[id] - 4),
      Math.min(REACH[way][1], stops[id] + 4),
    ]
    for (let b = from; b < to + 0.01; b += 0.02)
      for (const c of SIDES) {
        const [px, pz] = WAYS[way].aboard(b, ...c),
          [out, z] = [-side * px, pz - at[1]],
          slice = Math.round(z / 0.01)
        if (Math.abs(z) <= DEEP + 0.01 && out < (near.get(slice)?.[0] ?? 99))
          near.set(slice, [out, z])
      }
  }
  // a straight cut, at the slant that brings its middle nearest
  let best = [-99, 0]
  for (let m = -1; m <= 1; m += 0.02) {
    let c = 99
    for (const [out, z] of near.values()) c = Math.min(c, out - m * z)
    if (c > best[0]) best = [c, m]
  }
  return Array.from({ length: n + 1 }, (_, i) => {
    const z = (i / n - 0.5) * 2 * DEEP
    return [-side * (best[0] + best[1] * z - 0.03), at[1] + z]
  })
}
const QUAYS = each(quay)

/** How far the road at (x, z) is above the ground. */
const lift = (x, z) => {
  for (const b of BRIDGES)
    if (Math.abs(z - b.z) < 0.7) return DECK * rise(Math.abs(x - b.x) - b.w, SLOPE)
  for (const { road, left, side, high, end } of STAGES) {
    const out = (end[0] - x) * side // from the end of the road, over the stage and the steamer's deck
    if (out >= 0 && out < 2.4 && Math.abs(z - end[1]) < DEEP + 0.02) return PIER
    let near = ROAD + 0.06,
      h = 0
    for (let i = 1; i < road.length; i++) {
      const [a, b] = [road[i - 1], road[i]],
        [u, v] = [b[0] - a[0], b[1] - a[1]],
        f = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))),
        d = Math.hypot(a[0] + u * f - x, a[1] + v * f - z)
      if (d < near) {
        near = d
        h = high(lerp(left[i - 1], left[i], f))
      }
    }
    if (h) return h
  }
  if (Math.hypot(x - BLUFF.x, z - BLUFF.z) > 7.5) return 0
  return BLUFF.high * rise(offTop(x, z), CLIMB)
}
/** Where wheels touch: the ground, or the slope or deck there. */
const floorAt = (x, z) => 0.06 + lift(x, z)
const onDeck = (x, z) => BRIDGES.some((b) => Math.abs(z - b.z) < 0.7 && Math.abs(x - b.x) < b.w)
const offRoad = around(ROADS.flat())
/** Port Myriad's quay, along the water: west, north, east, south. */
const QUAYSIDE = [6.95, 5.9, 12.7, 9.95]
// Beyond the towns the land is wild: ponds with reeds, flower meadows, rocky hills and woods, out past every edge
const PONDS = [
    [-2.6, 1, 1.4, 0.85],
    [-1.2, 2.4, 0.8, 0.5],
    [11.8, -3.5, 1.15, 0.8],
    [-20.4, 8.4, 1.6, 1],
    [14.6, -13.6, 1.5, 0.9],
    [-7.4, 10.8, 1.3, 0.7],
    [-29, 4, 2, 1.2],
    [17, -17.5, 1.8, 1],
  ],
  MEADOWS = [
    [-12, -1.4, 1.5, 1.2, 0],
    [-0.4, -2.6, 2.2, 1.5, 1],
    [9.2, 1.2, 2.4, 1.5, 0],
    [6.9, -13, 1.9, 1.2, 2],
    [14, -10.6, 1.5, 1.1, 1],
    [-3, 10.4, 1.9, 1.1, 0],
    [-17.6, 11.2, 2.2, 1.3, 1],
    [17.2, 6.4, 1.1, 1, 2],
    [-25, 9.6, 3, 1.6, 2],
    [-4.6, 4.3, 1.5, 0.9, 2],
    [18.4, -8.6, 2.2, 1.6, 0],
    [-33, -4, 3, 1.8, 0],
    [24, -15, 2.6, 1.4, 1],
    [-0.6, -14.8, 1.7, 1, 0],
    [9.6, -17, 2.2, 1.2, 2],
  ],
  /** Islands off the shore, each half as wide as the one before it. */
  ISLES = [1.7, 0.85, 0.425, 0.2125].map((r, i, all) => [
    -13 + all.slice(0, i).reduce((x, a, j) => x + a * 1.35 + all[j + 1] * 1.35, 0),
    18.6 + i * 0.12,
    r,
  ]),
  /** Boats under sail: where each is about, its turn, and which sail it has. */
  SAILS = [
    [9.5, 20.2, 0.5, 'red'],
    [24.4, 2.4, -0.4, 'yellow'],
    [-24, 20, 0.9, 'teal'],
  ],
  HILLS = [
    [12.2, 0.5, 1.15, 0.75],
    [7.9, -6, 1.25, 0.8],
    [18.6, -12.8, 1.9, 1.2],
    [17.2, -11.5, 1.2, 0.75],
    [-23.6, 6.6, 1.6, 0.95],
    [-13.4, 11.2, 1.5, 0.8],
    [-26.6, 12, 2, 1.1],
  ]
/**
 * The high ground, as lines of [x, z, how high, how wide]: two walls of hills with Octus Valley between them, open to the south, and
 * the mountains that the rivers come down from.
 */
const RIDGES = [
  [
    [-22.6, 3.4, 0.7, 2],
    [-20.6, 0.4, 2.2, 1.9],
    [-19.7, -3, 3.2, 1.9],
    [-19.5, -6.4, 3.5, 1.9],
    [-19.6, -10, 3.3, 2],
    [-19, -14, 3.7, 2.4],
    [-17, -18, 4.2, 2.8],
  ],
  [
    [-18.2, -16.2, 3.6, 2.6],
    [-14.2, -14.6, 3.7, 1.9],
    [-13.6, -19, 4, 2.4],
  ],
  [
    [-5.5, 1.4, 1, 1.1],
    [-5.8, -1.4, 2.7, 1.35],
    [-5.9, -4.6, 3.4, 1.45],
    [-5.9, -7.8, 3, 1.3],
  ],
  [
    [-6.1, -13.2, 3, 1.5],
    [-5.6, -17, 3.8, 2.1],
    [-3.6, -20.4, 3.8, 2.5],
  ],
  [
    [-30, -14, 3.6, 3.2],
    [-27, -21, 5, 3.4],
    [-19.4, -24.6, 6, 3.2],
    [-15, -27, 5.6, 3],
  ],
  [
    [-6.4, -25.6, 5.8, 2.9],
    [-1.4, -26.2, 6.4, 3],
  ],
  [
    [10.2, -24.6, 5.4, 3.2],
    [16.6, -25.2, 6.5, 3.2],
    [24, -23.6, 5, 3.4],
    [32, -22.6, 3.8, 3.2],
  ],
].map((r) => smooth(r, 0.5))
const raw = (x, z) => {
  let h = 0
  for (const r of RIDGES) {
    let one = 0
    for (const [a, b, high, wide] of r) {
      const d = ((a - x) ** 2 + (b - z) ** 2) / (wide * wide)
      if (d < 6) one = Math.max(one, high * Math.exp(-d) * (1 + 0.06 * Math.sin(a * 1.3 + b * 0.9)))
    }
    h = Math.hypot(h, one)
  }
  return h
}
/** How far from anything that needs level ground: water, roads, towns, the spaceport, meadows and hills that stand alone. */
const level = around([
  ...RIVERS.flat().map(([x, z, w]) => [x, z, w + 0.25]),
  ...SHORE.map(([x, z]) => [x, z, 0.25]),
  ...ROADS.flat().map(([x, z]) => [x, z, ROAD + 0.1]),
  ...TOWNS.map((t) => [t.x, t.z, 2.7]),
  [PORT.x, PORT.z, 2.6],
  ...[...PONDS, ...MEADOWS, ...HILLS].map(([x, z, r]) => [x, z, r + 0.2]),
])
/** How high the ground is: nothing by the water, the roads and the towns, rising to the hills beyond them. */
const ground = (x, z) => {
  const h = raw(x, z)
  if (h < 0.05) return 0
  return h * ease(clamp(level(x, z) / (1 + h * 0.42), 0, 1)) * ease(clamp((h - 0.05) / 0.4, 0, 1))
}
const inRound = (l, m) => (x, z) =>
    l.some((f) => Math.hypot((f[0] - x) / (f[2] + m), (f[1] - z) / ((f[3] ?? f[2]) + m)) < 1),
  inPond = inRound(PONDS, 0.35),
  onHill = inRound(
    HILLS.map((h) => [h[0], h[1], h[2], h[2] * 0.95]),
    0.2,
  ),
  inMeadow = inRound(MEADOWS, 0)
const busy = (x, z, m) =>
  // a closed road's board is seen whole
  Object.values(GATES).some(
    ({ board: [a, b] }) => Math.abs(a - x) < 1.7 + m && Math.abs(b + 0.3 - z) < 1.3 + m,
  ) ||
  (x > QUAYSIDE[0] - m && x < QUAYSIDE[2] + m && z > QUAYSIDE[1] - m && z < QUAYSIDE[3] + m) ||
  offWater(x, z) < 0.35 + m ||
  TOWNS.some((t) => Math.hypot(t.x - x, t.z - z) < (t.clear ?? 2.35) + m) ||
  Math.hypot(PORT.x - x, PORT.z - z) < 2.3 + m

/** The way from the ship's ramp to its stage. */
const WALK = STOPS.spaceport.road.slice(nearest(STOPS.spaceport.road, ...FOOT)[1] + 1)
/** Where AST-3R waits on each stage. */
const HOME = each(({ at, side }, id) => [QUAYS[id][4][0] + side * 0.52, at[1]])

export {
  STOPS,
  REACH,
  WALK,
  FOOT,
  HOME,
  BERTHS,
  BOAT,
  DEEP,
  QUAYS,
  SIDES,
  YARD,
  LANE,
  RING,
  wayOf,
  ROAD,
  WAY,
  RIVERS,
  SHORE,
  SEA,
  inSea,
  offRiver,
  offWater,
  corners,
  heading,
  ground,
  BRIDGES,
  PIER,
  lift,
  floorAt,
  onDeck,
  ROADS,
  offRoad,
  ISLES,
  SAILS,
  PONDS,
  MEADOWS,
  HILLS,
  QUAYSIDE,
  inPond,
  onHill,
  inMeadow,
  busy,
}
