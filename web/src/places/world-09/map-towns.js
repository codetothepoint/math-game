// World 9's five towns as its map shows them (specs/design/world-09/places.md §1). Halflife Hollow, which can be gone into, stands in
// full color; the other four are still paper models, on ground in its own colors.
import { arch, disc, rrect } from '../../drawing/kit.js'
import { S, hoodoo, strata } from './land.js'
import { C, aqueduct, cut, cypress, lerp, olive, ribbon, rnd } from './look.js'
import { EDGING } from './map-roads.js'
import {
  CHANNEL,
  CHANNELS,
  STREAM,
  TURN,
  HOLLOW,
  LIFT,
  PLAIN,
  ROCKS,
  along,
  ground,
} from './map-land.js'

const PI = Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const paper = (m = {}) => ({
    c: '#f8f2e4',
    tc: '#fffdf6',
    ink: '#94808f',
    edgeInk: '#c3b2b8',
    edge: 0.6,
    ...m,
    w: (m.w ?? 1) * 1.1,
  }),
  LINE = '#a794a0',
  SHUT = '#dccfd0' // a paper model's doors and windows
const at = (k, x, y, z, turn, f) => {
  k.push().move(x, y, z).ry(turn)
  f(k)
  k.pop()
}
const gable = (w, y, rise) => [
  [-w / 2 - 0.1, y],
  [w / 2 + 0.1, y],
  [w / 2 + 0.1, y + 0.12],
  [0, y + rise],
  [-w / 2 - 0.1, y + 0.12],
]

/** Balance Bluff: a balance as tall as three houses, a crate on one pan and a stone on the other. */
export function equations(k) {
  const { x, z, y } = ROCKS.equations
  at(k, x + 0.2, y, z - 0.2, 0, () => {
    k.cyl(0, 0, 0, 0.62, 0.5, 0.22, 14, paper())
    k.box(0, 0.2, 0, 0.3, 2.5, 0.3, paper({ top: 0.6 }))
    k.box(0, 2.6, 0, 4.4, 0.15, 0.18, paper())
    k.ball(0, 2.87, 0, 0.17, paper({ n: 10, m: 7 }))
    for (const s of [-1, 1]) {
      for (const u of [-0.55, 0.55]) k.seg([s * 2.1, 2.6, 0], [s * 2.1 + u, 1.15, 0], LINE, 0.9)
      k.cyl(s * 2.1, 1.02, 0, 0.48, 0.66, 0.13, 14, paper())
    }
    k.box(-2.3, 1.15, 0, 0.42, 0.42, 0.42, paper())
    k.box(-1.86, 1.15, 0.1, 0.34, 0.3, 0.34, paper())
    k.soft(2.1, 1.44, 0, 0.42, 0.3, 0.36, 0.7, paper({ n: 12, m: 7 }))
  })
  for (const [dx, dz, turn, w] of [
    [-2.1, -1.25, 0.1, 1.6],
    [2, -1.3, -0.1, 1.6],
    [-1.8, 1.15, 0.05, 1.3],
    [1.3, 1.3, -0.05, 1.3],
  ])
    at(k, x + dx, y, z + dz, turn, () => {
      k.box(0, 0, 0, w, 0.8, 0.95, paper())
      k.slab(gable(w, 0.78, 0.52), -0.56, 0.56, paper())
      for (let i = 0; i < 3; i++)
        k.face(rrect(0.2, 0.3, 0.03, 1, ((i - 1) * w) / 3, 0.42), 0.482, SHUT)
    })
  // rocks that stand on rocks are the land's own, in full color
  hoodoo(k, x - 3.5, y, z + 0.1, 0.9, 0.05)
  hoodoo(k, x + 2.9, y, z - 1.55, 0.62, -0.06)
}

/** Vertex Falls: arches higher than the halls, a fountain, and long halls with round roofs. */
export function quadratics(k) {
  const g = PLAIN
  const para = (w, h, t, d) => {
    const curve = (W, H) =>
      Array.from({ length: 19 }, (_, i) => {
        const x = -1 + i / 9
        return [x * W, H * (1 - x * x)]
      })
    cut(k, [...curve(w + t, h + t).reverse(), ...curve(w, h)], [], -d / 2, d / 2, paper())
  }
  for (const [x, z, w, h, turn] of [
    [-7.6, -9.5, 1.3, 2.5, 0.25],
    [-4.9, -10.7, 0.95, 1.75, 0.1],
    [5.6, -10.3, 1.5, 2.9, -0.2],
  ])
    at(k, x, g, z, turn, () => para(w, h, 0.3, 0.6))
  for (const [x, z, turn] of [
    [-5.9, -8.35, 0.12],
    [4.4, -8.4, -0.15],
    [7.5, -8.2, 0.1],
  ])
    at(k, x, g, z, turn, () => {
      k.box(0, 0, 0, 1.5, 0.85, 1, paper())
      k.slab(
        arch(1.62, 0.9, 12).map((p) => [p[0], p[1] * 0.62 + 0.8]),
        -0.58,
        0.58,
        paper(),
      )
      for (const u of [-0.42, 0, 0.42]) k.face(arch(0.26, 0.5, 6, u, 0.08), 0.506, SHUT)
    })
  // the fountain's court: eight jets, each a curve that goes up, turns over and comes down
  const [x, z] = [2.5, -7.55]
  k.plate(
    disc(1, 26).map((p) => [p[0] + x, p[1] + z]),
    g,
    0.04,
    paper({ edge: 0.4 }),
  )
  k.cyl(x, 0.04, z, 0.62, 0.62, 0.18, 20, paper({ tc: '#e4eeee' }))
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * 2 * PI
    k.path(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8
        return [x + Math.cos(a) * 0.5 * t, 0.25 + 2.7 * t * (1 - t), z + Math.sin(a) * 0.5 * t]
      }),
      '#ffffff',
      1.3,
    )
  }
}

/** Domain Mesa: a turntable with eight tracks, a shed at the end of each, a signal box and an engine on its way in. */
export function functions(k) {
  const { x, z, y } = ROCKS.functions
  k.push().move(x + 0.15, y, z)
  k.cyl(0, 0, 0, 1.05, 1.05, 0.06, 28, paper())
  k.box(0, 0.06, 0, 1.9, 0.08, 0.36, paper())
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * PI,
      [X, Z] = [Math.cos(a) * 3.75, Math.sin(a) * 2.3],
      [sin, cos] = [Math.sin(a), Math.cos(a)]
    for (const d of [-0.09, 0.09])
      k.seg(
        [cos * 1.08 - sin * d, 0.03, sin * 1.08 + cos * d],
        [X * 0.86 - sin * d, 0.03, Z * 0.86 + cos * d],
        LINE,
        0.9,
      )
    for (let j = 1; j < 8; j++) {
      const t = lerp(0.32, 0.84, j / 8)
      k.seg(
        [X * t - sin * 0.17, 0.022, Z * t + cos * 0.17],
        [X * t + sin * 0.17, 0.022, Z * t - cos * 0.17],
        '#c3b2b8',
        0.9,
      )
    }
    at(k, X, 0, Z, Z > 0 ? PI : 0, () => {
      k.box(0, 0, 0, 1, 0.7, 0.8, paper())
      k.slab(
        [
          [-0.58, 0.68],
          [0.58, 0.68],
          [0.58, 0.8],
          [0.1, 1.12],
          [-0.1, 1.12],
          [-0.58, 0.8],
        ],
        -0.48,
        0.48,
        paper(),
      )
      k.face(arch(0.46, 0.54, 8), 0.406, SHUT)
      k.push().ry(PI)
      for (const u of [-0.24, 0.24]) k.face(rrect(0.22, 0.26, 0.03, 1, u, 0.42), 0.406, SHUT)
      k.pop()
    })
  }
  at(k, 1.8, 0, -0.5, 0, () => {
    k.box(0, 0, 0, 0.4, 0.75, 0.4, paper())
    k.box(0, 0.75, 0, 0.62, 0.4, 0.56, paper())
    k.box(0, 1.15, 0, 0.8, 0.1, 0.72, paper())
  })
  at(k, -1.75, 0.02, 0.6, 0.5, () => {
    k.box(0, 0.08, 0, 0.95, 0.2, 0.32, paper())
    k.box(-0.26, 0.28, 0, 0.36, 0.44, 0.34, paper())
    k.rod([-0.05, 0.42, 0], [0.46, 0.42, 0], 0.15, 10, paper({ edge: 0 }))
    k.cyl(0.33, 0.52, 0, 0.06, 0.09, 0.22, 8, paper())
  })
  k.pop()
}

/** Outlier Butte: a field station with tilted roofs, a dome, and a mast with cups for the wind. Its lift is the land's own. */
export function data(k) {
  const { x, z, y } = ROCKS.data
  k.push().move(x - 0.35, y, z + 0.15)
  const lean = (w, d, h, high, px, pz) => {
    k.box(px, 0, pz, w, h, d, paper())
    k.slab(
      [
        [px - w / 2 - 0.08, h - 0.02],
        [px + w / 2 + 0.08, h - 0.02],
        [px + w / 2 + 0.08, h + 0.07 + (high > 0 ? high : 0)],
        [px - w / 2 - 0.08, h + 0.07 + (high < 0 ? -high : 0)],
      ],
      pz - d / 2 - 0.08,
      pz + d / 2 + 0.08,
      paper(),
    )
  }
  lean(0.9, 0.7, 0.58, -0.24, -1.05, -0.45)
  lean(1, 0.6, 0.5, 0.22, 0.2, 0.85)
  k.box(-1.05, 0, 0.75, 0.75, 0.5, 0.65, paper())
  k.ball(-1.05, 0.58, 0.75, 0.38, paper({ n: 14, m: 8 }))
  k.rod([0.05, 0, -0.55], [0.05, 2.2, -0.55], 0.055, 6, paper({ edge: 0 }))
  for (const s of [0, 1, 2]) {
    const a = s * 2.094 + 0.4,
      p = [0.05 + Math.cos(a) * 0.42, 2.2, -0.55 + Math.sin(a) * 0.3]
    k.rod([0.05, 2.2, -0.55], p, 0.025, 5, paper({ edge: 0, w: 0.7 }))
    k.ball(...p, 0.09, paper({ n: 7, m: 5, w: 0.7 }))
  }
  k.pop()
  // a glass lift, its cabin at the foot and its weight at the top: neither goes up but the other comes down
  const top = y + 0.3
  k.push().move(LIFT.x, PLAIN, LIFT.z)
  k.box(0, 0, 0, 1.06, 0.06, 1.06, { c: C.stone, ink: C.stoneI })
  for (const [u, v] of [
    [-0.46, -0.46],
    [0.46, -0.46],
    [-0.46, 0.46],
    [0.46, 0.46],
  ])
    k.rod([u, 0.05, v], [u, top + 1.2, v], 0.04, 5, { c: C.steel, ink: C.steelI, w: 0.7 })
  for (const h of [1.55, y + 0.02])
    for (const [a, b] of [
      [
        [-0.46, h, 0.46],
        [0.46, h, 0.46],
      ],
      [
        [0.46, h, -0.46],
        [0.46, h, 0.46],
      ],
      [
        [-0.46, h, -0.46],
        [0.46, h, -0.46],
      ],
    ])
      k.rod(a, b, 0.03, 5, { c: C.steel, ink: C.steelI, w: 0.6 })
  k.box(0, 0.06, 0, 0.8, 1.35, 0.8, { c: C.glass, tc: C.steel, ink: C.glassI, w: 0.8 })
  k.box(0, top + 0.6, -0.1, 0.34, 0.5, 0.34, { c: C.gold, ink: C.goldI, w: 0.8 })
  k.box(0, top + 1.18, 0, 1.14, 0.14, 1.14, { c: C.clay, ink: C.clayI })
  k.pop()
}

/** The Hollow's ground: its road winding down, green beside it, and the wall outside it cut through the layers. */
function bowl(k) {
  const J = 11,
    { from, to } = HOLLOW,
    quad = (a, b, c, d, color) => {
      k.solid([a, b, c, d], [[0, 1, 2, 3]], { flat: 1, c: color })
      k.solid([a, b, c, d], [[3, 2, 1, 0]], { flat: 1, c: color })
    },
    p = (i, r, y) => {
      const [x, z] = along.at(i, r)
      return [x, y, z]
    },
    n = Math.round((to - from) * J),
    I = (j) => from + ((to - from) * j) / n,
    // where the plain gives way to the road one turn earlier, one piece ends and the next begins
    parts = [...Array.from({ length: n + 1 }, (_, j) => I(j)), 0, TURN].sort((a, b) => a - b)
  const { far, half, wall, top, y: Y } = along
  for (let j = 0; j < parts.length - 1; j++) {
    const [a, b] = [parts[j], parts[j + 1]],
      [ya, yb] = [Y(a), Y(b)],
      w = a < 0 ? 0 : 1
    if (!w) continue
    quad(
      p(a, far(a) + half(a), ya),
      p(b, far(b) + half(b), yb),
      p(b, wall(b), yb),
      p(a, wall(a), ya),
      a < 2.4 ? S.sage : '#b1c092',
    )
    const [ta, tb] = [top(a), top(b)],
      clip = (y, lo, hi) => clamp(y, lo, hi)
    for (const [y0, y1, c] of strata(Math.min(ya, yb) - 0.02, Math.max(ta, tb), 0.62)) {
      const f = (i, y, lo, hi) => p(i, wall(i) + (clip(y, lo, hi) - lo) * 0.1, clip(y, lo, hi))
      quad(f(a, y0, ya, ta), f(b, y0, yb, tb), f(b, y1, yb, tb), f(a, y1, ya, ta), c)
    }
    const edge = (i, y) => p(i, wall(i) + (y - Y(i)) * 0.1, y + 0.014)
    // the wall begins as nothing where the road is still level with the plain, and so do its lines
    const line = clamp((ta - ya) / 0.4, 0, 1)
    k.seg(edge(a, ta), edge(b, tb), S.ink, 0.9 * line)
    k.seg(p(a, wall(a) - 0.01, ya + 0.012), p(b, wall(b) - 0.01, yb + 0.012), S.ink, 0.6 * line)
    // from the top of the wall to the road above it, or out to the plain's edge
    const [o, q] = [a - TURN, b - TURN]
    if (o >= 0)
      quad(
        edge(a, ta - 0.014),
        edge(b, tb - 0.014),
        p(q, far(q) - half(q), tb),
        p(o, far(o) - half(o), ta),
        a < 6.2 ? S.sage : '#b1c092',
      )
    else quad(edge(a, ta - 0.014), edge(b, tb - 0.014), p(b, 5.46, 0), p(a, 5.46, 0), S.sage)
  }
  // the floor in the middle
  const floor = Array.from({ length: 48 }, (_, i) => p((i / 48) * TURN, wall(to), -HOLLOW.deep))
  k.solid(floor, [floor.map((_, i) => i)], { flat: 1, c: '#b1c092' })
  middle(k)
  // the road, laid on it
  const way = Array.from({ length: n + 1 }, (_, j) => {
    const i = I(j),
      [x, z] = along.at(i, far(i))
    return [x, z, Y(i)]
  })
  const w = (t) => half(lerp(from, to, t))
  ribbon(k, way, (t) => w(t) + EDGING, 0.015, C.pathL)
  ribbon(k, way, w, 0.022, C.path)
}
/** The last turn of the road stands on a wall of its own round the middle. */
function middle(k) {
  const { to } = HOLLOW
  const { far, half, wall, y: Y } = along
  const n = 52,
    lo = -HOLLOW.deep,
    p = (i, r, y) => {
      const [x, z] = along.at(i, r)
      return [x, y, z]
    }
  for (let j = 0; j < n; j++) {
    const [a, b] = [to - TURN + (TURN * j) / n, to - TURN + (TURN * (j + 1)) / n]
    const quad = (q, c) => {
      k.solid(q, [[0, 1, 2, 3]], { flat: 1, c })
      k.solid(q, [[3, 2, 1, 0]], { flat: 1, c })
    }
    const r = wall(to)
    quad(
      [
        p(a, far(a) - half(a), Y(a)),
        p(b, far(b) - half(b), Y(b)),
        p(b, Math.min(r, far(b) - half(b)), Y(b)),
        p(a, Math.min(r, far(a) - half(a)), Y(a)),
      ],
      '#b1c092',
    )
    for (const [y0, y1, c] of strata(lo - 0.02, Math.max(Y(a), Y(b)), 0.62)) {
      const f = (i, y) => p(i, Math.min(r, far(i) - half(i)), clamp(y, lo, Y(i)))
      quad([f(a, y0), f(b, y0), f(b, y1), f(a, y1)], c)
    }
    if (Y(a) > lo + 0.05)
      k.seg(
        p(a, Math.min(r, far(a) - half(a)), Y(a) + 0.012),
        p(b, Math.min(r, far(b) - half(b)), Y(b) + 0.012),
        S.ink,
        0.8,
      )
  }
}
/** Halflife Hollow (growth/halflife-hollow.md §2, §3): its eight stalls along the road, and the glasshouse in the middle. */
export function growth(k) {
  bowl(k)
  const s = HOLLOW.size * 1.18
  // a stall by the road at place i, out from it or in, turned part of the way to it. Drawn in the town's own units.
  const stall = (i, dr, mix, f) => {
    const [x, z] = along.at(i, along.far(i) + dr * HOLLOW.size),
      t = Math.atan2(x - HOLLOW.x, z - HOLLOW.z)
    k.push()
      .move(x, along.y(i), z)
      .ry((dr > 0 ? Math.atan2(HOLLOW.x - x, HOLLOW.z - z) : t) * (1 - mix))
      .size(s)
    f()
    k.pop()
  }
  const wall = (c = C.warm) => ({ c, ink: C.stoneI }),
    pitched = (w, d, h, rise, c, side = C.warm) => {
      k.slab(
        [
          [-w / 2, h - 0.02],
          [w / 2, h - 0.02],
          [0, h + rise],
        ],
        -d,
        0,
        wall(side),
      )
      const L = Math.hypot(w / 2, rise) + 0.32
      for (const e of [-1, 1]) {
        k.push()
          .move(0, h + rise + 0.05, -d / 2)
          .rz(-e * Math.atan2(rise, w / 2))
        k.box((e * L) / 2, 0, 0, L, 0.2, d + 0.7, { c, ink: C.clayI })
        k.pop()
      }
    },
    tilted = (w, d, h, rise, c, ink) => {
      const [a, b, e] = [w / 2 + 0.35, d / 2 + 0.35, 0.22]
      k.push().move(0, h, -d / 2)
      k.solid(
        [
          [-a, 0, b],
          [a, 0, b],
          [a, rise, -b],
          [-a, rise, -b],
          [-a, e, b],
          [a, e, b],
          [a, rise + e, -b],
          [-a, rise + e, -b],
        ],
        [
          [3, 2, 1, 0],
          [4, 5, 6, 7],
          [0, 1, 5, 4],
          [1, 2, 6, 5],
          [2, 3, 7, 6],
          [3, 0, 4, 7],
        ],
        { c, ink, edge: 0.5 },
      )
      k.pop()
      k.box(0, h, -d + 0.2, w, rise * 0.86, 0.3, wall())
    },
    door = (x, w, h, c, z = 0) => k.face(arch(w, h, 8, x, 0), z + 0.03, c),
    pane = (x, y, w, h, c = C.glass, z = 0) =>
      k.face(rrect(w, h, 0.05, 1, x, y + h / 2), z + 0.03, c)

  // Luthier: a guitar's neck as tall as the shop
  stall(0, -5, 0.62, () => {
    k.box(0, 0, -1.8, 5, 2.5, 3.6, wall())
    pitched(5, 3.6, 2.5, 1.5, C.clay)
    door(-1.3, 1.2, 1.9, '#7a4a3a')
    pane(0.9, 0.8, 1.7, 1.1)
    k.push().move(3.3, 0, 0.6).rx(-0.12)
    k.box(0, 0, 0, 0.8, 5.9, 0.24, { c: C.wood2, ink: C.woodI })
    for (let n = 1; n < 13; n += 2) {
      const y = 0.3 + 5.4 * 2 ** (-n / 12)
      k.seg([-0.38, y, 0.14], [0.38, y, 0.14], '#e8dcc8', 0.9)
    }
    k.seg([-0.38, 3, 0.14], [0.38, 3, 0.14], C.gold2, 1.6)
    k.box(0, 5.9, 0, 1.05, 1, 0.24, { c: C.wood, ink: C.woodI, top: 0.8 })
    k.pop()
  })
  // Fine Print: its bill hangs from the roof to the street
  stall(0.42, -5.2, 0.75, () => {
    k.box(0, 0, -1.8, 5.2, 2.6, 3.6, wall('#cfa38e'))
    tilted(5.2, 3.6, 2.6, 1, C.slate, C.slateI)
    door(1.5, 1.2, 1.9, C.slateI)
    pane(-1.6, 0.8, 1.2, 1.2)
    const bill = [
      [2.9, 0.42],
      [0.5, 0.42],
      [0.06, 0.8],
      [0.06, 2.2],
    ]
    for (let i = 0; i < 3; i++) {
      const [a, b] = [bill[i], bill[i + 1]],
        q = [
          [-0.6, a[0], a[1]],
          [0.35, a[0], a[1]],
          [0.35, b[0], b[1]],
          [-0.6, b[0], b[1]],
        ]
      k.solid(q, [[3, 2, 1, 0]], { flat: 1, c: '#fffdf6' })
      k.solid(q, [[0, 1, 2, 3]], { flat: 1, c: '#fffdf6' })
      for (const u of [-0.6, 0.35]) k.seg([u, ...a], [u, ...b], C.stoneI, 0.7)
    }
  })
  // Savings Office: a little bank with four columns
  stall(2, 3, 0.45, () => {
    k.box(0, 0, -2.4, 4.6, 3, 2.4, wall(C.stone))
    k.box(0, 0, -1.6, 4.9, 0.12, 4, wall(C.stone2))
    door(0, 1.2, 1.95, C.slateI, -1.2)
    for (let i = 0; i < 4; i++) k.cyl(-1.9 + i * 1.267, 0.12, -0.15, 0.2, 0.17, 2.6, 7, wall())
    k.box(0, 2.67, -1.8, 4.8, 0.36, 3.6, wall())
    pitched(4.6, 3.4, 3, 1, C.slate)
  })
  // the Culture Room: five dishes along its roof, 1, 2, 4, 8 and 16
  stall(3, 3.2, 0.6, () => {
    k.box(0, -0.35, -1.6, 12.2, 0.4, 5.2, wall())
    k.box(0, 0, -2.3, 11, 3.4, 4.4, wall())
    tilted(11, 4.4, 3.4, 1.5, C.slate, C.slateI)
    for (const x of [-4.2, -2.1, 0]) k.face(arch(1.7, 2.5, 8, x, 0.4), 0.03, C.glass)
    k.face(arch(1.5, 2.5, 8, 2.5, 0), 0.03, C.glass2)
    k.box(4.5, 0.4, 0, 1.4, 1.9, 0.16, { c: C.steel, ink: C.steelI, w: 0.8 })
    for (let n = 0; n < 5; n++) {
      k.push().move(-4.3 + n * 2.15, 4.6, 0.34)
      k.slab(disc(0.9, 16), -0.1, 0.1, wall(C.white))
      k.face(disc(0.76, 16), 0.105, '#f6e3bd')
      for (let i = 0; i < 2 ** n; i++) {
        const [a, r] = [i * 2.39996, n ? 0.62 * Math.sqrt((i + 0.5) / 2 ** n) : 0]
        k.face(disc(n < 3 ? 0.17 : 0.11, 6, Math.cos(a) * r, Math.sin(a) * r), 0.112, C.clay)
      }
      k.pop()
    }
  })
  // Timber Lab: a slice of an old trunk in its gable
  stall(4, 2.6, 0.62, () => {
    k.box(0, 0, -1.9, 5.2, 2.6, 3.8, wall('#a98068'))
    pitched(5.2, 3.8, 2.6, 1.9, C.clay, '#a98068')
    k.push().move(0, 3.5, 0)
    k.slab(disc(0.8, 16), 0, 0.16, { c: '#7b5340', ink: C.woodI })
    for (let i = 0; i < 4; i++)
      k.face(disc(0.68 - 0.16 * i, 14), 0.165 + i * 0.006, i % 2 ? '#d9b07f' : '#efcf9f')
    k.pop()
    door(-1.3, 1.3, 1.9, C.woodI)
    pane(1.2, 0.8, 1.8, 1.1)
  })
  // Rumor Mill: two rows of blocks on its roof
  stall(5, -3.1, 0.75, () => {
    k.box(0, 0, -1.3, 4.4, 2.4, 2.6, wall('#b9a0b4'))
    tilted(4.4, 2.6, 2.4, 0.8, C.plum, C.ink)
    door(-1.3, 1.1, 1.8, C.ink)
    pane(0.95, 0.75, 1.7, 1)
    for (let i = 0; i < 4; i++) {
      k.box(-1.8 + i * 0.4, 2.9, -1.1, 0.34, 0.26 * (i + 1), 0.34, {
        c: C.gold2,
        ink: C.goldI,
        w: 0.6,
      })
      k.box(0.4 + i * 0.4, 2.9, -1.1, 0.34, 0.14 * 2 ** i, 0.34, {
        c: C.water2,
        ink: C.waterI,
        w: 0.6,
      })
    }
  })
  // Seed Bank: a steel vault door in a mound with grass on it
  stall(6, -2.6, 0.85, () => {
    k.soft(0, 0.4, -1.2, 2.3, 2, 1.7, 0.62, {
      c: S.rose,
      ink: S.ink,
      n: 14,
      m: 8,
      at: (_, b) => (b > 0.45 ? S.sage : b > 0.1 ? S.cream : S.rose),
    })
    k.slab(arch(2.2, 2.2, 10), -0.3, 0.5, wall(C.stone))
    k.slab(disc(0.8, 16, 0, 1), 0.48, 0.62, { c: C.steel, ink: C.steelI })
    k.ball(0, 1, 0.64, 0.16, { c: C.gold, ink: C.goldI, n: 7, m: 5, w: 0.6 })
  })
  // Glass Studio: brick, a tall chimney, the round kiln in its window, and what is finished beside it
  stall(7, 1.7, 0.45, () => {
    k.box(0, 0, -1.3, 4.4, 2.5, 2.6, wall('#b9654f'))
    pitched(4.4, 2.6, 2.5, 1.2, C.slate, '#b9654f')
    k.box(-1.4, 0, -1.8, 1, 6, 1, wall('#a85845'))
    k.box(-1.4, 6, -1.8, 1.2, 0.24, 1.2, wall(C.stone))
    door(1.35, 1.2, 1.9, C.slateI)
    k.face(rrect(2.1, 1.5, 0.05, 1, -0.8, 1.45), 0.03, '#6a3a34')
    k.slab(disc(0.66, 16, -0.8, 1.45), 0.03, 0.1, { c: C.steel, ink: C.steelI, w: 0.7 })
    k.face(disc(0.5, 14, -0.8, 1.45), 0.11, '#ff9f35')
    k.face(disc(0.27, 12, -0.8, 1.45), 0.12, '#ffd98a')
    for (const [i, c] of ['#ffb83f', '#e25a26', '#4db5b0', '#6d8fe0'].entries()) {
      const [x, y] = [-4.9 + i * 0.62, 0.4 + 1.7 * 0.75 ** i]
      k.box(x, 0, -0.9, 0.6, y, 0.6, wall())
      k.ball(x, y + 0.28, -0.9, 0.28, { c, ink: C.ink, n: 7, m: 4, w: 0.6 })
    }
  })
  // the glasshouse in the middle, some of its panes new and framed in gold
  {
    const [x, y, z] = [HOLLOW.x - 0.08, -HOLLOW.deep, HOLLOW.z - 0.12],
      [r, h, m, n] = [0.84, 1.08, 5, 12],
      p = (a, e) => [
        x + Math.cos(a) * Math.cos(e) * r,
        y + 0.16 + Math.sin(e) * h,
        z + Math.sin(a) * Math.cos(e) * r,
      ]
    k.cyl(x, y, z, r + 0.05, r + 0.04, 0.16, 20, { c: C.stone, ink: C.stoneI })
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const [a, b, u, v] = [
            (i / n) * 2 * PI,
            ((i + 1) / n) * 2 * PI,
            ((j / m) * PI) / 2,
            (((j + 1) / m) * PI) / 2,
          ],
          q = [p(a, u), p(b, u), p(b, v), p(a, v)],
          mended = (i * 5 + j * 3) % 11 === 0 && j < 4
        k.solid(q, [[3, 2, 1, 0]], {
          flat: 1,
          c: mended ? '#f6e2ae' : [C.glass, C.glass2, C.glass3][(i * 2 + j) % 3],
        })
        k.seg(q[0], q[1], mended ? C.gold : C.white, mended ? 1.2 : 0.7)
        k.seg(q[1], q[2], mended ? C.gold : C.glassI, mended ? 1.2 : 0.55)
      }
    k.ball(x, y + 0.2 + h, z, 0.1, { c: C.gold, ink: C.goldI, n: 8, m: 6 })
    k.push().move(x, y, z + r)
    k.slab(arch(0.4, 0.52, 8), -0.14, 0.05, { c: C.stone, ink: C.stoneI, w: 0.8 })
    k.face(arch(0.28, 0.42, 8), 0.055, '#35564f')
    k.pop()
  }
  // the pond that its weed half covers, the seed beds, and the round flower bed
  const flat = (i, dr, f) => {
    const [x, z] = along.at(i, along.far(i) + dr)
    f(x, along.y(i), z)
  }
  flat(3.62, 0.62, (x, y, z) => {
    const round = (r) => disc(r, 20).map((p) => [x + p[0] * 1.25, z + p[1] * 0.8])
    k.plate(round(0.38), y - 0.03, y + 0.03, { c: C.warm, ink: C.stoneI, edge: 0.3, w: 0.7 })
    k.floor(round(0.32), y + 0.034, C.water)
    k.floor(
      disc(0.32, 12, 0, 0, PI / 2, PI * 1.5).map((p) => [x + p[0] * 1.25, z + p[1] * 0.8]),
      y + 0.038,
      '#8fbf6a',
    )
  })
  flat(1.45, 0.62, (x, y, z) => {
    for (let i = 0; i < 4; i++)
      k.box(x + (i - 1.5) * 0.3, y, z - (i - 1.5) * 0.2, 0.22, 0.09, 0.18, {
        c: C.wood2,
        tc: '#7fae6c',
        ink: C.woodI,
        w: 0.6,
      })
  })
  flat(1.12, -0.72, (x, y, z) => {
    k.plate(
      disc(0.32, 18).map((p) => [x + p[0], z + p[1]]),
      y,
      y + 0.05,
      { c: C.gold2, sc: C.warm, ink: C.stoneI, edge: 0.3, w: 0.7 },
    )
    k.floor(
      disc(0.15, 12).map((p) => [x + p[0], z + p[1]]),
      y + 0.056,
      '#7a5230',
    )
  })
  // trees along the way down, clear of the road and the stalls
  const q = rnd(29)
  for (const [i, dr, kind] of [
    [0.9, 0.62, 0],
    [1.05, 0.85, 1],
    [1.8, 0.5, 1],
    [2.24, 0.78, 0],
    [2.42, -0.75, 1],
    [2.75, -0.7, 0],
    [3.3, -0.62, 1],
    [3.55, -0.55, 0],
    [3.42, 0.95, 1],
    [4.42, 0.7, 0],
    [4.6, 0.62, 1],
    [1.95, -0.75, 0],
    [1.5, -0.66, 1],
    [5.6, -0.46, 0],
    [0.75, 0.6, 1],
    [2.15, -0.62, 1],
    [-0.1, -0.62, 1],
    [4.35, -0.42, 1],
    [5.6, 0.5, 0],
    [6.5, 0.48, 1],
  ]) {
    const [x, z] = along.at(i, along.far(i) + dr)
    ;(kind ? cypress : olive)(k, x, along.y(i) - 0.01, z, (kind ? 0.3 : 0.32) + q() * 0.08)
  }
}

/** Each town's channel to the lake. Two are whole and running, with their mended bays in gold; three have bays missing. */
export function channels(k) {
  for (const { runs, wet } of Object.values(CHANNELS))
    for (const [a, b, o] of runs) aqueduct(k, a, b, ground, { w: CHANNEL, ...o, water: !!wet })
  // where the arm turns off, one water runs into the other
  const [[x, y, z], [u, , v]] = CHANNELS.growth.runs[2],
    l = Math.hypot(u - x, v - z),
    way = [(u - x) / l, (v - z) / l]
  k.floor(
    [
      [-0.19, -1],
      [-0.19, 1],
      [0.03, 1],
      [0.03, -1],
    ].map(([t, side]) => [
      x + way[0] * t - way[1] * STREAM * side,
      z + way[1] * t + way[0] * STREAM * side,
    ]),
    y + 0.063,
    C.water2,
  )
}
