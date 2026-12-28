// World 9, Equilibria: its colors, its light and the parts that its map and its towns are made of (specs/design/world-09/look.md).
import * as THREE from 'three'
import { Kit, ccw } from '../../drawing/kit.js'
import { C } from './colors.js'

export { C }

const PI = Math.PI
/** Outlines a third finer than Tessera's, in dark plum. */
export const LINE = 0.03
export const newKit = () => new Kit({ line: LINE, ink: '#33294a' })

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

/**
 * Water that leaves the end of a channel and falls the way it was going. from: the middle of the channel's water at its end; way: which
 * way the channel runs there, one long; out: how far it goes before it lands; to: how high it lands; wide: half the water's width.
 * at(u, t): u from -1 to 1 across it, t from 0 at the lip to 1 where it lands.
 */
export const pour =
  ({ from: [x, y, z], way: [a, b], out, to, wide }) =>
  (u, t) => {
    // it leaves level with the channel, and a little narrower the faster it goes
    const w = wide * (1 - 0.14 * t) * u
    return [x + a * out * t - b * w, y - (y - to) * t * t, z + b * out * t + a * w]
  }
/** The same, drawn: one bent sheet with bright threads along it, a side to be seen from either side, and foam where it lands. */
export function drawPour(k, fall, { thick = 0.1, foam = 0.13, balls = 5 } = {}) {
  const at = pour(fall),
    N = 18,
    // each point of its back, straight down from the lip and straight in where it comes down
    under = (u, t) => {
      const [p, q] = [at(u, Math.max(0, t - 0.01)), at(u, Math.min(1, t + 0.01))],
        [dy, l] = [p[1] - q[1], Math.hypot(...p.map((v, i) => v - q[i])) || 1],
        flat = Math.sqrt(Math.max(0, l * l - dy * dy)),
        [p0, h] = [at(u, t), thick * (0.35 + 0.65 * Math.min(1, t * 3))]
      return [
        p0[0] - (fall.way[0] * dy * h) / l,
        p0[1] - (flat * h) / l,
        p0[2] - (fall.way[1] * dy * h) / l,
      ]
    }
  const threads = [
    [-1, -0.55, C.water2],
    [-0.55, -0.25, C.water3],
    [-0.25, 0.35, C.water2],
    [0.35, 0.55, C.water3],
    [0.55, 1, C.water2],
  ]
  for (let i = 0; i < N; i++) {
    const [s, t] = [i / N, (i + 1) / N]
    for (const [a, b, c] of threads) {
      k.solid([at(a, s), at(b, s), at(b, t), at(a, t)], [[0, 1, 2, 3]], { flat: 1, c })
      k.solid([under(a, s), under(b, s), under(b, t), under(a, t)], [[3, 2, 1, 0]], { flat: 1, c })
    }
    for (const u of [-1, 1]) {
      const q = [at(u, s), at(u, t), under(u, t), under(u, s)]
      k.solid(q, [u < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]], { flat: 1, c: C.water })
      k.seg(q[0], q[1], C.waterI, 0.6)
      k.seg(q[3], q[2], C.waterI, 0.45)
    }
  }
  for (let i = 0; i < balls; i++) {
    const p = at(((i + 0.5) / balls) * 2.3 - 1.15, 1)
    k.ball(p[0], p[1] + foam * 0.3, p[2] + (i % 2) * foam * 0.5, foam * (i % 2 ? 0.85 : 1.05), {
      c: '#f4fbfa',
      ink: '#7fb0bd',
      n: 8,
      m: 5,
      w: 0.5,
    })
  }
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
 * open: [side, from, to], how much of the low wall on one side (-1 or 1) is left out at its beginning and at its end, where another
 * channel leaves it. off: it has no pier at its beginning, for it leaves another there.
 */
export function aqueduct(
  k,
  a,
  b,
  g,
  {
    bay = 1.5,
    w = 0.5,
    gap = [],
    mended = [],
    water = false,
    wet = 1,
    th = 0.16,
    pier = 0.3,
    open = [0, 0, 0],
    off = false,
  } = {},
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
    if (h <= 0.05 || (off && !i)) continue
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
    for (const s of [-1, 1]) {
      const z = s * (w / 2 - 0.05),
        [u, v] = [
          x + (s === open[0] && !i ? open[1] : 0),
          x + B - (s === open[0] && i === n - 1 ? open[2] : 0),
        ]
      k.solid(
        [0, 0.14].flatMap((h) => [
          [u, top(u) + h, z - 0.05],
          [v, top(v) + h, z - 0.05],
          [v, top(v) + h, z + 0.05],
          [u, top(u) + h, z + 0.05],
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
    }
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
