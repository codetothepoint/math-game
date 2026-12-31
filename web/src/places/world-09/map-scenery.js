// World 9's land as its map shows it (specs/design/world-09/places.md §1, look.md): the plain, the lake with its old waterlines and the
// court in it, the northern scarp and the falls, the roads, the stops of the cable cars, and wilderness past every edge.
import * as THREE from 'three'
import { disc } from '../../drawing/kit.js'
import { S, blob, hoodoo, rock, scale, strata } from './land.js'
import { C, cut, drawPour, lerp, newKit, pour, ribbon, ring, rnd, smooth } from './look.js'
import {
  CAR,
  CHANNELS,
  DECK,
  DECKS,
  HOLLOW,
  LIFT,
  PLAIN,
  PORT,
  RIM,
  ROCKS,
  SCARP,
  SPILLS,
  STOPS,
  UPLAND,
  WATER,
  atStop,
  bed,
  ground,
  inLake,
  shore,
} from './map-land.js'
import { CORNERS, JOINS, PAVED, RAMPS, ROAD, ROADS, WAYS, rise } from './map-roads.js'
import { LAST, RING, SPUR, SPUR_STOP, WHEEL, masts } from './map-line.js'
import * as towns from './map-towns.js'

const PI = Math.PI,
  STONE = { c: C.stone, ink: C.stoneI, edge: 0.45, w: 0.8 },
  STEEL = { c: C.steel, ink: C.steelI, w: 0.7 },
  CLAY = { c: C.clay, ink: C.clayI, w: 0.9 }
/** A flat shape, [x, z], from y0 to y1, that may be hollow. */
const slab = (k, line, y0, y1, o) => {
  k.push().rx(-PI / 2)
  cut(
    k,
    line.map(([x, z]) => [x, -z]),
    [],
    y0,
    y1,
    o,
  )
  k.pop()
}

// ── the plain ──
/** Paler and deeper sand, and green where water runs: x, z, how far each way, its color and its outline's seed. */
export const DRIFTS = [
  [-20, 0.6, 5, 2, S.top2, 3],
  [21.5, 1.6, 5, 2, S.top2, 4],
  [-5, 13.4, 7, 1.8, S.top2, 6],
  [23.5, 14.5, 6, 2.2, S.top2, 8],
  [-23, 16, 7, 2.2, S.top2, 9],
  [-28, -7, 5, 2.4, S.top2, 10],
  [29, -8, 5, 2.4, S.top2, 12],
  [6, 21, 9, 2.4, S.top2, 13],
  [-12, 24, 10, 2.6, S.top2, 14],
  [22, 26, 9, 2.6, S.top2, 15],
  [-2, 30.5, 9, 2.4, S.top2, 16],
  [1.4, -8, 9.6, 2.6, S.sage, 11],
  [-1.6, -7, 5.4, 1.5, S.sage2, 12],
  [15.2, 4.3, 6.2, 2.2, S.sage, 13],
  [16.6, 5.8, 4.4, 1.2, S.sage2, 14],
]
function plain(k) {
  k.floor(
    [
      [-70, -70],
      [70, -70],
      [70, -10],
      [-70, -10],
    ],
    PLAIN,
    S.top,
  )
  // the rest of it has two openings, the lake and the Hollow
  const V = ([x, z]) => new THREE.Vector2(x, -z),
    out = [
      [-70, -10],
      [70, -10],
      [70, 60],
      [-70, 60],
    ],
    holes = [shore(0), RIM],
    all = [...out, ...holes.flat()]
  for (const t of THREE.ShapeUtils.triangulateShape(
    out.map(V),
    holes.map((h) => h.map(V)),
  )) {
    const p = t.map((i) => [all[i][0], PLAIN, all[i][1]]),
      up = (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) - (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) < 0
    k.solid(p, [up ? [0, 1, 2] : [2, 1, 0]], { flat: 1, c: S.top })
  }
  // drifts of paler and deeper sand; where water runs, it is green
  let y = PLAIN + 0.002
  for (const [x, z, a, b, c, seed] of DRIFTS)
    k.floor(blob(x, z, a, b, seed, 40, 0.16), (y += 0.0006), c)
  ring(k, blob(HOLLOW.x, HOLLOW.z, 6.9, 6.2, 17, 96, 0.09), y, RIM, y, S.sage)
}

// ── the lake ──
function lake(k) {
  const cols = ['#e9d6b2', '#dfc59a', '#e6cfa8']
  for (let i = 0; i < 3; i++) {
    ring(k, shore(i), bed(i), shore(i), bed(i + 1), i % 2 ? '#b98a72' : '#c79a78')
    ring(k, shore(i), bed(i + 1), shore(i + 1), bed(i + 1), cols[i])
    k.path(
      shore(i).map(([x, z]) => [x, bed(i) + 0.01, z]),
      S.ink,
      0.55,
      true,
    )
  }
  k.floor(shore(2.2), WATER, C.water)
  k.path(
    shore(3).map(([x, z]) => [x, WATER + 0.02, z]),
    C.waterI,
    0.6,
    true,
  )
  for (const [x, z, a, b, seed] of [
    [-3, 0, 3.2, 1, 13],
    [3.5, 3, 2.8, 0.9, 71],
    [-1, 4, 2.6, 0.6, 31],
  ])
    k.floor(blob(x, z, a, b, seed, 30, 0.12), WATER + 0.01, '#5aabbf')
  // the court: a square of 3 by 3 with two strips of 3 by 5 along it. The corner of 5 by 5 is missing (look.md §5)
  const y = bed(3) - 0.1,
    u = 0.3,
    h = 0.62
  k.push()
    .move(0.2, 0, 0.7)
    .ry(PI / 4)
  const part = (i, j, w, d, c, side) => {
    k.box((i + w / 2 - 4) * u, y, (j + d / 2 - 4) * u, w * u, h, d * u, {
      c: side,
      tc: c,
      ink: C.stoneI,
      edge: 0.6,
    })
    const line = (a, b, e, f) =>
      k.seg(
        [(a - 4) * u, y + h + 0.004, (b - 4) * u],
        [(e - 4) * u, y + h + 0.004, (f - 4) * u],
        '#8a7585',
        0.34,
      )
    for (let n = 1; n < w; n++) line(i + n, j, i + n, j + d)
    for (let n = 1; n < d; n++) line(i, j + n, i + w, j + n)
  }
  part(0, 0, 3, 3, '#f3e8d6', '#cdbb9f')
  part(3, 0, 5, 3, '#dfa07f', '#b97c63')
  part(0, 3, 3, 5, '#dfa07f', '#b97c63')
  k.box(1.5 * u, y, 1.5 * u, 5 * u, 0.16, 5 * u, { ...STONE, c: C.stone3, tc: '#d9c7ae' })
  const t = -2.5 * u
  k.box(t, y + h, t, 0.42, 1, 0.42, { c: C.stone, ink: C.stoneI, top: 0.86 })
  k.cyl(t, y + h + 1, t, 0.3, 0.3, 0.08, 12, { c: C.warm, ink: C.stoneI })
  k.ball(t, y + h + 1.2, t, 0.15, { c: C.gold, ink: C.goldI, n: 10, m: 7 })
  k.pop()
}

// ── the north: a scarp cut through the same layers, and the river thrown off it ──
/** The falls: they leave the lip level and come down as thrown water does. u: across, -1 to 1. t: 0 at the lip, 1 in the pool. */
const FALL = { x: 0.4, z: -12.62, out: 1.75, half: 0.8 },
  POOL = { x: 0.5, z: -10.35, y: 1.68 }
const falls = (u, t) => [
  FALL.x + u * (FALL.half + 0.12 * t),
  UPLAND + 0.04 - (UPLAND + 0.06 - POOL.y) * t * t,
  FALL.z + FALL.out * t,
]
const RIVER = smooth(
  [
    [6.5, -52],
    [4.4, -44],
    [5.4, -37],
    [2.2, -31],
    [2.6, -25.5],
    [1.8, -21],
    [-0.2, -18],
    [0.6, -15.4],
    [FALL.x, FALL.z],
  ],
  8,
)
function north(k) {
  const back = [
      [70, -70],
      [-70, -70],
    ],
    layers = strata(PLAIN, UPLAND)
  layers.forEach(([a, b, c, i], n) => {
    const o = (UPLAND - b) * 0.12 + (i % 3 === 0 ? 0.1 : 0)
    slab(k, [...SCARP.map(([x, z]) => [x, z + o]), ...back], a - 0.01, b, {
      c: n === layers.length - 1 ? S.top : c,
      sc: c,
      ink: S.ink,
      w: 0.9,
      edge: 0.5,
    })
  })
  for (const [x, z, a, b, seed, c] of [
    [-14, -18, 7, 1.6, 21, S.top2],
    [13, -19, 8, 1.8, 22, S.top2],
    [1, -19, 5, 2.6, 23, S.sage],
    [3.4, -28, 4.4, 5, 24, S.sage],
    [-18, -30, 9, 2.6, 25, S.top2],
    [18, -33, 9, 2.6, 26, S.top2],
    [-12, -40, 10, 2.6, 27, S.top2],
    [4.6, -40, 4.4, 5.6, 28, S.sage],
  ])
    k.floor(blob(x, z, a, b, seed), UPLAND + 0.008 + seed * 0.0004, c)
  // mesas far off on it
  for (const [x, z, a, b, h, seed] of [
    [-20, -23.5, 4.6, 2, 5.9, 31],
    [-9.5, -25.5, 2.4, 1.3, 6.7, 32],
    [12, -25, 5.2, 2, 5.7, 33],
    [23, -22, 2.6, 1.4, 5.3, 34],
    [-26, -34, 5, 2.4, 6.4, 35],
    [-5, -36, 3.4, 1.7, 5.8, 36],
    [14, -38, 4.4, 2, 6.6, 37],
    [27, -36, 4, 2, 5.8, 38],
  ])
    rock(k, blob(x, z, a, b, seed, 20, 0.08), UPLAND, h, { cx: x, cz: z, flare: 0.07, seed })
  ribbon(k, RIVER, (t) => 0.7 + 0.12 * t, UPLAND + 0.022, C.water, C.waterI, 0.7)
  const n = 14,
    bands = [C.water, C.water2, C.water2, C.water3, C.water2, C.water, C.water2, C.water3]
  bands.forEach((c, j) => {
    const [a, b] = [-1 + j / 4, -0.75 + j / 4]
    for (let i = 0; i < n; i++)
      k.solid(
        [falls(a, i / n), falls(b, i / n), falls(b, (i + 1) / n), falls(a, (i + 1) / n)],
        [
          [0, 1, 2, 3],
          [3, 2, 1, 0],
        ],
        { flat: 1, c },
      )
  })
  for (const u of [-1, 1])
    for (let i = 0; i < n; i++) k.seg(falls(u, i / n), falls(u, (i + 1) / n), C.waterI, 0.8)
  const pool = blob(POOL.x, POOL.z, 2.05, 1.05, 41, 36, 0.05),
    water = scale(pool, 0.88, POOL.x, POOL.z)
  k.plate(pool, PLAIN, POOL.y, { ...STONE, sc: C.stone2, edge: 0.5 })
  k.floor(water, POOL.y + 0.01, C.water)
  k.path(
    water.map(([x, z]) => [x, POOL.y + 0.02, z]),
    C.waterI,
    0.7,
    true,
  )
  for (let i = 0; i < 9; i++)
    k.ball(-0.5 + i * 0.24, POOL.y + 0.06, -10.82 + (i % 2) * 0.12, 0.17 + 0.05 * (i % 3), FOAM)
}
const FOAM = { c: '#f4fbfa', ink: '#7fb0bd', n: 8, m: 5, w: 0.5 }

function spills(k) {
  for (const s of SPILLS) drawPour(k, s, { thick: 0.06, foam: 0.1, balls: 4 })
  // the basin on the Hollow's green, as in the town
  const { from, way, out, to } = SPILLS[2],
    [x, z] = [from[0] + way[0] * out, from[2] + way[1] * out],
    round = (r) => disc(r, 18).map(([u, v]) => [x + u, z + v])
  k.plate(round(0.26), to - 0.12, to - 0.02, { ...STONE, c: C.stone2 })
  k.floor(round(0.2), to - 0.012, C.water2)
}
/** Bright dashes that run along the water: down the river, over the falls, along the two whole channels and into the lake. */
function flow(calm, moving) {
  const at = [],
    way = [],
    index = []
  const strip = (pts, half) => {
    let far = 0
    const first = at.length / 3
    pts.forEach((p, i) => {
      if (i) far += Math.hypot(...p[0].map((v, j) => v - pts[i - 1][0][j]))
      p.forEach((e, side) => {
        at.push(...e)
        way.push(side ? half : -half, far, half)
      })
      if (i) index.push(...[-2, -1, 0, -1, 1, 0].map((e) => first + i * 2 + e))
    })
  }
  const flat = (line, w, y) =>
    line.map(([x, z], i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        [u, v] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]
      return [
        [x + u, y(i / (line.length - 1)), z + v],
        [x - u, y(i / (line.length - 1)), z - v],
      ]
    })
  strip(
    flat(RIVER, 0.66, () => UPLAND + 0.04),
    0.66,
  )
  const n = 14
  strip(
    Array.from({ length: n + 1 }, (_, i) =>
      [-0.94, 0.94].map((u) => falls(u, i / n).map((v, j) => v + (j === 2 ? 0.02 : 0))),
    ),
    0.8,
  )
  for (const { runs, wet } of Object.values(CHANNELS))
    if (wet)
      for (const [a, b] of runs)
        strip(
          flat(
            [
              [a[0], a[2]],
              [b[0], b[2]],
            ],
            0.12,
            (t) => a[1] + (b[1] - a[1]) * t + 0.075,
          ),
          0.12,
        )
  for (const s of SPILLS)
    strip(
      Array.from({ length: 9 }, (_, i) =>
        [-0.8, 0.8].map((e) => pour(s)(e, i / 8).map((v, j) => v + (j ? 0.012 : 0))),
      ),
      s.wide,
    )
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3))
  g.setIndex(index)
  const time = { value: 0 },
    mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { t: time },
        vertexShader:
          'attribute vec3 way;varying vec3 w;void main(){w=way;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        // way: how far across, how far along, and half the water's width there
        fragmentShader:
          'uniform float t;varying vec3 w;float h(float n){return fract(sin(n*127.1)*43758.5);}void main(){float r=min(.3,w.z*.9),row=floor(w.x/r),f=fract(w.x/r)-.5;float s=w.y*.8-t*(.8+.35*h(row))+h(row+3.)*9.;float k=fract(s),on=step(.5,h(floor(s)+row*7.));if(on<.5||abs(f)>.14||k>.42)discard;gl_FragColor=vec4(.93,.98,.98,.8);}',
      }),
    )
  mesh.renderOrder = 1
  moving.push((t) => {
    time.value = calm ? 0 : t
  })
  return mesh
}

// ── roads ──
/** Paving between two lines of points, [x, z, how high]. */
const lay = (k, a, b, y, c) => {
  const at = ([x, z, h = 0]) => [x, h + y, z]
  for (let i = 1; i < a.length; i++) {
    const q = [a[i - 1], a[i], b[i], b[i - 1]].map(at),
      over = (i, j, l) =>
        (q[j][2] - q[i][2]) * (q[l][0] - q[i][0]) - (q[j][0] - q[i][0]) * (q[l][2] - q[i][2])
    // each half is seen from above, whichever way round it was given: in a tight corner the two can differ
    for (const [i, j, l] of [
      [0, 1, 2],
      [0, 2, 3],
    ])
      if (Math.abs(over(i, j, l)) > 1e-9)
        k.solid(q, [over(i, j, l) > 0 ? [i, j, l] : [l, j, i]], { flat: 1, c })
  }
}
/**
 * Some roads: first the edging of all of them and then the paving, so that where two of them meet nothing crosses the way between
 * them. high: how high a road is at a place, or at a point of its middle.
 */
function pave(k, roads, high) {
  for (const [part, y, c] of [
    ['edge', PAVED - 0.007, C.pathL],
    ['pave', PAVED, C.path],
  ])
    for (const r of roads) {
      const at = (p, i) => [...p, high(r, p, i)],
        [a, b] = r[part].map((side) => side.map(at))
      lay(k, a, b, y, c)
      for (const m of r.mouths) lay(k, ...[m[part], m.base].map((l) => l.map((p) => at(p))), y, c)
    }
}
/** The outer side of a road up a rock: its bank is cut through the same layers as everything here. */
function ledge(k, bank, e) {
  const open = ([x, y, z]) => ground(x, z) < y - 0.1,
    edge = bank.map(([x, z, y]) => [x, y, z])
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]]
    // on the plain, or on the rock: nothing below it is seen
    if (Math.max(a[1], b[1]) < 0.01 || (a[1] > 1 && !open(a) && !open(b))) continue
    for (const [y0, y1, c] of strata(PLAIN, Math.max(a[1], b[1]) + 0.01)) {
      const at = (p, y) => [p[0], Math.min(y, p[1]), p[2]],
        q = [at(a, y0), at(b, y0), at(b, y1), at(a, y1)]
      k.solid(q, [e ? [0, 1, 2, 3] : [3, 2, 1, 0]], { flat: 1, c })
      if (y1 < Math.min(a[1], b[1])) k.seg(q[3], q[2], S.ink, 0.5)
    }
    if (Math.min(a[1], b[1]) > 0.02)
      k.seg([a[0], a[1] + 0.012, a[2]], [b[0], b[1] + 0.012, b[2]], S.ink, 0.7)
  }
}
function roads(k) {
  // the ways up begin on the plain, and so are part of it there
  const ups = Object.values(RAMPS)
  pave(k, [...Object.values(WAYS), ...ups], (r, p, i) => (r.up ? (r.up[i]?.[2] ?? 0) : rise(p)))
  for (const { bank, top, outer } of ups) {
    ledge(k, bank, outer)
    pave(k, [top], (_, p) => top.high(p))
  }
}
/** The bed of a stream that ran before the lake sank, and low rocks and balancing rocks around the plain. */
const WASH = smooth(
  [
    [-44, 6.2],
    [-32, 4.4],
    [-25, 5.9],
    [-20.6, 4.6],
    [-17.4, 4.5],
    [-15, 3.1],
    [-13, 2.2],
    [-11.4, 0.9],
    [-9.6, 0.6],
    [-8.1, 0.9],
  ],
  8,
)
const LOW_ROCKS = [
  [-25, 2.9, 1.8, 0.85, 1.35, 81],
  [-22.2, 3, 0.85, 0.55, 0.9, 82],
  [-6.6, 12.6, 1.6, 0.75, 1.1, 83],
  [20.6, 8.5, 1.9, 1.15, 2.05, 84],
  [22.9, 10.6, 1, 0.65, 1.2, 85],
  [0.6, 13, 1.2, 0.6, 0.7, 87],
  [-11.6, 13.6, 1, 0.55, 0.8, 88],
  [-27.6, 8.6, 2.4, 1.2, 1.7, 89],
  [27.4, 3.6, 2.2, 1.2, 1.9, 90],
  [-26.6, -9, 2.6, 1.3, 2.1, 91],
  [27.6, -9.6, 2.6, 1.3, 2, 92],
  [-16, 20, 3, 1.4, 1.8, 93],
  [2.4, 19, 2, 1, 1.2, 94],
  [17, 21, 3.2, 1.5, 2, 95],
  [-26, 24.6, 3.4, 1.6, 2.2, 96],
  [-6.6, 26, 3.4, 1.5, 1.9, 97],
  [10, 28, 2.6, 1.2, 1.5, 98],
  [27, 27, 3.4, 1.6, 2.2, 99],
]
const BALANCING = [
  [-24.6, -3.4, 1.15, 0.03],
  [-23.2, -2.4, 0.72, -0.04],
  [23.8, 3.9, 1, -0.05],
  [25, 4.7, 0.62, 0.05],
  [-2.6, 15.6, 0.8, 0.04],
  [12.4, 18.4, 0.9, -0.04],
  [-10.4, 21.6, 1, 0.05],
  [29.6, 16.4, 1.1, -0.04],
  [-30.6, 15.6, 1.1, 0.04],
]
function rocks(k) {
  ribbon(k, WASH, (t) => 0.6 - 0.22 * t, PLAIN + 0.014, '#e2c190')
  for (const [x, z, a, b, h, seed] of LOW_ROCKS)
    rock(k, blob(x, z, a, b, seed, 18, 0.09), PLAIN, h, {
      cx: x,
      cz: z,
      flare: 0.1,
      seed,
      w: 0.8,
    })
  // the spring on the mesa in the east
  const [x, z, , , h] = LOW_ROCKS[3],
    pool = disc(1, 20).map(([u, v]) => [x - 0.3 + u * 0.9, z - 0.15 + v * 0.5])
  k.floor(pool, h + 0.015, C.water2)
  k.path(
    pool.map((p) => [p[0], h + 0.03, p[1]]),
    C.waterI,
    0.7,
    true,
  )
  for (const [u, v, s, lean] of BALANCING) hoodoo(k, u, PLAIN, v, s, lean)
}

// ── the spaceport and the stops ──
function spaceport(k) {
  const { x, z, r } = PORT,
    round = (m) => disc(r * m, 44).map((p) => [x + p[0], z + p[1] * 0.92])
  k.plate(round(1), PLAIN, 0.02, STONE)
  k.plate(round(0.9), 0.01, 0.03, { c: '#efe4d2', ink: '#b9a48e', edge: 0.3 })
  // nine lights round it, let into the stone
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * PI + 0.2
    k.floor(
      disc(0.075, 10).map((p) => [
        x + Math.cos(a) * r * 0.95 + p[0],
        z + Math.sin(a) * r * 0.874 + p[1],
      ]),
      0.026,
      C.gold2,
    )
  }
}
/** A mast: two slim legs under a cap, and an arm out over the rope, so that a car goes by beside it. */
function mast(k, x, z, y0, y, [ax, az], reach) {
  const turn = Math.atan2(-ax, -az) // its broad side is along the rope
  k.push().move(x, 0, z).ry(turn)
  k.box(0, y0, 0, 0.46, 0.16, 0.36, STONE)
  for (const u of [-0.14, 0.14]) k.rod([u, y0 + 0.15, 0], [u * 0.2, y, 0], 0.036, 5, STEEL)
  for (let h = 1; h < 4; h++) {
    const w = 0.14 - 0.11 * (h / 4),
      at = y0 + ((y - y0) * h) / 4
    k.seg([-w, at, 0.04], [w, at, 0.04], C.steelI, 0.7)
  }
  k.box(0, y, 0, 0.44, 0.09, 0.24, CLAY)
  k.pop()
  const end = [x + ax * reach, z + az * reach]
  k.rod([x, y + 0.13, z], [end[0], y + 0.13, end[1]], 0.036, 5, STEEL)
  return end
}
const wheel = (k, x, y, z) =>
  k.cyl(x, y, z, 0.15, 0.15, 0.05, 12, { c: C.gold, ink: C.goldI, w: 0.7 })
/**
 * A platform, as the one in the Hollow is (growth/stop.js): pale stone with joints across it, gold where the car stands, a rail on
 * both sides of the way aboard and a bench.
 */
function deck(k, id, s, base) {
  const [a, b] = s.ends,
    { from, to, gate } = DECK,
    y = s.level,
    seat = id === 'data' ? a + 0.5 : b - 0.55,
    at = (u, v, h = 0) => {
      const [x, z] = atStop(s, u, v)
      return [x, y + h, z]
    }
  const line = DECKS[id]
  k.push().rx(-PI / 2)
  k.slab(
    line.map(([x, z]) => [x, -z]),
    base,
    y,
    { flat: 1, edge: 0, c: C.warm, sc: C.stone2 },
  )
  k.pop()
  // its outline, but never across a road that comes in
  const open = Object.values(JOINS)
    .filter((j) => j.id === id)
    .map((j) => (j.side ? 20 : 6))
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]
    if (!open.includes(i)) k.seg([p[0], y + 0.004, p[1]], [q[0], y + 0.004, q[1]], C.stoneI, 0.6)
  })
  const n = Math.round((b - a) / 0.32)
  for (let i = 1; i < n; i++) {
    const u = lerp(a, b, i / n)
    // short of the bench
    k.seg(
      at(u, from + 0.14, 0.006),
      at(u, to - (Math.abs(u - seat) < 0.34 ? 0.28 : 0.05), 0.006),
      C.stone3,
      0.5,
    )
  }
  const gold = (list) =>
    k.floor(
      list.map(([u, v]) => atStop(s, u, v)),
      y + 0.008,
      C.gold2,
    )
  gold([
    [-gate + 0.06, from + 0.03],
    [gate - 0.06, from + 0.03],
    [gate - 0.06, from + 0.12],
    [-gate + 0.06, from + 0.12],
  ])
  // the car to Outlier Butte stands at this one's end
  if (id === 'spaceport')
    gold([
      [a + 0.03, 1.05],
      [a + 0.12, 1.05],
      [a + 0.12, to - 0.12],
      [a + 0.03, to - 0.12],
    ])
  for (const [e, end] of [
    [-1, -a],
    [1, b],
  ]) {
    const [p, q] = [gate, end - 0.1],
      v = from + 0.07
    for (const u of [p, (p + q) / 2, q]) k.rod(at(e * u, v), at(e * u, v, 0.32), 0.018, 5, STEEL)
    for (const h of [0.17, 0.32]) k.rod(at(e * p, v, h), at(e * q, v, h), 0.015, 5, STEEL)
  }
  k.push()
    .move(...at(seat, to - 0.17))
    .ry(Math.atan2(-s.way[1], s.way[0]))
  k.box(0, 0, 0, 0.52, 0.13, 0.13, { c: C.stone, ink: C.stoneI, w: 0.6 })
  k.box(0, 0.13, 0, 0.58, 0.03, 0.17, { c: C.wood, ink: C.woodI, w: 0.6 })
  k.pop()
}
function stops(k) {
  for (const [id, s] of Object.entries(STOPS)) {
    const own = id === 'data' || id === 'functions' || id === 'equations',
      base = own ? s.level - 0.14 : PLAIN
    deck(k, id, s, base)
    // on a town's rock the platform reaches out past the edge, on two brackets
    if (own)
      for (const u of [-0.7, 0.7]) {
        // a road's bank is under the other end
        if (Object.values(JOINS).some((j) => j.id === id && j.side === (u > 0 ? 1 : 0))) continue
        const [a, b] = [atStop(s, u, DECK.from + 0.08), atStop(s, u, 1.25)]
        k.rod([a[0], s.level - 0.12, a[1]], [b[0], s.level - 0.75, b[1]], 0.05, 5, STEEL)
      }
    // its mast stands on the rock behind the platform, or on the plain behind the cars
    const v = own ? DECK.to + 0.3 : -0.98,
      [x, z] = atStop(s, 0, v),
      y = s.level + CAR.hang,
      sign = v > 0 ? -1 : 1
    beam(
      k,
      mast(
        k,
        x,
        z,
        v > 0 ? base : ground(x, z),
        y + 0.12,
        [s.out[0] * sign, s.out[1] * sign],
        Math.abs(v),
      ),
      y,
      s.way,
      id === 'data' ? LAST : WHEEL,
    )
  }
  // the other rope begins at the end of the spaceport's platform
  {
    const { at, way } = SPUR_STOP,
      y = STOPS.spaceport.level + CAR.hang,
      out = [way[1], -way[0]],
      flip = out[0] * STOPS.spaceport.way[0] + out[1] * STOPS.spaceport.way[1] > 0 ? 1 : -1,
      a = [out[0] * flip, out[1] * flip],
      [x, z] = [at[0] - a[0] * 0.98, at[1] - a[1] * 0.98]
    beam(k, mast(k, x, z, PLAIN, y + 0.12, a, 0.98), y, way)
  }
  for (const m of masts) {
    const [a, b] = [-m.way[1] * m.side, m.way[0] * m.side],
      [x, z] = [m.x - a * 0.95, m.z - b * 0.95],
      end = mast(k, x, z, ground(x, z), m.y + 0.12, [a, b], 0.95)
    k.push()
      .move(end[0], m.y + 0.02, end[1])
      .ry(Math.atan2(-m.way[1], m.way[0]))
    k.box(0, 0.05, 0, 0.36, 0.07, 0.1, CLAY)
    k.pop()
  }
}
/** Over a stop: a beam along the line with the wheel at each end that the rope turns on. */
function beam(k, [x, z], y, way, end = WHEEL) {
  const p = (u) => [x + way[0] * u, y + 0.2, z + way[1] * u]
  k.rod(p(-WHEEL), p(end), 0.045, 6, CLAY)
  for (const u of [-WHEEL, end]) wheel(k, x + way[0] * u, y + 0.09, z + way[1] * u)
}
function ropes(k) {
  for (const [line, closed] of [
    [RING, true],
    [SPUR, false],
  ]) {
    const n = Math.round(line.length / 0.32)
    k.path(
      Array.from({ length: n + (closed ? 0 : 1) }, (_, i) => {
        const p = line.at((i / n) * line.length)
        return [p.x, p.y + 0.02, p.z]
      }),
      C.ink,
      1.3,
      closed,
    )
  }
}
/** Where bays are missing: scaffolding, and cut stones that wait beside it. */
export const WORKS = [
  [-10.2, -3.6, 1.2],
  [11.5, 0.1, 0.05],
  [-15.3, 12.6, -0.45],
]
function works(k) {
  for (const [x, z, turn] of WORKS) {
    k.push().move(x, PLAIN, z).ry(turn)
    for (const [a, b] of [
      [0, 0],
      [0.8, 0],
      [0, 0.5],
      [0.8, 0.5],
    ])
      k.rod([a, 0, b], [a, 1.45, b], 0.03, 5, { c: C.wood, ink: C.woodI, w: 0.6 })
    for (const y of [0.65, 1.3])
      k.box(0.4, y, 0.25, 1, 0.05, 0.62, { c: C.wood, ink: C.woodI, w: 0.7 })
    for (let i = 0; i < 4; i++)
      k.box(1.25 + (i % 2) * 0.4, i > 1 ? 0.24 : 0, 0.3, 0.34, 0.24, 0.32, {
        c: C.gold2,
        ink: C.goldI,
        w: 0.8,
      })
    k.pop()
  }
}

// ── the wilderness: thick by running water, thin elsewhere, and past every edge ──
// The same trees as in the towns, with fewer sides: from here they are small, and there are hundreds.
const leaves = (c, n = 7, m = 4) => ({ c, ink: C.treeI, n, m, sy: 0.82 })
const olive = (k, x, y, z, s, c = C.oli, c2 = C.oli2) => {
  k.push()
    .move(x, y, z)
    .size(s)
    .ry(x * 7 + z * 3)
  k.cyl(0, 0, 0, 0.13, 0.1, 0.9, 5, { c: C.trunk, ink: C.woodI, rim: 0 })
  k.ball(-0.12, 1.36, 0, 0.72, leaves(c, 8, 4))
  k.ball(0.5, 1.24, 0.16, 0.5, leaves(c))
  k.ball(-0.02, 1.84, 0.02, 0.48, leaves(c2))
  k.pop()
}
const cypress = (k, x, y, z, s) => {
  k.push().move(x, y, z).size(s)
  k.cyl(0, 0, 0, 0.1, 0.08, 0.4, 4, { c: C.trunk, ink: C.woodI, rim: 0 })
  k.lathe(
    0,
    0.3,
    0,
    [
      [0.18, 0],
      [0.45, 0.7],
      [0.38, 1.8],
      [0.18, 2.8],
      [0.01, 3.4],
    ],
    7,
    { c: C.cyp, ink: C.treeI },
  )
  k.pop()
}
const shrub = (k, x, y, z, s, c) => {
  k.ball(x, y + 0.2 * s, z, 0.34 * s, leaves(c))
  k.ball(x + 0.3 * s, y + 0.15 * s, z + 0.08 * s, 0.24 * s, leaves(C.oli2, 6, 4))
}
/** Distance from a place to a line of points. */
const off = (line, x, z) => {
  let d = 99
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      [u, v] = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)))
    d = Math.min(d, Math.hypot(a[0] + u * t - x, a[1] + v * t - z))
  }
  return d
}
const TOWN_ROOM = [
  // Vertex Falls' halls, arches, fountain and pool
  [-5.9, -8.35, 1.3, 1.2],
  [4.4, -8.4, 1.3, 1.2],
  [7.5, -8.2, 1.3, 1.2],
  [2.5, -7.5, 1.5, 1.4],
  [0.5, -10.2, 2.7, 1.7],
  [-7.6, -9.5, 1.9, 0.7],
  [-4.9, -10.7, 1.5, 0.7],
  [5.6, -10.3, 2.1, 0.8],
]
const lines = () => {
  const every = (line) => Array.from({ length: 180 }, (_, i) => line.at((i / 180) * line.length))
  return {
    ways: [...ROADS, ...Object.values(RAMPS).map((r) => r.up), ...CORNERS],
    ropes: [every(RING), every(SPUR)].map((l) => l.map((p) => [p.x, p.z])),
    channels: Object.values(CHANNELS).flatMap(({ runs }) =>
      runs.map(([a, b]) => [
        [a[0], a[2]],
        [b[0], b[2]],
      ]),
    ),
  }
}
/** Whether something as wide as r each way can stand at a place on the plain. */
export const clear = (() => {
  let L
  return (x, z, r) => {
    L ??= lines()
    if (inLake(x, z) < 1 + r / 5.6) return false
    if (Math.hypot(x - HOLLOW.x, (z - HOLLOW.z) / HOLLOW.squash) < 5.6 + r) return false
    if (Math.hypot(x - PORT.x, z - PORT.z) < PORT.r + 0.5 + r) return false
    if (Math.hypot(x - LIFT.x, z - LIFT.z) < 1.1 + r) return false
    if (WORKS.some(([a, b]) => Math.hypot(a + 0.6 - x, b + 0.2 - z) < 1.4 + r)) return false
    for (const { x: a, z: b, a: w, b: h } of Object.values(ROCKS))
      if (Math.hypot((x - a) / (w + 0.75 + r), (z - b) / (h + 0.75 + r)) < 1) return false
    for (const [a, b, w, h] of [...TOWN_ROOM, ...LOW_ROCKS])
      if (Math.hypot((x - a) / (w * 1.15 + r), (z - b) / (h * 1.15 + r)) < 1) return false
    if (BALANCING.some(([a, b, s]) => Math.hypot(a - x, b - z) < s * 0.7 + r)) return false
    if (L.ways.some((w) => off(w, x, z) < ROAD + 0.12 + r)) return false
    if (L.channels.some((c) => off(c, x, z) < 0.35 + r)) return false
    if (L.ropes.some((p) => off(p, x, z) < CAR.v + 0.35 + r)) return false
    return Object.values(STOPS).every(
      (s) => Math.hypot(...atStop(s, 0, 1).map((v, i) => v - [x, z][i])) > 1.9 + r,
    )
  }
})()
function wild(strip) {
  const q = rnd(77),
    put = [],
    plant = (x, z, r, f) => {
      if (!clear(x, z, r) || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < r + p[2] + 0.14))
        return
      put.push([x, z, r])
      f(strip(x), x, z)
    },
    tree = (small) => (k, x, z) =>
      q() < 0.32
        ? cypress(k, x, PLAIN, z, small + q() * 0.16)
        : olive(k, x, PLAIN, z, small + 0.02 + q() * 0.2)
  for (let i = 0; i < 240; i++) {
    const a = q() * 2 * PI,
      r = 0.2 + q() * 0.95,
      [cx, cz, ax, az] = [
        [1.4, -8, 9.6, 2.7],
        [13.6, 5, 6.6, 2.3],
        [9.7, 10.7, 7.4, 6.4],
      ][i % 3]
    plant(cx + Math.cos(a) * ax * r, cz + Math.sin(a) * az * r, 0.42, tree(0.42))
  }
  for (let i = 0; i < 320; i++) {
    const [x, z] = [-37 + q() * 74, -11.4 + q() * 48],
      u = q()
    plant(x, z, 0.36, (k) => {
      if (u < 0.3) shrub(k, x, PLAIN, z, 0.8, '#a9ab7c')
      else if (u < 0.62) olive(k, x, PLAIN, z, 0.34 + q() * 0.14, '#9aa57c', '#adb58c')
      else if (u < 0.8)
        k.soft(x, 0.08, z, 0.2 + q() * 0.18, 0.18, 0.2, 0.7, { c: S.rose, ink: S.ink, n: 8, m: 5 })
      else shrub(k, x, PLAIN, z, 0.6, '#b7b283')
    })
  }
  // on the upland, greener along the river
  for (let i = 0; i < 135; i++) {
    const x = -36 + q() * 72,
      z = -46 + q() * 29,
      river = off(RIVER, x, z)
    if (river < 1.3 || (river > 5 && i % 3 === 0)) continue
    if (SCARP.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)) continue
    if (put.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1)) continue
    if (
      [
        [-20, -23.5, 5.4, 2.8],
        [-9.5, -25.5, 3.2, 2],
        [12, -25, 6, 2.8],
        [23, -22, 3.4, 2.2],
        [-26, -34, 5.8, 3.2],
        [-5, -36, 4.2, 2.5],
        [14, -38, 5.2, 2.8],
        [27, -36, 4.8, 2.8],
      ].some(([a, b, w, h]) => Math.hypot((x - a) / w, (z - b) / h) < 1)
    )
      continue
    put.push([x, z, 0.4])
    ;(q() < 0.4 ? cypress : olive)(strip(x), x, UPLAND, z, 0.36 + q() * 0.14)
  }
}

/**
 * Along the last yards of a road up a rock its layers are cut off flush. Else the small ledges of those that the road comes level with
 * would lie on it, and end there one by one as scratches.
 */
const beside = (id) => {
  if (!RAMPS[id]) return undefined
  const { up, on } = RAMPS[id],
    high = ROCKS[id].y,
    near = (line, [x, z]) => line.filter(([a, b]) => Math.hypot(a - x, b - z) < ROAD + 0.4)
  return (p) => [
    Math.max(0, ...near([...up, ...on], p).map(([, , h]) => Math.min(1, (h - high + 0.6) / 0.3))),
    // where the road lies on the top, that reaches well in under it
    near(on, p).length ? 1.05 : 1.012,
  ]
}

/** Everything that stands still, and the water that runs. The plants are in strips from west to east, for narrow windows. */
export function scenery({ scene, R, calm, moving }) {
  const add = (f, o) => {
    const k = newKit()
    f(k)
    scene.add(R.build(k, o))
  }
  add((k) => (plain(k), lake(k), roads(k)), { cast: true })
  add(north)
  add((k) => (rocks(k), spaceport(k), works(k)))
  for (const [id, { x, z, y, line, seed }] of Object.entries(ROCKS))
    add((k) => {
      rock(k, line, PLAIN, y, { cx: x, cz: z, flare: 0.028, seed, flush: beside(id) })
      k.floor(scale(line, 0.9, x, z), y + 0.004, '#efd9ae')
      towns[id](k)
    })
  add(towns.quadratics)
  add(towns.growth)
  add((k) => (towns.channels(k), spills(k)))
  add(stops)
  add(ropes, { cast: false })
  scene.add(flow(calm, moving))
  const EDGES = [-22, -12, -3, 6, 15, 24],
    strips = [...EDGES, 0].map(newKit)
  wild((x) => strips[EDGES.filter((e) => x > e).length])
  for (const k of strips) scene.add(R.build(k))
}
