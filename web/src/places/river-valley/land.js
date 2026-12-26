// The lie of World 4's map (specs/design/world-04/places.md §1): the river, the towns' places, the roads and the wilderness, as plain
// numbers. x runs east, z runs south. river-valley.js draws it.
const lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t)
export const TOWNS = [
  {
    id: 'hearthbake',
    name: 'Hearthbake',
    line: 'Fractions and decimals',
    x: -4.5,
    z: 1.9,
    built: true,
  },
  { id: 'port-ledger', name: 'Port Ledger', line: 'Big numbers', x: 4.1, z: 8.2 },
  { id: 'cogsworth', name: 'Cogsworth', line: 'Operations and patterns', x: -4.7, z: -7.6 },
  { id: 'fairgrounds', name: 'Fairgrounds', line: 'Measurement', x: 4.2, z: -10.3 },
  { id: 'compass-point', name: 'Compass Point', line: 'Geometry and angles', x: 4.1, z: -1.0 },
]
export const PORT = { x: -4.9, z: 8.4 }

/** The middle of the river, and half its width. */
const rx = (z) => 1.15 * Math.sin(z * 0.36 + 0.9) + 0.35 * Math.sin(z * 0.8) - 0.1,
  half = (z) =>
    0.95 +
    (z > 9 ? (z - 9) ** 1.7 * 0.16 : 0) +
    (z > 13 ? (z - 13) ** 2 * 0.42 : 0) +
    (z < -12 ? -0.012 * Math.min(20, -12 - z) : 0)

/** Half a road's width: with its edge line, and of the way itself. */
const ROAD = 0.34,
  WAY = 0.29

// Where the steamer stops: the end of a level stage on the west bank, at the spaceport and at Hearthbake
const stage = (z, s) => [rx(z) + s * (half(z) + 0.05), z],
  WS = stage(6.6, -1),
  WH = stage(1.45, -1) // where the river runs straight north, so that the steamer lies along the stage
// Raised ways: two bridges and the two stages. Each has a level deck, and the road rises to it in one easy slope.
const DECK = 0.23, // how far a bridge's deck is above the roads
  PIER = 0.246, // level with the steamer's deck
  BRIDGES = [-4.3, 11.3].map((z) => ({ x: rx(z), z, w: half(z) + 0.5 })),
  SLOPE = 1.7,
  STAGE = 1.65, // how much road rises to a stage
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
const SHIP_WAY = [
    [-3.23, 10.19],
    [-2.7, 8.6, 2],
    [-2.88, 6.6, 0.55],
    [WS[0] - 0.7, WS[1]],
  ],
  TOWN_WAY = [
    [-3.4, 1.5],
    [WH[0] - 0.7, WH[1]],
  ]
// The roads: a ring through every town over the two bridges, with a short way in to each. Where two meet, both curves are drawn.
const ROADS = [
  // Cogsworth, the north bridge, Fairgrounds
  [
    [-5.3, -6.6],
    [-5.3, -4.3, 1],
    [3.9, -4.3, 1],
    [4.3, -8.9],
  ],
  // Hearthbake, the north bridge, down the east side, the south bridge and home up the west side
  [
    [-5, 0.6],
    [-5.5, -1.6, 2.5],
    [-5.2, -4.3, 1],
    [7.3, -4.3, 1],
    [7.3, 0.9, 3],
    [7.9, 4, 3],
    [7.1, 7.8, 3],
    [7.4, 11.3, 2],
    [-7.7, 11.3, 2.2],
    [-7.4, 7.4, 4],
    [-7.8, 4.2, 2.6],
    [-7.1, 1.9, 1.5],
    [-5, 1.9],
  ],
  // Fairgrounds to the east side
  [
    [5.6, -9.9],
    [7.2, -9.9, 1.2],
    [7.8, -6.9, 2.4],
    [7.3, -4, 3],
    [7.3, 0.2],
  ],
  // straight on past the north bridge, from Hearthbake to Cogsworth
  [
    [-5.3, -6.6],
    [-5.3, -4.3, 8],
    [-5.4, -2.2],
  ],
  // Fairgrounds and the east side, from the north bridge and past it
  [
    [4.3, -8.9],
    [3.9, -4.3, 0.9],
    [6.4, -4.3],
  ],
  [
    [5, -4.3],
    [7.33, -4.3, 1],
    [7.6, -5.8],
  ],
  // in to Compass Point, from both ways along the road
  ...[-2.4, 0.6].map((z) => [
    [6, -1],
    [7.3, -1, 0.7],
    [7.3, z],
  ]),
  // in to Port Ledger
  ...[2.7, 5.4].map((x) => [
    [4.1, 9.6],
    [4.1, 11.3, 0.7],
    [x, 11.3],
  ]),
  // from the foot of the ship's ramp to the landing stage
  SHIP_WAY,
  // from Hearthbake's square to its landing stage
  TOWN_WAY,
].map(way)
// Each stage's road, and how far each point of it still has to go to the stage
const STAGES = [SHIP_WAY, TOWN_WAY].map((pts) => {
  const road = way(pts),
    left = road.map(() => 0)
  for (let i = road.length - 2; i >= 0; i--)
    left[i] = left[i + 1] + Math.hypot(road[i + 1][0] - road[i][0], road[i + 1][1] - road[i][1])
  return { road, left, end: road[road.length - 1] }
})
/**
 * The steamer, in its own terms: u across, v along it with the bow at the far end. Its deck is level with the stages. AST-3R rolls
 * aboard over a guard rail deck that reaches as far out as the paddle wheels do, and rides on the open foredeck behind the bow.
 */
const BOAT = {
  y: 0.06,
  deck: 0.24,
  hull: [
    [-0.42, -1.0],
    [-0.46, 0.55],
    [-0.3, 1.05],
    [0, 1.3],
    [0.3, 1.05],
    [0.46, 0.55],
    [0.42, -1.0],
  ],
  wheels: { u: 0.54, v: -0.2, r: 0.4, w: 0.08 },
  guard: { u: 0.64, v0: 0.24, v1: 0.88 },
  seat: 0.56,
}
/** Where the steamer is, and the way it points, when its middle is at z. */
const boatAt = (z) => [rx(z), Math.atan2(rx(z - 0.3) - rx(z), -0.3)]
/** A place on the steamer, on the map. */
const aboard = (z, u, v) => {
  const [x, a] = boatAt(z)
  return [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]
}
/** Where the steamer's middle is when its foredeck lies beside a stage. */
const berth = (z) => {
  let b = z
  for (let i = 0; i < 20; i++) b += z - aboard(b, 0, BOAT.seat)[1]
  return b
}
const BERTHS = { spaceport: berth(WS[1]), hearthbake: berth(WH[1]) }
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
      [
        [0, g.v0],
        [s * g.u, g.v0],
        [s * g.u, g.v1],
        [0, g.v1],
      ],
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
const quay = (stage) => {
  const n = 8,
    x = Array(n + 1).fill(9)
  for (let b = BERTHS.spaceport; b >= BERTHS.hearthbake - 0.01; b -= 0.02)
    for (const c of SIDES) {
      const p = aboard(b, ...c),
        i = ((p[1] - stage[1] + DEEP) / (2 * DEEP)) * n
      for (const k of [Math.floor(i), Math.ceil(i)])
        if (k >= 0 && k <= n) x[k] = Math.min(x[k], p[0])
    }
  // a straight cut, at the slant that brings its middle nearest
  const z = x.map((_, i) => (i / n - 0.5) * 2 * DEEP)
  let best = [-9, 0]
  for (let m = -1; m <= 1; m += 0.02) {
    const c = Math.min(...x.map((v, i) => v - m * z[i]))
    if (c > best[0]) best = [c, m]
  }
  return z.map((v) => [best[0] + best[1] * v - 0.03, stage[1] + v])
}
const QUAYS = { spaceport: quay(WS), hearthbake: quay(WH) }

/** How far the road at (x, z) is above the ground. */
const lift = (x, z) => {
  for (const b of BRIDGES)
    if (Math.abs(z - b.z) < 0.7) return DECK * rise(Math.abs(x - b.x) - b.w, SLOPE)
  for (const { road, left, end } of STAGES) {
    if (x >= end[0] && x < end[0] + 2.4 && Math.abs(z - end[1]) < DEEP + 0.02) return PIER
    let near = ROAD + 0.06,
      h = 0
    for (let i = 1; i < road.length; i++) {
      const [a, b] = [road[i - 1], road[i]],
        [u, v] = [b[0] - a[0], b[1] - a[1]],
        f = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))),
        d = Math.hypot(a[0] + u * f - x, a[1] + v * f - z)
      if (d < near) {
        near = d
        h = PIER * rise(lerp(left[i - 1], left[i], f), STAGE)
      }
    }
    if (h) return h
  }
  return 0
}
/** Where wheels touch: the ground, or the slope or deck there. */
const floorAt = (x, z) => 0.06 + lift(x, z)
const onDeck = (x, z) => BRIDGES.some((b) => Math.abs(z - b.z) < 0.7 && Math.abs(x - b.x) < b.w)
const offRoad = (x, z) => {
  let d = 99
  for (const r of ROADS) for (const p of r) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z))
  return d
}
// Beyond the towns the land is wild: ponds with reeds, flower meadows, rocky hills and woods, out past every edge
const PONDS = [
    [-11.6, 5.2, 1.7, 1.05],
    [12.2, -6.6, 1.5, 1],
    [11.4, 6.6, 1.3, 0.8],
    [13.7, 8.1, 1.7, 0.9],
    [10.6, 9.1, 0.8, 0.5],
    [-17.6, -5.4, 1.8, 1.1],
    [22, 2.4, 2, 1.2],
    [-24, 7, 2, 1.2],
  ],
  MEADOWS = [
    [-10.4, 0.6, 2.3, 1.5, 0],
    [10.4, 2.6, 2, 1.7, 1],
    [-10.2, -9.6, 2.2, 1.5, 2],
    [10.6, -2.2, 1.7, 1.3, 2],
    [-3.7, -12.6, 1.9, 1.2, 1],
    [-15.6, 1.4, 2.4, 1.4, 1],
    [16.2, -1.8, 2.2, 1.6, 0],
    [-13.8, 9.4, 2.2, 1.3, 2],
    [20, -7, 2.6, 1.6, 1],
    [-21, -1.5, 2.6, 1.5, 0],
    [26, 7, 3, 1.6, 2],
    [-28, -7, 3, 1.8, 1],
    [-8.6, -17.6, 2.2, 1.4, 0],
    [8.4, -17.4, 2.2, 1.4, 1],
    [6, -24, 2, 1.2, 2],
  ],
  HILLS = [
    [-12.6, -3.2, 1.9, 1.15],
    [-10.6, -3.9, 1.3, 0.75],
    [13.2, -11.2, 2.1, 1.3],
    [15.2, -10.6, 1.5, 0.9],
    [15.8, 4.6, 1.7, 1],
    [-17.6, 6, 1.9, 1.1],
    [-19.8, -9.5, 2.4, 1.5],
    [21, -2.2, 2, 1.2],
    [-25, 2, 2.4, 1.4],
    [27, -5, 2.6, 1.6],
    [-8.6, -26, 2.6, 1.6],
    [14.6, -26.6, 2.6, 1.5],
    [-15, -16, 2, 1.2],
  ]
const inRound = (l, m) => (x, z) =>
    l.some((f) => Math.hypot((f[0] - x) / (f[2] + m), (f[1] - z) / ((f[3] ?? f[2]) + m)) < 1),
  inPond = inRound(PONDS, 0.35),
  onHill = inRound(
    HILLS.map((h) => [h[0], h[1], h[2], h[2] * 0.95]),
    0.2,
  ),
  inMeadow = inRound(MEADOWS, 0)
const busy = (x, z, m) =>
  Math.abs(x - rx(z)) < half(z) + 0.35 + m ||
  z > 14.2 ||
  TOWNS.some((t) => Math.hypot(t.x - x, t.z - z) < 2.35 + m) ||
  Math.hypot(PORT.x - x, PORT.z - z) < 2.3 + m

/** The way from the ship's ramp to its stage. */
const WALK = STAGES[0].road.slice(1)
/** The foot of the ship's ramp, and where AST-3R waits on each stage. */
const FOOT = [PORT.x + Math.sin(0.75) * 2.45, PORT.z + Math.cos(0.75) * 2.45],
  HOME = {
    spaceport: [QUAYS.spaceport[4][0] - 0.52, WS[1]],
    hearthbake: [QUAYS.hearthbake[4][0] - 0.52, WH[1]],
  }

export {
  WALK,
  FOOT,
  HOME,
  BERTHS,
  BOAT,
  DEEP,
  QUAYS,
  SIDES,
  aboard,
  boatAt,
  ROAD,
  WAY,
  rx,
  half,
  WS,
  WH,
  BRIDGES,
  PIER,
  lift,
  floorAt,
  onDeck,
  ROADS,
  offRoad,
  PONDS,
  MEADOWS,
  HILLS,
  inPond,
  onHill,
  inMeadow,
  busy,
}
