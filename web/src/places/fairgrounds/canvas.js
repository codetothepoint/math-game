import { Kit, disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { FAIR, cut } from './parts.js'
// What the four tents are made of, and the smaller ones (specs/design/world-04/fairgrounds/fourfair.md §3): canvas in panels that sags
// between its seams, a scalloped edge, walls in stripes, ropes and pegs, and a front with a flap to go in at.

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

/**
 * A roof. eave: the outline its edge follows, seam by seam, as [x, z], at height y. ridge(i, p): where the seam from there goes up
 * to, as [x, y, z]. A panel lies between each seam and the next, in turn in each of `cols`. swoop: how much it hangs between edge
 * and ridge (1 is straight); dip: how much between two seams. open: seams that are not joined up, for a roof that isn't closed.
 */
export function roof(k, { eave, y, ridge, cols, ink, swoop = 1.55, dip = 0.07, rows = 6 }) {
  const n = eave.length,
    tops = eave.map((p, i) => ridge(i, p)),
    along = (e, r, t, d) => {
      const [x, z] = mix(e, [r[0], r[2]], t)
      return [x, y + (r[1] - y) * t ** swoop - d * Math.sin(Math.PI * t), z]
    },
    all = [],
    faces = []
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      // the edge is pulled in a little between two seams
      mid = mix(eave[i], eave[j], 0.5).map((v, m) => v + ([tops[i], tops[j]][0][m * 2] - v) * dip * 0.35), // prettier-ignore
      point = tops[i].every((v, m) => Math.abs(v - tops[j][m]) < 1e-6),
      col = [
        [eave[i], tops[i], 0],
        [mid, mix(tops[i], tops[j], 0.5), dip],
        [eave[j], tops[j], 0],
      ],
      p = [],
      f = []
    for (let r = 0; r <= rows; r++) for (const [e, t, d] of col) p.push(along(e, t, r / rows, d))
    for (let r = 0; r < rows; r++)
      for (let u = 0; u < 2; u++) {
        const a = r * 3 + u
        if (point && r === rows - 1) f.push([a, a + 1, a + 4])
        else f.push([a, a + 1, a + 4, a + 3])
      }
    // wound so that it faces up
    const [a, b, c] = [p[f[0][0]], p[f[0][1]], p[f[0][2]]],
      up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0,
      out = up ? f : f.map((q) => [...q].reverse())
    k.solid(p, out, { c: cols[i % cols.length], flat: 1, smooth: 1 })
    const base = all.length
    all.push(...p)
    for (const q of out) faces.push(q.map((v) => v + base))
    k.path(Array.from({ length: rows + 1 }, (_, r) => mix(p[r * 3], [p[r * 3][0], p[r * 3][1] + 1, p[r * 3][2]], 0.008)), ink, 0.6) // prettier-ignore
  }
  // the line round all of it
  k.solid(all, faces, { shell: 1, ink, c: cols[0] })
  return tops
}

/** A scalloped edge along the same outline, hanging from height y: `each` scallops to a panel, `drop` deep. */
export function valance(k, { eave, y, cols, ink, each = 2, drop = 0.42, skip = () => false }) {
  eave.forEach((a, i) => {
    if (skip(i)) return
    const b = eave[(i + 1) % eave.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      w = L / each
    k.push()
      .move(a[0], y, a[1])
      .ry(Math.atan2(-(b[1] - a[1]), b[0] - a[0]))
    for (let j = 0; j < each; j++) {
      const p = [[j * w, 0.03]]
      for (let m = 0; m <= 6; m++) {
        const t = (m / 6) * Math.PI
        p.push([j * w + w / 2 - (Math.cos(t) * w) / 2, -drop * 0.45 - Math.sin(t) * drop * 0.55])
      }
      p.push([(j + 1) * w, 0.03])
      k.slab(p, -0.03, 0.03, { c: cols[(i * each + j) % cols.length], ink, edge: 0, w: 0.85 })
    }
    k.seg([0, 0.02, 0.04], [L, 0.02, 0.04], ink, 0.75)
    k.pop()
  })
}

/** Walls under an outline, in stripes, from the ground up to y. out: how much further out their foot is. skip(i): a side with none. */
export function walls(k, { line, y, cols, ink, each = 2, out = 0.12, skip = () => false }) {
  const [cx, cz] = line.reduce(([a, b], [x, z]) => [a + x / line.length, b + z / line.length], [0, 0]), // prettier-ignore
    foot = ([x, z]) => {
      const l = Math.hypot(x - cx, z - cz)
      return [x + ((x - cx) / l) * out, z + ((z - cz) / l) * out]
    }
  let n = 0
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    if (skip(i)) return
    for (let j = 0; j < each; j++, n++) {
      const [p, q] = [mix(a, b, j / each), mix(a, b, (j + 1) / each)],
        [u, v] = [foot(p), foot(q)]
      const pts = [[u[0], 0, u[1]], [v[0], 0, v[1]], [q[0], y, q[1]], [p[0], y, p[1]]] // prettier-ignore
      const face = (v[0] - u[0]) * (p[1] - cz) - (v[1] - u[1]) * (p[0] - cx) > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0] // prettier-ignore
      k.solid(pts, [face], { c: cols[n % cols.length], flat: 1 })
      k.seg(pts[0], pts[1], ink, 0.9)
      k.seg(pts[0], pts[3], ink, j ? 0.4 : 0.7)
    }
  })
}

/** Points all round: n of them, the first half a step from straight ahead (+z), so that the first panel faces front. */
export const ringOf = (r, n, z = 0, x = 0) =>
  Array.from({ length: n }, (_, i) => {
    const t = ((i - 0.5) / n) * Math.PI * 2
    return [x + Math.sin(t) * r, z + Math.cos(t) * r]
  })

/** Ropes from a roof's edge down to pegs. from: [x, y, z] on the edge; to: [x, z] on the ground. They are solid as far as a leg would catch them. */
export function guys({ slim, out }, f, list) {
  slim.push().move(f.x, f.y, f.z).ry(f.a)
  for (const [from, to] of list) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[2]],
      l = Math.hypot(dx, dz)
    slim.seg(from, [to[0], 0.12, to[1]], FAIR.ropeI, 1.35)
    slim.seg(from, [to[0], 0.12, to[1]], '#e8c48c', 0.7)
    slim.rod([to[0] - (dx / l) * 0.03, 0, to[1] - (dz / l) * 0.03], [to[0] + (dx / l) * 0.1, 0.26, to[1] + (dz / l) * 0.1], 0.045, 6, { c: C.wood, ink: C.woodI, w: 0.7 }) // prettier-ignore
    for (const t of [0.55, 1]) {
      const [x, z] = f.w(from[0] + dx * t, from[2] + dz * t)
      out.solids.push({ x, z, r: 0.2, of: f })
    }
  }
  slim.pop()
}

/** A turned pole in two colors that wind round it, with a ball on top. */
export function pole(
  k,
  x,
  z,
  h,
  { r = 0.085, c = FAIR.cream, d = FAIR.red, ink = FAIR.redI, ball = FAIR.brass, y = 0 } = {},
) {
  // prettier-ignore
  const n = Math.round(h / 0.34)
  for (let i = 0; i < n; i++)
    k.cyl(x, y + (h * i) / n, z, r, r, h / n, 8, { c: i % 2 ? c : d, ink, w: 0.75, rim: 0 })
  if (ball) k.ball(x, y + h + r * 1.1, z, r * 1.75, { c: ball, ink: FAIR.brassI, n: 10, m: 6, w: 0.75 }) // prettier-ignore
}

/** A name on two poles, over a way in or at the back. It stands on the plane. u: how far apart the poles are. */
export function nameOn(town, k, text, { v, u, y, w, h = 0.82, look, c, ink }) {
  for (const s of [-1, 1]) pole(k, s * u, v, y + h * 0.62, { d: c, ink })
  k.push().move(0, 0, v + 0.06)
  town.board(k, 0, y, 0, w, h, text, look)
  k.pop()
}

/**
 * The front of a tent, on the plane z = 0: a piece of canvas as wide as W and as high as H, back to `deep` behind it, with an
 * opening w wide and h high. One side of its flap is tied back; the other hangs, and is what swings aside as someone goes in.
 * inside(k): what can be seen in there.
 */
export function front(town, k, R, id, { W, H, w, h, deep = 0.5, cols, ink, trim, inside }) {
  const [a, b] = cols,
    way = opening(w, h)
  // the canvas, in upright stripes, with the opening cut out of the front of it only
  const n = Math.round(W / 0.5) | 1,
    s = W / n
  for (let i = 0; i < n; i++)
    k.box(-W / 2 + (i + 0.5) * s, 0, -deep / 2, s, H, deep, { c: i % 2 ? b : a, ink, edge: 0, w: 0.8 }) // prettier-ignore
  k.slab(opening(w + 0.34, h + 0.2), -0.02, 0.05, { c: trim, ink, w: 0.8 })
  k.face(way, 0.054, '#54291c')
  k.push().move(0, 0, 0.056)
  k.face([[-w / 2, 0], [w / 2, 0], [w * 0.3, 0.62], [-w * 0.3, 0.62]], 0, '#c98a4a') // prettier-ignore
  inside?.(k)
  k.pop()
  k.path(way.map((p) => [...p, 0.07]), ink, 0.85, true) // prettier-ignore
  // the side that is tied back: it hangs from the top, is caught at the tie, and falls open again
  k.push().move(0, 0, 0.09)
  const flap = [[0.05, h - 0.03], [w * 0.34, h * 0.86], [w / 2 + 0.04, h * 0.66], [w / 2 + 0.07, 0.03], [w * 0.36, 0.03], [w * 0.41, h * 0.3], [w * 0.4, h * 0.44], [w * 0.28, h * 0.62]] // prettier-ignore
  cut(k, flap, 0, 0.06, { c: a, ink })
  k.path([[w * 0.2, h * 0.86, 0.066], [w * 0.37, h * 0.6, 0.066], [w * 0.45, h * 0.42, 0.066]], ink, 0.4) // prettier-ignore
  k.path([[w * 0.45, h * 0.38, 0.066], [w * 0.44, h * 0.2, 0.066], [w * 0.43, 0.06, 0.066]], ink, 0.4) // prettier-ignore
  k.slab(rrect(w * 0.15, 0.09, 0.03, 2, w * 0.45, h * 0.4), 0.05, 0.1, { c: trim, ink, w: 0.6 })
  k.pop()
  // and the one that swings
  const hinge = k.P([-w / 2, 0, 0.1]),
    yaw = Math.atan2(-k.M[6], k.M[0]),
    d = new Kit()
  const cloth = [[0, 0.04], [w * 0.33, 0.04], [w * 0.29, h * 0.3], [w * 0.33, h * 0.62], [w * 0.46, h - 0.05], [w * 0.16, h * 0.86], [0, h * 0.66]] // prettier-ignore
  cut(d, cloth, 0, 0.055, { c: a, ink })
  d.path(
    [
      [w * 0.1, 0.06, 0.06],
      [w * 0.11, h * 0.4, 0.06],
      [w * 0.2, h * 0.84, 0.06],
    ],
    ink,
    0.4,
  )
  d.path(
    [
      [w * 0.22, 0.06, 0.06],
      [w * 0.2, h * 0.34, 0.06],
      [w * 0.3, h * 0.86, 0.06],
    ],
    ink,
    0.4,
  )
  d.slab([[0, 0.04], [w * 0.33, 0.04], [w * 0.318, 0.2], [0, 0.2]], 0.05, 0.075, { c: trim, ink, edge: 0, w: 0.5 }) // prettier-ignore
  const g = R.build(d, { cast: false, receive: false })
  g.position.set(...hinge)
  g.rotation.y = yaw
  town.out.root.add(g)
  town.out.doors[id] = { g, yaw, a: 0, to: 0 }
}
/** The outline of a way in to a tent: upright sides, and a top that comes to a point. */
const opening = (w, h) => [
  [-w / 2, 0],
  [w / 2, 0],
  [w / 2, h * 0.66],
  [w * 0.34, h * 0.86],
  [0, h],
  [-w * 0.34, h * 0.86],
  [-w / 2, h * 0.66],
]
/** A round finial with a rod for a flag. */
export function finial(k, x, y, z, s = 1) {
  k.lathe(x, y, z, [[0.2 * s, -0.1], [0.24 * s, 0], [0.1 * s, 0.1], [0.15 * s, 0.22], [0.1 * s, 0.34], [0.02, 0.4]], 10, { c: FAIR.brass, ink: FAIR.brassI, w: 0.8 }) // prettier-ignore
}
/** A round of colored paper, for the front of a table. */
export function rosette(k, x, y, z, r, c, ink) {
  k.slab(disc(r, 12, x, y), z, z + 0.03, { c, ink, edge: 0, w: 0.6 })
  k.face(disc(r * 0.55, 10, x, y), z + 0.034, FAIR.cream)
}
