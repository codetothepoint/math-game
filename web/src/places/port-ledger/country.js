import { makeWild } from '../town/wild.js'
import { gap } from '../town/parts.js'
import { ROAD, bank, farBank } from './land.js'
// The country round Port Myriad (specs/design/world-04/port-ledger/port-myriad.md §3): woods, wild meadow and low hills on both
// sides of the river, far enough out that no screen ever shows the edge. No fields: those are Octus Valley's.
const LF = '#23582d'
export function buildCountry(R, town) {
  const q = (
      (s) => () =>
        (s = (s * 16807) % 2147483647) / 2147483647
    )(7117),
    { at, stamp, G, TREES, WOODS, PINE, hill, grow, taken, pick, done } = makeWild(R, q)
  const far = (x, z) => Math.hypot(x - 12, z)
  const onRoad = (x, z, m) =>
    ROAD.some((a, i) => {
      const b = ROAD[i + 1]
      if (!b) return false
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 2.4 + m
    })
  const wet = (x, z, m) => x > farBank(z) - m && x < bank(z) + m
  // the quay, Counting House and Harbor Board on its ends, the yard, and what stands along the road
  const PARTS = [
      [-1, -37.5, 15.5, 37.5],
      [14, 22, 26, 37],
      [14, -36, 24, -22],
      [14, -21, 30.5, 22],
      [25.5, -17.5, 44, 1],
      [28, 0, 38, 12],
    ],
    inTown = (x, z, m) =>
      PARTS.some(([x0, z0, x1, z1]) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m)
  const open = (x, z, m) =>
    !wet(x, z, m + 0.6) &&
    !inTown(x, z, m) &&
    !onRoad(x, z, m) &&
    !taken.some((t) => Math.hypot((x - t[0]) / (t[2] + m), (z - t[1]) / (t[3] + m)) < 1) &&
    !(far(x, z) < 48 && town.solids.some((o) => gap(o, x, z) < m))
  // out here nobody comes near, but where they might, a trunk or a bush is as solid as in town
  const block = (x, z, r) => {
    if (x > -2 && x < 48 && Math.abs(z) < 43) town.solids.push({ x, z, r })
  }

  /* ---- hills, first, so nothing else grows through them ---- */
  for (const [x, z, rx, rz, h, st, list] of [
    [
      58,
      -34,
      10,
      8,
      5.5,
      TREES,
      [
        [0, 0],
        [0.3, 0.2, 0.9],
        [-0.4, 0.1],
        [0, 0.5, 0.8],
      ],
    ],
    [
      66,
      16,
      11,
      9,
      6,
      [PINE, TREES[0]],
      [
        [0, 0],
        [0.25, 0.1, 0.9],
        [-0.3, 0.2, 1.1],
        [0.5, 0.35],
        [-0.5, 0.4],
      ],
    ],
    [
      38,
      52,
      9,
      8,
      4.6,
      TREES,
      [
        [0, 0],
        [-0.5, 0.2, 0.8],
      ],
    ],
    [
      24,
      -62,
      10,
      8,
      6,
      PINE,
      [
        [0, 0],
        [0.3, 0.1],
        [-0.3, 0.2],
        [0.5, 0.4],
      ],
    ],
    [
      -54,
      -22,
      10,
      8,
      6,
      [PINE, TREES[2]],
      [
        [0, 0],
        [0.3, 0.2],
        [-0.35, 0.1],
        [0.1, 0.45, 0.9],
      ],
    ],
    [
      -60,
      26,
      11,
      9,
      5.5,
      TREES,
      [
        [0, 0.1],
        [0.35, 0.2, 0.9],
        [-0.35, 0.3],
      ],
    ],
    [
      -46,
      64,
      9,
      8,
      5,
      TREES,
      [
        [0, 0, 1.1],
        [0.5, -0.3, 0.8],
      ],
    ],
    [
      -48,
      -66,
      10,
      8,
      6,
      PINE,
      [
        [0, 0],
        [0.4, 0.1],
        [-0.2, 0.4],
      ],
    ],
    [
      86,
      -52,
      11,
      9,
      7,
      PINE,
      [
        [0, 0],
        [0.3, 0.3],
        [-0.4, 0.2],
      ],
    ],
  ])
    grow(hill(x, z, rx, rz, h), list, st, 1.1)

  /* ---- woods, in clumps, with meadow between them ---- */
  const wood = (x, z, pine, s) => {
    const [r, s1] = [1.05 * s, s * (0.9 + q() * 0.25)]
    if (!open(x, z, r)) return
    if (q() < pine) stamp(PINE, x, -0.02, z, q() * 6, s1 * 1.05, s1 * 1.2)
    else stamp(pick(q() < 0.3 ? TREES : WOODS), x, -0.02, z, q() * 6, s1)
    taken.push([x, z, r * 0.9, r * 0.9])
    block(x, z, 1.1 * s)
  }
  for (const [x, z, a, b, n, pine] of [
    ...[
      [44, 8, 7, 12, 34, 0.2],
      [41, -21, 8, 6, 26, 0.4],
      [30, 31, 15, 6, 40, 0.2],
      [26, -34, 14, 6, 38, 0.5],
    ],
    ...[
      [8, 40, 9, 8, 30, 0.2],
      [2, -44, 9, 9, 34, 0.6],
      [56, -4, 6, 5, 16, 0.2],
      [50, 34, 12, 9, 40, 0.3],
    ],
    ...[
      [74, -14, 9, 9, 30, 0.3],
      [42, -48, 14, 9, 44, 0.5],
      [14, 62, 16, 9, 44, 0.3],
      [80, 40, 12, 14, 40, 0.4],
    ],
    ...[
      [-37, -8, 5, 12, 34, 0.3],
      [-39, 14, 6, 9, 30, 0.2],
      [-42, -38, 9, 9, 38, 0.5],
      [-38, 40, 7, 10, 34, 0.3],
    ],
    ...[
      [-58, 2, 12, 9, 40, 0.4],
      [-66, -44, 14, 12, 44, 0.5],
      [-66, 50, 14, 12, 44, 0.4],
      [-34, 76, 10, 9, 30, 0.3],
    ],
    ...[
      [-32, -84, 14, 9, 34, 0.6],
      [6, -80, 14, 9, 40, 0.6],
      [60, -76, 18, 9, 44, 0.5],
      [44, 82, 22, 9, 50, 0.4],
    ],
  ])
    for (let i = 0; i < n * 1.6; i++) {
      const [t, r] = [q() * 6.283, Math.sqrt(q())]
      wood(x + Math.cos(t) * r * a, z + Math.sin(t) * r * b, pine, 0.85 + q() * 0.6)
    }
  // along both banks, here and there
  for (let z = -90; z < 92; z += 3.1) {
    const w = z + q() * 1.6
    if (Math.abs(w) > 39 && q() < 0.5) wood(bank(w) + 2 + q() * 2, w, 0.1, 0.75 + q() * 0.4)
    if (q() < 0.55) wood(farBank(w) - 2 - q() * 2, w, 0.1, 0.75 + q() * 0.4)
  }
  // and a ring of them round it all
  for (let i = 0; i < 420; i++) {
    const [a, r] = [(i / 420) * 6.283, 84 + q() * 16]
    wood(12 + Math.cos(a) * r, Math.sin(a) * r, 0.4, 1.1 + q() * 0.7)
  }

  /* ---- meadow: softer grass in patches, flowers in drifts, tufts and bushes ---- */
  for (let i = 0; i < 90; i++) {
    const [t, r] = [q() * 6.283, 20 + Math.sqrt(q()) * 66],
      [x, z] = [12 + Math.cos(t) * r, Math.sin(t) * r],
      [a, b] = [3 + q() * 5, 1.6 + q() * 2.6]
    if (wet(x, z, a) || inTown(x, z, a) || onRoad(x, z, b + 1)) continue
    at(x, z).floor(
      Array.from({ length: 22 }, (_, i) => {
        const u = (i / 22) * 6.283,
          e = 1 + 0.12 * Math.sin(u * 3 + x)
        return [x + Math.cos(u) * a * e, z + Math.sin(u) * b * e]
      }),
      -0.012 + i * 0.00005,
      i % 3 ? '#a5cf86' : '#c9e2a4',
    )
  }
  for (let i = 0; i < 900; i++) {
    const [t, r] = [q() * 6.283, 17 + Math.sqrt(q()) * 66],
      [x, z] = [12 + Math.cos(t) * r, Math.sin(t) * r]
    if (!open(x, z, 0.4)) continue
    const k = at(x, z)
    if (i % 7 === 0) {
      const r = 0.3 + q() * 0.25
      k.ball(x, 0.18, z, r, { c: pick(G), ink: LF, n: 6, m: 4, w: 0.75 })
      block(x, z, r)
    } else if (i % 7 < 3) {
      const c = ['#ffffff', '#ffd45e', '#ff9fb4', '#b79df0'][Math.floor(q() * 4)]
      for (let j = 0; j < 5; j++) {
        const [u, v] = [x + (q() - 0.5) * 1.3, z + (q() - 0.5) * 1.3]
        k.seg([u, 0, v], [u, 0.2, v], '#4f9f57', 0.7)
        k.ball(u, 0.24, v, 0.08, { c, ink: '#7a5a6a', n: 5, m: 3, w: 0.5 })
      }
    } else
      k.path(
        [
          [x - 0.12, 0.17, z],
          [x - 0.03, 0, z],
          [x, 0.21, z],
          [x + 0.04, 0, z],
          [x + 0.14, 0.16, z],
        ],
        '#74ad5e',
        0.8,
      )
  }
  return done()
}
