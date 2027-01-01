import { C, frameAt, gap } from '../town/parts.js'
import { makeWild } from '../town/wild.js'
import { WATER, YAW, inland, onWay, seen } from './land.js'
import { COTTAGES } from './plants.js'
import { BRASS, EW, fill, seeded } from './parts.js'
// The country round Eulerwick (specs/design/world-04/compass-point/eulerwick.md §3): heath with gorse and sheep to the north, fields with
// hedges round them to the west, a pine wood to the south-west, and the open sea all along the other side, with a buoy, sails, rocks with
// seals on them and an island. Places are as the usual view shows them: so far to the right of the middle, and so far up.

const field = (r, u, w, d, a, kind) => {
  const [x, z] = seen(r, u)
  return { x, z, w, d, a: YAW + a, kind, f: frameAt(x, z, YAW + a) }
}
/** The middle of each, half as long and half as wide, how far turned, and what grows in it. */
export const FIELDS = [
  field(-76, 6, 11, 9, 0.2, 'wheat'),
  field(-101, 2, 11, 10, 0.12, 'pasture'),
  field(-76.5, -38, 10.5, 9, -0.1, 'greens'),
  field(-101, -40, 11.5, 11, -0.02, 'wheat'),
  field(-62, -62, 10, 9.4, 0.08, 'pasture'),
  field(-88, -66, 12, 10, 0.06, 'greens'),
  field(-126, 9, 10, 10, 0.1, 'greens'),
]
const inField = (x, z, m) => FIELDS.some((f) => gap({ ...f.f, w: f.w, d: f.d }, x, z) < m)
/** Pines: the middle of each clump as the view shows it, how far it goes each way, and how many. */
const PINES = [
  ...[[-38, -70, 13, 8, 44], [-12, -74, 15, 9, 54], [-24, -92, 24, 9, 74], [8, -90, 14, 9, 44]], // prettier-ignore
  ...[[38, -74, 8, 9, 24], [46, -94, 10, 10, 30], [-58, -90, 14, 9, 40], [-4, -61, 10, 3.5, 15]], // prettier-ignore
  ...[[16, -112, 30, 8, 60], [-36, -112, 24, 9, 54]], // prettier-ignore
]
/** Other trees, here and there. */
const WOODED = [
  ...[[-62, 24, 5, 4, 10], [-60, -19, 4, 2.6, 6], [-88, 22, 9, 4, 18], [-64, -11, 4, 3, 6], [-118, 22, 10, 6, 22]], // prettier-ignore
  ...[[-112, -62, 7, 9, 20], [-130, -44, 8, 12, 24], [-82, -88, 12, 7, 28], [-140, 8, 8, 14, 24], [-50, -50, 4, 3, 7]], // prettier-ignore
]

export function buildCountry(R, town) {
  const q = seeded(7013),
    wild = makeWild(R, q, { cell: 34 }),
    { at, make, stamp, TREES, WOODS, PINE, taken, pick, done } = wild,
    homes = COTTAGES.map(([r, u]) => seen(r, u)),
    open = (x, z, m) =>
      inland(x, z) > m + 0.9 &&
      !onWay(x, z, m + 0.5) &&
      !inField(x, z, m + 0.9) &&
      !homes.some(([u, v]) => Math.hypot(u - x, v - z) < 7.4 + m) &&
      !taken.some((t) => Math.hypot((x - t[0]) / (t[2] + m), (z - t[1]) / (t[3] + m)) < 1) &&
      !(Math.hypot(x, z) < 72 && town.solids.some((o) => gap(o, x, z) < m + 0.1)),
    // where somebody might come, a trunk is as solid as in town
    block = (x, z, r) => {
      if (Math.hypot(x, z) < 66) town.solids.push({ x, z, r })
    }
  for (const f of FIELDS) {
    if (f.kind === 'wheat') wheat(at, f)
    if (f.kind === 'greens') greens(wild, f, q)
    if (f.kind === 'pasture') fill(at(f.x, f.z), corners(f), -0.022, '#b9de92')
  }
  hedges(wild, q)
  flock(wild, q, open)
  water(wild)
  const wood = (x, z, kind, s) => {
    const r = (kind === PINE ? 0.9 : 1.05) * s
    if (!open(x, z, r)) return
    const s1 = s * (0.9 + q() * 0.25)
    stamp(kind, x, -0.03, z, q() * 6, s1, kind === PINE ? s1 * 1.25 : s1)
    taken.push([x, z, r * 0.86, r * 0.86])
    block(x, z, 1.05 * s)
  }
  for (const [list, kinds] of [
    [PINES, null],
    [WOODED, 1],
  ])
    for (const [r, u, a, b, n] of list)
      for (let i = 0; i < n * 1.35; i++) {
        const [t, e] = [q() * 6.283, Math.sqrt(q())]
        wood(...seen(r + Math.cos(t) * e * a, u + Math.sin(t) * e * b), kinds ? pick(q() < 0.35 ? TREES : WOODS) : PINE, 0.95 + q() * 0.6) // prettier-ignore
      }
  heath({ wild, make, open, q, block })
  turf({ wild, town, q })
  return done()
}
const corners = ({ w, d, f }, m = 0) => [f.w(-w - m, -d - m), f.w(w + m, -d - m), f.w(w + m, d + m), f.w(-w - m, d + m)] // prettier-ignore

/** Standing wheat, in long rows. */
function wheat(at, { w, d, f }) {
  const row = (k, u0, u1, v) => {
      const p = (u, y, e) => {
          const [x, z] = f.w(u, v + e)
          return [x, y, z]
        },
        o = [p(u0, -0.01, 0.5), p(u1, -0.01, 0.5), p(u1, 0.55, 0.24), p(u0, 0.55, 0.24), p(u1, 0.55, -0.24), p(u0, 0.55, -0.24), p(u1, -0.01, -0.5), p(u0, -0.01, -0.5)] // prettier-ignore
      k.solid(o, [[0, 1, 2, 3], [3, 2, 4, 5], [5, 4, 6, 7], [1, 6, 4, 2], [0, 3, 5, 7]], { flat: 1, c: (i) => (i === 1 ? '#f4d068' : '#dfae42') }) // prettier-ignore
      for (const [i, j] of [[0, 1], [2, 3], [4, 5]]) k.seg(o[i], o[j], '#a8751c', 0.5) // prettier-ignore
    },
    n = 3
  for (let v = 0.7 - d; v < d - 0.3; v += 1.25)
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [i, i + 1].map((j) => -w + 0.3 + ((w * 2 - 0.6) * j) / n),
        [x, z] = f.w((u0 + u1) / 2, v)
      row(at(x, z), u0, u1, v)
    }
}
/** Cabbages and lettuces by the row. */
function greens({ at, stamp, make }, { x, z, w, d, f }) {
  fill(at(x, z), corners({ w, d, f }), -0.022, '#b98f62')
  const heads = ['#7cc468', '#a3d977', '#8a6fb0'].map((c) =>
    make((k) => k.ball(0, 0.16, 0, 0.38, { c, ink: C.leafI, n: 6, m: 3, sy: 0.8, w: 0.7 })),
  )
  let j = 0
  for (let v = 1 - d; v < d - 0.5; v += 1.8, j++)
    for (let u = 1 - w; u < w - 0.5; u += 1.6) {
      const [a, b] = f.w(u, v)
      stamp(heads[j % 3], a, -0.02, b, u, 1 + ((u * 7) % 1) * 0.2)
    }
}
/** Round every field, with a gap to go in by: clipped, and uneven all the same. */
function hedges({ make, stamp, taken }, q) {
  const parts = ['#5aa552', '#4f9a50', '#68ae5c'].map((c) =>
    make((k) => k.soft(0, 0.46, 0, 0.95, 0.56, 0.5, 0.75, { c, ink: C.leafI, n: 8, m: 3, w: 0.9 })),
  )
  for (const f of FIELDS) {
    const p = corners(f, 1)
    p.forEach((a, i) => {
      const b = p[(i + 1) % 4],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.round(L / 1.6),
        turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
      for (let j = 0; j < n; j++) {
        if (i === 1 && Math.abs(j - n / 2) < 1.2) continue
        const t = (j + 0.5) / n,
          [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        if (onWay(x, z, 0.8)) continue
        stamp(parts[(j + i) % 3], x, -0.03, z, turn + (q() - 0.5) * 0.1, 1, 0.9 + q() * 0.3)
        taken.push([x, z, 0.9, 0.9])
      }
    })
  }
}

/** Sheep: round and white with dark faces, most of them eating. */
function flock({ make, stamp, taken }, q, open) {
  const dark = { c: '#4a4650', ink: '#17151c', w: 0.7 },
    sheep = [true, false].map((eats) =>
      make((k) => {
        for (const s of [-1, 1]) for (const v of [-0.24, 0.24]) k.cyl(s * 0.14, 0, v, 0.05, 0.05, 0.34, 5, { ...dark, rim: 0 }) // prettier-ignore
        k.soft(0, 0.54, 0, 0.32, 0.29, 0.46, 0.95, { c: '#fffaf0', ink: '#6b6258', n: 9, m: 5 })
        k.ball(0, 0.78, 0.12, 0.2, { c: '#fffaf0', ink: '#6b6258', n: 7, m: 4, w: 0.7 })
        const [y, v] = eats ? [0.2, 0.6] : [0.74, 0.56]
        k.rod([0, 0.6, 0.34], [0, y, v], 0.12, 6, dark)
        k.ball(0, y, v, 0.145, { ...dark, n: 7, m: 4, sz: 1.3 })
        for (const s of [-1, 1]) k.ball(s * 0.15, y + 0.07, v - 0.06, 0.055, { ...dark, n: 5, m: 3, sx: 1.6, w: 0.5 }) // prettier-ignore
      }),
    )
  const put = (x, z) => {
    stamp(sheep[q() < 0.66 ? 0 : 1], x, -0.02, z, q() * 6.28, 1 + q() * 0.14)
    taken.push([x, z, 0.8, 0.8])
  }
  for (const f of FIELDS) {
    if (f.kind !== 'pasture') continue
    for (let i = 0; i < 9; i++) put(...f.f.w((q() - 0.5) * f.w * 1.7, (q() - 0.5) * f.d * 1.7))
  }
  // and out on the heath, in threes and fours
  for (const [r, u] of [
    [-52, 33],
    [-66, 42],
    [-86, 36],
    [-104, 46],
    [-58, 50],
    [-44, 40],
    [-124, 40],
  ])
    // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const [x, z] = seen(r + (q() - 0.5) * 7, u + (q() - 0.5) * 5)
      if (open(x, z, 0.7)) put(x, z)
    }
}

/** Gorse, heather in low cushions, and flat stones in the grass, thick in the north and thin by the town. */
function heath({ wild: { stamp, taken, pick }, make, open, q, block }) {
  const bush = ['#4f8a46', '#5f9a4c'].map((c) =>
      make((k) => {
        k.ball(0, 0.36, 0, 0.56, { c, ink: C.leafI, n: 8, m: 4, sy: 0.9 })
        k.ball(0.5, 0.26, 0.1, 0.4, { c: '#5f9a4c', ink: C.leafI, n: 7, m: 4 })
        k.ball(-0.42, 0.24, 0.2, 0.36, { c, ink: C.leafI, n: 7, m: 3 })
        for (let i = 0; i < 8; i++) k.ball(Math.sin(i * 2.4) * (0.2 + (i % 3) * 0.17), 0.72 - (i % 3) * 0.12, Math.cos(i * 2.4) * (0.2 + (i % 3) * 0.17) + 0.06, 0.085, { c: i % 2 ? '#ffd23f' : '#ffe27a', ink: '#8f6a10', n: 4, m: 3, w: 0.4 }) // prettier-ignore
      }),
    ),
    heather = ['#b98ad0', '#d29be0', '#9a72b8'].map((c) =>
      make((k) => {
        k.ball(0, 0.06, 0, 0.5, { c, ink: '#5a3a70', n: 8, m: 3, sy: 0.5, w: 0.7 })
        k.ball(0.46, 0.04, 0.12, 0.34, { c: '#8fbf6a', ink: C.leafI, n: 7, m: 3, sy: 0.5, w: 0.6 })
      }),
    ),
    stone = make((k) => k.ball(0, 0.08, 0, 0.5, { c: '#e6ddc8', ink: '#8a7d63', n: 7, m: 3, sy: 0.5, sx: 1.3 })) // prettier-ignore
  const grow = (x, z, kind, r, s) => {
    if (!open(x, z, r * s)) return
    stamp(kind, x, -0.03, z, q() * 6.28, s)
    taken.push([x, z, r * s, r * s])
    block(x, z, r * s)
  }
  for (let i = 0; i < 260; i++) {
    const t = q(),
      [x, z] = seen(-36 - q() * 110, 20 + q() * 46),
      s = 0.8 + q() * 0.7
    if (t < 0.36) grow(x, z, pick(bush), 0.8, s)
    else if (t < 0.86) grow(x, z, pick(heather), 0.66, s * 1.1)
    else grow(x, z, stone, 0.62, s)
  }
  for (let i = 0; i < 70; i++) {
    const [x, z] = seen(-120 + q() * 168, -110 + q() * 78)
    grow(x, z, q() < 0.5 ? pick(bush) : stone, 0.8, 0.8 + q() * 0.5)
  }
}

/** Softer grass in patches, tufts, and small flowers in drifts: in the town's own fields as well. */
function turf({ wild: { at, taken }, town, q }) {
  let n = 0
  for (let i = 0; i < 300; i++) {
    const [x, z] = i < 110 ? seen((q() - 0.5) * 110, (q() - 0.5) * 84) : seen(-130 + q() * 180, -110 + q() * 170), // prettier-ignore
      [a, b] = i < 110 ? [1.2 + q() * 2.4, 0.9 + q() * 1.5] : [2.6 + q() * 4.6, 1.6 + q() * 2.6],
      m = Math.max(a, b)
    if (inland(x, z) < m + 0.5 || onWay(x, z, m * 0.96 + 0.2) || inField(x, z, m)) continue
    const turn = q() * 3,
      p = Array.from({ length: 18 }, (_, i) => {
        const u = (i / 18) * 6.283,
          e = 1 + 0.13 * Math.sin(u * 3 + x) + 0.06 * Math.sin(u * 5 + z),
          [c, s] = [Math.cos(u) * a * e, Math.sin(u) * b * e]
        return [x + c * Math.cos(turn) - s * Math.sin(turn), z + c * Math.sin(turn) + s * Math.cos(turn)] // prettier-ignore
      })
    fill(at(x, z), p, -0.0262 + n++ * 0.00003, i % 3 ? '#9ace80' : '#b6dd97')
  }
  const cols = ['#ffffff', '#ffe27a', '#f7a8bb', '#b79df0', '#8fc4f0']
  for (let i = 0; i < 1500; i++) {
    const close = i < 800,
      [x, z] = close ? seen((q() - 0.5) * 116, (q() - 0.5) * 92) : seen(-120 + q() * 176, -100 + q() * 160) // prettier-ignore
    if (inland(x, z) < 0.5 || onWay(x, z, 0.5) || inField(x, z, 0.4)) continue
    if (taken.some((t) => Math.hypot(x - t[0], z - t[1]) < Math.min(t[2], t[3]) + 0.3)) continue
    if (town.solids.some((o) => gap(o, x, z) < 0.7)) continue
    const k = at(x, z)
    if (q() < 0.56) {
      for (const [u, v] of [[-0.1, 0.17], [0, 0.25], [0.1, 0.16]]) k.seg([x + u * 0.4, -0.02, z], [x + u + 0.05, v, z], '#6db56a', 0.8) // prettier-ignore
      continue
    }
    const c = cols[Math.floor(Math.abs(x * 0.09 + z * 0.13 + 30)) % 5]
    for (let j = 0; j < 4; j++) {
      const [u, v, h] = [x + (q() - 0.5) * 1.1, z + (q() - 0.5) * 0.9, 0.16 + q() * 0.12]
      k.seg([u, 0, v], [u, h, v], '#4f8a46', 0.7)
      k.ball(u, h + 0.02, v, 0.065, { c, ink: '#7a5a5a', n: 5, m: 3, w: 0.45 })
    }
  }
}

/* ---- out at sea ---- */
/** Where each thing is, and how big. */
export const OUT_AT_SEA = {
  buoy: seen(33, 51),
  rocks: seen(54, 40),
  island: seen(66, 84),
  sails: [[-18, 64, 0.9], [14, 73, 0.8], [66, 27, 1], [-52, 74, 0.7], [80, -6, 0.9], [42, 96, 0.6], [68, -44, 0.95]], // prettier-ignore
}
function water({ at }) {
  island(at(...OUT_AT_SEA.island), ...OUT_AT_SEA.island)
  rocks(at(...OUT_AT_SEA.rocks), ...OUT_AT_SEA.rocks)
  const hulls = [[EW.coral, EW.cream], [EW.teal, '#fffdf6'], [EW.yellow, '#ffe3d6'], [EW.blue, EW.cream]] // prettier-ignore
  OUT_AT_SEA.sails.forEach(([r, u, s], i) => {
    const [x, z] = seen(r, u)
    sail(at(x, z), x, z, s * 1.5, YAW + 0.9 + i * 1.3, ...hulls[i % 4])
  })
  buoy(at(...OUT_AT_SEA.buoy), ...OUT_AT_SEA.buoy)
}
const ring = (k, x, z, r, e = 1) => k.path(Array.from({ length: 22 }, (_, i) => [x + Math.cos(i * 0.2856) * r * e, WATER + 0.02, z + Math.sin(i * 0.2856) * r]), '#dff5fd', 1.5, true) // prettier-ignore
function sail(k, x, z, s, a, hull, cloth) {
  ring(k, x, z, 1.25 * s)
  k.push().move(x, WATER, z).ry(a).size(s) // prettier-ignore
  const rim = [[-0.34, -1], [-0.42, 0.1], [-0.28, 0.8], [0, 1.3], [0.28, 0.8], [0.42, 0.1], [0.34, -1]] // prettier-ignore
  k.plate(rim, -0.1, 0.34, { c: hull, tc: hull, ink: EW.ink })
  k.plate(rim.map(([u, v]) => [u * 0.8, v * 0.86]), 0.34, 0.37, { c: '#e6bd84', ink: C.woodI, edge: 0, w: 0.6 }) // prettier-ignore
  k.cyl(0, 0.3, 0.2, 0.05, 0.035, 2.7, 6, { c: C.woodL, ink: C.woodI, w: 0.8, rim: 0 })
  k.push().ry(Math.PI / 2)
  for (const [p, c] of [
    [[[0.02, 0.62], [1.1, 0.7], [0.5, 1.7], [0.02, 2.8]], cloth],
    [[[-0.3, 0.66], [-1.2, 0.56], [-0.3, 2.3]], hull],
  ]) k.slab(p.map(([u, v]) => [u, v]), 0.02, 0.06, { c, ink: EW.ink, edge: 0, w: 0.8 }) // prettier-ignore
  k.pop()
  k.pop()
}
function buoy(k, x, z) {
  ring(k, x, z, 1.1)
  k.push().move(x, WATER, z).rz(0.08) // prettier-ignore
  k.lathe(
    0,
    -0.2,
    0,
    [
      [0.5, 0],
      [0.72, 0.24],
      [0.72, 0.5],
      [0.44, 0.66],
    ],
    14,
    { c: EW.coral, ink: EW.coralI },
  )
  for (let i = 0; i < 3; i++) k.rod([Math.sin(i * 2.094) * 0.38, 0.44, Math.cos(i * 2.094) * 0.38], [Math.sin(i * 2.094) * 0.13, 1.7, Math.cos(i * 2.094) * 0.13], 0.05, 5, { c: EW.white, ink: EW.coralI, w: 0.8 }) // prettier-ignore
  k.lathe(
    0,
    0.84,
    0,
    [
      [0.2, 0],
      [0.16, 0.14],
      [0.05, 0.28],
    ],
    9,
    BRASS,
  )
  k.cyl(0, 1.66, 0, 0.18, 0.18, 0.1, 9, { c: EW.white, ink: EW.coralI })
  k.cyl(0, 1.76, 0, 0.11, 0.11, 0.24, 7, { c: '#ffe27a', ink: EW.brassI, w: 0.8 })
  k.cyl(0, 2, 0, 0.17, 0.02, 0.16, 8, { c: EW.coral, ink: EW.coralI, w: 0.8 })
  k.pop()
}
/** Five rocks in a row, and three seals who have come up to lie in the sun. */
function rocks(k, x, z) {
  const grey = ['#a4a6ae', '#8f929c', '#b9b7b6']
  for (const [i, [r, u, s]] of [
    [-6.4, 1, 1.1],
    [-3, 0.2, 1.5],
    [0.6, -0.6, 1.9],
    [4.2, 0.3, 1.4],
    [7, 1.1, 0.9],
  ].entries()) {
    const [a, b] = seen(r, u),
      [X, Z] = [x + a, z + b]
    ring(k, X, Z, s * 1.45, 1.1)
    k.ball(X, WATER - 0.1, Z, s, { c: grey[i % 3], ink: '#3a3c46', n: 9, m: 5, sy: 0.62, sx: 1.25, smooth: 0 }) // prettier-ignore
    k.ball(X - s * 0.3, WATER + s * 0.24, Z + s * 0.2, s * 0.6, { c: grey[(i + 1) % 3], ink: '#3a3c46', n: 8, m: 4, sy: 0.6, smooth: 0 }) // prettier-ignore
    if (i < 1 || i > 3) continue
    k.push().move(X, WATER + s * 0.5, Z).ry(YAW + [0.6, -0.5, 1.1][i - 1]) // prettier-ignore
    const fur = { c: ['#6f6a78', '#8a8190', '#5d5866'][i - 1], ink: '#231f2a' }
    k.tube([[0, 0.02, -0.9], [0, 0.14, -0.45], [0, 0.26, 0.1], [0, 0.6, 0.42]], 0.25, 8, { ...fur, r1: 0.25 }) // prettier-ignore
    k.ball(0, 0.74, 0.5, 0.24, { ...fur, n: 9, m: 6 })
    k.ball(0, 0.68, 0.7, 0.12, { c: '#d9cfd0', ink: '#231f2a', n: 7, m: 5, w: 0.6 })
    k.ball(0, 0.73, 0.81, 0.04, { c: '#231512', ink: '#120a08', n: 5, m: 4, w: 0.3 })
    for (const e of [-1, 1]) {
      k.ball(e * 0.12, 0.82, 0.66, 0.04, { c: '#120a08', ink: '#120a08', n: 5, m: 4, w: 0.2 })
      k.slab([[0, 0], [e * 0.42, -0.14], [e * 0.34, 0.06]], 0.1, 0.16, { ...fur, edge: 0, w: 0.6 }) // prettier-ignore
      k.solid([[0, 0.04, -0.86], [e * 0.34, 0.06, -1.24], [e * 0.06, 0.06, -1.2]], [[0, 1, 2], [2, 1, 0]], { ...fur, w: 0.6 }) // prettier-ignore
    }
    k.pop()
  }
}
/** Far out, and small: green on chalk, one white house with a light in its window, and three pines. */
function island(k, x, z) {
  const n = 22,
    rim = (r, y, e = 0) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 6.283,
        d = r * (1 + 0.12 * Math.sin(t * 2 + 1) + 0.07 * Math.sin(t * 5))
      return [x + Math.sin(t) * d * 1.5 + e, y, z + Math.cos(t) * d]
    }), // prettier-ignore
    rows = [rim(5.1, WATER - 0.1), rim(4.6, 0), rim(4.1, 1.2), rim(3.9, 1.4), rim(2, 2.1)],
    f = []
  ring(k, x, z, 6, 1.45)
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) f.push([j * n + i, j * n + ((i + 1) % n), (j + 1) * n + ((i + 1) % n), (j + 1) * n + i]) // prettier-ignore
  f.push(Array.from({ length: n }, (_, i) => 4 * n + i))
  k.solid(rows.flat(), f, { c: (i) => (i < n ? EW.chalkS : i < 2 * n ? EW.chalk : i < 3 * n ? '#8fc578' : '#a5d48c'), ink: '#5f7f5a' }) // prettier-ignore
  k.push().move(x - 1, 2, z + 0.4).ry(YAW + 0.3) // prettier-ignore
  k.box(0, 0, 0, 2.4, 1.3, 1.6, { c: EW.white, ink: EW.whiteI })
  k.push().ry(Math.PI / 2)
  k.slab(
    [
      [-1, 1.3],
      [1, 1.3],
      [0, 2.3],
    ],
    -1.35,
    1.35,
    { c: EW.coral, ink: EW.coralI },
  )
  k.pop()
  k.box(0.7, 1.9, 0, 0.3, 0.8, 0.3, { c: EW.white, ink: EW.whiteI, w: 0.8 })
  for (const u of [-0.7, 0.7]) k.slab([[u - 0.2, 0.45], [u + 0.2, 0.45], [u + 0.2, 0.9], [u - 0.2, 0.9]], 0.79, 0.84, { c: '#ffe27a', ink: EW.whiteI, w: 0.7 }) // prettier-ignore
  k.slab([[-0.2, 0], [0.2, 0], [0.2, 0.85], [-0.2, 0.85]], 0.79, 0.84, { c: EW.sea, ink: EW.seaI, w: 0.7 }) // prettier-ignore
  k.pop()
  for (const [u, v, s] of [
    [2.6, -0.6, 1.1],
    [3.6, 0.5, 0.85],
    [-3.8, -0.4, 0.95],
  ]) {
    k.cyl(x + u, 1.5, z + v, 0.13, 0.1, 0.7, 5, { c: '#a8693a', ink: C.woodI, rim: 0 })
    for (const [r, y, h] of [[0.85, 0.5, 1.3], [0.6, 1.3, 1.2]]) k.cyl(x + u, 1.5 + y * s, z + v, r * s, 0.001, h * s, 8, { c: y > 1 ? '#5cab5c' : C.leafD, ink: C.leafI, rim: 0 }) // prettier-ignore
  }
}
