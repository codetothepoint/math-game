import * as THREE from 'three'
import { Kit, SUN, disc, rrect } from '../../drawing/kit.js'
import { bankL, bankR, gap, spotFrame } from './town.js'
// The country round Hearthbake: fields, orchards, woods, hills and farms, far enough out that no screen ever shows the edge.
// Everything here is simple and stamped out from a few small shapes, kept in squares so a phone only draws the squares it can see.
export function buildCountry(R, town) {
  const root = new THREE.Group(),
    CELL = 26,
    cells = new Map(),
    q = (
      (s) => () =>
        (s = (s * 16807) % 2147483647) / 2147483647
    )(4242)
  const at = (x, z) => {
    const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL)
    let c = cells.get(k)
    if (!c) cells.set(k, (c = new Kit()))
    return c
  }
  const LF = '#23582d',
    pick = (a) => a[(q() * a.length) | 0],
    far = (x, z) => Math.hypot(x - 5, z - 3.6)
  /* ---- small shapes, made once and copied ---- */
  const make = (f) => {
    const k = new Kit()
    f(k)
    return k
  }
  const stamp = (s, x, y, z, a = 0, m = 1, my = m) => {
    const K = at(x, z),
      c = Math.cos(a),
      n = Math.sin(a)
    const pt = (o, p) => {
        for (let i = 0; i < p.length; i += 3) {
          const u = p[i],
            w = p[i + 2]
          o.push((u * c + w * n) * m + x, p[i + 1] * my + y, (w * c - u * n) * m + z)
        }
      },
      tn = (o, p) => {
        for (let i = 0; i < p.length; i += 3) {
          const u = p[i],
            w = p[i + 2]
          o.push(u * c + w * n, p[i + 1], w * c - u * n)
        }
      }
    pt(K.t.p, s.t.p)
    tn(K.t.n, s.t.n)
    for (const v of s.t.c) K.t.c.push(v)
    pt(K.h.p, s.h.p)
    tn(K.h.m, s.h.m)
    for (const v of s.h.c) K.h.c.push(v)
    pt(K.l.a, s.l.a)
    pt(K.l.b, s.l.b)
    for (const v of s.l.s) K.l.s.push(v)
    for (const v of s.l.c) K.l.c.push(v)
    for (const v of s.l.w) K.l.w.push(v)
  }
  const G = ['#4f9f57', '#6fbb63', '#98d67c'],
    AUT = ['#5aa552', '#83c265', '#b4dc78'],
    BLU = ['#3f8f63', '#58a873', '#7cc48c']
  const tree = (c) =>
      make((k) => {
        k.cyl(0, 0, 0, 0.2, 0.14, 1.1, 5, { c: '#a8693a', ink: '#5e3112', rim: 0 })
        k.ball(0, 1.75, 0, 1.02, { c: c[1], ink: LF, n: 8, m: 4, sy: 0.95 })
        k.ball(0.5, 1.45, 0.42, 0.62, { c: c[0], ink: LF, n: 6, m: 3 })
        k.ball(-0.1, 2.4, 0.1, 0.62, { c: c[2], ink: LF, n: 6, m: 3 })
      }),
    wood = (c) =>
      make((k) => {
        k.ball(0, 1.5, 0, 1.25, { c: c[1], ink: LF, n: 8, m: 4, sy: 1.05 })
        k.ball(0.05, 2.35, 0.1, 0.72, { c: c[2], ink: LF, n: 6, m: 3 })
      }),
    TREES = [tree(G), tree(AUT), tree(BLU)],
    WOODS = [wood(G), wood(AUT), wood(BLU)],
    PINE = make((k) => {
      k.cyl(0, 0, 0, 0.16, 0.12, 0.5, 5, { c: '#a8693a', ink: '#5e3112', rim: 0 })
      k.cyl(0, 0.4, 0, 1.0, 0.001, 1.5, 7, { c: G[0], ink: LF, rim: 0 })
      k.cyl(0, 1.35, 0, 0.72, 0.001, 1.45, 7, { c: '#5cab5c', ink: LF, rim: 0 })
    }),
    FRUIT = ['#e0453a', '#ff9a3d', '#fbd05a'].map((f) =>
      make((k) => {
        k.cyl(0, 0, 0, 0.15, 0.11, 0.8, 5, { c: '#a8693a', ink: '#5e3112', rim: 0 })
        k.ball(0, 1.3, 0, 0.82, { c: '#7cc468', ink: LF, n: 7, m: 4 })
        for (let i = 0; i < 5; i++) {
          const a = i * 1.05 + 0.2,
            h = 1.1 + (i % 3) * 0.24
          k.ball(Math.cos(a) * 0.76, h, Math.sin(a) * 0.76, 0.12, {
            c: f,
            ink: '#7a1f14',
            n: 5,
            m: 3,
            w: 0.6,
          })
        }
      }),
    ),
    SHEEP = [0, 1].map((d) =>
      make((k) => {
        for (const [x, z] of [
          [-0.13, 0.2],
          [0.13, 0.2],
          [-0.13, -0.2],
          [0.13, -0.2],
        ])
          k.cyl(x, 0, z, 0.05, 0.05, 0.25, 4, { c: '#4a3a3a', ink: '#2c2024', w: 0.6, rim: 0 })
        k.ball(0, 0.42, 0, 0.31, { c: '#fffaf0', ink: '#7a6a62', n: 8, m: 5, sz: 1.4, w: 0.85 })
        k.ball(0, d ? 0.22 : 0.56, d ? 0.5 : 0.45, 0.15, {
          c: '#4a3a3a',
          ink: '#2c2024',
          n: 6,
          m: 4,
          w: 0.7,
        })
      }),
    ),
    BALE = make((k) => {
      k.push()
        .move(0, 0.5, 0)
        .rx(Math.PI / 2)
      k.cyl(0, -0.45, 0, 0.5, 0.5, 0.9, 10, { c: '#e8bf5e', tc: '#f8dc8c', ink: '#8a5c17' })
      k.cyl(0, 0.452, 0, 0.27, 0.27, 0.004, 8, { c: '#e2b557', ink: '#8a5c17', w: 0.5, flat: 1 })
      k.pop()
    }),
    STOOK = make((k) => {
      k.lathe(
        0,
        0,
        0,
        [
          [0.42, 0],
          [0.2, 0.55],
          [0.34, 0.95],
        ],
        7,
        { c: '#f0c95e', ink: '#8a5c17' },
      )
    }),
    CAB = make((k) => k.ball(0, 0.13, 0, 0.26, { c: '#a5dc7c', ink: LF, n: 6, m: 3, w: 0.6 })),
    SUNF = make((k) => {
      k.seg([0, 0, 0], [0, 0.75, 0], '#4f9f57', 1.4)
      k.push()
        .move(0, 0.8, 0.02)
        .ry(Math.PI / 4)
        .rx(-0.6)
      k.face(disc(0.24, 8), 0, '#fbc338')
      k.face(disc(0.1, 6), 0.01, '#7a4a1c')
      k.pop()
    })
  const house = (w, wi, r, ri, barn) =>
      make((k) => {
        const W = barn ? 4.6 : 3.4,
          D = barn ? 6 : 3.2,
          H = barn ? 2.7 : 2.1,
          T = barn ? 2.3 : 1.6
        k.box(0, 0, -D / 2, W, H, D, { c: w, ink: wi })
        k.slab(
          [
            [-W / 2, H],
            [W / 2, H],
            [0, H + T],
          ],
          -D,
          0,
          { c: w, ink: wi },
        )
        const a = Math.atan2(T, W / 2),
          L = Math.hypot(T, W / 2) + 0.4
        for (const s of [-1, 1]) {
          k.push()
            .move(0, H + T + 0.05, -D / 2)
            .rz(s * -a)
          k.box((s * L) / 2, 0, 0, L, 0.17, D + 0.6, { c: r, ink: ri })
          for (let i = 1; i < 4; i++)
            k.seg(
              [(s * L * i) / 4, 0.175, -D / 2 - 0.3],
              [(s * L * i) / 4, 0.175, D / 2 + 0.3],
              ri,
              0.5,
            )
          k.pop()
        }
        if (barn) {
          k.slab(
            [
              [-1, 0],
              [1, 0],
              [1, 1.9],
              [-1, 1.9],
            ],
            0,
            0.07,
            { c: '#fff6ea', ink: wi },
          )
          k.slab(
            [
              [-0.86, 0.1],
              [0.86, 0.1],
              [0.86, 1.76],
              [-0.86, 1.76],
            ],
            0.07,
            0.09,
            { c: w, ink: wi, edge: 0, w: 0.6 },
          )
          for (const [a, b] of [
            [
              [-0.86, 0.1],
              [0.86, 1.76],
            ],
            [
              [0.86, 0.1],
              [-0.86, 1.76],
            ],
          ])
            k.seg([...a, 0.1], [...b, 0.1], '#fff6ea', 1.8)
          k.slab(rrect(0.8, 0.8, 0.05, 1, 0, 3.05), 0, 0.07, { c: '#fff6ea', ink: wi })
          // and a loft window and shutters on the back
          k.push().move(0, 0, -D).ry(Math.PI)
          k.slab(rrect(0.8, 0.8, 0.05, 1, 0, 3.05), 0, 0.07, { c: '#fff6ea', ink: wi })
          for (const x of [-0.9, 0.9])
            k.slab(rrect(0.75, 0.75, 0.05, 1, x, 1.2), 0, 0.07, { c: '#fff6ea', ink: wi })
          k.pop()
        } else {
          k.slab(
            [
              [0.35, 0],
              [1.05, 0],
              [1.05, 1.4],
              [0.35, 1.4],
            ],
            0,
            0.06,
            { c: '#a5642f', ink: '#5e3112' },
          )
          for (const x of [-0.85])
            k.slab(rrect(0.75, 0.8, 0.05, 1, x, 1.1), 0, 0.06, { c: '#c9edfb', ink: wi })
          k.push()
            .move(W / 2, 0, -D / 2)
            .ry(Math.PI / 2)
          k.slab(rrect(0.75, 0.8, 0.05, 1, 0, 1.1), 0, 0.06, { c: '#c9edfb', ink: wi })
          k.pop()
          // and the two walls behind, since the view turns
          k.push()
            .move(-W / 2, 0, -D / 2)
            .ry(-Math.PI / 2)
          k.slab(rrect(0.75, 0.8, 0.05, 1, 0, 1.1), 0, 0.06, { c: '#c9edfb', ink: wi })
          k.pop()
          k.push().move(0, 0, -D).ry(Math.PI)
          for (const x of [-0.8, 0.8])
            k.slab(rrect(0.75, 0.8, 0.05, 1, x, 1.1), 0, 0.06, { c: '#c9edfb', ink: wi })
          k.pop()
          k.box(-0.8, H + 0.6, -D * 0.7, 0.5, 1.5, 0.5, { c: '#d0644a', ink: '#5d2114' })
        }
      }),
    HOUSE = [
      house('#ffe9b8', '#7a5a2c', '#d0644a', '#5d2114'),
      house('#fff1d2', '#8a6a45', '#5b9fc9', '#1f4a6b'),
      house('#f6c3c9', '#7a2c44', '#4fb0a6', '#174b48'),
    ],
    BARN = house('#cf4f41', '#5d1a14', '#7d8794', '#333c48', 1)
  /* ---- shadows past the reach of the real ones: painted on the grass, falling the same way ---- */
  const SX = -SUN[0] / SUN[1],
    SZ = -SUN[2] / SUN[1]
  const shade = (x, z, r, h) => {
    if (far(x, z) < 43) return
    const p = [],
      l = h * 0.9,
      a = Math.atan2(SZ, SX)
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * 6.283,
        u = Math.cos(t) * (r + l * 0.32) + l * 0.42,
        v = Math.sin(t) * r
      p.push([x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v])
    }
    at(x, z).floor(p, 0.03, '#7f9a6b')
  }
  const block = (x, z, r) => {
    if (far(x, z) < 47) town.solids.push({ x, z, r })
  }
  const wet = (x, z, m) => x > bankL(z) - m && x < bankR(z) + m,
    taken = []
  // nothing grows on a shop's doorstep
  const doorstep = (x, z, m) =>
    Object.values(town.stalls).some(({ stand: [u, v] }) => Math.hypot(x - u, z - v) < 2.6 + m)
  const open = (x, z, m) =>
    !wet(x, z, m + 0.5) &&
    !doorstep(x, z, m) &&
    !town.onRoad(x, z, m) &&
    !taken.some((t) => Math.hypot((x - t[0]) / (t[2] + m), (z - t[1]) / (t[3] + m)) < 1) &&
    !(far(x, z) < 44 && town.solids.some((o) => gap(o, x, z) < m))
  /* ---- the patchwork: a loose net thrown over the land; each letter is what grows in that part of it ---- */
  const X = (i, j) =>
      -88 + 15.6 * i + 3 * Math.sin(j * 1.3 + i * 0.7) + 1.6 * Math.sin(j * 0.6 + 2),
    Z = (i, j) => -88 + 15.6 * j + 3 * Math.sin(i * 1.7 + j * 0.5 + 1) + 1.6 * Math.sin(i * 0.8)
  const MAP = [
    'PPPWPWWPPPPP',
    'PPWgWPWWsPWP',
    'PWwhWWWWgwWP',
    'WsWpwMWWlhgW',
    'WhsWM..MwsWP',
    'PlWs...Mowgw',
    'WgWM...M.olW',
    'WwlhM..Msg.W',
    'PWgwlMwWMhwW',
    'PPsWgpMMgWlP',
    'PPWhwWsWMWPP',
    'PPPPWPWPWPPP',
  ]
  const COL = {
    wheat: ['#f6cf62', '#e8b94c', '#a8751c'],
    lav: ['#b195e8', '#8f73cf', '#4a3470'],
    green: ['#86cf6c', '#63b158', LF],
    plough: ['#c89560', '#ab7743', '#6e4420'],
  }
  const field = (i, j, ch) => {
    const c = [
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
        [i, j],
      ].map((p) => [X(...p), Z(...p)]),
      cx = c.reduce((s, p) => s + p[0] / 4, 0),
      cz = c.reduce((s, p) => s + p[1] / 4, 0)
    if (Math.hypot(cx - 6, cz - 6) > 90) return
    const turn = q() < 0.5 ? 0 : 1,
      B = (s, t) => {
        if (turn) [s, t] = [t, 1 - s]
        const m = 0.085,
          u = m + s * (1 - 2 * m),
          v = m + t * (1 - 2 * m),
          L = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
        return L(L(c[0], c[1], u), L(c[3], c[2], u), v)
      }
    const ok = (s, t, m = 0.4) => open(...B(s, t), m)
    // a soil or grass patch, cut in a net so it can leave out what the river and the roads take
    const patch = (s0, s1, t0, t1, col, line) => {
      const n = 6,
        m = 6,
        S = (k) => s0 + ((s1 - s0) * k) / n,
        T = (k) => t0 + ((t1 - t0) * k) / m,
        use = (a, b) =>
          a >= 0 &&
          b >= 0 &&
          a < n &&
          b < m &&
          [
            [a, b],
            [a + 1, b],
            [a + 1, b + 1],
            [a, b + 1],
          ].every(([u, v]) => ok(S(u), T(v), 0.3))
      for (let a = 0; a < n; a++)
        for (let b = 0; b < m; b++) {
          if (!use(a, b)) continue
          const p = [B(S(a), T(b)), B(S(a + 1), T(b)), B(S(a + 1), T(b + 1)), B(S(a), T(b + 1))],
            K = at(...p[0])
          K.floor(p, 0.012, col)
          if (line)
            for (const [d, e, u, v] of [
              [-1, 0, 0, 3],
              [1, 0, 1, 2],
              [0, -1, 0, 1],
              [0, 1, 3, 2],
            ])
              if (!use(a + d, b + e))
                K.seg([p[u][0], 0.018, p[u][1]], [p[v][0], 0.018, p[v][1]], line, 0.8)
        }
    }
    // rows standing up from the ground
    const rows = (s0, s1, t0, t1, n, h, col, seg = 5) => {
      for (let r = 0; r < n; r++) {
        const a = t0 + ((t1 - t0) * (r + 0.12)) / n,
          b = t0 + ((t1 - t0) * (r + 0.88)) / n
        for (let k = 0; k < seg; k++) {
          const u = s0 + ((s1 - s0) * k) / seg,
            v = s0 + ((s1 - s0) * (k + 1)) / seg
          if (
            ![
              [u, a],
              [v, a],
              [u, b],
              [v, b],
            ].every((p) => ok(...p, 0.35))
          )
            continue
          const P = (s, t, y) => {
              const p = B(s, t)
              return [p[0], y, p[1]]
            },
            m = (a + b) / 2,
            e = (b - a) * 0.22,
            K = at(...B(u, a)),
            top = r % 2 ? col[0] : col[1]
          const f = [
            P(u, a, 0),
            P(v, a, 0),
            P(u, m - e, h),
            P(v, m - e, h),
            P(u, m + e, h),
            P(v, m + e, h),
            P(u, b, 0),
            P(v, b, 0),
          ]
          K.solid(
            f,
            turnOf(f, [
              [2, 3, 5, 4],
              [0, 1, 3, 2],
              [4, 5, 7, 6],
              [0, 2, 4, 6],
              [1, 7, 5, 3],
            ]),
            { flat: 1, c: (g) => (g === 0 ? top : col[1]) },
          )
          K.seg(f[0], f[1], col[2], 0.5)
          K.seg(f[6], f[7], col[2], 0.5)
          if (h > 0.2) {
            K.seg(f[2], f[3], col[2], 0.35)
            K.seg(f[4], f[5], col[2], 0.35)
          }
        }
      }
    }
    const dots = (st, s0, s1, t0, t1, n, m, k = 1) => {
      for (let a = 0; a < n; a++)
        for (let b = 0; b < m; b++) {
          const s = s0 + ((s1 - s0) * (a + 0.5)) / n,
            t = t0 + ((t1 - t0) * (b + 0.5)) / m
          if (ok(s, t, 0.4)) stamp(st, B(s, t)[0], 0, B(s, t)[1], q() * 6, k * (0.9 + q() * 0.2))
        }
    }
    const line = (s0, t0, s1, t1) => {
      const n = 8
      for (let k = 0; k < n; k++) {
        const a = B(s0 + ((s1 - s0) * (k + 0.5)) / n, t0 + ((t1 - t0) * (k + 0.5)) / n)
        if (open(...a, 0.7)) {
          at(...a).ball(a[0], 0.28, a[1], 0.62 + q() * 0.16, {
            c: pick(G.slice(0, 2)),
            ink: LF,
            n: 7,
            m: 4,
            sy: 0.95,
            w: 0.85,
          })
          block(...a, 0.7)
        }
      }
    }
    const parts =
      ch === 'w'
        ? pick([[1], [1], [0.5, 0.5]])
        : ch === 'g'
          ? [1 / 3, 1 / 3, 1 / 3]
          : ch === 'l'
            ? [0.75, 0.25]
            : ch === 'p'
              ? [0.5, 0.5]
              : [1]
    if ('wglp'.includes(ch)) {
      let t = 0
      parts.forEach((f, k) => {
        const a = t + (k ? 0.02 : 0),
          b = t + f - (k < parts.length - 1 ? 0.02 : 0)
        t += f
        const n = Math.max(2, Math.round(f * 12))
        if (ch === 'w') {
          patch(0, 1, a, b, '#d9ae52', '#a8751c')
          if (k === 1) {
            for (let i = 0; i < 10; i++) {
              const s = 0.08 + q() * 0.84,
                u = a + (b - a) * (0.1 + q() * 0.8)
              if (ok(s, u, 0.6)) {
                stamp(STOOK, B(s, u)[0], 0, B(s, u)[1], q() * 6)
                block(...B(s, u), 0.45)
              }
            }
          } else rows(0.02, 0.98, a + 0.01, b - 0.01, n, 0.42, COL.wheat)
        }
        if (ch === 'l') {
          patch(0, 1, a, b, k ? '#d9ae52' : '#a9c48a', k ? '#a8751c' : LF)
          rows(0.02, 0.98, a + 0.01, b - 0.01, k ? 3 : 9, 0.36, k ? COL.wheat : COL.lav)
        }
        if (ch === 'g') {
          patch(0, 1, a, b, '#b98a55', '#6e4420')
          if (k === 0) dots(CAB, 0, 1, a, b, 12, 4, 1.3)
          else if (k === 1) rows(0.02, 0.98, a + 0.01, b - 0.01, 4, 0.3, COL.green)
          else dots(SUNF, 0, 1, a, b, 12, 4, 1.15)
        }
        if (ch === 'p') {
          patch(0, 1, a, b, k ? '#a5cf7c' : '#b98a55', k ? LF : '#6e4420')
          rows(0.02, 0.98, a + 0.01, b - 0.01, 7, k ? 0.22 : 0.13, k ? COL.green : COL.plough)
        }
      })
      if (q() < 0.8) line(0, -0.055, 1, -0.055)
      if (q() < 0.5) line(-0.055, 0, -0.055, 1)
    }
    if (ch === 'h') {
      patch(0, 1, 0, 1, '#cfd985', '#8fa34a')
      for (let i = 0; i < 9; i++) {
        const s = ((i % 3) + 0.5) / 3 + (q() - 0.5) * 0.12,
          t = (((i / 3) | 0) + 0.5) / 3 + (q() - 0.5) * 0.12,
          [x, z] = B(s, t)
        if (ok(s, t, 0.8)) {
          stamp(BALE, x, 0, z, q() * 6, 1.1)
          block(x, z, 0.65)
          shade(x, z, 0.5, 0.9)
        }
      }
      line(0, -0.055, 1, -0.055)
    }
    if (ch === 's') {
      patch(0, 1, 0, 1, '#b7e09a', '#6db56a')
      for (let i = 0; i < 8; i++) {
        const s = 0.1 + q() * 0.8,
          t = 0.1 + q() * 0.8,
          [x, z] = B(s, t)
        if (ok(s, t, 0.7)) {
          stamp(SHEEP[i % 2], x, 0, z, q() * 6, 1.15)
          block(x, z, 0.55)
        }
      }
      for (const [a, b, d, e] of [
        [0, 0, 1, 0],
        [1, 0, 1, 1],
        [1, 1, 0, 1],
        [0, 1, 0, 0],
      ]) {
        const n = 7
        for (let k = 0; k < n; k++) {
          const u = B(a + ((d - a) * k) / n, b + ((e - b) * k) / n),
            v = B(a + ((d - a) * (k + 1)) / n, b + ((e - b) * (k + 1)) / n)
          if (!open(...u, 0.3) || !open(...v, 0.3)) continue
          block((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 0.85)
          const K = at(...u)
          K.box(u[0], 0, u[1], 0.14, 0.7, 0.14, { c: '#d39351', ink: '#5e3112', w: 0.7, edge: 0 })
          for (const y of [0.28, 0.55])
            K.rod([u[0], y, u[1]], [v[0], y, v[1]], 0.045, 4, {
              c: '#d39351',
              ink: '#5e3112',
              w: 0.6,
            })
        }
      }
    }
    if (ch === 'o') {
      patch(0, 1, 0, 1, '#b0dd92', null)
      const f = pick(FRUIT)
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 4; b++) {
          const s = (a + 0.5) / 4 + (q() - 0.5) * 0.03,
            t = (b + 0.5) / 4 + (q() - 0.5) * 0.03,
            [x, z] = B(s, t)
          if (ok(s, t, 1)) {
            stamp(f, x, 0, z, q() * 6, 1.05 + q() * 0.15)
            shade(x, z, 0.8, 1.8)
            block(x, z, 0.95)
          }
        }
      line(0, -0.055, 1, -0.055)
    }
    if ('WPM'.includes(ch)) {
      const n = ch === 'M' ? 6 : ch === 'W' ? 30 : 34
      const mine = []
      for (let k = 0, t = 0; k < n && t < n * 9; t++) {
        const [x, z] = B(-0.09 + q() * 1.18, -0.09 + q() * 1.18),
          s = ch === 'P' ? 0.95 + q() * 0.7 : 0.85 + q() * 0.65
        if (
          !open(x, z, 0.9 * s) ||
          mine.some(
            (m) => Math.hypot(m[0] - x, m[1] - z) < ((ch === 'M' ? 3.2 : 1.75) * (s + m[2])) / 2.2,
          )
        )
          continue
        if (far(x, z) < 35 && ch !== 'M') continue
        mine.push([x, z, s])
        k++
        const pn = ch === 'P' ? q() < 0.8 : q() < 0.14
        if (pn) stamp(PINE, x, 0, z, q() * 6, s * 1.05, s * 1.2)
        else
          stamp(
            (ch === 'M' || q() < 0.25 ? TREES : WOODS)[q() < 0.55 ? 0 : q() < 0.6 ? 1 : 2],
            x,
            0,
            z,
            q() * 6,
            s,
          )
        shade(x, z, 0.95 * s, 2.3 * s)
        block(x, z, 1.1 * s)
      }
    }
  }
  const turnOf = (p, f) => {
    // wind every face outwards
    const m = p.reduce((s, v) => s.map((t, i) => t + v[i] / p.length), [0, 0, 0])
    return f.map((l) => {
      const [a, b, c] = l.map((i) => p[i]),
        u = b.map((v, i) => v - a[i]),
        w = c.map((v, i) => v - a[i]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      return n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) + n[2] * (a[2] - m[2]) < 0
        ? l.slice().reverse()
        : l
    })
  }
  /* ---- hills, first, so nothing else grows through them ---- */
  const hill = (x, z, rx, rz, h, kind) => {
    taken.push([x, z, rx + 0.3, rz + 0.3])
    const K = at(x, z),
      n = 26,
      m = 6,
      pr = []
    for (let i = 0; i <= m; i++) {
      const a = ((i / m) * Math.PI) / 2
      pr.push([Math.cos(a), Math.sin(a) * h])
    }
    pr.unshift([1.0, -0.4])
    const c =
      kind === 'wheat'
        ? ['#f1c95c', '#e3b44a']
        : kind === 'vine'
          ? ['#8fcf74', '#79bf66']
          : ['#a5d48c', '#a5d48c']
    K.push().move(x, 0, z).size(rx, 1, rz)
    K.lathe(0, 0, 0, pr, n, {
      c: c[0],
      bands: pr.map((_, i) => c[i % 2]),
      ink: kind === 'wheat' ? '#8a5c17' : LF,
      w: 0.9,
    })
    K.pop()
    const Y = (u, v) => h * Math.sqrt(Math.max(0, 1 - u * u - v * v))
    if (kind)
      for (let r = 1; r < 9; r++) {
        const e = r / 9,
          p = []
        for (let i = 0; i <= 30; i++) {
          const a = (i / 30) * 6.283
          p.push([x + Math.cos(a) * e * rx, Y(e, 0) + 0.02, z + Math.sin(a) * e * rz])
        }
        K.path(p, kind === 'wheat' ? '#b98427' : '#4f9f57', 0.8)
      }
    else
      for (let i = 0; i < 26; i++) {
        const a = q() * 6.28,
          e = Math.sqrt(q()) * 0.9,
          u = Math.cos(a) * e,
          v = Math.sin(a) * e,
          X = x + u * rx,
          Z = z + v * rz,
          y = Y(u, v)
        K.path(
          [
            [X - 0.12, y + 0.17, Z],
            [X - 0.03, y, Z],
            [X, y + 0.21, Z],
            [X + 0.04, y, Z],
            [X + 0.14, y + 0.16, Z],
          ],
          '#6db56a',
          0.8,
        )
      }
    return (u, v) => [x + u * rx, Y(u, v), z + v * rz]
  }
  const grow = (H, list, st, s = 1) => {
    for (const [u, v, k = 1] of list) {
      const p = H(u, v)
      stamp(Array.isArray(st) ? pick(st) : st, p[0], p[1] - 0.08, p[2], q() * 6, s * k)
    }
  }
  {
    const H = hill(-12.7, -32, 6.4, 5.0, 1.9)
    grow(
      H,
      [
        [-0.72, 0.2, 0.8],
        [-0.55, -0.5, 0.9],
        [0.62, -0.45, 0.8],
      ],
      TREES,
    )
    town.solids.push({ x: -12.7, z: -32, r: 6.2 })
  }
  grow(
    hill(-42.9, -31.5, 9, 7, 5.5, 'vine'),
    [
      [-0.1, -0.15],
      [0.12, 0.02, 0.8],
      [-0.62, 0.3, 0.9],
      [0.6, -0.4],
    ],
    TREES,
  )
  grow(
    hill(-29.9, -48.4, 10, 8, 6.5),
    [
      [0, 0],
      [0.25, 0.1, 0.9],
      [-0.2, 0.2, 1.1],
      [-0.4, -0.1],
      [0.1, 0.45, 0.9],
      [-0.55, 0.4, 0.8],
      [0.5, 0.35],
    ],
    [PINE, TREES[0]],
    1.1,
  )
  grow(
    hill(-57.2, -4.2, 9, 8, 5.5, 'wheat'),
    [
      [0, 0, 1.1],
      [0.7, 0.3, 0.8],
    ],
    TREES,
  )
  grow(
    hill(31.2, -57.5, 7.5, 6.5, 4.6, 'wheat'),
    [
      [-0.1, 0.1],
      [0.16, -0.05, 0.9],
    ],
    TREES,
  )
  grow(
    hill(-15.6, -67.9, 11, 8, 7),
    [
      [0, 0],
      [0.3, 0.1],
      [-0.3, 0.2],
      [0.5, 0.4],
      [-0.5, 0.45],
      [0.05, 0.5],
    ],
    PINE,
    1.2,
  )
  grow(
    hill(58.5, -12, 9, 8, 5.2, 'vine'),
    [
      [0, -0.1],
      [0.2, 0.1, 0.9],
      [-0.6, -0.3],
    ],
    TREES,
  )
  grow(
    hill(72.8, 38.7, 9.5, 8, 6),
    [
      [0, 0, 1.1],
      [-0.3, 0.2],
      [0.3, 0.25, 0.9],
      [0.05, 0.5],
      [-0.55, 0.35, 0.8],
    ],
    TREES,
  )
  grow(
    hill(-61.1, 30.9, 9, 8, 5.5),
    [
      [0, 0.1],
      [0.35, 0.2, 0.9],
      [-0.35, 0.3],
    ],
    TREES,
  )
  grow(
    hill(54.6, 51.7, 9, 7, 4.6, 'wheat'),
    [
      [0, 0],
      [-0.6, 0.2, 0.8],
    ],
    TREES,
  )
  grow(
    hill(-37.7, 60.8, 9, 8, 5, 'vine'),
    [
      [0, 0, 1.1],
      [0.55, -0.3, 0.8],
    ],
    TREES,
  )
  grow(
    hill(52, -41.9, 9, 8, 6),
    [
      [0, 0],
      [0.3, 0.2],
      [-0.35, 0.1],
      [0, 0.5],
    ],
    [PINE, TREES[1]],
    1.1,
  )
  /* ---- farms ---- */
  const farm = (x, z, a, k, extra) => {
    taken.push([x, z, 5.6, 5])
    stamp(HOUSE[k], x, 0, z, a)
    block(...spotFrame(x, z, a).w(0, -1.6), 2.5)
    shade(x, z - 1.6, 2, 3.4)
    if (extra) {
      const f = spotFrame(x, z, a),
        [u, v] = f.w(-6.4, -0.4)
      taken.push([u, v, 4, 4.4])
      stamp(BARN, u, 0, v, a + 0.12)
      block(...spotFrame(u, v, a + 0.12).w(0, -3), 4)
      shade(u, v - 3, 2.8, 4.6)
    }
    for (const [u, v] of [
      [3.4, 0.6],
      [2.6, -4.4],
      [-3, -4.6],
    ]) {
      const p = spotFrame(x, z, a).w(u, v)
      {
        stamp(pick(TREES), p[0], 0, p[1], q() * 6, 0.85 + q() * 0.3)
        shade(...p, 0.9, 2)
        block(...p, 1.1)
      }
    }
    for (const [u, v] of [
      [-1.2, 2.6],
      [0.2, 3.2],
    ]) {
      const p = spotFrame(x, z, a).w(u, v)
      stamp(q() < 0.5 ? BALE : STOOK, p[0], 0, p[1], q() * 6)
      block(...p, 0.6)
    }
  }
  farm(-38.4, 21.2, 1.25, 0, 1)
  farm(-26.7, -29.6, 0.4, 2)
  farm(60.5, 17.2, 0.15, 1, 1)
  farm(43.6, -26.9, 0.1, 0)
  farm(-3.9, 49.8, 1.3, 2, 1)
  farm(-44.2, -16.7, 0.2, 1)
  farm(22.1, -74.4, 0.2, 0)
  farm(26, 63.4, 0.35, 1)
  farm(-57.2, 47.8, 1.2, 0)
  farm(71.5, -23.7, 0.1, 2)
  // a duck pond by the pasture
  {
    const x = -34.5,
      z = 1.7
    taken.push([x, z, 3.6, 2.9])
    const p = [],
      r = []
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283,
        e = 0.86 + 0.16 * Math.sin(a * 2 + 1) + 0.06 * Math.sin(a * 5)
      p.push([x + Math.cos(a) * 3.1 * e, z + Math.sin(a) * 2.3 * e])
      r.push([x + Math.cos(a) * 3.45 * e, z + Math.sin(a) * 2.6 * e])
    }
    const K = at(x, z)
    K.floor(r, 0.014, '#8fc578')
    K.floor(p, 0.02, '#5fb8e2')
    K.path(
      p.map((v) => [v[0], 0.026, v[1]]),
      LF,
      0.8,
      true,
    )
    for (const [u, v, l] of [
      [-0.9, 0.4, 0.8],
      [0.7, -0.5, 0.6],
      [0.5, 0.9, 0.7],
      [-0.5, -0.9, 0.5],
    ])
      K.seg([x + u, 0.03, z + v], [x + u + l * 0.7, 0.03, z + v - l * 0.7], '#cdf0fb', 1)
    for (let i = 0; i < 7; i++) {
      const a = 2.4 + i * 0.13,
        u = x + Math.cos(a) * 3.1,
        v = z + Math.sin(a) * 2.3
      K.seg([u, 0, v], [u, 0.7 + q() * 0.4, v], '#4f9f57', 1.2)
    }
    for (const [u, v, s] of [
      [0.3, 0.1, 0.3],
      [-0.7, -0.3, 0.24],
      [-1.1, 0.2, 0.22],
    ]) {
      K.ball(x + u, 0.12, z + v, s * 0.8, {
        c: '#fffdf6',
        ink: '#6e7488',
        n: 7,
        m: 4,
        sy: 0.7,
        w: 0.7,
      })
      K.ball(x + u + 0.16, 0.3, z + v + 0.12, s * 0.5, {
        c: '#fffdf6',
        ink: '#6e7488',
        n: 6,
        m: 4,
        w: 0.6,
      })
    }
    town.solids.push({ x, z, r: 3.4 })
  }
  MAP.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch !== '.') field(i, j, ch)
    }),
  )
  // trees along the river and the roads, where the net left room
  for (let z = -86; z < 93; z += 3.4) {
    for (const s of [-1, 1]) {
      const x = (s < 0 ? bankL(z) - 1.7 : bankR(z) + 1.7) + (q() - 0.5) * 1.2 * s,
        zz = z + q() * 1.6
      if ((z > -26 && z < 33.5 && s < 0) || (z > -10.5 && z < 19)) continue
      if (q() < 0.62 && open(x, zz, 0.7)) {
        const k = 0.7 + q() * 0.4
        stamp(pick(TREES), x, 0, zz, q() * 6, k)
        shade(x, zz, 0.9 * k, 2 * k)
        block(x, zz, 1.1 * k)
      }
    }
  }
  // and a ring of woods round it all
  for (let i = 0; i < 380; i++) {
    const a = (i / 380) * 6.283 + q() * 0.02,
      r = 85 + q() * 15,
      x = 5 + Math.cos(a) * r,
      z = 5 + Math.sin(a) * r
    if (wet(x, z, 1.6) || town.onRoad(x, z, 1.2)) continue
    const s = 1.1 + q() * 0.8
    stamp(q() < 0.35 ? PINE : pick(WOODS), x, 0, z, q() * 6, s)
    shade(x, z, 0.95 * s, 2.3 * s)
  }
  // loose grass, bushes and flowers
  for (let i = 0; i < 700; i++) {
    const a = q() * 6.283,
      r = 29 + Math.sqrt(q()) * 62,
      x = 6 + Math.cos(a) * r,
      z = 6 + Math.sin(a) * r
    if (!open(x, z, 0.5)) continue
    const K = at(x, z)
    if (i % 5 === 0) {
      K.ball(x, 0.2, z, 0.3 + q() * 0.25, { c: pick(G), ink: LF, n: 6, m: 4, w: 0.75 })
    } else
      K.path(
        [
          [x - 0.12, 0.17, z],
          [x - 0.03, 0.01, z],
          [x, 0.21, z],
          [x + 0.04, 0.01, z],
          [x + 0.14, 0.16, z],
        ],
        '#6db56a',
        0.8,
      )
  }
  let tris = 0
  for (const c of cells.values()) {
    tris += c.tris
    const g = R.build(c)
    root.add(g)
  }
  return { root, tris, cells: cells.size, taken }
}
