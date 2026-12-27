// World 9, Equilibria: its colors, its light and the parts that its map and its towns are made of (specs/design/world-09/look.md).
import * as THREE from 'three'
import { Kit, ccw } from '../../drawing/kit.js'

const PI = Math.PI
/** Outlines a third finer than Tessera's, in dark plum. */
export const LINE = 0.03
export const newKit = () => new Kit({ line: LINE, ink: '#33294a' })

export const C = {
  ink: '#33294a',
  stone: '#eadfce',
  stone2: '#dccdb8',
  stone3: '#c9b69f',
  stoneI: '#5c4a5e',
  warm: '#f3e8d6',
  clay: '#c4705a',
  clay2: '#b05f4e',
  clayI: '#54263a',
  slate: '#4c7186',
  slate2: '#3d5f75',
  slateI: '#1e2f48',
  gold: '#e9ae3c',
  gold2: '#f4c75e',
  goldI: '#7a4a18',
  glass: '#bfe0e0',
  glass2: '#a4cfd4',
  glass3: '#d9eeea',
  glassI: '#33586c',
  sage: '#a9bd8c',
  sage2: '#97ad7e',
  sage3: '#c0cc9c',
  dry: '#dcc79a',
  dry2: '#d0b886',
  dry3: '#e6d5ae',
  path: '#efe0c2',
  pathL: '#bda27c',
  cyp: '#4f8272',
  cyp2: '#3f6e63',
  oli: '#86a67c',
  oli2: '#9db98d',
  treeI: '#23453f',
  trunk: '#8a6a58',
  water: '#4f9fb4',
  water2: '#6fb8c6',
  water3: '#cfeaea',
  waterI: '#265a72',
  wood: '#b98a62',
  wood2: '#a17450',
  woodI: '#4d2f38',
  white: '#fbf6ec',
  steel: '#8c97a8',
  steelI: '#343c55',
  rust: '#d9825b',
  plum: '#7a5f86',
}
/** What the light does to a color out of the sun: the model kit's `shade` and `form` (drawing/kit.js makeRender). */
export const SHADE = [0.7, 0.62, 0.78]
export const FORM = [0.83, 0.75, 0.86]
/** Late sun from the upper left of a view that looks north. */
export const SUN = ((v) => v.map((x) => x / Math.hypot(...v)))([-1.05, 1.1, 0.62])
/** Evening: warm from the light's side, a little depth in the far corner. Laid over a place's picture, under everything written. */
export const DUSK =
  'linear-gradient(135deg, rgb(255 196 120 / 20%), rgb(255 214 160 / 5%) 45%, rgb(70 50 120 / 20%))'

/** Gives a renderer of the model kit this world's light. */
export function lightUp({ shade, form, sun }) {
  shade.value.set(...SHADE)
  form.value.set(...FORM)
  sun.value.set(...SUN)
}

export const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
export const lerp = (a, b, t) => a + (b - a) * t

/** A flat shape that may be hollow or have holes, pushed back from z1 to z0. */
export function cut(k, out, holes, z0, z1, o = {}) {
  const V = (p) => new THREE.Vector2(p[0], p[1])
  out = ccw(out)
  holes = holes.map((h) => ccw(h).reverse())
  const T = THREE.ShapeUtils.triangulateShape(
      out.map(V),
      holes.map((h) => h.map(V)),
    ),
    all = [...out, ...holes.flat()],
    n = all.length,
    q = [...all.map((p) => [p[0], p[1], z1]), ...all.map((p) => [p[0], p[1], z0])],
    f = [],
    area = (t) => {
      const [a, b, c] = t.map((i) => all[i])
      return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    }
  for (let t of T) {
    if (area(t) < 0) t = [t[0], t[2], t[1]]
    f.push(t, [n + t[0], n + t[2], n + t[1]])
  }
  const faces = f.length
  let s = 0
  for (const loop of [out, ...holes]) {
    for (let i = 0; i < loop.length; i++) {
      const a = s + i,
        b = s + ((i + 1) % loop.length)
      f.push([b, a, n + a, n + b])
    }
    s += loop.length
  }
  return k.solid(q, f, {
    edge: 0.62,
    crease: 0.86,
    ...o,
    c: (i) => (i < faces ? o.c : o.sc || o.c),
  })
}

/** A smooth line through points of any size (Catmull-Rom), n steps between each two. */
export const smooth = (p, n = 8, close = false) => {
  const r = [],
    m = p.length,
    g = (i) => (close ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))])
  for (let i = 0; i < (close ? m : m - 1); i++)
    for (let j = 0; j < n; j++) {
      const t = j / n,
        [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
      r.push(
        a.map(
          (_, x) =>
            0.5 *
            (2 * b[x] +
              (c[x] - a[x]) * t +
              (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t +
              (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t),
        ),
      )
    }
  if (!close) r.push(p[m - 1])
  return r
}

/** A way: one ribbon with a line along both sides. pts: [x, z] or [x, z, y]; w: half its width, or a function of 0 to 1. */
export function ribbon(k, pts, w, y, c, line, lw = 0.6) {
  const n = pts.length,
    A = [],
    B = []
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      W = typeof w === 'function' ? w(i / (n - 1)) : w,
      nx = (-(b[1] - a[1]) / l) * W,
      nz = ((b[0] - a[0]) / l) * W,
      h = y + (p[2] || 0)
    A.push([p[0] + nx, h, p[1] + nz])
    B.push([p[0] - nx, h, p[1] - nz])
  })
  for (let i = 0; i < n - 1; i++) {
    const q = [A[i], A[i + 1], B[i + 1], B[i]]
    k.solid(q, [[0, 1, 2, 3]], { flat: 1, c })
    k.solid(q, [[3, 2, 1, 0]], { flat: 1, c })
  }
  if (line)
    for (const side of [A, B])
      k.path(
        side.map((p) => [p[0], p[1] + 0.01, p[2]]),
        line,
        lw,
      )
}

/** The strip of ground between two loops of the same length. */
export function ring(k, a, ya, b, yb, c) {
  const n = a.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      q = [
        [a[i][0], ya, a[i][1]],
        [a[j][0], ya, a[j][1]],
        [b[j][0], yb, b[j][1]],
        [b[i][0], yb, b[i][1]],
      ]
    k.solid(q, [[0, 1, 2, 3]], { flat: 1, c })
    k.solid(q, [[3, 2, 1, 0]], { flat: 1, c })
  }
}

// Trees: slim and few.
export const cypress = (k, x, y, z, s = 1, c = C.cyp) =>
  k.at(x, y, z, (k) => {
    k.size(s)
    k.cyl(0, 0, 0, 0.1, 0.08, 0.4, 6, { c: C.trunk, ink: C.woodI })
    k.lathe(
      0,
      0.3,
      0,
      [
        [0.18, 0],
        [0.42, 0.5],
        [0.46, 1.1],
        [0.34, 2.1],
        [0.16, 2.9],
        [0.01, 3.4],
      ],
      9,
      { c, ink: C.treeI },
    )
    k.path(
      [
        [-0.12, 0.9, 0.44],
        [-0.05, 1.8, 0.38],
        [0, 2.5, 0.25],
      ],
      C.cyp2,
      0.6,
    )
  })
export const olive = (k, x, y, z, s = 1, c = C.oli, c2 = C.oli2) =>
  k.at(x, y, z, (k) => {
    const o = (c, n, m, sy) => ({ c, ink: C.treeI, n, m, sy })
    k.size(s)
    k.ry(x * 7 + z * 3)
    k.cyl(0, 0, 0, 0.14, 0.1, 0.9, 7, { c: C.trunk, ink: C.woodI })
    k.ball(0, 1.4, 0, 0.72, o(c, 11, 7, 0.8))
    k.ball(0.5, 1.2, 0.2, 0.46, o(c, 9, 6, 0.85))
    k.ball(-0.48, 1.25, 0.16, 0.5, o(c2, 9, 6, 0.85))
    k.ball(0.05, 1.85, 0, 0.46, o(c2, 9, 6, 0.8))
  })
export const shrub = (k, x, y, z, s = 1, c = C.oli) =>
  k.at(x, y, z, (k) => {
    k.size(s)
    k.ball(0, 0.2, 0, 0.34, { c, ink: C.treeI, n: 9, m: 5, sy: 0.8 })
    k.ball(0.3, 0.15, 0.08, 0.24, { c: C.oli2, ink: C.treeI, n: 8, m: 5, sy: 0.8 })
  })

/**
 * A run of arches that carries a channel. a, b: its bed's two ends, [x, y, z]. g(x, z): the ground. gap: bays that are missing.
 * mended: bays in gold stone. water: whether it runs, and wet, how much of its length.
 * A pier between two missing bays still stands on its own leg.
 */
export function aqueduct(
  k,
  a,
  b,
  g,
  { bay = 1.5, w = 0.5, gap = [], mended = [], water = false, wet = 1, th = 0.16, pier = 0.3 } = {},
) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(L / bay)),
    B = L / n
  k.push()
    .move(a[0], 0, a[2])
    .ry(Math.atan2(-(b[2] - a[2]), b[0] - a[0]))
  const top = (x) => lerp(a[1], b[1], x / L)
  for (let i = 0; i <= n; i++) {
    const x = i * B,
      t = x / L,
      y0 = g(lerp(a[0], b[0], t), lerp(a[2], b[2], t)),
      h = top(x) - y0 - th - 0.1
    if (h <= 0.05) continue
    const gold = mended.includes(i) && mended.includes(i - 1)
    k.box(x, y0, 0, pier, h, w, {
      c: gold ? C.gold2 : C.stone,
      tc: C.warm,
      ink: C.stoneI,
      edge: 0.45,
      w: 0.8,
    })
    k.box(x, y0, 0, pier * 1.35, 0.12, w * 1.2, { c: C.stone3, ink: C.stoneI, edge: 0.4, w: 0.7 })
  }
  for (let i = 0; i < n; i++) {
    const x = i * B,
      gold = mended.includes(i),
      c = gold ? C.gold2 : C.stone,
      sc = gold ? C.gold : C.stone2,
      ink = gold ? C.goldI : C.stoneI,
      r = (B - pier) / 2,
      [y0, y1] = [top(x), top(x + B)],
      yc = Math.min(y0, y1) - th - r - 0.12
    if (gap.includes(i)) {
      // its two broken ends, on the piers beside it
      for (const [X, d] of [
        [x, 1],
        [x + B, -1],
      ]) {
        const Y = top(X)
        cut(
          k,
          [
            [X, Y],
            [X + d * B * 0.26, Y],
            [X + d * B * 0.2, Y - 0.16],
            [X + d * B * 0.24, Y - 0.24],
            [X + d * (pier / 2 + 0.07), Y - 0.52],
            [X + (d * pier) / 2, Y - 0.75],
            [X, Y - 0.75],
          ],
          [],
          -w / 2,
          w / 2,
          { c: C.stone, sc: C.stone3, ink: C.stoneI, w: 0.8 },
        )
      }
      continue
    }
    const p = [
      [x, y0],
      [x + B, y1],
      [x + B, yc],
    ]
    for (let j = 0; j <= 10; j++) {
      const t = (j / 10) * PI
      p.push([x + B / 2 + Math.cos(t) * r, yc + Math.sin(t) * r])
    }
    p.push([x, yc])
    cut(k, p, [], -w / 2, w / 2, { c, sc, ink, w: 0.8, edge: 0.45 })
    // the channel's two low walls, and what runs between them
    for (const z of [-w / 2 + 0.05, w / 2 - 0.05])
      k.solid(
        [0, 0.14].flatMap((h) => [
          [x, y0 + h, z - 0.05],
          [x + B, y1 + h, z - 0.05],
          [x + B, y1 + h, z + 0.05],
          [x, y0 + h, z + 0.05],
        ]),
        [
          [3, 2, 6, 7],
          [1, 0, 4, 5],
          [4, 7, 6, 5],
          [0, 3, 7, 4],
          [2, 1, 5, 6],
        ],
        { c, ink, w: 0.7, edge: 0.3 },
      )
    k.solid(
      [
        [x, y0 + 0.05, -w / 2 + 0.1],
        [x + B, y1 + 0.05, -w / 2 + 0.1],
        [x + B, y1 + 0.05, w / 2 - 0.1],
        [x, y0 + 0.05, w / 2 - 0.1],
      ],
      [[3, 2, 1, 0]],
      { flat: 1, c: water && i < wet * n ? C.water2 : C.dry2 },
    )
  }
  k.pop()
  return { n, B }
}
