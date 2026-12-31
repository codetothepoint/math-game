// Fourfair as World 4's map shows it (specs/design/world-04/places.md §1): the fair of
// specs/design/world-04/fairgrounds/fourfair.md in small. Its shape is the town's own (§3 there): three tents stand round a fourth, and
// six lanes of sand join each to every other.
import { disc } from '../../drawing/kit.js'
import { curve, mouth, sides } from '../town/curves.js'
import { fillCorner } from './evenwheel.js'
import { LANE, RING, ROAD, ROADS, STOPS, WAY, heading } from './land.js'

const PI = Math.PI,
  P = (c, ink, m = {}) => ({ c, ink, edge: 0.5, ...m, w: (m.w ?? 1) * 1.25 }),
  lerp = (a, b, t) => a + (b - a) * t
const SAND = '#f6e3b9',
  RIM = '#cfa873',
  WOOD = '#5e3112',
  CREAM = '#fff6e0',
  YELLOW = ['#fbc231', '#7d4a0c'],
  BLUE = ['#3f7fcb', '#18365f'],
  RED = ['#e4573d', '#6b1a14'],
  TEAL = ['#4fb0a6', '#174b48'],
  LEAF = ['#6fbb63', '#23582d'],
  /** A lane's edge is marked like a tape: how far apart, and what. */
  MARK = '#a87b45',
  STEP = 0.14

// ── the lanes ──
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Where on the map a place in the fair is, from its middle. */
const at = (u, v) => [LANE.x + u, LANE.z + v]
const to = (u, v, ...d) => ({ p: at(u, v), d })
/** The round floor in the middle, with the bandstand on it, before Festival Planner. */
export const FLOOR = { u: 0.2, v: 0.62, r: 0.36 }
/** Before each tent of the ring its lane is wider: Science Fair's, Rope and Tailor's and Paddock Builder's. */
export const APRONS = [at(0.05, -1.12), at(1.24, 0.98), at(-1.12, 0.98)]
const INNER = 0.13
/** The three lanes that come in from the ring to the middle floor. */
export const SPOKES = [
  [to(0.38, 0.34, 0.25, -1), to(0.12, -1.12, -0.3, -1)],
  [to(0.52, 0.66, 1, 0.1), to(1.24, 0.98, 0.9, 0.45)],
  [to(-0.12, 0.7, -1, 0.05), to(-1.12, 0.98, -0.85, 0.5)],
].map((s) => curve(s, 0.05))

const shares = (() => {
  const all = [0]
  for (let i = 1; i < RING.length; i++) all.push(all[i - 1] + far(RING[i].p, RING[i - 1].p))
  return all.map((s) => s / all.at(-1))
})()
const BEFORE = APRONS.map((a) => {
  const d = RING.map(({ p }) => far(p, a))
  return shares[d.indexOf(Math.min(...d))]
})
/** Half the ring's width at a share of its length. */
const ringWide = (more) => (share) =>
  BEFORE.reduce((w, b) => {
    const d = Math.abs(((share - b + 1.5) % 1) - 0.5)
    return w + 0.11 * Math.exp(-((d / 0.045) ** 2))
  }, LANE.ring + more)
const circle = (r, n = 48) => disc(r, n).map(([u, v]) => at(FLOOR.u + u, FLOOR.v + v))

function lanes(k) {
  const strip = (line, w, y, c) => {
    const [a, b] = sides(line, w)
    for (let i = 1; i < a.length; i++) k.floor([a[i - 1], a[i], b[i], b[i - 1]], y, c)
  }
  // the roads that come to the ring, each running into it
  const roads = [ROADS[2], ROADS[3].toReversed(), STOPS.fairgrounds.road.toReversed()].map((r) => {
    const end = r.at(-1),
      { p } = RING.reduce((a, b) => (far(b.p, end) < far(a.p, end) ? b : a))
    return heading([...r, p])
  })
  for (const [more, y, c] of [
    [0.05, 0.0495, RIM],
    [0, 0.0537, SAND],
  ]) {
    const [out, back] = sides(RING, ringWide(more)),
      round = circle(FLOOR.r + more)
    strip(RING, ringWide(more), y, c)
    k.floor(round, y, c)
    for (const s of SPOKES) {
      strip(s, INNER + more, y, c)
      for (const corner of [
        ...mouth(sides(s, INNER + more), back, 0.16),
        // the ring of the floor, begun on its far side from here
        ...mouth(
          sides(
            [{ p: at(FLOOR.u, FLOOR.v), d: s[0].d }, ...s].toReversed().map(({ p, d }) => ({
              p,
              d: d.map((v) => -v),
            })),
            INNER + more,
          ),
          turned(round, s[0].p),
          0.12,
        ),
      ])
        fillCorner(k, corner, y, c)
    }
    for (const r of roads)
      for (const corner of mouth(sides(r, more ? ROAD : WAY), out, 0.32))
        fillCorner(k, corner, y, c)
  }
  // the marks along them, like the feet on a tape and longer at every yard
  const near = (line, p, d) => line.some((q) => far(q.p, p) < d)
  const marks = (line, w, skip) => {
    let [gone, n] = [0, 0]
    const edges = sides(line, w)
    for (let i = 1; i < line.length; i++) {
      gone += far(line[i].p, line[i - 1].p)
      if (gone < n * STEP) continue
      const long = n++ % 3 ? 0.055 : 0.095
      for (const e of edges) {
        const a = e[i],
          l = far(a, line[i].p),
          b = [0, 1].map((j) => lerp(a[j], line[i].p[j], long / l))
        if (!skip(a)) k.seg([a[0], 0.057, a[1]], [b[0], 0.057, b[1]], MARK, 0.5)
      }
    }
  }
  marks(
    RING,
    ringWide(-0.015),
    (p) => roads.some((r) => near(r, p, 0.5)) || SPOKES.some((s) => near(s, p, 0.24)),
  )
  for (const s of SPOKES)
    marks(
      s,
      INNER - 0.015,
      (p) => near(RING, p, 0.33) || far(p, at(FLOOR.u, FLOOR.v)) < FLOOR.r + 0.1,
    )
}
/** A closed line of points, begun as far as can be from a place. */
const turned = (line, p) => {
  const d = line.map((q) => far(q, p)),
    i = d.indexOf(Math.max(...d))
  return [...line.slice(i), ...line.slice(0, i + 1)]
}

/** The mown grass that it all stands on, in two greens. */
function lawn(k) {
  const [a, b] = [2.66, 2.16],
    [x, z] = at(0, -0.08),
    n = 11
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i, i + 1].map((j) => (j / n) * 2 - 1),
      top = [],
      bottom = []
    for (let j = 0; j <= 6; j++) {
      const t = lerp(t0, t1, j / 6),
        h = b * Math.sqrt(Math.max(0, 1 - t * t))
      top.push([x + t * a, z - h])
      bottom.unshift([x + t * a, z + h])
    }
    k.floor([...top, ...bottom], 0.045, i % 2 ? '#aedb8a' : '#9bcf78')
  }
}

// ── the tents ──
/**
 * A striped tent: a wall round an outline, and over it a roof that reaches out past the wall and runs up from each point of the outline
 * to `top` of that point. One stripe to each piece of the outline.
 */
function tent(k, line, { wall, eave = 1.1, top, colors, ink, open = () => false }) {
  const n = line.length,
    c = (i) => colors[i % colors.length],
    low = line.map(([x, z]) => [x, 0, z]),
    up = line.map(([x, z]) => [x, wall - 0.025, z]),
    out = line.map(([x, z]) => [x * eave, wall - 0.035, z * eave]),
    tops = line.map(top),
    face = (i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i],
    all = line.map((_, i) => i),
    shut = all.filter((i) => !open(i))
  k.solid([...low, ...up], shut.map(face), {
    c: (i) => c(shut[i]),
    ink,
    w: 1.1,
  })
  k.solid([...out, ...tops], [...all.map(face), all.toReversed(), all.map((i) => n + i)], {
    c: (i) => (i < n ? c(i) : CREAM),
    ink,
    w: 1.1,
    edge: 0.3,
    crease: 0.93,
  })
}
/** Round an oblong, from its front left corner toward the right: so many pieces along it and across it. */
const oblong = (w, d, along, across) => {
  const o = [],
    go = (a, b, n) => {
      for (let i = 0; i < n; i++) o.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)])
    },
    [x, z] = [w / 2, d / 2]
  go([-x, z], [x, z], along)
  go([x, z], [x, -z], across)
  go([x, -z], [-x, -z], along)
  go([-x, -z], [-x, z], across)
  return o
}
/** A flat piece of cloth in the air, with both its sides and a line round it. */
const cloth = (k, line, c, ink = WOOD, w = 0.6) => {
  const all = line.map((_, i) => i)
  k.solid(line, [all, all.toReversed()], { c, flat: 1 })
  k.path(line, ink, w, true)
}
const pole = (k, x, y, z, h, c, way = 1) => {
  k.rod([x, y, z], [x, y + h, z], 0.018, 5, P('#fffdf6', WOOD, { edge: 0, w: 0.4 }))
  cloth(
    k,
    [
      [x, y + h, z],
      [x + way * 0.27, y + h - 0.075, z + 0.03],
      [x, y + h - 0.15, z],
    ],
    c[0],
    c[1],
  )
}
/** The way in: a dark gap with its two flaps tied back. */
const flap = (k, z, w, h, c) => {
  k.push().move(0, 0, z)
  k.face(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [0.03, h],
      [-0.03, h],
    ],
    0.012,
    '#6b3a2a',
  )
  for (const s of [-1, 1])
    k.solid(
      [
        [s * (w / 2 + 0.05), 0, 0.03],
        [s * (w / 2 - 0.02), 0, 0.03],
        [0, h, 0.03],
      ],
      [s > 0 ? [1, 0, 2] : [0, 1, 2]],
      P(...c, { flat: 1 }),
    )
  k.pop()
}
/** A string of flags between two places, hanging a little. */
const bunting = (k, a, b, n) => {
  const on = (t) => [0, 1, 2].map((j) => lerp(a[j], b[j], t) - (j === 1 ? 0.5 * t * (1 - t) : 0)),
    all = Array.from({ length: n * 2 + 1 }, (_, i) => on(i / (n * 2)))
  k.path(all, WOOD, 0.4)
  for (let i = 0; i < n; i++) {
    const [p, q, r] = [all[i * 2], all[i * 2 + 1], all[i * 2 + 2]].map((v) => v.slice()),
      tip = [q[0], q[1] - 0.12, q[2]]
    cloth(
      k,
      [
        [lerp(p[0], q[0], 0.25), lerp(p[1], q[1], 0.25), lerp(p[2], q[2], 0.25)],
        [lerp(r[0], q[0], 0.25), lerp(r[1], q[1], 0.25), lerp(r[2], q[2], 0.25)],
        tip,
      ],
      [RED[0], CREAM, BLUE[0], YELLOW[0], TEAL[0]][i % 5],
      WOOD,
      0.35,
    )
  }
}

/** Each tent's place from the middle, and its turn. */
const TENTS = {
    festival: [-0.3, -0.3, 0.55],
    science: [0.05, -1.74, 0],
    paddock: [-1.99, 1.08, 0.6],
    rope: [2, 0.44, -0.12],
  },
  /** How much bigger they stand here than their drawing below. */
  BIG = 1.26
/** A place in a tent's drawing, on the map. */
const inTent = ([u, v, turn], x, y, z) => {
  const [c, s] = [Math.cos(turn) * BIG, Math.sin(turn) * BIG],
    [a, b] = at(u + x * c + z * s, v - x * s + z * c)
  return [a, 0.045 + y * BIG, b]
}

/** Everything of the town but the landing stage and its road, at its place on the map. */
export function fourfair(k) {
  lawn(k)
  lanes(k)
  const stand = (u, v, turn, f, s = 1) => {
    const [x, z] = at(u, v)
    k.push().move(x, 0.045, z).ry(turn).size(s)
    f()
    k.pop()
  }

  // Festival Planner: round, butter yellow, with a second, smaller roof on top. The tallest
  stand(
    ...TENTS.festival,
    () => {
      const n = 16,
        ring = (r) => disc(r, n).map(([x, z]) => [x, -z]),
        colors = [YELLOW[0], CREAM]
      tent(k, ring(0.45), {
        wall: 0.42,
        eave: 1.14,
        top: ([x, z]) => [x * 0.42, 0.84, z * 0.42],
        colors,
        ink: YELLOW[1],
      })
      k.push().move(0, 0.82, 0)
      tent(k, ring(0.18), {
        wall: 0.16,
        eave: 1.45,
        top: ([x, z]) => [x * 0.08, 0.6, z * 0.08],
        colors,
        ink: YELLOW[1],
      })
      pole(k, 0, 0.56, 0, 0.32, RED)
      k.pop()
      flap(k, 0.45, 0.2, 0.32, [CREAM, YELLOW[1]])
    },
    BIG,
  )

  // Science Fair: long and blue, glass along its ridge, seedlings in a row outside, and a ruler as tall as the tent
  stand(
    ...TENTS.science,
    () => {
      tent(k, oblong(1.34, 0.56, 10, 4), {
        wall: 0.36,
        eave: 1.08,
        top: ([x, z]) => [Math.max(-0.52, Math.min(0.52, x)), 0.72, z * 0.3],
        colors: [BLUE[0], CREAM],
        ink: BLUE[1],
      })
      k.box(0, 0.7, 0, 1.0, 0.1, 0.17, P('#c9edfb', BLUE[1], { w: 0.8 }))
      for (let i = 1; i < 5; i++)
        k.seg([i * 0.2 - 0.5, 0.71, 0.088], [i * 0.2 - 0.5, 0.8, 0.088], BLUE[1], 0.5)
      for (const s of [-1, 1]) {
        k.push().move(0, 0.8, 0)
        if (s < 0) k.ry(PI)
        k.floor(
          [
            [-0.52, 0],
            [0.52, 0],
            [0.52, 0.1],
            [-0.52, 0.1],
          ],
          0.012,
          '#e4f6fd',
        )
        k.pop()
      }
      pole(k, 0.6, 0.66, 0, 0.34, BLUE)
      flap(k, 0.28, 0.2, 0.28, [CREAM, BLUE[1]])
      // a wooden ruler, marked off up its side
      k.box(0.25, 0, 0.33, 0.12, 0.76, 0.03, P('#f0c26a', WOOD, { w: 0.8 }))
      for (let i = 1; i < 9; i++)
        k.seg(
          [0.19, i * 0.085, 0.352],
          [i % 3 ? 0.225 : 0.255, i * 0.085, 0.352],
          WOOD,
          i % 3 ? 0.45 : 0.6,
        )
      for (let i = 0; i < 4; i++) {
        const x = -0.56 + i * 0.12
        k.cyl(x, 0, 0.42, 0.035, 0.045, 0.06, 7, P('#c8683f', WOOD, { w: 0.5, rim: 0 }))
        k.ball(x, 0.1 + i * 0.012, 0.42, 0.045, P(...LEAF, { n: 7, m: 4, w: 0.5 }))
      }
    },
    BIG,
  )

  // Paddock Builder: red, wide and low, open along its front, with hay bales
  stand(
    ...TENTS.paddock,
    () => {
      tent(k, oblong(1.04, 0.62, 8, 4), {
        wall: 0.31,
        eave: 1.12,
        top: ([x, z]) => [Math.max(-0.3, Math.min(0.3, x)), 0.6, z * 0.06],
        colors: [RED[0], CREAM],
        ink: RED[1],
        open: (i) => i < 8,
      })
      k.floor(
        [
          [-0.5, -0.29],
          [0.5, -0.29],
          [0.5, 0.31],
          [-0.5, 0.31],
        ],
        0.02,
        '#c99a63',
      )
      for (const x of [-0.5, -0.17, 0.17, 0.5])
        k.rod([x, 0, 0.3], [x, 0.265, 0.29], 0.02, 5, P('#d39351', WOOD, { edge: 0, w: 0.6 }))
      pole(k, 0.26, 0.56, 0, 0.3, RED)
      for (const [x, y, z] of [
        [-0.3, 0, 0.44],
        [-0.09, 0, 0.46],
        [-0.2, 0.11, 0.45],
        [0.36, 0, 0.42],
      ])
        k.box(x, y, z, 0.19, 0.11, 0.13, P('#f0c850', '#7d4a0c', { w: 0.6 }))
    },
    BIG,
  )

  // Rope and Tailor: teal, on two poles that stick out, with washing on the rope between them and a spool each side of the flap
  stand(
    ...TENTS.rope,
    () => {
      const L = 0.22,
        r = 0.32,
        line = [
          ...[0, 1, 2, 3].map((i) => [lerp(-L, L, i / 4), r]),
          ...Array.from({ length: 6 }, (_, i) => {
            const a = PI / 2 - (i / 6) * PI
            return [L + Math.cos(a) * r, Math.sin(a) * r]
          }),
          ...[0, 1, 2, 3].map((i) => [lerp(L, -L, i / 4), -r]),
          ...Array.from({ length: 6 }, (_, i) => {
            const a = -PI / 2 - (i / 6) * PI
            return [-L + Math.cos(a) * r, Math.sin(a) * r]
          }),
        ]
      tent(k, line, {
        wall: 0.36,
        eave: 1.12,
        top: ([x, z]) => {
          const u = Math.max(-L, Math.min(L, x))
          // the canvas hangs a little between its poles
          return [u, 0.84 - 0.17 * (1 - (u / L) ** 2), z * 0.03]
        },
        colors: [TEAL[0], CREAM],
        ink: TEAL[1],
      })
      for (const s of [-1, 1]) pole(k, s * L, 0.8, 0, 0.42, TEAL, s)
      k.path(
        [-1, -0.5, 0, 0.5, 1].map((t) => [t * L, 1.08 - 0.05 * (1 - t * t), 0]),
        WOOD,
        0.5,
      )
      for (const [x, c] of [
        [-0.11, '#fffdf6'],
        [0.0, '#f29bb0'],
        [0.11, '#fbc231'],
      ])
        cloth(
          k,
          [
            [x - 0.04, 1.045, 0],
            [x + 0.04, 1.045, 0],
            [x + 0.04, 0.93, 0.01],
            [x - 0.04, 0.93, 0.01],
          ],
          c,
          WOOD,
          0.5,
        )
      flap(k, r, 0.17, 0.28, [CREAM, TEAL[1]])
      for (const [s, c] of [
        [-1, RED[0]],
        [1, YELLOW[0]],
      ]) {
        const [x, z] = [s * 0.21, r + 0.1]
        k.cyl(x, 0, z, 0.075, 0.075, 0.03, 10, P('#e2ac6c', WOOD, { w: 0.6 }))
        k.cyl(x, 0.03, z, 0.055, 0.055, 0.13, 10, P(c, WOOD, { w: 0.6, rim: 0 }))
        k.cyl(x, 0.16, z, 0.075, 0.075, 0.03, 10, P('#e2ac6c', WOOD, { w: 0.6 }))
      }
    },
    BIG,
  )

  // the middle floor, the four-color tile band round it, and the bandstand
  stand(FLOOR.u, FLOOR.v, 0, () => {
    const n = 36,
      band = ['#2f9c93', '#fff3d9', '#d95b45', '#fbc84a'],
      on = (i, r) => {
        const a = (i / n) * 2 * PI
        return [Math.cos(a) * r, Math.sin(a) * r]
      }
    for (let i = 0; i < n; i++)
      k.floor([on(i, 0.33), on(i + 1, 0.33), on(i + 1, 0.27), on(i, 0.27)], 0.012, band[i % 4])
    k.push().move(-0.05, 0.01, -0.05)
    k.cyl(0, 0, 0, 0.23, 0.22, 0.07, 12, P('#e9d3ae', WOOD, { w: 0.8 }))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI + PI / 6
      k.rod(
        [Math.cos(a) * 0.18, 0.07, Math.sin(a) * 0.18],
        [Math.cos(a) * 0.18, 0.33, Math.sin(a) * 0.18],
        0.016,
        5,
        P('#fffdf6', WOOD, { edge: 0, w: 0.5 }),
      )
    }
    k.cyl(0, 0.32, 0, 0.27, 0.03, 0.2, 12, {
      ...P(RED[0], RED[1], { w: 0.8 }),
      side: [RED[0], CREAM],
    })
    k.ball(0, 0.54, 0, 0.04, P('#e8b23c', '#6f4709', { n: 8, m: 5, w: 0.6 }))
    k.pop()
  })

  // strings of flags, from the top of the tall tent to a pole of each of the others
  for (const [tent, x, y, n] of [
    [TENTS.science, 0.6, 0.98, 8],
    [TENTS.rope, -0.22, 1.2, 10],
    [TENTS.paddock, 0.26, 0.84, 8],
  ])
    bunting(k, inTent(TENTS.festival, 0, 1.4, 0), inTent(tent, x, y, 0), n)

  // the giant pumpkin, trees and bushes
  stand(1.3, -1.42, 0, () => {
    k.ball(0, 0.1, 0, 0.14, P('#f08a35', '#7a360b', { n: 10, m: 6, sy: 0.78, w: 0.8 }))
    k.rod([0, 0.18, 0], [0.03, 0.26, 0], 0.02, 5, P(...LEAF, { edge: 0, w: 0.6 }))
  })
  for (const [u, v, s, round] of [
    [-1.32, -1.3, 0.8, 1],
    [-1.78, -0.92, 0.6, 0],
    [1.72, -1.36, 0.8, 0],
    [2.1, -0.86, 0.7, 1],
    [2.5, -0.36, 0.5, 1],
  ])
    stand(u, v, 0, () => {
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
