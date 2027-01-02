// The lie of Fourfair (specs/design/world-04/fairgrounds/fourfair.md §3), as plain numbers. x runs east, z runs south, and (0, 0) is
// the middle of the round floor in the middle of the fair.
import { curve } from '../town/curves.js'

/** The usual view looks north-west, from the far side of the fair. */
export const YAW = Math.PI / 4
const SE = Math.PI / 4,
  TAU = Math.PI * 2

/* ---- the four tents: the middle of each one's front, and the way it faces ---- */
export const TENT = {
  planner: { x: -4, z: -8.7, a: SE },
  science: { x: 0, z: -25.2, a: 0 },
  paddock: { x: -25, z: 8.9, a: SE },
  rope: { x: 21, z: 8, a: 0 },
}
/** A place before a tent: u to its right as it looks out, v out from its front. */
export const before = ({ x, z, a }, u, v) => [
  x + u * Math.cos(a) + v * Math.sin(a),
  z - u * Math.sin(a) + v * Math.cos(a),
]
/** The round of sand before each, where three lanes end. */
export const APRONS = Object.fromEntries(
  Object.entries({ planner: 2.8, science: 2.9, paddock: 2.9, rope: 3.1 }).map(([id, v]) => {
    const [x, z] = before(TENT[id], 0, v)
    return [id, { x, z, r: 2.75 }]
  }),
)

/* ---- the middle ---- */
/** A yard has 36 inches, and the floor as many stones round it. ring: how far the sand goes that lies round it all. */
export const FLOOR = { r: 5.2, stones: 36, ring: 7.5 }
/** The way round the floor that two of the lanes share a part of. */
const ROUND = FLOOR.ring - 1.3
/**
 * The bandstand, on the north-west side of it. up: how high its boards are, and there is a ramp of 1 in 12 to them. way: which way
 * that comes down, from east towards south. w: half its width.
 */
export const BAND_STAND = {
  ...{ x: -2.66, z: -1.36, r: 1.95, up: 0.3 },
  ramp: { way: Math.PI / 2, w: 0.95, long: 0.3 * 12 },
}
const { ramp } = BAND_STAND,
  RAMP = [Math.cos(ramp.way), Math.sin(ramp.way)],
  /** How far from the bandstand's middle its ramp begins: where its sides meet the edge of the boards. */
  TOP = Math.sqrt(BAND_STAND.r ** 2 - ramp.w ** 2) - 0.02
/** Where the ramp begins and ends. */
export const RAMP_ENDS = [TOP, TOP + ramp.long].map((d) => [
  BAND_STAND.x + RAMP[0] * d,
  BAND_STAND.z + RAMP[1] * d,
])

/* ---- the six lanes: a tetrahedron, flattened. Each goes from the edge of one apron to the edge of another ---- */
const deg = Math.PI / 180
/** On an apron's edge, that way from its middle. going: 1 leaves it there, -1 comes in. turn: how far it bends from straight out. */
const rim = (id, way, going, { turn = 0, bend } = {}) => {
  const { x, z, r } = APRONS[id],
    [c, s] = [Math.cos(way * deg), Math.sin(way * deg)],
    t = (way + turn) * deg
  return { p: [x + c * r, z + s * r], d: [Math.cos(t) * going, Math.sin(t) * going], bend }
}
/** On the way round the floor. on: 1 goes round from east towards south, -1 the other way. */
const round = (way, on, bend) => {
  const [c, s] = [Math.cos(way * deg), Math.sin(way * deg)]
  return { p: [c * ROUND, s * ROUND], d: [-s * on, c * on], bend }
}
/** Half the width of a lane. */
export const WIDE = 1.35
const lane = (from, to, ...points) => ({ from, to, w: WIDE, line: curve(points) })
export const LANES = [
  // the three that come in to the middle
  lane(
    ...['science', 'planner'],
    rim('science', 90, 1),
    { p: [2.1, -13.6], d: [-0.05, 1] },
    rim('planner', -44, -1),
  ),
  lane(
    ...['planner', 'rope'],
    rim('planner', -4, 1, { turn: 14 }),
    round(-48, 1, 0.36),
    round(-24, 1, 0.36),
    { p: [11.4, 6.7], d: [0.86, 0.51] },
    rim('rope', 180, -1),
  ),
  lane(
    ...['planner', 'paddock'],
    rim('planner', 152, 1, { turn: -36 }),
    round(-164, -1, 0.36),
    round(-180, -1, 0.36),
    { p: [-12.6, 7.6], d: [-0.86, 0.51] },
    rim('paddock', 6, -1),
  ),
  // the three that run round the outside
  lane(
    ...['paddock', 'science'],
    rim('paddock', -48, 1),
    { p: [-18.2, -2.6], d: [0.04, -1] },
    { p: [-13.4, -16.4], d: [0.6, -0.8] },
    rim('science', 184, -1),
  ),
  lane(
    ...['science', 'rope'],
    rim('science', -4, 1),
    { p: [12.4, -20.6], d: [0.98, 0.2] },
    { p: [25.4, -10.6], d: [0.48, 0.88] },
    { p: [28.4, 3.6], d: [-0.06, 1] },
    rim('rope', -4, -1),
  ),
  lane(
    ...['rope', 'paddock'],
    rim('rope', 122, 1),
    { p: [11.8, 19.4], d: [-0.92, 0.39] },
    { p: [-1.5, 21.6], d: [-1, 0] },
    { p: [-14.4, 19.2], d: [-0.9, -0.44] },
    rim('paddock', 66, -1),
  ),
]

/* ---- the river, along the west ---- */
const wave = (d, a, s) => a * (1 - Math.cos(d * s))
/** The stage: from the bank out to x0, w to each side of z. */
export const LANDING = { z: -6.4, w: 2.5, x0: -44.7 }
/** The bank on the fair's side, and the one across the water. */
export const bank = (z) => {
  const d = z - LANDING.z
  return -(41.9 + wave(d, 0.7, 0.08) + wave(d, 0.4, 0.21) + wave(d, 6, 0.016))
}
export const farBank = (z) => bank(z) - 9.4 - 0.7 * Math.sin(z * 0.13)

/** The road's bridge over it, in the north-west: where its middle line is, and half its width. */
export const BRIDGE = { z: -35.5, w: 2, x0: bank(-35.5) - 10.6, x1: bank(-35.5) + 1.3 }
/* ---- the other ways: with no measure along them ---- */
export const WAYS = [
  {
    ...{ id: 'landing', w: 1.35 },
    line: curve([
      { p: [-19.2, -5.4], d: [-1, 0.02] },
      { p: [-27, -5.9], d: [-1, -0.06] },
      { p: [bank(LANDING.z) + 0.52, LANDING.z], d: [-1, 0] },
    ]),
  },
  {
    ...{ id: 'evenwheel', w: 1.6 },
    line: curve([
      { p: [-15.3, -15.9], d: [-0.8, -0.6], bend: 0.5 },
      { p: [-26, -27.6], d: [-0.76, -0.65] },
      { p: [BRIDGE.x1, BRIDGE.z], d: [-1, 0], bend: 0.5 },
    ]),
  },
  {
    ...{ id: 'eulerwick', w: 1.6 },
    line: curve([
      rim('rope', 47, 1, { turn: -8 }),
      { p: [29.6, 18.4], d: [0.74, 0.67] },
      { p: [45, 33], d: [0.8, 0.6] },
      { p: [72, 44], d: [0.97, 0.24] },
      { p: [104, 54], d: [0.9, 0.44] },
      { p: [160, 74], d: [0.97, 0.24] },
    ]),
  },
  {
    ...{ id: 'ring', w: 0.95 },
    line: curve([rim('paddock', 128, 1, { turn: 14 }), { p: [-29.5, 16.2], d: [-0.9, 0.44] }]),
  },
]
/** Where the sand goes in under each flap. */
export const THRESHOLDS = Object.entries(TENT).map(([id, tent]) => ({
  ...{ id, w: id === 'paddock' ? 1.9 : 1.15 },
  line: curve([
    { p: before(tent, 0, -0.7), d: [Math.sin(tent.a), Math.cos(tent.a)] },
    { p: before(tent, 0, 1.4), d: [Math.sin(tent.a), Math.cos(tent.a)] },
  ]),
}))
/** On from the bridge, on the other side of the river. */
export const BEYOND = {
  w: 1.6,
  line: curve([
    { p: [BRIDGE.x0, BRIDGE.z], d: [-1, 0] },
    { p: [-72, -40], d: [-0.94, -0.34] },
    { p: [-98, -44], d: [-0.96, 0.28] },
    { p: [-170, -36], d: [-1, 0] },
  ]),
}
const near = (line, x, z) => {
  let d = Infinity
  for (const { p } of line) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z))
  return d
}
/** Whether a place is on a lane, an apron, the round floor or a way, or nearer than m to one. */
export const onWay = (x, z, m = 0) =>
  Math.hypot(x, z) < FLOOR.ring + m ||
  Object.values(APRONS).some((o) => Math.hypot(o.x - x, o.z - z) < o.r + m) ||
  [...LANES, ...WAYS, BEYOND].some(({ line, w }) => near(line, x, z) < w + m + 0.1)

/* ---- the paddock behind Paddock Builder: 6 squares by 4, each so wide ---- */
export const PADDOCK = { x: -36.2, z: 1.8, nx: 6, nz: 4, size: 1.3 }

/** The tiled map: the middle of its foot, and the way it faces. w: how wide it is; h: how high its picture is; y: how high that begins. */
export const MAP = { x: 12.6, z: -13.2, a: 0.42, w: 6.2, h: 3.3, y: 0.62 }

/* ---- where small games go (fourfair.md §6). Those with an r are left empty, that far round, with room to go all the way round them;
   the others are part of something that is here. from: where AST-3R can stand to look ---- */
export const SPOTS = {
  /** Garrett's trestle: its boards are bare, so high. */
  colors: { x: 8.2, z: -10.4, a: 0.62, w: 1.9, d: 1, top: 0.86, from: [8.9, -8.7] },
  /** The giant vegetables, on a table that runs along x. On the side of it nearest the lane three sticks can lean. */
  vegetables: { x: 12.4, z: -25.1, a: 0.06, w: 6.6, d: 1.5, top: 0.72, from: [11, -22.7] },
  /** The pumpkin on the grass beside it: how wide and how high. pole: what it is measured with, to its left in the usual view. */
  pumpkin: { x: 17.6, z: -23.3, r: 1.12, h: 1.62, from: [15.6, -22.4], pole: { x: 16.15, z: -21.85 } }, // prettier-ignore
  /** A pump for it, to its right. */
  pump: { x: 20.57, z: -23.02, from: [21.2, -23.55] },
  /** The show ring: r is the inside of its rail. */
  ring: { x: -33.4, z: 18.4, r: 3.5, from: [-29.2, 16.1] },
  /** The mirror tent: the middle of its front, which is open. Three mirrors fit along its back, `back` behind the front. */
  mirrors: { x: -1, z: 19, a: 0.04, w: 6.4, back: 2.1, from: [-1, 20.6] },
  /** The high striker, with nothing tall right behind it or before it from the usual view: no lamp, and no pole of a tent. */
  striker: { x: 10.5, z: -4.8, r: 1.35 },
  /** The prize table under its awning, turned to the lane. A goose has room beside it. */
  prizes: { x: 21, z: -8.6, a: 0.95, w: 3.2, d: 0.9, top: 0.8, from: [22.6, -7.4] },
  /** The lawn with weeds and roses on it: 10 squares by 6, each so big, its long side across the usual view. */
  lawn: { x: -14, z: -0.2, a: SE, size: 0.46, from: [-12.3, 1.5] },
  /** The acrobats' wagon: one of the caravans, with a curtain for a door. */
  wagon: { x: 15, z: 25.2, a: 0.35, from: [18.2, 28] },
  /** The round mat they stand on, beside it. */
  mat: { x: 19.7, z: 24, r: 1.9 },
}

/** How wide the border of stones round the lawn is. */
export const LAWN_EDGE = 0.16

/* ---- how high it is, and how far people go ---- */
/** The boards of the bandstand, and its ramp. All the rest is level. */
export function height(x, z) {
  const [dx, dz] = [x - BAND_STAND.x, z - BAND_STAND.z],
    along = dx * RAMP[0] + dz * RAMP[1],
    aside = Math.abs(dx * RAMP[1] - dz * RAMP[0])
  if (aside <= ramp.w && along > TOP && along < TOP + ramp.long)
    return BAND_STAND.up * (1 - (along - TOP) / ramp.long)
  return Math.hypot(dx, dz) < BAND_STAND.r ? BAND_STAND.up : 0
}
/** Past this it is only country. */
export const REACH = { x1: 35, z0: -34, z1: 33 }
export const GRID = { x0: -46, z0: -36, nx: 329, nz: 281 }
/** Where nobody can be, however little room they take beyond m: in the water, or off the edge of the town. */
export const blocked = (x, z, m) =>
  x > REACH.x1 - m ||
  z < REACH.z0 + m ||
  z > REACH.z1 - m ||
  (x < bank(z) + 0.25 + m && !(x > LANDING.x0 + 0.1 + m && Math.abs(z - LANDING.z) < LANDING.w - m))

/** Points on a circle, from one way out to another. */
export const arcOf = (x, z, r, a = 0, b = TAU, n = 48) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n
    return [x + Math.cos(t) * r, z + Math.sin(t) * r]
  })
