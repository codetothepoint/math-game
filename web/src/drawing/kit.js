import * as THREE from 'three'
// The model kit: chunky shapes with flat colours, one light, and a dark line round everything, like the Bakery's drawing.
// Every shape goes into one Kit, and a Kit becomes at most three draws: colour, outline shell, ink lines.
export const hex = (
  (h) => (s) =>
    (h[s] ??= [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)))
)({})
export const SUN = ((v) => {
  const l = Math.hypot(...v)
  return v.map((x) => x / l)
})([-0.42, 1.15, 0.8])
const INK = '#4a2318',
  LINE_W = 0.042 // Tessera's outline. Another world's may be finer (specs/design/world-09/look.md §3)
export const ccw = (p) => {
  let a = 0
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length]
    a += q[0] * r[1] - r[0] * q[1]
  })
  return a < 0 ? p.slice().reverse() : p
}
/** The two triangles of an ink line: which end each corner is at, and on which side. */
const ENDS = [
  [0, -1],
  [0, 1],
  [1, 1],
  [0, -1],
  [1, 1],
  [1, -1],
]
export class Kit {
  /** line: how wide an outline of width 1 is. ink: its color where a shape names none. */
  constructor({ line = LINE_W, ink = INK } = {}) {
    this.line = line
    this.ink = ink
    this.t = { p: [], n: [], c: [] }
    this.h = { p: [], m: [], c: [] }
    this.l = { a: [], b: [], s: [], c: [], w: [] }
    this.st = []
    this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  } // 3x3 rows + offset
  push() {
    this.st.push(this.M.slice())
    return this
  }
  pop() {
    this.M = this.st.pop()
    return this
  }
  at(x, y, z, f) {
    this.push()
    this.move(x, y, z)
    f(this)
    this.pop()
    return this
  }
  move(x, y, z) {
    const m = this.M
    m[9] += m[0] * x + m[1] * y + m[2] * z
    m[10] += m[3] * x + m[4] * y + m[5] * z
    m[11] += m[6] * x + m[7] * y + m[8] * z
    return this
  }
  mul(r) {
    const m = this.M,
      o = m.slice()
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        m[i * 3 + j] = o[i * 3] * r[j] + o[i * 3 + 1] * r[3 + j] + o[i * 3 + 2] * r[6 + j]
    return this
  }
  ry(a) {
    const c = Math.cos(a),
      s = Math.sin(a)
    return this.mul([c, 0, s, 0, 1, 0, -s, 0, c])
  }
  rx(a) {
    const c = Math.cos(a),
      s = Math.sin(a)
    return this.mul([1, 0, 0, 0, c, -s, 0, s, c])
  }
  rz(a) {
    const c = Math.cos(a),
      s = Math.sin(a)
    return this.mul([c, -s, 0, s, c, 0, 0, 0, 1])
  }
  size(x, y = x, z = x) {
    return this.mul([x, 0, 0, 0, y, 0, 0, 0, z])
  }
  P(v) {
    const m = this.M
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[9],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2] + m[10],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2] + m[11],
    ]
  }
  // pts: points; faces: loops of indexes, wound to face out; o: c colour (or a function of face number and normal), ink, w line width, smooth, crease (angle limit), edge (crease line width), flat (no outline)
  solid(pts, faces, o = {}) {
    const Q = pts.map((p) => this.P(p)),
      N = [],
      col = typeof o.c === 'function' ? o.c : () => o.c,
      ink = hex(o.ink || this.ink),
      w = (o.w ?? 1) * this.line,
      inv =
        this.M[0] * (this.M[4] * this.M[8] - this.M[5] * this.M[7]) -
          this.M[1] * (this.M[3] * this.M[8] - this.M[5] * this.M[6]) +
          this.M[2] * (this.M[3] * this.M[7] - this.M[4] * this.M[6]) <
        0
    if (inv) faces = faces.map((f) => f.slice().reverse())
    if (o.flat && !o.smooth && !o.edge && !o.nrm) {
      const T = this.t
      faces.forEach((f, fi) => {
        let x = 0,
          y = 0,
          z = 0
        for (let i = 0; i < f.length; i++) {
          const a = Q[f[i]],
            b = Q[f[(i + 1) % f.length]]
          x += (a[1] - b[1]) * (a[2] + b[2])
          y += (a[2] - b[2]) * (a[0] + b[0])
          z += (a[0] - b[0]) * (a[1] + b[1])
        }
        const l = Math.hypot(x, y, z) || 1,
          n = [x / l, y / l, z / l],
          c = hex(col(fi, n))
        for (let i = 1; i < f.length - 1; i++)
          for (const j of [f[0], f[i], f[i + 1]]) {
            const q = Q[j]
            T.p.push(q[0], q[1], q[2])
            T.n.push(n[0], n[1], n[2])
            T.c.push(c[0], c[1], c[2])
          }
      })
      return this
    }
    // points in the same place are one: ky says which. A town is some ten thousand shapes, so all of this goes by number
    const key = (q) =>
        Math.round(q[0] * 500) + ',' + Math.round(q[1] * 500) + ',' + Math.round(q[2] * 500),
      ids = new Map(),
      acc = [],
      ky = Q.map((q) => {
        const k = key(q)
        let id = ids.get(k)
        if (id === undefined) {
          ids.set(k, (id = acc.length))
          acc.push([])
        }
        return id
      })
    for (const f of faces) {
      let x = 0,
        y = 0,
        z = 0
      for (let i = 0; i < f.length; i++) {
        const a = Q[f[i]],
          b = Q[f[(i + 1) % f.length]]
        x += (a[1] - b[1]) * (a[2] + b[2])
        y += (a[2] - b[2]) * (a[0] + b[0])
        z += (a[0] - b[0]) * (a[1] + b[1])
      }
      const l = Math.hypot(x, y, z) || 1,
        n = [x / l, y / l, z / l]
      N.push(n)
      for (const i of f) {
        const a = acc[ky[i]]
        if (!a.some((m) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0.995)) a.push(n)
      }
    }
    const NN =
      o.nrm &&
      o.nrm.map((v) => {
        const m = this.M,
          r = [
            m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
            m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
            m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
          ],
          l = Math.hypot(...r) || 1
        return r.map((t) => t / l)
      })
    const mit = acc.map((a) => {
      if (!a.length) return undefined
      // the point where all the faces' outlines meet once each moves out by the same width
      const s = [0, 0, 0]
      for (const n of a) for (let i = 0; i < 3; i++) s[i] += n[i]
      const l = Math.hypot(s[0], s[1], s[2]) || 1,
        A = [0.02, 0, 0, 0, 0.02, 0, 0, 0, 0.02]
      for (const n of a) for (let i = 0; i < 9; i++) A[i] += n[(i / 3) | 0] * n[i % 3]
      const b = s.map((v) => v + (0.02 * v) / l),
        D = (m, n, o) =>
          m[0] * (n[1] * o[2] - n[2] * o[1]) -
          m[1] * (n[0] * o[2] - n[2] * o[0]) +
          m[2] * (n[0] * o[1] - n[1] * o[0]),
        X = [A[0], A[3], A[6]],
        Y = [A[1], A[4], A[7]],
        Z = [A[2], A[5], A[8]],
        d = D(X, Y, Z) || 1
      let v = [D(b, Y, Z) / d, D(X, b, Z) / d, D(X, Y, b) / d]
      const L = Math.hypot(v[0], v[1], v[2])
      if (L > 1.9) v = v.map((t) => (t * 1.9) / L)
      return [s.map((t) => t / l), v]
    })
    // where a shape stands on the ground, its outline lies on the ground round it
    if (this.ground)
      for (let i = 0; i < Q.length; i++) {
        const q = Q[i],
          m = mit[ky[i]]
        if (m && m[1][1] < 0 && Math.abs(q[1] - this.ground(q[0], q[2])) < 0.03)
          m[1] = [m[1][0], 0.034 / w, m[1][2]]
      }
    const { t: T, h: H } = this
    faces.forEach((f, fi) => {
      const n = N[fi],
        c = hex(col(fi, n))
      if (!o.shell)
        for (let i = 1; i < f.length - 1; i++)
          for (let k = 0; k < 3; k++) {
            const j = f[k ? i + k - 1 : 0],
              q = Q[j],
              m = NN ? NN[j] : o.smooth ? mit[ky[j]][0] : n
            T.p.push(q[0], q[1], q[2])
            T.n.push(m[0], m[1], m[2])
            T.c.push(c[0], c[1], c[2])
          }
      if (!o.flat)
        for (let i = 1; i < f.length - 1; i++)
          for (let k = 0; k < 3; k++) {
            const j = f[k ? i + 2 - k : 0],
              q = Q[j],
              m = mit[ky[j]][1]
            H.p.push(q[0], q[1], q[2])
            H.m.push(m[0] * w, m[1] * w, m[2] * w)
            H.c.push(ink[0], ink[1], ink[2])
          }
    })
    if (o.edge) {
      const E = new Map()
      faces.forEach((f, fi) =>
        f.forEach((a, i) => {
          const b = f[(i + 1) % f.length],
            k = Math.min(ky[a], ky[b]) * acc.length + Math.max(ky[a], ky[b]),
            e = E.get(k)
          if (e) e.push([fi, a, b])
          else E.set(k, [[fi, a, b]])
        }),
      )
      for (const e of E.values()) {
        if (e.length < 2) continue
        const [x, y] = [N[e[0][0]], N[e[1][0]]]
        if (x[0] * y[0] + x[1] * y[1] + x[2] * y[2] < (o.crease ?? 0.8))
          this.seg(Q[e[0][1]], Q[e[0][2]], o.edgeInk || o.ink || this.ink, o.edge, true)
      }
    }
    return this
  }
  seg(a, b, c = this.ink, w = 0.6, raw) {
    if (!raw) {
      a = this.P(a)
      b = this.P(b)
    }
    const L = this.l,
      k = hex(c),
      wide = w * this.line
    for (const [e, s] of ENDS) {
      const [p, q] = e ? [b, a] : [a, b]
      L.a.push(p[0], p[1], p[2])
      L.b.push(q[0], q[1], q[2])
      L.s.push(e ? -s : s)
      L.c.push(k[0], k[1], k[2])
      L.w.push(wide)
    }
    return this
  }
  path(p, c, w, close) {
    for (let i = 0; i < p.length - (close ? 0 : 1); i++) this.seg(p[i], p[(i + 1) % p.length], c, w)
    return this
  }
  // box standing on y, centred on x and z. top: scale of the top face; tc top colour, sc side colour
  box(x, y, z, w, h, d, o = {}) {
    const k = o.top ?? 1,
      a = w / 2,
      b = d / 2,
      kz = o.topz ?? k,
      q = [
        [-a, 0, b],
        [a, 0, b],
        [a, 0, -b],
        [-a, 0, -b],
        [-a * k, h, b * kz],
        [a * k, h, b * kz],
        [a * k, h, -b * kz],
        [-a * k, h, -b * kz],
      ].map((p) => [p[0] + x, p[1] + y, p[2] + z])
    const f = [
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
        [4, 5, 6, 7],
        [3, 2, 1, 0],
      ],
      c = o.c
    return this.solid(q, f, { edge: 0.62, ...o, c: (i) => (i === 4 ? o.tc || c : c) })
  }
  // a flat outline pushed back in z. pts2 anticlockwise seen from the front
  slab(p2, z0, z1, o = {}) {
    p2 = ccw(p2)
    const n = p2.length,
      q = [...p2.map((p) => [p[0], p[1], z1]), ...p2.map((p) => [p[0], p[1], z0])],
      f = [p2.map((_, i) => i), p2.map((_, i) => 2 * n - 1 - i)]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      f.push([j, i, n + i, n + j])
    }
    return this.solid(q, f, { edge: 0.62, ...o, c: (i) => (i < 2 ? o.c : o.sc || o.c) })
  }
  // the same, lying down: pts are x,z; from y0 up to y1
  plate(p2, y0, y1, o = {}) {
    return this.push()
      .rx(-Math.PI / 2)
      .slab(
        p2.map((p) => [p[0], -p[1]]),
        y0,
        y1,
        { ...o },
      )
      .pop()
  }
  face(p2, z, c, o = {}) {
    p2 = ccw(p2)
    return this.solid(
      p2.map((p) => [p[0], p[1], z]),
      [p2.map((_, i) => i)],
      { flat: 1, ...o, c },
    )
  } // a flat patch of colour
  floor(p2, y, c, o = {}) {
    p2 = ccw(p2)
    return this.solid(
      p2.map((p) => [p[0], y, p[1]]),
      [p2.map((_, i) => p2.length - 1 - i)],
      { flat: 1, ...o, c },
    )
  }
  cyl(x, y, z, r0, r1, h, n, o = {}) {
    const q = [],
      f = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (o.turn || 0)
      q.push([x + Math.sin(a) * r0, y, z + Math.cos(a) * r0])
      q.push([x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1])
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      f.push([i * 2, j * 2, j * 2 + 1, i * 2 + 1])
    }
    const up = [],
      dn = []
    for (let i = 0; i < n; i++) {
      up.push(i * 2 + 1)
      dn.unshift(i * 2)
    }
    if (r1 > 0.001) f.push(up)
    f.push(dn)
    const side = o.side

    if (o.round !== false) {
      // smooth round the side, flat on the ends
      const Q = q.map((p) => p),
        cap = [...(r1 > 0.001 ? [up] : []), dn]
      this.solid(Q, f.slice(0, n), {
        ...o,
        flat: 1,
        edge: 0,
        smooth: 1,
        c: side ? (i) => side[i % side.length] : o.c,
      })
      this.solid(Q, cap, {
        ...o,
        flat: 1,
        edge: 0,
        c: (i) => (i === 0 && r1 > 0.001 ? o.tc || o.c : o.c),
      })
      if (!o.flat) this.solid(Q, f, { ...o, edge: 0, c: o.c, shell: 1 })
      if (!o.flat && r1 > 0.001 && o.rim !== 0) {
        for (let i = 0; i < n; i++)
          this.seg(q[i * 2 + 1], q[((i + 1) % n) * 2 + 1], o.ink || this.ink, 0.62)
      }
      return this
    }
    return this.solid(q, f, {
      ...o,
      c: (i) => (i < n ? (side ? side[i % side.length] : o.c) : i === n ? o.tc || o.c : o.c),
    })
  }
  // turned shape: profile of [r,y] from the bottom up
  lathe(x, y, z, prof, n, o = {}) {
    const q = [],
      f = []
    prof.forEach((p) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (o.turn || 0)
        q.push([
          x + Math.sin(a) * Math.max(p[0], 0.001) * (o.sx || 1),
          y + p[1],
          z + Math.cos(a) * Math.max(p[0], 0.001) * (o.sz || 1),
        ])
      }
    })
    for (let k = 0; k < prof.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        f.push([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i])
      }
    if (prof[0][0] > 0.01) f.push([...Array(n).keys()].reverse())
    const e = prof.length - 1
    if (prof[e][0] > 0.01) f.push([...Array(n).keys()].map((i) => e * n + i))
    const col = o.bands
      ? (i) => o.bands[Math.min(prof.length - 2, (i / n) | 0)] || o.c
      : o.wedges
        ? (i) => o.wedges[(i % n) % o.wedges.length]
        : o.c
    return this.solid(q, f, { smooth: 1, ...o, c: col })
  }
  ball(x, y, z, r, o = {}) {
    const n = o.n || 12,
      m = o.m || 7,
      pr = []
    for (let i = 0; i <= m; i++) {
      const a = -Math.PI / 2 + (i / m) * Math.PI
      pr.push([Math.cos(a) * r, Math.sin(a) * r * (o.sy || 1)])
    }
    return this.lathe(x, y, z, pr, n, o)
  }
  // a box with soft edges: half sizes a, b, c; e near 1 is a ball, near 0 a hard box. o.at(x,y,z) can colour it by place
  soft(x, y, z, a, b, c, e = 0.6, o = {}) {
    const n = o.n || 20,
      m = o.m || 10,
      P = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e),
      q = [],
      nr = [],
      f = []
    for (let j = 0; j <= m; j++) {
      const t = -Math.PI / 2 + (j / m) * Math.PI,
        r = P(Math.max(0.0001, Math.cos(t)), e),
        h = P(Math.sin(t), e)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * Math.PI * 2
        q.push([x + a * r * P(Math.sin(u), e), y + b * h, z + c * r * P(Math.cos(u), e)])
        const ct = P(Math.max(0.02, Math.cos(t)), 2 - e)
        nr.push([
          (ct * P(Math.sin(u), 2 - e)) / a,
          P(Math.sin(t), 2 - e) / b,
          (ct * P(Math.cos(u), 2 - e)) / c,
        ])
      }
    }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        f.push([j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i])
      }
    const at = o.at
    return this.solid(q, f, {
      smooth: 1,
      nrm: nr,
      ...o,
      c: at
        ? (i) => {
            const g = f[i].reduce((s, v) => s.map((t, d) => t + q[v][d] / 4), [0, 0, 0])
            return at((g[0] - x) / a, (g[1] - y) / b, (g[2] - z) / c)
          }
        : o.c,
    })
  }
  tube(p, r, n, o = {}) {
    for (let i = 0; i < p.length - 1; i++) this.rod(p[i], p[i + 1], r, n, o)
    return this
  }
  rod(a, b, r, n = 8, o = {}) {
    const d = b.map((v, i) => v - a[i]),
      L = Math.hypot(...d),
      u = d.map((v) => v / L),
      s = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0],
      cr = (p, q) => [
        p[1] * q[2] - p[2] * q[1],
        p[2] * q[0] - p[0] * q[2],
        p[0] * q[1] - p[1] * q[0],
      ]
    let v = cr(s, u)
    const l = Math.hypot(...v)
    v = v.map((t) => t / l)
    const w = cr(u, v),
      q = [],
      f = [],
      r1 = o.r1 ?? r
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2,
          R = k ? r1 : r
        q.push([0, 1, 2].map((j) => (k ? b : a)[j] + (v[j] * Math.cos(t) + w[j] * Math.sin(t)) * R))
      }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      f.push([i, j, n + j, n + i])
    }
    f.push(
      [...Array(n).keys()].reverse(),
      [...Array(n).keys()].map((i) => n + i),
    )
    return this.solid(q, f, { edge: 0, ...o })
  }
  get tris() {
    return (this.t.p.length + this.h.p.length + this.l.a.length) / 9
  }
}
export const rrect = (w, h, r, n = 4, x = 0, y = 0) => {
  const p = []
  ;[
    [1, -1, -90],
    [1, 1, 0],
    [-1, 1, 90],
    [-1, -1, 180],
  ].forEach(([sx, sy, a]) => {
    for (let i = 0; i <= n; i++) {
      const t = ((a + (90 * i) / n) * Math.PI) / 180
      p.push([x + sx * (w / 2 - r) + Math.cos(t) * r, y + sy * (h / 2 - r) + Math.sin(t) * r])
    }
  })
  return p
}
export const arch = (w, h, n = 10, x = 0, y = 0) => {
  const r = w / 2,
    p = [
      [x - r, y],
      [x + r, y],
    ]
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI
    p.push([x + Math.cos(a) * r, y + h - r + Math.sin(a) * r])
  }
  return p
}
export const disc = (r, n = 20, x = 0, y = 0, a0 = 0, a1 = Math.PI * 2) => {
  const p = [],
    full = a1 - a0 > 6.28
  for (let i = 0; i < n + (full ? 0 : 1); i++) {
    const a = a0 + ((a1 - a0) * i) / n
    p.push([x + Math.cos(a) * r, y + Math.sin(a) * r])
  }
  if (!full) p.push([x, y])
  return p
}

// Kits to meshes. The shaders work straight in screen colours, so a colour here is the colour you see.
// In a drawing of many parts (makeRender's parts), every part has a place of its own, kept in a small picture: four dots to a part.
const PART = `
    #ifdef PARTS
    attribute float part;uniform highp sampler2D parts;
    mat4 its(){int i=int(part+.5);return mat4(texelFetch(parts,ivec2(0,i),0),texelFetch(parts,ivec2(1,i),0),texelFetch(parts,ivec2(2,i),0),texelFetch(parts,ivec2(3,i),0));}
    #else
    mat4 its(){return mat4(1.);}
    #endif
    `
export function makeRender() {
  const shade = { value: new THREE.Vector3(0.77, 0.7, 0.785) },
    form = { value: new THREE.Vector3(0.865, 0.8, 0.85) },
    sun = { value: new THREE.Vector3(...SUN) }
  const mat = (extra = {}) =>
    new THREE.ShaderMaterial({
      lights: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
        uShade: shade,
        uForm: form,
        uSun: sun,
        uDim: { value: 1 },
      },
      vertexShader: `
    attribute vec3 col;varying vec3 vC;varying vec3 vN;${PART}
    #include <common>
    #include <shadowmap_pars_vertex>
    void main(){vC=col;mat4 I=its();
    #include <beginnormal_vertex>
    objectNormal=mat3(I)*objectNormal;
    #include <defaultnormal_vertex>
    vN=normalize(mat3(modelMatrix)*objectNormal);
    #include <begin_vertex>
    transformed=(I*vec4(transformed,1.)).xyz;
    #include <project_vertex>
    #include <worldpos_vertex>
    #include <shadowmap_vertex>
    }`,
      fragmentShader: `
    uniform vec3 uShade,uForm,uSun;uniform float uDim;varying vec3 vC;varying vec3 vN;
    #include <common>
    #include <packing>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    void main(){vec3 n=normalize(vN);float d=dot(n,uSun);float w=fwidth(d)+.01;
      float lit=smoothstep(.12-w,.12+w,d);float s=receiveShadow?getShadowMask():1.;s=smoothstep(.25,.75,s);
      vec3 c=vC*mix(uForm,mix(uShade,vec3(1.),s),lit);lit*=s;c+=vC*.055*smoothstep(.72,.8,n.y)*lit;gl_FragColor=vec4(c*uDim,1.);}`,
      ...extra,
    })
  const shell = new THREE.ShaderMaterial({
    side: THREE.FrontSide,
    vertexShader: `attribute vec3 col;attribute vec3 mit;varying vec3 vC;${PART}void main(){vC=col;gl_Position=projectionMatrix*modelViewMatrix*its()*vec4(position+mit,1.);}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`,
  })
  const lines = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 col;attribute vec3 other;attribute float sd;attribute float wd;varying vec3 vC;${PART}void main(){vC=col;mat4 I=modelViewMatrix*its();vec4 a=I*vec4(position,1.),b=I*vec4(other,1.);vec2 d=b.xy-a.xy;float l=max(length(d),.0001);d/=l;a.xy+=vec2(-d.y,d.x)*sd*wd*.5-d*wd*.3;a.z+=.035;gl_Position=projectionMatrix*a;}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`,
  })
  const base = mat()
  const F = (g, n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)),
    C = (g, a) => g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(a), 3, true))
  function build(kit, { cast = true, receive = true, own = false } = {}) {
    const g = new THREE.Group()
    let m
    g.kit = true
    if (kit.t.p.length) {
      const b = new THREE.BufferGeometry()
      F(b, 'position', kit.t.p, 3)
      b.setAttribute(
        'normal',
        new THREE.BufferAttribute(new Int8Array(kit.t.n.map((v) => Math.round(v * 127))), 3, true),
      )
      C(b, kit.t.c)
      m = new THREE.Mesh(b, own ? mat() : base)
      m.castShadow = cast
      m.receiveShadow = receive
      g.add(m)
      g.body = m
    }
    if (kit.h.p.length) {
      const b = new THREE.BufferGeometry()
      F(b, 'position', kit.h.p, 3)
      F(b, 'mit', kit.h.m, 3)
      C(b, kit.h.c)
      g.add(new THREE.Mesh(b, shell))
    }
    if (kit.l.a.length) {
      const b = new THREE.BufferGeometry()
      F(b, 'position', kit.l.a, 3)
      F(b, 'other', kit.l.b, 3)
      F(b, 'sd', kit.l.s, 1)
      F(b, 'wd', kit.l.w, 1)
      C(b, kit.l.c)
      m = new THREE.Mesh(b, lines)
      g.add(m)
    }
    g.traverse((o) => {
      if (o.isMesh) o.matrixAutoUpdate = true
    })
    return g
  }
  /**
   * Many small things that each move their own way, drawn together in the three calls that one thing takes. add gives each a
   * node to place, turn, size, hide or hang under another. many is the same thing n times, or one of n looks, each put
   * straight where it goes. Then join them once, and call sync whenever some may have moved. None of them casts a shadow.
   */
  function parts() {
    const all = new Kit(),
      whose = { t: [], h: [], l: [] },
      nodes = [],
      root = new THREE.Group()
    let n = 0,
      at,
      picture
    const take = (kit) => {
      for (const [k, one] of [
        ['t', 'p'],
        ['h', 'p'],
        ['l', 'a'],
      ]) {
        for (const list in kit[k]) for (const v of kit[k][list]) all[k][list].push(v)
        for (let i = 0; i < kit[k][one].length / 3; i++) whose[k].push(n)
      }
      return n++
    }
    const write = (i, m) => {
      const e = m.elements
      for (let k = 0; k < 16; k++)
        if (at[i * 16 + k] !== Math.fround(e[k])) {
          at.set(e, i * 16)
          picture.needsUpdate = true
          return
        }
    }
    const nowhere = new THREE.Matrix4().makeScale(0, 0, 0)
    return {
      root,
      add(kit) {
        const node = new THREE.Object3D()
        nodes.push([take(kit), node])
        root.add(node)
        return node
      },
      many(kits) {
        const first = kits.map(take)[0]
        return {
          /** Null hides it. */
          put: (i, m) => write(first + i, m ?? nowhere),
        }
      },
      join() {
        at = new Float32Array(n * 16)
        picture = new THREE.DataTexture(at, 4, n, THREE.RGBAFormat, THREE.FloatType)
        const own = (m) => {
          const c = m.clone()
          c.defines = { ...c.defines, PARTS: 1 }
          c.uniforms = { ...m.uniforms, parts: { value: picture } }
          return c
        }
        const g = build(all, { cast: false, own: true })
        g.children.forEach((mesh, i) => {
          const list = [whose.t, whose.h, whose.l].filter((l) => l.length > 0)[i]
          F(mesh.geometry, 'part', list, 1)
          mesh.material = own(mesh.material)
          mesh.frustumCulled = false // where its parts are is not where its points are
        })
        root.add(g)
        return g
      },
      sync() {
        root.updateMatrixWorld()
        for (const [i, node] of nodes) {
          let on = true
          for (let o = node; on && o; o = o.parent) on = o.visible
          write(i, on ? node.matrixWorld : nowhere)
        }
      },
      dispose: () => picture?.dispose(),
    }
  }
  return { build, parts, mat, shell, lines, shade, form, sun }
}
