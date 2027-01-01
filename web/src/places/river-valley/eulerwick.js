// Eulerwick as World 4's map shows it (specs/design/world-04/places.md §1): the town of
// specs/design/world-04/compass-point/eulerwick.md in small, on its white cliff. Its shape is the town's own (§3 there): a triangle of
// shops inside a triangle of shops, and twelve lanes of shell, four at every door.
import { disc } from '../../drawing/kit.js'
import { curve, mouth, sides } from '../town/curves.js'
import { BLUFF, EDGE, ROUND, SHELL, on, sheer } from './bluff.js'
import {
  LEAF,
  P,
  RIM,
  WHITE,
  WOOD,
  cottage,
  kiteShop,
  lighthouse,
  middle,
  playground,
  roadCrew,
  roller,
  skateRamp,
  stainedGlass,
  surveyorsTent,
  tree,
} from './eulerwick-shops.js'
import { fillCorner } from './evenwheel.js'
import { ROAD, ROADS, STOPS, WAY, heading } from './land.js'

const lerp = (a, b, t) => a + (b - a) * t,
  far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const GRASS = '#bfe09a',
  GRASS2 = '#b1d78b',
  CHALK = ['#ffffff', '#fbf6ea', '#e6dcc6'],
  LANE = '#fff6e2'
const H = BLUFF.high

// ── the lanes ──
/** The six doors, each with a round of shell before it: where, from the middle. */
export const DOORS = {
  lighthouse: [1.34, -1.18],
  'stained-glass': [-0.22, -0.66],
  'road-crew': [1.16, 0.42],
  'kite-shop': [-0.92, 0.94],
  'surveyors-tent': [-1.82, 0.08],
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
  lane('lighthouse', [0.35, 0.94], 'road-crew', [-0.72, 0.7], on(1.88, -0.14, 0, 1)),
  lane('surveyors-tent', [0.98, 0.1], 'stained-glass', [0.94, -0.34]),
  lane('surveyors-tent', [0.1, 1], 'kite-shop', [0.9, 0.44]),
  lane('skate-ramp', [-0.91, -0.41], 'kite-shop', [-0.9, -0.44]),
  lane('skate-ramp', [0.8, -0.6], 'road-crew', [-0.3, -0.95], on(1.37, 1.12, 0, -1)),
  lane('stained-glass', [0.8, 0.6], 'road-crew', [0.8, 0.6], on(0.5, -0.06, 0.55, 0.83)),
  lane('stained-glass', [-0.5, 0.87], 'kite-shop', [-0.42, 0.9], on(-0.57, 0.2, -0.04, 1)),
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

// ── what stands on it (eulerwick-shops.js) ──
/** The lighthouse: where it stands on the map, and how high its very top is. */
const TOWER = [1.72, -1.66]
export const LIGHT = { x: BLUFF.x + TOWER[0], z: BLUFF.z + TOWER[1], top: H + 2.72 }
/** Where each thing stands, from the middle, its turn, and how big. */
const STANDING = [
  [lighthouse, ...TOWER, 0],
  [stainedGlass, -0.24, -1.27, 0.06, 1.06],
  [roadCrew, 1.17, -0.27, -0.03, 0.82],
  [roller, 1.66, 0.68, 0.12],
  [kiteShop, -1.06, 0.33, 0.03, 0.84],
  [surveyorsTent, -2.27, -0.58, 0.03, 0.85],
  [skateRamp, 0.62, 1.14, -0.04, 0.9],
  [playground, -0.72, -2.12, 0],
  [middle, -0.06, 0.14, 0],
  [cottage, -1.95, 1.3, 0.2],
  [cottage, 0.62, -2.2, -0.15],
  [(k) => tree(k, 1), -2.36, 0.62, 0, 0.5],
  [(k) => tree(k, 0), 0.16, -2.4, 0, 0.5],
  [(k) => tree(k, 1), 0.52, -0.56, 0, 0.42],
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
