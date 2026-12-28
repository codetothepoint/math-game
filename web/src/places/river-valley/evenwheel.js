// Evenwheel as World 4's map shows it (specs/design/world-04/places.md §1): the town of
// specs/design/world-04/cogsworth/evenwheel.md in small. Its four stone cogs are the town's own (§3 there): as many teeth and spokes
// each, and tooth in tooth at all four places where two of them touch.
import { arch, disc } from '../../drawing/kit.js'
import { mouth, sides } from '../town/curves.js'
import { ROAD, ROADS, STOPS, WAY, YARD, heading } from './land.js'

const PI = Math.PI,
  P = (c, ink, m = {}) => ({ c, ink, edge: 0.5, ...m, w: (m.w ?? 1) * 1.25 }),
  lerp = (a, b, t) => a + (b - a) * t
const BRICK = '#5d2114',
  WOOD = '#5e3112',
  RED = ['#cf6a4c', BRICK],
  WHITE = ['#fffdf6', '#7d6a58'],
  BRASS = ['#e8b23c', '#6f4709'],
  COPPER = ['#3e8e7a', '#143f36'],
  BARN = ['#c8452f', '#5a150c'],
  LEAF = ['#6fbb63', '#23582d'],
  STONE = '#dcb183',
  LINE = '#8a5a34',
  LAWN = '#a3d584',
  CREAM = '#fff3d6'

// ── the four cogs, in the town's own numbers ──
/** How far a cog reaches for each of its teeth, and how far a tooth stands out past that and is cut in behind it. */
const EACH = 0.3,
  OUT = 0.5,
  IN = 0.6
const cog = (name, teeth, spokes) => ({ name, teeth, spokes, r: teeth * EACH })
/** Where round b, a line from its middle to a's, lies among its teeth: 0 on one, a half in a gap. */
const lies = ({ teeth, turn }, a) => ((a - turn) * teeth) / (2 * PI)
const ring = () => {
  const [clock, hall, garden, barn] = [
      cog('clock', 30, 6),
      cog('hall', 24, 4),
      cog('garden', 20, 5),
      cog('barn', 18, 3),
    ],
    beside = (a, b, way) =>
      Object.assign(b, {
        x: a.x + Math.cos(way) * (a.r + b.r),
        z: a.z + Math.sin(way) * (a.r + b.r),
      }),
    way = (a, b) => Math.atan2(b.z - a.z, b.x - a.x),
    /** Turns b so that its teeth lie in a's gaps where the two touch. */
    fit = (a, b) => {
      const w = way(a, b)
      b.turn = w + PI - ((0.5 - lies(a, w)) * 2 * PI) / b.teeth
    },
    /** How far from tooth in gap two cogs are, in teeth. */
    off = (a, b) => {
      const w = way(a, b),
        s = lies(a, w) + lies(b, w + PI) - 0.5
      return s - Math.round(s)
    },
    set = (open) => {
      Object.assign(clock, { x: -8.6, z: -7.8, turn: 0 })
      beside(clock, hall, 0.1)
      beside(clock, barn, open)
      // the garden's touches both: a triangle whose three sides are known
      const [a, b] = [hall.r + garden.r, barn.r + garden.r],
        [dx, dz] = [barn.x - hall.x, barn.z - hall.z],
        l = Math.hypot(dx, dz),
        u = (a * a - b * b + l * l) / (2 * l),
        v = Math.sqrt(a * a - u * u)
      Object.assign(garden, {
        x: hall.x + (dx * u + dz * v) / l,
        z: hall.z + (dz * u - dx * v) / l,
      })
      fit(clock, hall)
      fit(hall, garden)
      fit(garden, barn)
      return off(barn, clock)
    }
  // The ring opens and closes like a gate. It stands open just so far that the last two mesh as well.
  let [lo, hi] = [1.39, 1.43]
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2
    if (set(m) < 0) lo = m
    else hi = m
  }
  set(hi)
  return [clock, hall, garden, barn]
}
export const COGS = ring()

/** From the town's numbers to the map's: how much smaller, and where the middle of the ring is. */
const SIZE = 0.095,
  RING = [YARD.x + 0.1, YARD.z + 0.36],
  onMap = (x, z) => [RING[0] + x * SIZE, RING[1] + z * SIZE]
/** A cog's outline on the map, all round it: four points to a tooth. */
export const outline = ({ x, z, r, teeth, turn }) =>
  Array.from({ length: teeth * 4 }, (_, i) => {
    // a tooth is widest at its foot
    const at = Math.floor(i / 4) + [-0.33, -0.14, 0.14, 0.33][i % 4],
      a = turn + (at * 2 * PI) / teeth,
      out = i % 4 === 1 || i % 4 === 2 ? r + OUT : r - IN
    return onMap(x + Math.cos(a) * out, z + Math.sin(a) * out)
  })

function drawCog(k, one) {
  const { name, x, z, r, spokes, turn } = one,
    line = outline(one),
    on = (a, far) => onMap(x + Math.cos(a) * far, z + Math.sin(a) * far),
    round = (far, y, c, n = 36) =>
      k.floor(
        Array.from({ length: n }, (_, i) => on((i / n) * 2 * PI, far)),
        y,
        c,
      )
  round(r - IN + 0.1, 0.058, STONE, 48)
  for (let i = 0; i < line.length; i += 4) k.floor(line.slice(i, i + 4), 0.058, STONE)
  k.path(
    line.map((p) => [p[0], 0.062, p[1]]),
    LINE,
    0.8,
    true,
  )
  // lawns between the spokes
  const [a0, a1] = [r * 0.36, r * 0.74],
    half = 0.62 // of a spoke, how wide
  for (let i = 0; i < spokes; i++) {
    const [b, e] = [i, i + 1].map((j) => turn + (j / spokes) * 2 * PI),
      arc = (far) =>
        Array.from({ length: 11 }, (_, j) => on(lerp(b + half / far, e - half / far, j / 10), far)),
      [inner, outer] = [arc(a0), arc(a1)]
    for (let j = 1; j < inner.length; j++)
      k.floor([inner[j - 1], inner[j], outer[j], outer[j - 1]], 0.0605, LAWN)
    k.path(
      [...inner, ...outer.toReversed()].map((p) => [p[0], 0.063, p[1]]),
      '#7fae5e',
      0.5,
      true,
    )
  }
  // the four-colour tile band round the hub
  const band = ['#2f9c93', '#fff3d9', '#d95b45', '#fbc84a'],
    n = 16
  for (let i = 0; i < n; i++) {
    const [b, e] = [i, i + 1].map((j) => (j / n) * 2 * PI)
    k.floor(
      [on(b, r * 0.19), on(e, r * 0.19), on(e, r * 0.27), on(b, r * 0.27)],
      0.063,
      band[i % 4],
    )
  }
  round(r * 0.19, 0.063, CREAM, 20)
  const [u, v] = onMap(x, z)
  k.push().move(u, 0.063, v)
  if (name === 'clock') {
    // the clock face in the paving
    for (const [a, l] of [
      [-0.9, 0.12],
      [-2.4, 0.085],
    ])
      k.seg([0, 0.006, 0], [Math.cos(a) * l, 0.006, Math.sin(a) * l], BRICK, 1.2)
  } else if (name === 'hall') {
    k.rod([0, 0, 0], [0, 0.62, 0], 0.02, 6, P(...WHITE, { edge: 0, w: 0.7 }))
    k.solid(
      [
        [0.01, 0.6, 0],
        [0.3, 0.52, 0.02],
        [0.01, 0.42, 0],
      ],
      [
        [0, 2, 1],
        [0, 1, 2],
      ],
      P('#fbc84a', '#7d4a0c', { w: 0.7 }),
    )
  } else if (name === 'garden') {
    k.cyl(0, 0, 0, 0.12, 0.12, 0.05, 14, P('#c98a5a', WOOD, { w: 0.7 }))
    for (let i = 0; i < 6; i++)
      k.ball(Math.cos(i * 1.047) * 0.075, 0.08, Math.sin(i * 1.047) * 0.075, 0.04, {
        c: i % 2 ? '#e2566f' : '#fbc84a',
        n: 7,
        m: 4,
        ink: WOOD,
        w: 0.5,
      })
  } else {
    // the trough, and its pump
    k.box(0, 0, 0, 0.2, 0.08, 0.11, P('#c2b8a6', '#5f584c', { w: 0.7, tc: '#8fd6ea' }))
    k.rod([-0.13, 0, 0], [-0.13, 0.2, 0], 0.02, 6, P(...COPPER, { edge: 0, w: 0.6 }))
  }
  k.pop()
}

/** A brass cog on a wall, standing on (x, y). */
const brass = (k, x, y, r, teeth, turn = 0) => {
  const line = Array.from({ length: teeth * 4 }, (_, i) => {
    const a = turn + ((Math.floor(i / 4) + [-0.33, -0.17, 0.17, 0.33][i % 4]) * 2 * PI) / teeth,
      out = i % 4 === 1 || i % 4 === 2 ? r * 1.13 : r * 0.87
    return [x + Math.cos(a) * out, y + Math.sin(a) * out]
  })
  k.slab(line, 0.02, 0.07, P(...BRASS, { w: 0.6, edge: 0.35 }))
  k.push().move(x, y, 0)
  k.face(disc(r * 0.6, 14), 0.074, '#c98f24')
  k.slab(disc(r * 0.26, 10), 0.07, 0.1, P(...BRASS, { w: 0.5, edge: 0.3 }))
  k.pop()
}

/** Fills a rounded corner (curves.js) between the edges that it joins, and a little in under both. */
export const fillCorner = (k, { line, base }, y, c) => {
  const inner = base.map(([x, z], i) => {
    const [u, v] = [x - line[i].p[0], z - line[i].p[1]],
      l = Math.hypot(u, v)
    return l < 0.01 ? [x, z] : [x + (u * 0.03) / l, z + (v * 0.03) / l]
  })
  for (let i = 1; i < line.length; i++)
    k.floor([inner[i - 1], inner[i], line[i].p, line[i - 1].p], y, c)
}
/** Where a road comes to the floor its edge opens out and goes on as the floor's. */
function opening(k, road) {
  const yard = (more) =>
      Array.from({ length: 181 }, (_, i) => {
        const a = (i / 180) * 2 * PI + 0.8
        return [YARD.x + Math.cos(a) * (YARD.a + more), YARD.z + Math.sin(a) * (YARD.b + more)]
      }),
    way = heading(road)
  for (const [w, more, y, c] of [
    [ROAD, 0.05, 0.0495, '#cfa873'],
    [WAY, 0, 0.0537, '#f6e3b9'],
  ])
    for (const corner of mouth(sides(way, w), yard(more), 0.55)) fillCorner(k, corner, y, c)
}

/** Everything of the town but the landing stage and its road, at its place on the map. */
export function evenwheel(k) {
  const { x, z, a, b } = YARD
  const oval = (more) => disc(1, 60).map((p) => [x + p[0] * (a + more), z + p[1] * (b + more)])
  k.floor(oval(0.05), 0.049, '#cfa873')
  k.floor(oval(0), 0.0535, '#f6e3b9')
  // the ring road's two ends, as they run in, and the road down to the stage
  opening(k, ROADS[1])
  opening(k, ROADS[2].toReversed())
  opening(k, STOPS.cogsworth.road.toReversed())

  // a lawn in the middle of the ring, with the bench of brass cogs
  {
    const [u, v] = RING
    k.push().move(u, 0, v)
    k.floor(disc(0.2, 20), 0.0575, LAWN)
    k.box(0, 0.05, 0, 0.2, 0.09, 0.1, P('#d39351', WOOD, { w: 0.6 }))
    k.pop()
  }
  for (const c of COGS) drawCog(k, c)

  const at = (u, v, turn, f) => {
    k.push()
      .move(x + u, 0.05, z + v)
      .ry(turn)
    f()
    k.pop()
  }
  // the clock tower: brick, its works on the outside of its walls, an open belfry and a copper roof gone green
  at(-0.98, -1.74, 0.12, () => {
    const w = 0.7,
      h = 1.62
    k.box(0, 0, 0, w + 0.12, 0.12, w + 0.12, P('#e9d3ae', BRICK))
    k.box(0, 0.12, 0, w, h - 0.12, w, P(...RED))
    k.box(0, h, 0, w + 0.14, 0.08, w + 0.14, P(CREAM, BRICK))
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        k.box(i * 0.26, h + 0.08, j * 0.26, 0.12, 0.34, 0.12, P(CREAM, BRICK, { edge: 0.3 }))
    k.ball(0, h + 0.25, 0, 0.13, P(...BRASS, { n: 10, m: 6, w: 0.7 }))
    k.box(0, h + 0.42, 0, w + 0.1, 0.07, w + 0.1, P(CREAM, BRICK))
    k.cyl(0, h + 0.49, 0, 0.62, 0.02, 0.68, 4, P(...COPPER, { round: false, turn: PI / 4 }))
    k.ball(0, h + 1.2, 0, 0.055, P(...BRASS, { n: 8, m: 5, w: 0.6 }))
    k.push().move(0, 0, w / 2)
    k.push().move(0, 0.71, 0)
    k.slab(disc(0.27, 20), 0, 0.03, P(...BRASS))
    k.face(disc(0.22, 18), 0.034, '#fffdf6')
    k.seg([0, 0, 0.05], [0, 0.17, 0.05], BRICK, 1.2)
    k.seg([0, 0, 0.05], [0.11, -0.05, 0.05], BRICK, 1.2)
    k.pop()
    // two of them mesh, a big one and a small one, over the face as in the town
    brass(k, -0.13, 1.29, 0.2, 12)
    brass(k, 0.17, 1.2, 0.1, 6, 0.1)
    k.push().move(0.0, 0, 0)
    k.face(arch(0.24, 0.36), 0.01, '#6b3a2a')
    k.pop()
    k.pop()
  })

  // the town hall: red brick, a white portico with a level way in, and a balcony of bunting
  at(0.92, -1.5, -0.1, () => {
    const [w, h, d] = [1.24, 0.62, 0.56],
      gable = (u, up) => [
        [-u, 0],
        [u, 0],
        [0, up],
      ]
    k.box(0, 0, 0, w, h, d, P(...RED))
    k.box(0, h, 0, w + 0.1, 0.07, d + 0.1, P(...WHITE))
    k.push()
      .move(0, h + 0.07, 0)
      .ry(PI / 2)
    k.slab(gable(d / 2 + 0.05, 0.26), -w / 2 - 0.03, w / 2 + 0.03, P('#7c8b9c', '#2b3640'))
    k.pop()
    for (const s of [-1, 1])
      for (const u of [0.36, 0.52]) {
        k.push().move(s * u, 0.2, d / 2)
        k.face(arch(0.11, 0.27), 0.006, '#fffdf6')
        k.face(arch(0.075, 0.23), 0.012, '#8fcdea')
        k.pop()
      }
    k.push().move(0, 0, d / 2)
    k.face(arch(0.22, 0.4), 0.008, '#6b3a2a')
    for (const u of [-0.24, -0.085, 0.085, 0.24])
      k.cyl(u, 0, 0.2, 0.033, 0.028, 0.5, 8, P(...WHITE, { w: 0.6 }))
    k.box(0, 0.5, 0.11, 0.62, 0.08, 0.28, P(...WHITE, { w: 0.8 }))
    k.push().move(0, 0.58, 0)
    k.slab(gable(0.32, 0.2), -0.02, 0.25, P(...WHITE, { w: 0.8 }))
    // a sheaf of wheat in the gable
    k.push().move(0, 0.07, 0.25)
    k.face(disc(0.045, 9), 0.008, '#e8b23c')
    k.pop()
    k.pop()
    k.pop()
  })

  // the feed barn: big and red, its gambrel roof edged in white, with a shed a third as long
  at(-1.82, 0.82, 0.78, () => {
    const d = 0.96,
      shape = [
        [-0.36, 0],
        [0.36, 0],
        [0.36, 0.42],
        [0.24, 0.68],
        [0, 0.82],
        [-0.24, 0.68],
        [-0.36, 0.42],
      ]
    k.slab(shape, -d / 2, d / 2, P(...BARN))
    const roof = [
      [-0.42, 0.38],
      [-0.26, 0.71],
      [0, 0.87],
      [0.26, 0.71],
      [0.42, 0.38],
    ]
    for (let i = 1; i < roof.length; i++) {
      const [p, q] = [roof[i - 1], roof[i]],
        t = [-(q[1] - p[1]) * 0.09, (q[0] - p[0]) * 0.09].map(
          (v) => (v * 0.055) / (0.09 * Math.hypot(q[0] - p[0], q[1] - p[1])),
        ),
        piece = [p, q, [q[0] + t[0], q[1] + t[1]], [p[0] + t[0], p[1] + t[1]]]
      k.slab(piece, -d / 2 - 0.05, d / 2 + 0.05, P('#8b98a1', '#2b3640', { w: 0.8 }))
      for (const s of [-1, 1])
        k.slab(
          piece,
          ...(s > 0 ? [d / 2 + 0.05, d / 2 + 0.085] : [-d / 2 - 0.085, -d / 2 - 0.05]),
          P(...WHITE, { w: 0.6, edge: 0 }),
        )
    }
    k.push().move(0, 0, d / 2)
    const pane = (u, y, w, h, c, up) =>
      k.face(
        [
          [u - w / 2, y],
          [u + w / 2, y],
          [u + w / 2, y + h],
          [u - w / 2, y + h],
        ],
        up,
        c,
      )
    pane(0, 0, 0.38, 0.36, '#fffdf6', 0.006)
    pane(-0.09, 0.02, 0.15, 0.31, '#a8341f', 0.012)
    pane(0.09, 0.02, 0.15, 0.31, '#a8341f', 0.012)
    pane(0, 0.46, 0.2, 0.2, '#fffdf6', 0.006)
    pane(0, 0.48, 0.15, 0.15, '#e8b23c', 0.012) // hay
    k.pop()
    k.box(0.52, 0, -0.2, 0.28, 0.26, 0.34, P('#d8603f', BARN[1], { w: 0.8 }))
    k.box(0.53, 0.26, -0.2, 0.36, 0.05, 0.42, P('#8b98a1', '#2b3640', { w: 0.8 }))
  })

  // the potting shed, glass in its green roof, and its beds in rows
  at(1.82, 0.74, -0.2, () => {
    const [w, h, d] = [0.62, 0.3, 0.42]
    k.box(0, 0, 0, w, h, d, P('#7fb56b', '#23482a'))
    for (const s of [-1, 1]) {
      const run = d / 2 + 0.05,
        up = 0.2
      k.push().move(0, h + up, 0)
      if (s < 0) k.ry(PI)
      k.rx(Math.atan2(up, run))
      k.box(0, -0.02, Math.hypot(up, run) / 2, w + 0.1, 0.04, Math.hypot(up, run), P(...COPPER))
      if (s > 0)
        for (const u of [-0.2, 0, 0.2])
          k.floor(
            [
              [u - 0.075, 0.05],
              [u + 0.075, 0.05],
              [u + 0.075, 0.22],
              [u - 0.075, 0.22],
            ],
            0.026,
            '#c9edfb',
          )
      k.pop()
    }
    k.push().move(-0.12, 0, d / 2)
    k.face(arch(0.17, 0.25), 0.008, CREAM)
    k.pop()
  })
  at(1.82, 1.23, -0.2, () => {
    for (const [i, c] of ['#e2566f', '#8fd06f', '#fbc84a'].entries()) {
      const v = i * 0.17 - 0.13
      k.box(0, 0, v, 0.6, 0.05, 0.11, P('#8f5a3a', WOOD, { w: 0.6 }))
      for (let j = 0; j < 6; j++)
        k.ball(j * 0.1 - 0.25, 0.075, v, 0.042, { c, ink: LEAF[1], n: 6, m: 4, w: 0.5 })
    }
  })

  // trees and bushes round the edge
  for (const [u, v, s, round] of [
    [-1.72, -1.32, 0.85, 0],
    [-2.05, -0.95, 0.7, 1],
    [0.02, -1.86, 0.8, 1],
    [1.86, -1.05, 0.8, 1],
    [2.1, -0.66, 0.62, 0],
    [-1.2, 1.62, 0.6, 1],
    [0.12, 1.86, 0.5, 1],
  ])
    at(u, v, 0, () => {
      k.size(s)
      if (round) {
        k.cyl(0, 0, 0, 0.07, 0.06, 0.26, 6, P('#a5642f', WOOD, { w: 0.7 }))
        k.ball(0, 0.55, 0, 0.36, P(...LEAF, { n: 9, m: 6 }))
      } else {
        k.cyl(0, 0.1, 0, 0.34, 0.02, 0.75, 8, P('#4f9f57', LEAF[1], { rim: 0 }))
        k.cyl(0, 0.5, 0, 0.25, 0.01, 0.6, 8, P('#5fae62', LEAF[1], { rim: 0 }))
      }
    })
}
