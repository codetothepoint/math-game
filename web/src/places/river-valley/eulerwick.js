// Eulerwick as World 4's map shows it (specs/design/world-04/places.md §1): the town of
// specs/design/world-04/compass-point/eulerwick.md in small, on its white cliff. Its shape is the town's own (§3 there): a triangle of
// shops inside a triangle of shops, and twelve lanes of shell, four at every door.
import { arch, disc } from '../../drawing/kit.js'
import { curve, mouth, sides } from '../town/curves.js'
import { BLUFF, EDGE, ROUND, SHELL, on, sheer } from './bluff.js'
import { fillCorner } from './evenwheel.js'
import { ROAD, ROADS, STOPS, WAY, heading } from './land.js'

const PI = Math.PI,
  P = (c, ink, m = {}) => ({ c, ink, edge: 0.5, ...m, w: (m.w ?? 1) * 1.25 }),
  lerp = (a, b, t) => a + (b - a) * t,
  far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const INK = '#33424f',
  WHITE = ['#fffdf6', '#5d6b78'],
  SLATE = ['#5b7796', '#26364a'],
  CORAL = ['#f0785a', '#6e2413'],
  ORANGE = ['#f2913a', '#70350a'],
  CREAM = '#fff3d9',
  TEAL = ['#3fa59b', '#174b48'],
  HONEY = ['#f0bd55', '#6f4709'],
  BRASS = ['#e8b23c', '#6f4709'],
  BLUE = ['#3d8fd6', '#163f6b'],
  WOOD = ['#d39351', '#5e3112'],
  LEAF = ['#6fbb63', '#23582d'],
  GRASS = '#bfe09a',
  GRASS2 = '#b1d78b',
  CHALK = ['#ffffff', '#fbf6ea', '#e6dcc6'],
  SAND = '#efe0b4',
  LANE = '#fff6e2',
  RIM = '#d3bf92'
const H = BLUFF.high

// ── the lanes ──
/** The six doors, each with a round of shell before it: where, from the middle. */
export const DOORS = {
  lighthouse: [1.34, -1.18],
  'stained-glass': [-0.22, -0.66],
  'road-crew': [1.16, 0.42],
  'kite-shop': [-0.92, 0.94],
  'surveyors-tent': [-1.9, -0.16],
  'skate-ramp': [0.72, 1.84],
}
const APRON = 0.2
/** The part of the ring from one door to the next. */
const part = (a, b) => {
  const at = (id) => {
    const p = on(...DOORS[id]).p,
      d = ROUND.slice(0, -1).map((q) => far(q.p, p))
    return d.indexOf(Math.min(...d))
  }
  const [i, j] = [at(a), at(b)]
  return j > i ? ROUND.slice(i, j + 1) : [...ROUND.slice(i), ...ROUND.slice(1, j + 1)]
}
/** A lane from one door to another: the way it leaves, any place it goes by, and the way it comes in. */
const lane = (a, d, b, e, ...by) => ({
  ends: [a, b],
  line: curve([{ p: on(...DOORS[a]).p, d }, ...by, { p: on(...DOORS[b]).p, d: e }], 0.05),
})
/** All twelve. None crosses another, and the three pairs of doors with none are the town's. */
export const LANES = [
  ...[
    ['lighthouse', 'skate-ramp'],
    ['skate-ramp', 'surveyors-tent'],
    ['surveyors-tent', 'lighthouse'],
  ].map((ends) => ({ ends, line: part(...ends) })),
  lane('lighthouse', [-0.97, 0.24], 'stained-glass', [-0.95, 0.3]),
  lane('lighthouse', [0.35, 0.94], 'road-crew', [-0.72, 0.7], on(1.76, -0.12, 0, 1)),
  lane('surveyors-tent', [0.97, 0.24], 'stained-glass', [0.95, -0.3]),
  lane('surveyors-tent', [0.3, 0.95], 'kite-shop', [0.85, 0.53]),
  lane('skate-ramp', [-0.86, -0.5], 'kite-shop', [-0.9, -0.44]),
  lane('skate-ramp', [0.86, -0.5], 'road-crew', [-0.3, -0.95], on(1.36, 1.14, 0, -1)),
  lane('stained-glass', [0.8, 0.6], 'road-crew', [0.8, 0.6], on(0.5, -0.06, 0.55, 0.83)),
  lane('stained-glass', [-0.5, 0.87], 'kite-shop', [-0.42, 0.9], on(-0.62, 0.2, -0.06, 1)),
  lane('kite-shop', [0.94, 0.05], 'road-crew', [0.95, -0.3]),
]
const circle = (p, r, n = 40) => disc(r, n).map(([u, v]) => [p[0] + u, p[1] + v])
/** A closed line of points, begun as far as can be from a place. */
const turned = (line, p) => {
  const d = line.map((q) => far(q, p)),
    i = d.indexOf(Math.max(...d))
  return [...line.slice(i), ...line.slice(0, i + 1)]
}
const back = (line) => line.toReversed().map(({ p, d }) => ({ p, d: d.map((v) => -v) }))

function lanes(k) {
  const strip = (line, w, y, c) => {
    const [a, b] = sides(line, w)
    for (let i = 1; i < a.length; i++) k.floor([a[i - 1], a[i], b[i], b[i - 1]], y, c)
  }
  // the roads that come to the ring, each running into it
  const roads = [ROADS[3], ROADS[4].toReversed(), STOPS['compass-point'].road.toReversed()].map(
    (r) => {
      const end = r.at(-1),
        { p } = ROUND.reduce((a, b) => (far(b.p, end) < far(a.p, end) ? b : a))
      return heading([...r, p])
    },
  )
  const doors = Object.values(DOORS).map((d) => on(...d).p)
  for (const [more, y, c, road] of [
    [0.045, 0.0495, RIM, '#cfa873'],
    [0, 0.0537, LANE, '#f6e3b9'],
  ]) {
    for (const { line } of LANES) strip(line, SHELL + more, y, c)
    for (const p of doors) k.floor(circle(p, APRON + more), y, c)
    for (const { ends, line } of LANES)
      for (const [id, way] of [
        [ends[0], back(line)],
        [ends[1], line],
      ]) {
        const p = on(...DOORS[id]).p,
          rim = turned(circle(p, APRON + more), way[way.length - 9].p)
        for (const corner of mouth(sides(way, SHELL + more), rim.toReversed(), 0.1))
          fillCorner(k, corner, y, c)
      }
    const [out] = sides(ROUND, SHELL + more)
    for (const r of roads)
      for (const corner of mouth(sides(r, more ? ROAD : WAY), out, 0.28))
        fillCorner(k, corner, y + 0.0002, road)
  }
  // round white stones along every lane, but not where one opens into another
  for (const [i, { line }] of LANES.entries())
    for (const edge of sides(line, SHELL + 0.022)) {
      let gone = 0
      edge.forEach((p, j) => {
        if (j) gone += far(p, edge[j - 1])
        if (gone < 0.15) return
        gone = 0
        if (
          doors.every((d) => far(d, p) > APRON + 0.07) &&
          roads.every((r) => r.every((q) => far(q.p, p) > ROAD + 0.1)) &&
          LANES.every((o, n) => n === i || o.line.every((q) => far(q.p, p) > SHELL + 0.05))
        )
          k.floor(circle(p, 0.028, 7), 0.057, '#ffffff')
      })
    }
}

// ── the hill and its cliff ──
function bluff(k) {
  const middle = [BLUFF.x, BLUFF.z],
    n = EDGE.length - 1,
    ring = EDGE.slice(0, n).map(({ p, d }) => ({ p, out: [d[1], -d[0]], c: sheer(p) })),
    /** A point of its side: so much of the way down, from 0 to 1. */
    at = ({ p, out, c }, t) => {
      const w = lerp(1.05, 0.1, c) * t,
        y = lerp(H * (1 - t * t * (3 - 2 * t)), H * (1 - t), c)
      return [p[0] + out[0] * w, y - 0.02 * t, p[1] + out[1] * w]
    },
    steps = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1]
  // its side, grass toward the land and white chalk toward the sea
  for (const chalk of [false, true]) {
    const faces = [],
      pts = [],
      bands = []
    for (let i = 0; i < n; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % n]]
      if ((a.c + b.c) / 2 > 0.8 !== chalk) continue
      for (let j = 1; j < steps.length; j++) {
        faces.push([0, 1, 2, 3].map((v) => pts.length + v))
        pts.push(at(a, steps[j - 1]), at(b, steps[j - 1]), at(b, steps[j]), at(a, steps[j]))
        bands.push(steps[j])
      }
    }
    k.solid(pts, faces, {
      c: (i) =>
        chalk
          ? CHALK[bands[i] < 0.4 ? 0 : bands[i] < 0.7 ? 1 : 2]
          : bands[i] < 0.5
            ? '#9fce80'
            : '#98cc80',
      ink: chalk ? '#75694f' : LEAF[1],
      w: 1.3,
      smooth: 1,
    })
  }
  k.solid(
    [[middle[0], H, middle[1]], ...ring.map(({ p }) => [p[0], H, p[1]])],
    ring.map((_, i) => [0, ((i + 1) % n) + 1, i + 1]),
    { c: GRASS, flat: 1 },
  )
  // two greens, in the fields between the lanes
  for (const [u, v, a, b] of [
    [-0.9, 0.05, 0.62, 0.34],
    [0.3, 0.86, 0.6, 0.3],
    [0.75, -1.0, 0.5, 0.22],
    [-1.5, 0.75, 0.3, 0.3],
    [1.85, 0.75, 0.22, 0.4],
    [-0.9, -1.1, 0.4, 0.3],
    [-2.25, 0.5, 0.25, 0.5],
    [0.2, -2.25, 0.8, 0.2],
  ])
    k.floor(
      disc(1, 24).map(([x, z], i) => {
        const r = 1 + 0.12 * Math.sin(i * 0.9 + u * 5)
        return [BLUFF.x + u + x * a * r, BLUFF.z + v + z * b * r]
      }),
      H + 0.03,
      GRASS2,
    )
  // grass hanging over the cliff's edge, in tufts, and seams in the chalk
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % n]
    if (Math.min(a.c, b.c) < 0.8) return
    const lip = (q, t, o = 0.03) => {
        const [x, y, z] = at(q, t)
        return [x + q.out[0] * o, y, z + q.out[1] * o]
      },
      low = i % 2 ? 0.2 : 0.09,
      end = i % 2 ? 0.09 : 0.2
    k.solid(
      [lip(a, -0.02), lip(b, -0.02), lip(b, end), lip(a, low)],
      [[0, 3, 2, 1].toReversed(), [0, 3, 2, 1]],
      {
        c: '#8fcb74',
        flat: 1,
      },
    )
    k.seg(lip(a, low, 0.035), lip(b, end, 0.035), '#4d8a4a', 0.7)
    if (i % 3 === 0) k.seg(lip(a, 0.5, 0.01), lip(a, 0.86, 0.01), '#a3977b', 0.8)
  })
}
/** A low rope on white posts along the cliff. */
function rail(k) {
  const line = []
  let gone = 9
  EDGE.forEach(({ p, d }, i) => {
    if (i) gone += far(p, EDGE[i - 1].p)
    if (sheer(p) < 0.9 || gone < 0.3) return
    gone = 0
    line.push([p[0] - d[1] * 0.1, p[1] + d[0] * 0.1])
  })
  // from the north end to the south one, though the edge begins between them
  const cut = line.findIndex((p, i) => i && far(p, line[i - 1]) > 1),
    way = cut > 0 ? [...line.slice(cut), ...line.slice(0, cut)] : line
  way.forEach(([x, z], i) => {
    k.rod([x, 0, z], [x, 0.15, z], 0.02, 5, P(...WHITE, { edge: 0, w: 0.45 }))
    if (!i) return
    const [a, b] = way[i - 1]
    k.path(
      [
        [a, 0.13, b],
        [(a + x) / 2, 0.095, (b + z) / 2],
        [x, 0.13, z],
      ],
      WOOD[1],
      0.45,
    )
  })
}

// ── what stands on it ──
/** A roof with its ridge running back from the viewer, or across (turned by a quarter). */
const roof = (k, w, d, h, y, c, more = 0.05, thick = 1) => {
  k.slab(
    [
      [-w / 2 - more, y],
      [w / 2 + more, y],
      [0, y + h],
    ],
    -d / 2 - more,
    d / 2 + more,
    P(...c, { w: thick }),
  )
}
const across = (k, f) => {
  k.push().ry(PI / 2)
  f()
  k.pop()
}
const door = (k, x, z, w, h, c) => {
  k.push().move(x, 0, z)
  k.face(arch(w, h), 0.012, c)
  k.pop()
}
/** A flat piece in the air, with both its sides and a line round it. */
const sheet = (k, line, c, ink, w = 0.6) => {
  const all = line.map((_, i) => i)
  k.solid(line, [all, all.toReversed()], { c, flat: 1 })
  k.path(line, ink, w, true)
}

/** The lighthouse: where it stands on the map, and how high its very top is. */
const TOWER = [1.72, -1.66]
export const LIGHT = { x: BLUFF.x + TOWER[0], z: BLUFF.z + TOWER[1], top: H + 2.72 }
function lighthouse(k) {
  const [r0, r1, h, n] = [0.34, 0.23, 1.76, 8],
    r = (t) => lerp(r0, r1, t)
  // white with coral bands, eight in all
  k.cyl(0, 0, 0, 0.42, 0.4, 0.08, 20, P('#e8dfcb', WHITE[1], { w: 0.8 }))
  for (let i = 0; i < n; i++)
    k.cyl(0, 0.08 + (i * h) / n, 0, r(i / n), r((i + 1) / n), h / n, 20, {
      ...P(i % 2 ? CORAL[0] : WHITE[0], CORAL[1]),
      flat: 1,
    })
  k.cyl(0, 0.08, 0, r0 - 0.012, r1 - 0.012, h, 20, P(CORAL[0], CORAL[1], { w: 1.2, rim: 0 }))
  const top = h + 0.08
  k.cyl(0, top, 0, 0.33, 0.35, 0.07, 20, P(...BRASS))
  k.cyl(0, top + 0.07, 0, 0.17, 0.17, 0.27, 12, P('#ffe58a', BRASS[1]))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI + PI / 8,
      [x, z] = [Math.sin(a), Math.cos(a)]
    k.seg([x * 0.178, top + 0.07, z * 0.178], [x * 0.178, top + 0.34, z * 0.178], BRASS[1], 0.5)
    k.rod([x * 0.31, top + 0.07, z * 0.31], [x * 0.31, top + 0.19, z * 0.31], 0.012, 4, P(...WHITE, { edge: 0, w: 0.35 })) // prettier-ignore
  }
  k.path(
    disc(0.31, 20).map(([x, z]) => [x, top + 0.19, z]),
    BRASS[1],
    0.5,
    true,
  )
  k.cyl(0, top + 0.34, 0, 0.25, 0.02, 0.24, 16, P(...CORAL))
  k.ball(0, top + 0.6, 0, 0.045, P(...BRASS, { n: 8, m: 5, w: 0.6 }))
  door(k, 0, 0.335, 0.17, 0.3, '#3b6f8f')
  for (const y of [0.62, 1.06]) {
    k.push().move(0, y, r(y / h) + 0.004)
    k.face(arch(0.08, 0.13), 0.012, '#3b6f8f')
    k.pop()
  }
  // the keeper's house, low beside it
  k.push().move(-0.6, 0, 0.02)
  k.box(0, 0, 0, 0.5, 0.3, 0.36, P(...WHITE))
  across(k, () => roof(k, 0.36, 0.5, 0.22, 0.3, SLATE))
  for (const x of [-0.13, 0.12]) k.box(x, 0.1, 0.18, 0.09, 0.1, 0.012, P('#8fd0ea', SLATE[1], { w: 0.5 })) // prettier-ignore
  k.box(-0.15, 0.42, -0.05, 0.08, 0.2, 0.08, P(...WHITE, { w: 0.7 }))
  k.pop()
}
function stainedGlass(k) {
  const [w, d, y, h] = [0.56, 0.62, 0.42, 0.56],
    z = d / 2
  k.slab(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, y],
      [0, y + h - 0.04],
      [-w / 2, y],
    ],
    -z,
    z,
    P(...WHITE),
  )
  // the two slopes of its steep roof
  for (const s of [-1, 1])
    k.solid(
      [
        [s * (w / 2 + 0.07), y - 0.1, z + 0.05],
        [0, y + h + 0.02, z + 0.05],
        [0, y + h + 0.02, -z - 0.05],
        [s * (w / 2 + 0.07), y - 0.1, -z - 0.05],
        [s * (w / 2 + 0.01), y - 0.12, z + 0.05],
        [0, y + h - 0.06, z + 0.05],
        [0, y + h - 0.06, -z - 0.05],
        [s * (w / 2 + 0.01), y - 0.12, -z - 0.05],
      ],
      [
        [0, 1, 2, 3],
        [7, 6, 5, 4],
        [4, 5, 1, 0],
        [3, 2, 6, 7],
        [0, 3, 7, 4],
      ].map((f) => (s > 0 ? f.toReversed() : f).toReversed()),
      P(...SLATE),
    )
  // the tall pointed window, the same on both its halves
  const on = (f) => f.map(([a, b]) => [a, b, z + 0.02])
  const half = [
    ['#f0785a', [[0, 0.3], [0.13, 0.3], [0.13, 0.42], [0, 0.5]]],
    ['#fbc84a', [[0, 0.5], [0.13, 0.42], [0.13, 0.56], [0, 0.66]]],
    ['#4fa9d0', [[0, 0.66], [0.13, 0.56], [0.1, 0.68], [0, 0.82]]],
  ] // prettier-ignore
  for (const s of [-1, 1])
    for (const [c, f] of half) {
      const p = on(f.map(([a, b]) => [a * s, b]))
      k.solid(p, [[0, 1, 2, 3], [3, 2, 1, 0]], { c: s > 0 || c !== '#f0785a' ? c : c, flat: 1 }) // prettier-ignore
      k.path(p, SLATE[1], 0.6, true)
    }
  door(k, 0, z, 0.15, 0.25, '#7a5bb5')
}
function roadCrew(k) {
  const [w, d, h] = [0.94, 0.42, 0.34]
  k.box(0, 0, 0, w, h, d, P(CREAM, ORANGE[1]))
  across(k, () => roof(k, d, w, 0.26, h, ORANGE, 0.07))
  // the front, in orange and cream
  for (const x of [-0.29, 0.02, 0.33]) {
    k.box(x, 0, d / 2, 0.22, 0.24, 0.012, P(ORANGE[0], ORANGE[1], { w: 0.5 }))
    for (const y of [0.08, 0.16]) k.seg([x - 0.11, y, d / 2 + 0.016], [x + 0.11, y, d / 2 + 0.016], ORANGE[1], 0.4) // prettier-ignore
  }
  // the steam roller, beside it
  k.push().move(0.24, 0, 0.52).ry(0.12)
  for (const [x, r] of [
    [0.15, 0.085],
    [-0.1, 0.1],
  ]) {
    k.push()
      .move(x, r, 0)
      .rx(PI / 2)
    k.cyl(0, -0.08, 0, r, r, 0.16, 12, P('#8d97a3', INK, { w: 0.7 }))
    k.pop()
  }
  k.box(0.02, 0.13, 0, 0.26, 0.09, 0.1, P('#3e8e7a', INK, { w: 0.7 }))
  k.rod([0.12, 0.2, 0], [0.12, 0.34, 0], 0.022, 6, P(...BRASS, { w: 0.6 }))
  k.box(-0.1, 0.33, 0, 0.17, 0.025, 0.17, P(ORANGE[0], ORANGE[1], { w: 0.6 }))
  for (const x of [-0.17, -0.03]) k.rod([x, 0.2, 0.06], [x, 0.33, 0.06], 0.009, 4, P('#8d97a3', INK, { edge: 0, w: 0.3 })) // prettier-ignore
  k.pop()
}
function kiteShop(k) {
  const [w, d, h] = [0.46, 0.44, 0.86]
  k.box(0, 0, 0, w, h, d, P('#dff3ee', TEAL[1]))
  for (const y of [0.3, 0.58]) k.box(0, y, 0, w + 0.03, 0.03, d + 0.03, P(...TEAL, { w: 0.5 }))
  roof(k, w, d, 0.36, h, TEAL)
  for (const y of [0.38, 0.66])
    for (const x of [-0.11, 0.11]) k.box(x, y, d / 2, 0.1, 0.13, 0.012, P('#ffe08a', TEAL[1], { w: 0.5 })) // prettier-ignore
  door(k, 0, d / 2, 0.15, 0.25, TEAL[0])
  // three kites over it, each of its own shape
  for (const [x, y, z, s, turn, c, ink, shape] of [
    [
      0.52,
      1.92,
      -0.1,
      1.15,
      -0.35,
      CORAL[0],
      CORAL[1],
      [
        [0, 0.24],
        [0.15, 0.06],
        [0, -0.22],
        [-0.15, 0.06],
      ],
    ],
    [
      -0.38,
      1.66,
      0,
      0.9,
      0.3,
      '#fbc84a',
      BRASS[1],
      [
        [0, 0.19],
        [0.19, 0],
        [0, -0.19],
        [-0.19, 0],
      ],
    ],
    [
      -0.02,
      2.2,
      -0.2,
      0.8,
      0.1,
      BLUE[0],
      BLUE[1],
      [
        [-0.22, -0.1],
        [0.22, -0.1],
        [0.1, 0.13],
        [-0.1, 0.13],
      ],
    ],
  ]) /* prettier-ignore */ {
    const [cos, sin] = [Math.cos(turn) * s, Math.sin(turn) * s],
      at = ([a, b]) => [x + a * cos - b * sin, y + a * sin + b * cos, z],
      p = shape.map(at),
      low = p.reduce((a, b) => (b[1] < a[1] ? b : a))
    k.path(
      [0, 0.25, 0.5, 0.75, 1].map((t) => [lerp(0, low[0], t), lerp(h + 0.34, low[1], t) - 0.3 * t * (1 - t), lerp(0, low[2], t)]), // prettier-ignore
      INK,
      0.35,
    )
    sheet(k, p, c, ink, 0.75)
    if (shape.length === 4) {
      k.seg([p[0][0], p[0][1], z + 0.006], [p[2][0], p[2][1], z + 0.006], ink, 0.45)
      k.seg([p[1][0], p[1][1], z + 0.006], [p[3][0], p[3][1], z + 0.006], ink, 0.45)
    }
  }
}
function surveyorsTent(k) {
  const [s, h, y] = [0.36, 0.34, 0.42],
    line = (r, v) => [
      [-r, v, r],
      [r, v, r],
      [r, v, -r],
      [-r, v, -r],
    ]
  k.solid(
    [...line(s, 0), ...line(s, h)],
    [0, 1, 2, 3].map((i) => [i, (i + 1) % 4, 4 + ((i + 1) % 4), 4 + i]),
    P('#f7d78c', HONEY[1]),
  )
  k.solid(
    [...line(s * 1.16, h - 0.03), [0, h + y, 0]],
    [...[0, 1, 2, 3].map((i) => [i, (i + 1) % 4, 4]), [3, 2, 1, 0]],
    P(...HONEY, { edge: 0.7 }),
  )
  // the way in, with its flap tied back
  k.face(
    [
      [-0.11, 0],
      [0.11, 0],
      [0.02, 0.3],
      [-0.02, 0.3],
    ],
    s + 0.012,
    '#6b3a2a',
  )
  k.rod([0, h + y - 0.03, 0], [0, h + y + 0.26, 0], 0.014, 5, P(...BRASS, { edge: 0, w: 0.5 }))
  // the weathervane on its pole
  k.seg([-0.13, h + y + 0.2, 0], [0.13, h + y + 0.2, 0], BRASS[1], 0.8)
  sheet(k, [[0.13, h + y + 0.26, 0], [0.22, h + y + 0.2, 0], [0.13, h + y + 0.14, 0]], BRASS[0], BRASS[1], 0.5) // prettier-ignore
  // the theodolite on its three legs
  k.push().move(-0.6, 0, 0.34)
  for (const [a, b] of [
    [-0.13, 0.05],
    [0.13, 0.05],
    [0, -0.12],
  ])
    k.rod([0, 0.3, 0], [a, 0, b], 0.016, 5, P(...WOOD, { edge: 0, w: 0.5 }))
  k.cyl(0, 0.29, 0, 0.065, 0.065, 0.04, 10, P(...BRASS, { w: 0.6 }))
  k.push().move(0, 0.4, 0).ry(0.5)
  k.box(0, -0.045, 0, 0.24, 0.09, 0.09, P(...BRASS, { w: 0.7 }))
  k.pop()
  k.pop()
}
function skateRamp(k) {
  const [r, w, n] = [0.34, 0.62, 10],
    top = (t) => {
      const a = lerp(-PI / 2, PI / 2, t)
      return [Math.sin(a) * r + Math.sign(a) * 0.08, 0.05 + r - Math.cos(a) * r]
    },
    line = Array.from({ length: n + 1 }, (_, i) => top(i / n)),
    edge = r + 0.17
  // a half pipe of planks between two coral ends, open toward the viewer
  const shape = [[-edge, 0], [edge, 0], [edge, r + 0.05], ...line.toReversed(), [-edge, r + 0.05]] // prettier-ignore
  const mid = shape.map((p) => [p[0], p[1]])
  const wall = (z0, z1, o) => {
    const q = [...mid.map(([x, y]) => [x, y, z1]), ...mid.map(([x, y]) => [x, y, z0])],
      m = mid.length,
      // front and back in pieces, since a half pipe is hollow
      faces = []
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m
      faces.push([j, i, m + i, m + j])
    }
    const col = (i) => [line[i][0], 0]
    for (let i = 0; i < n; i++) {
      const b = q.length
      q.push([...line[i], z1], [...line[i + 1], z1], [...col(i + 1), z1], [...col(i), z1])
      faces.push([b + 3, b + 2, b + 1, b])
    }
    for (const s of [-1, 1]) {
      const b = q.length,
        f = [[s * edge, 0], [s * edge, r + 0.05], [s * (r + 0.08), r + 0.05], [s * (r + 0.08), 0]] // prettier-ignore
      q.push(...f.map((p) => [...p, z1]))
      faces.push(s > 0 ? [b, b + 1, b + 2, b + 3] : [b + 3, b + 2, b + 1, b])
    }
    k.solid(q, faces, { ...o, crease: 0.5 })
  }
  wall(-w / 2, w / 2, { ...P('#f0c48b', CORAL[1]), edge: 0.4 })
  wall(w / 2, w / 2 + 0.05, { ...P(...CORAL), edge: 0.4 })
  wall(-w / 2 - 0.05, -w / 2, { ...P(...CORAL), edge: 0.4 })
  for (let i = 1; i < n; i++) {
    const [x, y] = line[i]
    k.seg([x, y + 0.006, -w / 2], [x, y + 0.006, w / 2], WOOD[1], 0.35)
  }
  // its booth for tickets
  k.push().move(0.66, 0, 0.3)
  k.box(0, 0, 0, 0.2, 0.32, 0.2, P(CREAM, CORAL[1], { w: 0.8 }))
  k.cyl(0, 0.32, 0, 0.19, 0.01, 0.16, 4, P(...CORAL, { round: false, turn: PI / 4, w: 0.8 }))
  k.box(0, 0.12, 0.1, 0.11, 0.1, 0.012, P('#6b3a2a', CORAL[1], { w: 0.4 }))
  k.pop()
}
/** The playground: a round of sand, with the tall blue slide and a pair of swings. */
function playground(k) {
  k.floor(disc(0.5, 30), 0.012, RIM)
  k.floor(disc(0.46, 30), 0.014, SAND)
  // up at the left, down to the right
  const at = (t) => [lerp(-0.24, 0.36, t), lerp(0.66, 0.05, t ** 0.8 * (1.25 - 0.25 * t))],
    line = Array.from({ length: 9 }, (_, i) => at(i / 8))
  for (const z of [-0.07, 0.07]) {
    k.rod([-0.32, 0, z], [-0.3, 0.86, z], 0.018, 5, P(...CORAL, { edge: 0, w: 0.5 }))
    k.rod([-0.2, 0, z], [-0.2, 0.66, z], 0.018, 5, P(...CORAL, { edge: 0, w: 0.5 }))
  }
  for (const y of [0.16, 0.32, 0.48]) k.seg([-0.31, y, 0.075], [-0.31, y, -0.075], CORAL[1], 0.7)
  k.box(-0.26, 0.64, 0, 0.15, 0.03, 0.18, P(...BLUE, { w: 0.7 }))
  for (let i = 1; i < line.length; i++) {
    const [[x0, y0], [x1, y1]] = [line[i - 1], line[i]]
    for (const [z0, z1, up, c] of [
      [-0.085, 0.085, 0, '#6fb6ee'],
      [0.085, 0.1, 0.055, BLUE[0]],
      [-0.1, -0.085, 0.055, BLUE[0]],
    ])
      k.solid(
        [
          [x0, y0 - 0.03, z1], [x1, y1 - 0.03, z1], [x1, y1 + up, z1], [x0, y0 + up, z1],
          [x0, y0 - 0.03, z0], [x1, y1 - 0.03, z0], [x1, y1 + up, z0], [x0, y0 + up, z0],
        ], // prettier-ignore
        [[0, 1, 2, 3], [5, 4, 7, 6], [3, 2, 6, 7], [4, 5, 1, 0]], // prettier-ignore
        P(c, BLUE[1], { edge: 0, w: 0.75 }),
      )
  }
}
/** The brass octahedron on its plinth, in the middle of the round floor with a compass's stones. */
function middle(k) {
  const n = 36,
    r = (i, m) => {
      const a = (i / n) * 2 * PI - PI / n
      return [Math.sin(a) * m, -Math.cos(a) * m]
    }
  k.floor(disc(0.335, 40), 0.011, RIM)
  for (let i = 0; i < n; i++)
    k.floor([r(i, 0.32), r(i + 1, 0.32), r(i + 1, 0.16), r(i, 0.16)], 0.013, i === 0 ? CORAL[0] : i % 2 ? '#fffdf6' : '#a9c6d6') // prettier-ignore
  k.floor(disc(0.165, 24), 0.0135, '#fff3d9')
  k.cyl(0, 0, 0, 0.11, 0.1, 0.08, 12, P('#efe8d8', INK, { w: 0.7 }))
  const [a, b, y] = [0.17, 0.25, 0.34],
    p = [
      [a, y, 0],
      [0, y, a],
      [-a, y, 0],
      [0, y, -a],
      [0, y + b, 0],
      [0, y - b, 0],
    ]
  k.push().ry(0.5)
  k.solid(
    p,
    [0, 1, 2, 3].flatMap((i) => [
      [(i + 1) % 4, i, 4],
      [i, (i + 1) % 4, 5],
    ]),
    {
      ...P('', BRASS[1], { edge: 1, w: 0.8 }),
      c: (i) => ['#f0785a', '#4fa9d0', '#fbc84a', '#4fb0a6', '#8fd0ea', '#a58be0', '#f29bb0', '#fbc84a'][i], // prettier-ignore
    },
  )
  k.pop()
}
const cottage = (k) => {
  k.box(0, 0, 0, 0.3, 0.2, 0.24, P(...WHITE, { w: 0.8 }))
  across(k, () => roof(k, 0.24, 0.32, 0.2, 0.2, SLATE, 0.03, 0.65))
  k.box(0.02, 0, 0.12, 0.06, 0.12, 0.012, P('#3b6f8f', SLATE[1], { w: 0.4 }))
}
const tree = (k, round) => {
  if (round) {
    k.cyl(0, 0, 0, 0.07, 0.06, 0.26, 6, P('#a5642f', WOOD[1], { w: 0.7 }))
    k.ball(0, 0.55, 0, 0.36, P(...LEAF, { n: 9, m: 6 }))
  } else {
    k.cyl(0, 0.1, 0, 0.34, 0.02, 0.75, 8, P('#4f9f57', LEAF[1], { rim: 0 }))
    k.cyl(0, 0.5, 0, 0.25, 0.01, 0.6, 8, P('#5fae62', LEAF[1], { rim: 0 }))
  }
}

/** Where each thing stands, from the middle, its turn, and how big. */
const STANDING = [
  [lighthouse, ...TOWER, 0],
  [stainedGlass, -0.24, -1.16, 0.06, 1.12],
  [roadCrew, 1.2, -0.1, -0.06, 0.95],
  [kiteShop, -1.14, 0.48, 0.08, 1.08],
  [surveyorsTent, -2.04, -0.74, 0.1, 1.08],
  [skateRamp, 0.52, 1.28, -0.05, 0.96],
  [playground, -0.72, -2.12, 0],
  [middle, -0.06, 0.14, 0],
  [cottage, -2.1, 1.1, 0.2],
  [cottage, 0.62, -2.2, -0.15],
  [(k) => tree(k, 1), -2.32, 0.4, 0, 0.55],
  [(k) => tree(k, 1), 1.7, 1.28, 0, 0.45],
  [(k) => tree(k, 0), 0.16, -2.4, 0, 0.5],
  [(k) => tree(k, 1), 0.72, -0.82, 0, 0.42],
  [(k) => tree(k, 1), -0.2, 1.3, 0, 0.42],
]

/** Everything of the town but the landing stage and its road, at its place on the map. */
export function eulerwick(k) {
  bluff(k)
  k.push().move(0, H, 0)
  lanes(k)
  rail(k)
  for (const [f, u, v, turn, s = 1] of STANDING) {
    const [x, z] = on(u, v).p
    k.push().move(x, 0.045, z).ry(turn).size(s)
    f(k)
    k.pop()
  }
  k.pop()
}
