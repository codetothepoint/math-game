import { C, frameAt, gap } from '../town/parts.js'
import { makeWild } from '../town/wild.js'
import { horse } from './beasts.js'
import { farMown } from './ground.js'
import { BRIDGE, MAP, PADDOCK, SPOTS, TENT, bank, before, farBank, onWay } from './land.js'
import { FAIR, fill } from './parts.js'
// The country round Fourfair (specs/design/world-04/fairgrounds/fourfair.md §3): a field of parked wagons and grazing horses to the
// south, woods to the north, wheat and pasture to the east, green country over the river, low hills behind, and far off in the
// south-east the lighthouse of Eulerwick. Far enough out that no screen ever shows the edge.

/** Fields: the middle, half as long and half as wide, how far turned, and what it is. */
export const FIELDS = [
  { x: 54, z: -13, w: 11, d: 8.4, a: -0.24, kind: 'wheat' },
  { x: 62, z: 11, w: 9.4, d: 7.6, a: 0.12, kind: 'wheat' },
  { x: 50, z: -37, w: 8.6, d: 7.4, a: 0.2, kind: 'wheat' },
  { x: 45.6, z: 6.4, w: 5, d: 7.4, a: 0.06, kind: 'pasture' },
  { x: 77, z: -24, w: 9, d: 8, a: 0.3, kind: 'pasture' },
  { x: -66, z: 14, w: 9, d: 7.4, a: 0.3, kind: 'wheat' },
  { x: -63, z: -16, w: 7.6, d: 6.6, a: -0.16, kind: 'pasture' },
].map((f) => ({ ...f, f: frameAt(f.x, f.z, f.a) }))
const inField = (x, z, m) => FIELDS.some((f) => gap({ ...f.f, w: f.w, d: f.d }, x, z) < m)
/** The wagons and the horses have a meadow of their own. */
const MEADOW = { x: 2, z: 45.5, w: 27, d: 9.6, a: 0.03 }
/** The lighthouse is a long way off, so it is drawn small: the picture has no other way to say how far. */
export const LIGHTHOUSE = { x: 56.5, z: 53, size: 0.5 }

const HILLS = [
  // x, z, how far across each way, how high, and what stands on it: [across, along, size]
  [-2, -66, 12, 9, 6.4, 'pine', [[0, 0], [0.3, 0.1], [-0.35, 0.2, 0.9], [0.55, 0.3], [-0.55, 0.35]]], // prettier-ignore
  [30, -62, 11, 9, 6, 'mix', [[0, 0], [-0.4, 0.2], [0.35, 0.25, 0.9]]], // prettier-ignore
  [-29.5, -65, 12, 9, 7, 'pine', [[0, 0], [0.25, 0.1, 0.9], [-0.3, 0.2, 1.1], [0.5, 0.35], [-0.5, 0.4]]], // prettier-ignore
  [-70, -60, 11, 9, 6, 'mix', [[0, 0], [0.3, 0.2, 0.9], [-0.4, 0.1]]], // prettier-ignore
  [-80, -8, 10, 9, 5.4, 'mix', [[0, 0], [0.35, 0.2, 0.9], [-0.35, 0.3]]], // prettier-ignore
  [-76, 38, 11, 9, 6, 'mix', [[0, 0], [0.4, 0.1], [-0.2, 0.4]]], // prettier-ignore
  [-27, 73, 11, 9, 5.6, 'mix', [[0, 0], [0.4, 0.3, 0.8], [-0.4, 0.1]]], // prettier-ignore
  [2, 75, 12, 9, 5.2, 'mix', [[0, 0], [0.4, 0.2, 0.9], [-0.45, 0.1]]], // prettier-ignore
  [34, 76, 11, 9, 5, 'mix', [[0, 0, 1.1], [0.5, -0.1, 0.8]]], // prettier-ignore
  [84, 26, 10, 9, 5.6, 'mix', [[0, 0.1], [0.35, 0.2, 0.9]]], // prettier-ignore
  [82, -46, 11, 9, 6.6, 'pine', [[0, 0], [0.3, 0.3], [-0.4, 0.2]]], // prettier-ignore
]
/** Woods: the middle of each, how far it goes each way, how many trees, and how many of them are pines. */
const WOODED = [
  ...[[-14, -42, 13, 6, 44, 0.5], [10, -43, 12, 6, 42, 0.4], [32, -44, 9, 6, 26, 0.4], [-32, -45, 7, 5, 22, 0.5]], // prettier-ignore
  ...[[-12, -82, 26, 7, 60, 0.6], [22, -80, 20, 8, 50, 0.5], [-54, -50, 7, 8, 24, 0.4], [-60, -34, 6, 5, 18, 0.3]], // prettier-ignore
  ...[[41, -25, 5, 5, 18, 0.2], [66, -56, 10, 8, 30, 0.5], [70, -8, 5, 6, 16, 0.2], [44, 21, 4, 5, 13, 0.2]], // prettier-ignore
  ...[[40, 48, 7, 6, 22, 0.2], [58, 28, 6, 4, 16, 0.2], [78, 66, 9, 7, 26, 0.2], [-36, 44, 6, 8, 26, 0.2]], // prettier-ignore
  ...[[8, 62, 14, 5, 34, 0.2], [-30, 57, 8, 5, 24, 0.3], [-60, 40, 6, 9, 22, 0.2], [-62, 0, 6, 5, 16, 0.2]], // prettier-ignore
  ...[[-30, 82, 20, 8, 46, 0.3], [24, 88, 22, 7, 46, 0.3], [94, 4, 8, 14, 36, 0.3], [-94, 18, 8, 16, 36, 0.3]], // prettier-ignore
  ...[[-92, -34, 8, 12, 34, 0.4], [-60, 78, 12, 9, 34, 0.3], [94, -26, 8, 10, 26, 0.4]], // prettier-ignore
]

export function buildCountry(R, town) {
  const q = (
      (s) => () =>
        (s = (s * 16807) % 2147483647) / 2147483647
    )(6007),
    wild = makeWild(R, q, { cell: 31 }),
    { at, stamp, TREES, WOODS, PINE, hill, grow, taken, pick, done } = wild
  const wet = (x, z, m) => x < bank(z) + m && x > farBank(z) - m,
    lawn = (x, z, m) => farMown(x, z) < m,
    // where nothing may stand: before what must be seen, and where the small games go
    kept = (x, z, m) =>
      lawn(x, z, m + 0.6) ||
      gap({ ...PADDOCK, w: 4.4, d: 3.2, a: 0 }, x, z) < m ||
      Math.hypot(x - SPOTS.ring.x, z - SPOTS.ring.z) < SPOTS.ring.r + 1.6 + m ||
      gap({ x: MEADOW.x, z: MEADOW.z, w: MEADOW.w, d: MEADOW.d, a: MEADOW.a }, x, z) < m ||
      [...Object.values(TENT), MAP].some((t) => Math.hypot(...before(t, 0, -3).map((v, i) => v - [x, z][i])) < 7 + m), // prettier-ignore
    open = (x, z, m) =>
      !wet(x, z, m + 0.6) &&
      !kept(x, z, m) &&
      !onWay(x, z, m + 0.4) &&
      !inField(x, z, m) &&
      !(Math.abs(x - (BRIDGE.x0 + BRIDGE.x1) / 2) < 7 + m && Math.abs(z - BRIDGE.z) < 3.4 + m) &&
      !taken.some((t) => Math.hypot((x - t[0]) / (t[2] + m), (z - t[1]) / (t[3] + m)) < 1) &&
      !(Math.hypot(x, z) < 56 && town.solids.some((o) => gap(o, x, z) < m)),
    // where somebody might come, a trunk or a bush is as solid as in town
    block = (x, z, r) => {
      if (x > -44 && x < 38 && z > -37 && z < 36) town.solids.push({ x, z, r })
    }
  // over the water from the landing it stays open, so that nothing hides the steamer
  taken.push([-57, -4, 6, 8])
  taken.push([LIGHTHOUSE.x, LIGHTHOUSE.z, 5.5, 5.5])

  for (const [x, z, rx, rz, h, kind, list] of HILLS)
    grow(hill(x, z, rx, rz, h), list, kind === 'pine' ? PINE : TREES, 1.1)
  for (const f of FIELDS) {
    taken.push([f.x, f.z, f.w * 0.9, f.d * 0.9])
    if (f.kind === 'wheat') wheat(at, f)
  }
  const { wagons, horses } = parked(wild, q)
  for (const f of FIELDS) if (f.kind === 'pasture') pasture(wild, f, horses, q)
  lighthouse(at(LIGHTHOUSE.x, LIGHTHOUSE.z))
  taken.push(...wagons)

  /* ---- woods, in clumps, with meadow between them ---- */
  const wood = (x, z, pine, s) => {
    const [r, s1] = [1.05 * s, s * (0.9 + q() * 0.25)]
    if (!open(x, z, r)) return
    if (q() < pine) stamp(PINE, x, -0.02, z, q() * 6, s1 * 1.05, s1 * 1.2)
    else stamp(pick(q() < 0.3 ? TREES : WOODS), x, -0.02, z, q() * 6, s1)
    taken.push([x, z, r * 0.9, r * 0.9])
    block(x, z, 1.1 * s)
  }
  for (const [x, z, a, b, n, pine] of WOODED)
    for (let i = 0; i < n * 1.3; i++) {
      const [t, r] = [q() * 6.283, Math.sqrt(q())]
      wood(x + Math.cos(t) * r * a, z + Math.sin(t) * r * b, pine, 0.85 + q() * 0.6)
    }
  // along both banks, here and there, but not where they would hide the river by the town
  for (let z = -92; z < 94; z += 3.1) {
    const w = z + q() * 1.6
    if (Math.abs(w + 4) > 30 && q() < 0.45) wood(bank(w) + 2 + q() * 2, w, 0.1, 0.75 + q() * 0.4)
    if (q() < 0.4) wood(farBank(w) - 2 - q() * 2, w, 0.1, 0.75 + q() * 0.4)
  }
  // and a ring of them round it all, but not before the lighthouse
  for (let i = 0; i < 390; i++) {
    const [a, r] = [(i / 390) * 6.283, 92 + q() * 16]
    wood(Math.cos(a) * r, Math.sin(a) * r, 0.4, 1.1 + q() * 0.7)
  }
  meadow({ wild, open, wet, kept, q, block })
  return done()
}

/** Softer grass in patches, flowers in drifts, tufts and bushes, all of it outside the fair's own mown grass. */
function meadow({ wild: { at, pick, G, taken }, open, wet, kept, q, block }) {
  let n = 0
  for (let i = 0; i < 190; i++) {
    const [t, r] = [q() * 6.283, 30 + Math.sqrt(q()) * 60],
      [x, z] = [Math.cos(t) * r, Math.sin(t) * r],
      [a, b] = [2.4 + q() * 4.4, 1.4 + q() * 2.4],
      m = Math.max(a, b)
    if (wet(x, z, a) || kept(x, z, m) || onWay(x, z, a) || inField(x, z, m)) continue
    const p = Array.from({ length: 22 }, (_, i) => {
      const u = (i / 22) * 6.283,
        e = 1 + 0.12 * Math.sin(u * 3 + x)
      return [x + Math.cos(u) * a * e, z + Math.sin(u) * b * e]
    })
    fill(at(x, z), p, -0.026 + n++ * 0.00003, i % 3 ? '#98cb7e' : '#bcdf98')
  }
  const cols = ['#ffffff', '#ffd45e', '#ff8fa8', '#b79df0', '#7fa8ea', '#e0564a']
  for (let i = 0; i < 1500; i++) {
    const [t, r] = [q() * 6.283, 8 + Math.sqrt(q()) * 80],
      [x, z] = [Math.cos(t) * r, Math.sin(t) * r]
    if (!open(x, z, 0.5)) continue
    const k = at(x, z),
      s = q()
    if (s < 0.5) {
      // a tuft
      for (const [u, v] of [[-0.1, 0.18], [0, 0.26], [0.1, 0.17]]) k.seg([x + u * 0.4, 0, z], [x + u, v, z], '#6db56a', 0.8) // prettier-ignore
    } else if (s < 0.9) {
      const c = cols[Math.floor((x * 0.07 + z * 0.11 + 20) % 6)]
      for (let j = 0; j < 5; j++) {
        const [u, v, h] = [x + (q() - 0.5) * 1.2, z + (q() - 0.5) * 0.9, 0.24 + q() * 0.14]
        k.seg([u, 0, v], [u, h, v], '#4f8a46', 0.7)
        k.ball(u, h + 0.03, v, 0.07, { c, ink: '#7a4a5a', n: 6, m: 3, w: 0.5 })
      }
    } else {
      k.ball(x, 0.26, z, 0.44, { c: G[1], ink: C.leafI, n: 8, m: 4 })
      k.ball(x + 0.36, 0.2, z + 0.12, 0.3, { c: pick(G), ink: C.leafI, n: 7, m: 3 })
      taken.push([x, z, 0.5, 0.5])
      block(x, z, 0.62)
    }
  }
}

/** Standing wheat, in long rows. */
function wheat(at, { w, d, f }) {
  const bank3 = (k, u0, u1, v, [top, side]) => {
      const p = (u, y, e) => {
          const [x, z] = f.w(u, v + e)
          return [x, y, z]
        },
        [e, n, h] = [0.46, 0.2, 0.55],
        o = [p(u0, -0.01, e), p(u1, -0.01, e), p(u1, h, n), p(u0, h, n), p(u1, h, -n), p(u0, h, -n), p(u1, -0.01, -e), p(u0, -0.01, -e)] // prettier-ignore
      k.solid(o, [[0, 1, 2, 3], [3, 2, 4, 5], [5, 4, 6, 7], [1, 6, 4, 2], [0, 3, 5, 7]], { flat: 1, c: (i) => (i === 1 ? top : side) }) // prettier-ignore
      for (const [i, j] of [[0, 1], [6, 7]]) k.seg(o[i], o[j], '#a8751c', 0.55) // prettier-ignore
      for (const [i, j] of [[2, 3], [4, 5]]) k.seg(o[i], o[j], '#a8751c', 0.4) // prettier-ignore
    },
    n = 5
  for (let v = 0.55 - d, j = 0; v < d - 0.3; v += 1.1, j++)
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [(2 * w * i) / n - w, (2 * w * (i + 1)) / n - w]
      bank3(at(...f.w((u0 + u1) / 2, v)), u0, u1, v, [j % 2 ? '#f6cf62' : '#e8b94c', '#d29f3a'])
    }
}

const COATS = [
  { coat: '#a5643a', mane: '#4a2a1c', ink: '#3a1a0c', nose: '#c98a5c' },
  { coat: '#f3e6cf', mane: '#c99a5c', ink: '#6e5030', nose: '#e6c9a4' },
  { coat: '#6d5148', mane: '#2c1d1a', ink: '#23130f', nose: '#94705f' },
  { coat: '#c8cdd4', mane: '#7c8494', ink: '#3a4150', nose: '#9aa1ae' },
]
/** The wagons they all came in, in two rows, and the horses that brought them. */
function parked({ make, stamp }, q) {
  const f = frameAt(MEADOW.x, MEADOW.z, MEADOW.a),
    tops = [
      ['#fff6e0', '#d9503a'],
      ['#fff6e0', '#2f9c93'],
      ['#fbe3a0', '#3f7fcb'],
      ['#fff6e0', '#8d63c9'],
    ].map(([top, body]) => make((k) => covered(k, top, body))),
    carts = ['#c8452f', '#4f9f57', '#e0a33a'].map((c) => make((k) => cart(k, c))),
    horses = COATS.flatMap((c) => [true, false].map((eats) => make((k) => horse(k, c, eats)))),
    wagons = []
  const put = (kind, u, v, a, r) => {
    const [x, z] = f.w(u, v)
    stamp(kind, x, 0, z, f.a + a, 1.12)
    wagons.push([x, z, r, r])
  }
  for (let i = 0; i < 9; i++) {
    const u = -21 + i * 4.3
    if (i !== 5) put(i % 3 === 2 ? carts[i % 3] : tops[i % 4], u, -3.6 + (q() - 0.5) * 0.5, (q() - 0.5) * 0.14, 1.7) // prettier-ignore
    if (i !== 2 && i < 8) put(i % 3 === 0 ? carts[(i + 1) % 3] : tops[(i + 2) % 4], u + 1.6, 3.4 + (q() - 0.5) * 0.5, Math.PI + (q() - 0.5) * 0.14, 1.7) // prettier-ignore
  }
  for (const [u, v, a, i] of [
    [-24.4, 5.6, 0.7, 0],
    [-17.6, 7.8, 2.2, 3],
    [18.6, -5.2, -0.6, 4],
    [22.4, -1.6, 1.1, 1],
    [20.2, 4.4, 2.6, 6],
    [24.4, 6.8, -1.9, 0],
    [15.8, 7.6, 0.4, 2],
    [-10, 8.4, -1.2, 5],
  ])
    // prettier-ignore
    put(horses[i], u, v, a, 1.1)
  return { wagons, horses }
}
const wheel = (k, x, z, r) => {
  k.push().move(x, r, z).ry((Math.sign(x) * Math.PI) / 2) // prettier-ignore
  const n = 12,
    at = (j, d) => [Math.cos((j / n) * 6.28319) * d, Math.sin((j / n) * 6.28319) * d]
  for (let i = 0; i < n; i++) k.slab([at(i, r - 0.1), at(i, r), at(i + 1, r), at(i + 1, r - 0.1)], -0.05, 0.05, { c: C.wood, ink: C.woodI, edge: 0, w: 0.7 }) // prettier-ignore
  for (let i = 0; i < 3; i++) {
    k.box(0, -r + 0.05, 0, 0.05, 2 * r - 0.1, 0.05, { c: C.wood, ink: C.woodI, edge: 0, w: 0.5 }) // prettier-ignore
    k.rz(1.0472)
  }
  k.ball(0, 0, 0, 0.09, { c: C.woodD, ink: C.woodI, n: 6, m: 4, w: 0.6 })
  k.pop()
}
const shafts = (k, z) => {
  for (const s of [-1, 1]) k.rod([s * 0.34, 0.5, z], [s * 0.3, 0.07, z + 1.5], 0.04, 5, { c: C.woodL, ink: C.woodI, w: 0.6 }) // prettier-ignore
}
/** A wagon with a canvas top on bows. Its shafts lie on the grass before it. */
function covered(k, top, body) {
  for (const [z, r] of [[0.85, 0.42], [-0.9, 0.52]]) for (const s of [-1, 1]) wheel(k, s * 0.86, z, r) // prettier-ignore
  k.box(0, 0.52, 0, 1.44, 0.52, 2.9, { c: body, ink: FAIR.ink, tc: '#6b3f24' })
  const n = 8,
    bow = (z, r) => Array.from({ length: n + 1 }, (_, i) => [-Math.cos((i / n) * Math.PI) * r, 1.0 + Math.sin((i / n) * Math.PI) * r * 1.24, z]), // prettier-ignore
    rows = [[1.62, 0.86], [0.8, 0.77], [0, 0.8], [-0.8, 0.77], [-1.62, 0.86]].map(([z, r]) => bow(z, r)), // prettier-ignore
    p = rows.flat(),
    f = []
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i
      f.push([a + 1, a, a + n + 1, a + n + 2])
    }
  k.solid(p, [...f, ...f.map((o) => [...o].reverse())], { c: top, flat: 1, smooth: 0 })
  k.solid(p, [...f, Array.from({ length: n + 1 }, (_, i) => n - i), Array.from({ length: n + 1 }, (_, i) => 4 * (n + 1) + i)], { shell: 1, ink: FAIR.ink, c: top }) // prettier-ignore
  k.face(bow(0, 0.7).map(([x, y]) => [x, y]), 1.3, '#6b3f24') // prettier-ignore
  for (const o of rows) k.path(o, '#8a6a45', 0.6)
  shafts(k, 1.4)
}
/** An open cart with hay in it. */
function cart(k, c) {
  for (const s of [-1, 1]) wheel(k, s * 0.84, -0.1, 0.56)
  k.box(0, 0.52, 0, 1.4, 0.44, 2.1, { c, ink: FAIR.ink, tc: '#6b3f24', top: 1.08 })
  for (const [x, y, z, r] of [[-0.3, 1.02, -0.5, 0.5], [0.34, 1.02, 0.1, 0.48], [-0.2, 1.04, 0.56, 0.46], [0.1, 1.3, -0.1, 0.42]]) k.ball(x, y, z, r, { c: y > 1.2 ? FAIR.hayL : FAIR.hay, ink: FAIR.hayI, n: 8, m: 4, sy: 0.72 }) // prettier-ignore
  shafts(k, 1)
}

/** Grass with a fence round it, and horses in it. */
function pasture({ at, stamp }, { w, d, f }, horses, q) {
  const p = [f.w(-w, -d), f.w(w, -d), f.w(w, d), f.w(-w, d)]
  fill(at(f.x, f.z), p, -0.02, '#b9de92')
  p.forEach((a, i) => {
    const b = p[(i + 1) % 4],
      n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9),
      on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    for (let j = 0; j < n; j++) {
      const [u, v] = [on(j / n), on((j + 1) / n)],
        k = at(...u)
      k.box(u[0], 0, u[1], 0.14, 0.8, 0.14, { c: C.white, ink: C.woodI, edge: 0, w: 0.7 })
      for (const y of [0.3, 0.62]) k.rod([u[0], y, u[1]], [v[0], y, v[1]], 0.045, 4, { c: C.white, ink: C.woodI, w: 0.6 }) // prettier-ignore
    }
  })
  for (let i = 0; i < 3; i++) {
    const [x, z] = f.w((i - 1) * w * 0.55 + (q() - 0.5), (q() - 0.5) * d * 1.1)
    stamp(horses[Math.floor(q() * 8)], x, 0, z, q() * 6, 1.05)
  }
}

/** Eulerwick's, white with red bands, on a green rise by the sea's end of the valley. */
function lighthouse(k) {
  const red = { c: FAIR.red, ink: FAIR.redI },
    white = { c: '#fffaf0', ink: FAIR.redI }
  k.push().move(LIGHTHOUSE.x, 0, LIGHTHOUSE.z).size(LIGHTHOUSE.size)
  k.lathe(0, 0, 0, [[6.4, -0.3], [5.2, 1], [3.2, 1.9], [1.2, 2.3]], 18, { c: '#a5d48c', ink: C.leafI }) // prettier-ignore
  const n = 5,
    r = (t) => 1.25 - 0.5 * t
  for (let i = 0; i < n; i++) k.cyl(0, 2 + i * 1.5, 0, r(i / n), r((i + 1) / n), 1.5, 14, i % 2 ? red : white) // prettier-ignore
  k.cyl(0, 9.5, 0, 1.15, 1.15, 0.16, 14, { c: '#5f7480', ink: '#26333c' })
  k.cyl(0, 9.66, 0, 0.6, 0.6, 1, 10, { c: '#ffe9a0', ink: '#26333c', round: false, edge: 0.5 })
  k.cyl(0, 10.66, 0, 0.82, 0.06, 0.7, 12, red)
  k.ball(0, 11.42, 0, 0.14, { c: FAIR.brass, ink: FAIR.brassI, n: 7, m: 4 })
  k.box(1.9, 1.5, 0.6, 1.8, 1.1, 1.5, white)
  k.push().move(1.9, 2.6, 0.6).ry(Math.PI / 2) // prettier-ignore
  k.slab([[-0.95, 0], [0.95, 0], [0, 0.8]], -1.05, 1.05, red) // prettier-ignore
  k.pop()
  k.pop()
}
