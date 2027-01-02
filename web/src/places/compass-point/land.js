// The lie of Eulerwick (specs/design/world-04/compass-point/eulerwick.md §3), as plain numbers. x runs east, z runs south, and (0, 0) is
// the middle of the round floor. The town lies level at 0, the beach under its cliff 1.2 lower.
import { curve } from '../town/curves.js'
import { makeNear } from './near.js'

/** The usual view looks north-east, from the land side, with the sea behind. */
export const YAW = -Math.PI / 4
const TAU = Math.PI * 2,
  DEG = Math.PI / 180,
  H = Math.SQRT1_2,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v))
/**
 * A place as the usual view shows it: so far to the right of the middle, and so far up. The town was laid out that way, so that no
 * front is hidden from it. And a way there: 0 to the right, 90 up.
 */
export const seen = (r, u) => [(r + u) * H, (r - u) * H]
const way = (deg, on = 1) => seen(Math.cos(deg * DEG) * on, Math.sin(deg * DEG) * on)

/* ---- the seven: the middle of each one's doorway, and the way it faces ---- */
const door = (r, u, turn) => {
  const [x, z] = seen(r, u)
  return { x, z, a: YAW + turn }
}
export const SHOP = {
  light: door(-1.5, 32, 0.05),
  glass: door(-16.4, 7.8, 0.15),
  roads: door(16, 6, -0.1),
  kites: door(0.4, -22.6, 0.06),
  tent: door(-30.5, -15.5, 0.14),
  ramp: door(28.5, -17.5, -0.14),
  slide: door(-45, 5.5, 0.22),
}
/** The six whose doors the lanes join. */
export const SIX = ['light', 'glass', 'roads', 'kites', 'tent', 'ramp']
/** A place before a door: u to the right as the usual view sees it, v out from its front. */
export const before = ({ x, z, a }, u, v) => [
  x + u * Math.cos(a) + v * Math.sin(a),
  z - u * Math.sin(a) + v * Math.cos(a),
]
/**
 * How much ground each takes: from u0 to u1 across, and back to v1 behind its front (and out to v0 before it). high: how high it
 * stands. Every wall of it is inside.
 */
export const FOOT = {
  light: [
    { u0: -3.1, u1: 3.1, v0: 0, v1: -6.2, high: 15 },
    { u0: 3, u1: 9, v0: -1.4, v1: -6.4, high: 4.6 },
  ],
  glass: [{ u0: -3.7, u1: 3.7, v0: 0, v1: -8.6, high: 9.4 }],
  roads: [{ u0: -2.2, u1: 9.4, v0: 0, v1: -6.2, high: 5.2 }],
  kites: [{ u0: -2.72, u1: 2.72, v0: 0, v1: -4.78, high: 9 }],
  tent: [{ u0: -3.6, u1: 3.6, v0: 0, v1: -7.2, high: 6.4 }],
  ramp: [
    { u0: -1.5, u1: 1.5, v0: 0, v1: -2.6, high: 4.2 },
    { u0: -3, u1: 8, v0: -3.5, v1: -9.5, high: 3.4 },
  ],
  slide: [],
}
/** The round of shell before each of the six, where four lanes end. */
export const APRONS = Object.fromEntries(
  SIX.map((id) => {
    const [x, z] = before(SHOP[id], 0, 3.4)
    return [id, { x, z, r: 2.9 }]
  }),
)
/** The playground of Slide Repair: a round of sand. Its cart stands at the front of it. */
export const PLAY = (() => {
  const [x, z] = before(SHOP.slide, 0.6, -5.4)
  return { x, z, r: 7 }
})()

/* ---- the middle ---- */
/** A compass: 36 stones round, ten degrees each. ring: how far the shell goes that lies round it. */
export const FLOOR = { r: 5.6, stones: 36, ring: 6.9 }

/* ---- the twelve lanes: an octahedron, flattened. Each goes from the edge of one apron to the edge of another ---- */
/** On an apron's edge, that way from its middle as the view shows it. going: 1 leaves it there, -1 comes in. turn: how far it bends from straight out. */
const rim = (id, deg, going, { turn = 0, bend } = {}) => {
  const { x, z, r } = APRONS[id],
    [c, s] = way(deg)
  return { p: [x + c * r, z + s * r], d: way(deg + turn, going), bend }
}
const by = (r, u, deg, bend) => ({ p: seen(r, u), d: way(deg), bend })
/** Half the width of a lane. */
export const WIDE = 1.35
const lane = (from, to, ...points) => ({ from, to, w: WIDE, line: curve(points) })
export const LANES = [
  // from the lighthouse to the two before it, and between those
  lane('light', 'glass', rim('light', 236, 1), rim('glass', 24, -1, { turn: 14, bend: 0.5 })),
  lane('light', 'roads', rim('light', 306, 1), rim('roads', 156, -1, { turn: -14, bend: 0.5 })),
  lane('glass', 'roads', rim('glass', -16, 1, { turn: 20 }), by(0, 7.9, 0), rim('roads', 198, -1, { turn: -22 })), // prettier-ignore
  // from those two to Kite Shop
  lane('glass', 'kites', rim('glass', -64, 1), rim('kites', 161, -1, { turn: -6, bend: 0.5 })),
  lane('roads', 'kites', rim('roads', 246, 1), rim('kites', 25, -1, { turn: 6, bend: 0.5 })),
  // and out to the two at the corners
  lane('glass', 'tent', rim('glass', 218, 1, { turn: 6 }), rim('tent', 24, -1, { turn: 16, bend: 0.5 })), // prettier-ignore
  lane('roads', 'ramp', rim('roads', -38, 1, { turn: -6 }), rim('ramp', 150, -1, { turn: -14, bend: 0.5 })), // prettier-ignore
  lane('kites', 'tent', rim('kites', 202, 1), by(-14, -26.4, 173), rim('tent', -22, -1)),
  lane('kites', 'ramp', rim('kites', -22, 1), by(14.8, -27.6, 7), rim('ramp', 202, -1)),
  // the three that run round the outside
  lane('tent', 'ramp', rim('tent', -66, 1), by(-15.5, -34.6, -14), by(1, -37, 0), by(16.4, -34.4, 18), rim('ramp', 246, -1)), // prettier-ignore
  lane('tent', 'light', rim('tent', 174, 1), by(-40.2, -9.6, 86), by(-33.4, 9.5, 64), by(-19, 26, 32), rim('light', 186, -1)), // prettier-ignore
  lane('light', 'ramp', rim('light', -6, 1), by(15, 25.2, -36), by(30.2, 12, -60), by(41.6, -9.4, -84), rim('ramp', -10, -1)), // prettier-ignore
]

/* ---- the coast: the edge of the town's own ground, and where the sand ends in the water ---- */
/** How high the beach is, and how low the sea lies. */
export const BEACH = -1.2
export const WATER = BEACH - 0.78
export const CLIFF = curve(
  [
    by(-190, 84, -4),
    by(-84, 64, -18),
    by(-30, 46.5, -8),
    by(-4, 46.5, -2),
    by(15.4, 41.6, -24),
    by(28.6, 31, -54),
    by(36.4, 17.4, -62),
    by(43.6, 1.6, -68),
    by(47.4, -13, -86),
    by(45, -27, -106),
    by(40, -48, -88),
    by(48, -84, -66),
    by(84, -170, -66),
  ],
  0.5,
).map(({ p }) => p)
/** Where the sand leaves the cliff, where it comes back to it, and how far it goes out between. */
export const SHORE = curve(
  [
    by(-190, 84, -4),
    by(-84, 64, -18),
    by(-30, 46.5, -8),
    by(-4, 46.5, -2),
    by(15.4, 41.6, -24),
    by(29, 31.5, -46),
    by(42.6, 25, -24),
    by(56, 15, -56),
    by(61.6, -3, -84),
    by(59.4, -23, -106),
    by(44, -42, -122),
    by(41, -54, -84),
    by(48, -84, -66),
    by(84, -170, -66),
  ],
  0.5,
).map(({ p }) => p)
export const LANDWARD = [seen(-60, -260), seen(-260, -120)]
const cliff = makeNear(CLIFF, LANDWARD),
  shore = makeNear(SHORE, LANDWARD)
/** How far a place is from the edge of the town's ground, and from the water: more than 0 on the land's side, as far as it matters. */
export const inland = (x, z) => cliff(x, z)
export const ashore = (x, z) => shore(x, z)

/* ---- the landing ---- */
/** The stage: from the sand out to x0, w to each side of z. x1: where it begins. */
export const LANDING = { z: 33.6, w: 2.5, x0: 52.4, x1: 39.2 }
/** The way down to it. It is level as far as the cliff, then falls 1 in 14, and is level again on the sand. */
export const DOWN = (() => {
  const line = curve([
      rim('ramp', -50, 1),
      by(38.4, -28.8, 4),
      by(48.6, -21, 66),
      by(50.4, -6, 84),
      { p: [LANDING.x1, LANDING.z], d: [1, 0] },
    ]),
    far = [0]
  line.slice(1).forEach(({ p }, i) => far.push(far[i] + Math.hypot(p[0] - line[i].p[0], p[1] - line[i].p[1]))) // prettier-ignore
  return { line, far, w: WIDE, from: 21.5, to: 41 }
})()
const ease = (t) => t * t * (3 - 2 * t)
/** How high the way down is, so far along it. */
export const fall = (d) => {
  // even, but for a soft beginning and end
  const t = clamp((d - DOWN.from) / (DOWN.to - DOWN.from), 0, 1),
    e = 0.12
  if (!t) return 0
  const s = t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - (1 - t) ** 2 / (2 * e) : t - e / 2
  return (BEACH * s) / (1 - e)
}
/** How far along the way down a place is, and how far to the side of it; null further than m from its middle. */
export const onDown = (x, z, m = DOWN.w) => {
  let best = m * m,
    at = -1
  for (let i = 0; i < DOWN.line.length; i++) {
    const { p } = DOWN.line[i],
      d = (p[0] - x) ** 2 + (p[1] - z) ** 2
    if (d <= best) {
      best = d
      at = i
    }
  }
  if (at < 0) return null
  const { p, d } = DOWN.line[at]
  return {
    far: DOWN.far[at] + (x - p[0]) * d[0] + (z - p[1]) * d[1],
    side: (x - p[0]) * -d[1] + (z - p[1]) * d[0],
  }
}

/* ---- the other ways, which have no stones along them ---- */
export const WAYS = [
  { id: 'landing', w: DOWN.w, line: DOWN.line },
  {
    ...{ id: 'playground', w: 1.15 },
    line: curve([by(-39, -2, 178), { p: before(SHOP.slide, 0, 1.5), d: way(180) }]),
  },
  {
    ...{ id: 'fairgrounds', w: 1.6 },
    line: curve([
      rim('tent', 204, 1),
      by(-46, -26, 176),
      by(-70, -20, 168),
      by(-104, -18, 184),
      by(-180, -28, 184),
    ]),
  },
  {
    ...{ id: 'port-ledger', w: 1.6 },
    line: curve([
      by(22.2, -32.6, -60),
      by(25, -45, -88),
      by(20, -68, -104),
      by(14, -96, -84),
      by(30, -170, -74),
    ]),
  },
]

const near = (line, x, z) => {
  let d = Infinity
  for (const { p } of line) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2)
  return Math.sqrt(d)
}
/** Whether a place is on a lane, an apron, the round floor, the playground or a way, or nearer than m to one. */
export const onWay = (x, z, m = 0) =>
  Math.hypot(x, z) < FLOOR.ring + m ||
  Math.hypot(x - PLAY.x, z - PLAY.z) < PLAY.r + m ||
  Object.values(APRONS).some((o) => Math.hypot(o.x - x, o.z - z) < o.r + m) ||
  [...LANES, ...WAYS].some(({ line, w }) => near(line, x, z) < w + m + 0.1)

/** Points on a circle, from one way out to another. */
export const arcOf = (x, z, r, a = 0, b = TAU, n = 48) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n
    return [x + Math.cos(t) * r, z + Math.sin(t) * r]
  })

/* ---- where small games go (eulerwick.md §6): left empty, r round, with room to go all the way round. from: where AST-3R stands ---- */
const spotAt = (r, u, more) => {
  const [x, z] = seen(r, u)
  return { x, z, ...more }
}
/** The knoll of chalk on the headland, with the cave in it: the middle of its mouth, and the way that looks. r: how wide the knoll is. */
export const KNOLL = { ...spotAt(18.4, 32.6), a: YAW + 0.1, r: 4.4 }
export const SPOTS = {
  /** Lewis's cart, on the green between two lanes: lanterns hang from it. */
  cart: spotAt(-12, -22.3, { r: 1.5, from: seen(-11.6, -24.7) }),
  /** Before the cave. Its lamp stands on a post to one side. */
  cave: { ...KNOLL, r: 1.5, from: before(KNOLL, 0, 3.6) },
  /** Margherita's table, under its parasol. */
  paper: spotAt(-6.2, -11, { r: 1.5, from: seen(-4.6, -9.1) }),
  /** The lawn before the lighthouse. */
  cat: spotAt(-0.2, 14.8, { r: 3, from: seen(-0.2, 10.8) }),
  /** The signpost to the sea, in the corner where two lanes part, by the middle floor. */
  sea: spotAt(4.5, 10.4, { r: 0.5, from: seen(3.2, 9.8) }),
  /** The ice cream cart, on the green beside Road Crew. */
  ices: spotAt(11.5, 13.6, { r: 1.7, from: seen(9.8, 11.5) }),
  /** The stump laid for tea, by a tree on the lawn west of the lighthouse. */
  tea: spotAt(-13.1, 36.8, { r: 1.4, from: seen(-15.1, 35.5) }),
  /** On the sand: the crab's square, and the rock pool. */
  crab: spotAt(43.6, 16.6, { r: 2, from: seen(45.4, 14) }),
  pool: spotAt(50, 15.6, { r: 1.7, from: seen(48.6, 12.8) }),
  /** The top of the pole of the Surveyor's Tent, where its weathervane turns. From the tent's door it is over the top of the window. */
  vane: (() => {
    const [x, z] = before(SHOP.tent, 0, -3.6)
    const [u, v] = seen(4.4, 6)
    return { x, z, y: 7.5, from: [x + u, z + v] }
  })(),
}

/* ---- how high it is, and how far people go ---- */
const onStage = (x, z, m = 0) =>
  x > LANDING.x1 - 0.3 && x < LANDING.x0 - m && Math.abs(z - LANDING.z) < LANDING.w - m
/** Whether a place is near enough to the way down to ask. */
const byDown = (x, z) => x > 2 && x < LANDING.x1 + 3 && z > 30 && z < 58
/** How far from the water the sand begins to fall, to reach it. */
const WET = 6
/** The sand, and its bed under the water. */
export const sand = (x, z) =>
  BEACH + (WATER - BEACH) * clamp((WET - ashore(x, z)) / WET, 0, 1) - 1.4 * clamp(-ashore(x, z) / 5, 0, 1) // prettier-ignore
export function height(x, z) {
  if (inland(x, z) >= 0) return 0
  if (byDown(x, z)) {
    const on = onDown(x, z)
    if (on) return fall(on.far)
  }
  return onStage(x - 3, z) || onStage(x, z) ? BEACH : sand(x, z)
}
/** The same land without its cliff, for the view to go over: nothing jumps where that is passed over. */
export const lie = (x, z) => BEACH * ease(clamp((2 - inland(x, z)) / 9, 0, 1))

/** Past this it is only country: how far to each side and up and down, as the usual view shows it. */
const REACH = { r: 3, u: 0, w: 62, h: 50 }
export const GRID = { x0: -52, z0: -52, nx: 425, nz: 433 }
/** Where nobody can be, however little room they take beyond m: off the edge of the cliff or of the town, or in the water. */
export function blocked(x, z, m) {
  const [r, u] = [(x + z) * H - REACH.r, (x - z) * H - REACH.u]
  if (onStage(x, z, m + 0.1)) return false
  if (Math.hypot(r / (REACH.w - m), u / (REACH.h - m)) > 1) return true
  const c = inland(x, z)
  if (c > 0.3 + m) return false
  if (byDown(x, z)) {
    const on = onDown(x, z, DOWN.w + 0.3 + m)
    if (on && Math.abs(on.side) < DOWN.w - m) return false
    if (on && on.far < DOWN.to) return true
  }
  return c > -0.35 - m || ashore(x, z) < 1.2 + m
}
