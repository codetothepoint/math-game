import * as THREE from 'three'
import { Kit } from '../../drawing/kit.js'
// Open country round a town: trees and hills stamped out from a few small shapes, kept in squares so that a phone only draws the
// squares it can see. q: the numbers that make no two alike. kit: a new kit in the world's own line
// and ink. cell: how wide a square is.
const LF = '#23582d'
export function makeWild(R, q, { kit = () => new Kit(), cell = 26 } = {}) {
  const root = new THREE.Group(),
    cells = new Map(),
    /** What stands where: [x, z, half as wide, half as deep]. */
    taken = [],
    pick = (a) => a[(q() * a.length) | 0]
  const at = (x, z) => {
    const k = Math.floor(x / cell) + ',' + Math.floor(z / cell)
    let c = cells.get(k)
    if (!c) cells.set(k, (c = kit()))
    return c
  }
  /* ---- shapes made once, and copied ---- */
  const make = (f) => {
    const k = kit()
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
    })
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
  /** Puts it all in the country. Nothing is added after this. */
  const done = () => {
    let tris = 0
    for (const c of cells.values()) {
      tris += c.tris
      const g = R.build(c)
      root.add(g)
    }
    return { root, tris, cells: cells.size, taken }
  }
  return { ...{ at, make, stamp, G, TREES, WOODS, PINE, hill, grow, taken, pick }, done }
}
