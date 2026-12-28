import { frameAt, gap } from '../town/parts.js'
import { makeWild } from '../town/wild.js'
import { BARN, COGS, PADDOCK, RIM, SPOTS, bank, farBank } from './land.js'
import { WHEEL, fill } from './parts.js'
import { onWay } from './ways.js'
// The country round Evenwheel (specs/design/world-04/cogsworth/evenwheel.md §3): woods to the north and west, an orchard in rows to the
// south-west, vegetables in rows by the river, low hills behind, and pasture over the water. Far enough out that no screen ever shows
// the edge.
const LF = '#23582d'

/** Where things grow in rows: the middle, half as long as the rows are and half as wide as all of them, how far turned, and what it is. */
export const FIELDS = [
  { x: -20.5, z: 40.2, w: 12.6, d: 8.2, a: 0.12, kind: 'orchard' },
  { x: 27, z: 36.6, w: 5, d: 3.9, a: -0.1, kind: 'lettuce' },
  { x: 12.6, z: 37.6, w: 6.6, d: 3.7, a: 0.06, kind: 'leeks' },
  { x: 12.8, z: 48.4, w: 6.2, d: 4.8, a: 0.1, kind: 'squash' },
  { x: 27, z: 47.6, w: 5.2, d: 4.9, a: -0.06, kind: 'beets' },
  { x: -52.6, z: 21, w: 8.6, d: 7.2, a: 0.34, kind: 'wheat' },
  { x: 60, z: 2.4, w: 8.6, d: 7, a: -0.26, kind: 'wheat' },
  { x: 59, z: 35, w: 7.4, d: 6.4, a: 0.2, kind: 'orchard' },
].map((f) => ({ ...f, f: frameAt(f.x, f.z, f.a) }))
/** Whether a place is in a field, or nearer than m to it. */
const inField = (x, z, m) => FIELDS.some((f) => gap(f, x, z) < m)
const HILLS = [
  // x, z, how far across each way, how high, and what stands on it: [across, along, size]
  [-58, -32, 11, 9, 6, 'mix', [[0, 0], [0.3, 0.2, 0.9], [-0.4, 0.1], [0, 0.5, 0.8]]], // prettier-ignore
  [-34, -56, 12, 9, 7, 'pine', [[0, 0], [0.25, 0.1, 0.9], [-0.3, 0.2, 1.1], [0.5, 0.35], [-0.5, 0.4]]], // prettier-ignore
  [-4, -60, 11, 9, 6, 'mix', [[0, 0], [-0.5, 0.2, 0.8], [0.4, 0.3]]], // prettier-ignore
  [22, -66, 10, 8, 6.4, 'pine', [[0, 0], [0.3, 0.1], [-0.3, 0.2]]], // prettier-ignore
  [-66, -2, 10, 9, 5, 'mix', [[0, 0], [0.35, 0.2, 0.9], [-0.35, 0.3]]], // prettier-ignore
  [66, -26, 11, 9, 6, 'mix', [[0, 0], [0.3, 0.2], [-0.35, 0.1], [0.1, 0.45, 0.9]]], // prettier-ignore
  [78, 20, 11, 9, 5.6, 'mix', [[0, 0.1], [0.35, 0.2, 0.9]]], // prettier-ignore
  [60, 58, 10, 8, 5, 'mix', [[0, 0, 1.1], [0.5, -0.3, 0.8]]], // prettier-ignore
  [-52, 52, 11, 9, 6, 'mix', [[0, 0], [0.4, 0.1], [-0.2, 0.4]]], // prettier-ignore
  [-6, 68, 11, 9, 5.4, 'mix', [[0, 0], [0.4, 0.3, 0.8], [-0.4, 0.1]]], // prettier-ignore
  [64, -66, 11, 9, 7, 'pine', [[0, 0], [0.3, 0.3], [-0.4, 0.2]]], // prettier-ignore
]
/** Woods: the middle of each, how far it goes each way, how many trees, and how many of them are pines. */
const WOODED = [
  ...[[-30, -36, 13, 6, 40, 0.5], [-8, -40, 12, 6, 40, 0.5], [13, -42, 9, 6, 26, 0.4], [-44, -22, 7, 9, 34, 0.4]], // prettier-ignore
  ...[[-46, 2, 6, 7, 22, 0.3], [-44, -42, 12, 9, 44, 0.6], [-74, -20, 10, 12, 40, 0.4], [-12, -76, 26, 7, 60, 0.6]], // prettier-ignore
  ...[[-41.5, 38, 5, 7, 20, 0.2], [-22, 58, 14, 7, 40, 0.2], [-70, 36, 10, 12, 40, 0.3], [-34, 78, 18, 8, 44, 0.3]], // prettier-ignore
  ...[[14, 62, 12, 6, 34, 0.2], [18, 82, 20, 8, 46, 0.3], [56, -16, 7, 6, 22, 0.2], [50, -50, 6, 6, 20, 0.5]], // prettier-ignore
  ...[[78, -8, 9, 10, 34, 0.3], [56, 18, 6, 5, 16, 0.2], [48, 50, 6, 9, 24, 0.2], [82, 46, 10, 14, 40, 0.3]], // prettier-ignore
  ...[[44, -76, 14, 8, 38, 0.6], [88, -36, 10, 12, 34, 0.4], [50, 78, 16, 8, 40, 0.3], [-4, 44, 4, 7, 16, 0.2]], // prettier-ignore
]

export function buildCountry(R, town) {
  const q = (
      (s) => () =>
        (s = (s * 16807) % 2147483647) / 2147483647
    )(5011),
    wild = makeWild(R, q),
    { at, make, stamp, G, TREES, WOODS, PINE, hill, grow, taken, pick, done } = wild
  const wet = (x, z, m) => x > bank(z) - m && x < farBank(z) + m,
    box = ({ x0, x1, z0, z1 }, x, z, m) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m,
    // where nothing may stand: on the cogs and in front of what must be seen, and where the small games go
    kept = (x, z, m) =>
      COGS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + RIM + 0.5 + m) ||
      Math.hypot(x, z) < 4 + m ||
      box(PADDOCK, x, z, m + 0.3) ||
      box({ x0: BARN.x - 11, x1: -11, z0: 2, z1: 15.5 }, x, z, m) ||
      box({ x0: 13, x1: 32, z0: -16, z1: 18 }, x, z, m) ||
      box({ x0: -20, x1: 17, z0: -22, z1: -13 }, x, z, m) ||
      Object.values(SPOTS).some((s) => Math.hypot(x - s.x, z - s.z) < (s.r ?? 1) + 1.2 + m) ||
      Object.values(town.stalls).some(({ stand: [u, v] }) => Math.hypot(x - u, z - v) < 3 + m),
    open = (x, z, m) =>
      !wet(x, z, m + 0.6) &&
      !kept(x, z, m) &&
      !onWay(x, z, m + 0.3) &&
      !inField(x, z, m) &&
      !taken.some((t) => Math.hypot((x - t[0]) / (t[2] + m), (z - t[1]) / (t[3] + m)) < 1) &&
      !(Math.hypot(x + 3, z) < 52 && town.solids.some((o) => gap(o, x, z) < m)),
    // where somebody might come, a trunk or a bush is as solid as in town
    block = (x, z, r) => {
      if (x > -42 && x < 36 && z > -36 && z < 33) town.solids.push({ x, z, r })
    }
  const inTown = (x, z) => Math.hypot(x + 2, z - 1) < 38
  // over the water from the landing it stays open, so that nothing hides the steamer from the usual view
  taken.push([48.5, 25, 8, 10])

  for (const [x, z, rx, rz, h, kind, list] of HILLS)
    grow(hill(x, z, rx, rz, h), list, kind === 'pine' ? PINE : TREES, 1.1)

  fields({ at, make, stamp, G, q, taken })

  /* ---- woods, in clumps, with meadow between them ---- */
  const wood = (x, z, pine, s) => {
    const [r, s1] = [1.05 * s, s * (0.9 + q() * 0.25)]
    if (!open(x, z, r) || (inTown(x, z) && Math.hypot(x + 2, z - 1) < 31)) return
    if (q() < pine) stamp(PINE, x, -0.02, z, q() * 6, s1 * 1.05, s1 * 1.2)
    else stamp(pick(q() < 0.3 ? TREES : WOODS), x, -0.02, z, q() * 6, s1)
    taken.push([x, z, r * 0.9, r * 0.9])
    block(x, z, 1.1 * s)
  }
  for (const [x, z, a, b, n, pine] of WOODED)
    for (let i = 0; i < n * 1.6; i++) {
      const [t, r] = [q() * 6.283, Math.sqrt(q())]
      wood(x + Math.cos(t) * r * a, z + Math.sin(t) * r * b, pine, 0.85 + q() * 0.6)
    }
  // along both banks, here and there, but not where they would hide the river by the town
  for (let z = -92; z < 94; z += 3.1) {
    const w = z + q() * 1.6
    if (Math.abs(w) > 32 && q() < 0.45) wood(bank(w) - 2 - q() * 2, w, 0.1, 0.75 + q() * 0.4)
    if (q() < 0.4 && (w < 2 || w > 36)) wood(farBank(w) + 2 + q() * 2, w, 0.1, 0.75 + q() * 0.4)
  }
  // and a ring of them round it all
  for (let i = 0; i < 420; i++) {
    const [a, r] = [(i / 420) * 6.283, 86 + q() * 16]
    wood(Math.cos(a) * r, Math.sin(a) * r, 0.4, 1.1 + q() * 0.7)
  }

  meadow({ at, open, wet, kept, q, pick, G, block })
  return done()
}

/** Softer grass in patches, flowers in drifts, tufts and bushes. */
function meadow({ at, open, wet, kept, q, pick, G, block }) {
  for (let i = 0; i < 110; i++) {
    const [t, r] = [q() * 6.283, 12 + Math.sqrt(q()) * 74],
      [x, z] = [Math.cos(t) * r - 2, Math.sin(t) * r],
      [a, b] = [2.4 + q() * 4.4, 1.4 + q() * 2.4]
    if (wet(x, z, a) || kept(x, z, Math.max(a, b)) || onWay(x, z, a) || inField(x, z, Math.max(a, b))) continue // prettier-ignore
    const p = Array.from({ length: 22 }, (_, i) => {
      const u = (i / 22) * 6.283,
        e = 1 + 0.12 * Math.sin(u * 3 + x)
      return [x + Math.cos(u) * a * e, z + Math.sin(u) * b * e]
    })
    at(x, z).floor(p, -0.018 + i * 0.00004, i % 3 ? '#98cb7e' : '#bcdf98')
  }
  for (let i = 0; i < 1250; i++) {
    const [t, r] = [q() * 6.283, 4 + Math.sqrt(q()) * 80],
      [x, z] = [Math.cos(t) * r - 2, Math.sin(t) * r]
    if (!open(x, z, 0.35)) continue
    const k = at(x, z)
    if (i % 9 === 0 && r > 26) {
      const r = 0.3 + q() * 0.25
      k.ball(x, 0.18, z, r, { c: pick(G), ink: LF, n: 6, m: 4, w: 0.75 })
      block(x, z, r)
    } else if (i % 9 < 3) {
      const c = ['#ffffff', '#ffd45e', '#ff9fb4', '#b79df0'][Math.floor(q() * 4)]
      for (let j = 0; j < 5; j++) {
        const [u, v] = [x + (q() - 0.5) * 1.3, z + (q() - 0.5) * 1.3]
        k.seg([u, 0, v], [u, 0.2, v], '#4f9f57', 0.7)
        k.ball(u, 0.24, v, 0.08, { c, ink: '#7a5a6a', n: 5, m: 3, w: 0.5 })
      }
    } else tuft(k, x, z)
  }
}
const tuft = (k, x, z) =>
  k.path(
    [[x - 0.12, 0.17, z], [x - 0.03, 0, z], [x, 0.21, z], [x + 0.04, 0, z], [x + 0.14, 0.16, z]], // prettier-ignore
    '#74ad5e',
    0.8,
  )

/** The orchard, the vegetables and the wheat, all in straight rows. */
function fields({ at, make, stamp, G, q, taken }) {
  const fruit = ['#e0453a', '#ff9a3d', '#fbd05a'].map((c) =>
      make((k) => {
        k.cyl(0, 0, 0, 0.15, 0.11, 0.8, 5, { c: '#a8693a', ink: '#5e3112', rim: 0 })
        k.ball(0, 1.3, 0, 0.86, { c: '#7cc468', ink: LF, n: 8, m: 5 })
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.2,
            h = 1.05 + (i % 3) * 0.26
          k.ball(Math.cos(a) * 0.79, h, Math.sin(a) * 0.79, 0.12, { c, ink: '#7a1f14', n: 5, m: 3, w: 0.6 }) // prettier-ignore
        }
      }),
    ),
    head = (c, d) =>
      make((k) => {
        k.ball(0, 0.16, 0, 0.3, { c: d, ink: LF, n: 7, m: 3, w: 0.65 })
        k.ball(0, 0.28, 0, 0.2, { c, ink: LF, n: 7, m: 4, w: 0.65 })
      }),
    leek = make((k) => {
      for (let i = 0; i < 5; i++) {
        const t = i * 1.257
        k.rod([0, 0.05, 0], [Math.cos(t) * 0.2, 0.62, Math.sin(t) * 0.2], 0.05, 4, { r1: 0.03, c: i % 2 ? '#5fae76' : '#83c78f', ink: LF, w: 0.6 }) // prettier-ignore
      }
    }),
    squash = make((k) => {
      for (const [u, v] of [[-0.3, 0.1], [0.28, 0.16], [0, -0.28]]) k.ball(u, 0.2, v, 0.24, { c: G[1], ink: LF, n: 6, m: 3, sy: 0.8, w: 0.6 }) // prettier-ignore
      k.ball(0.05, 0.26, 0.12, 0.23, { c: '#ffb52e', ink: '#7a4a0c', n: 8, m: 5, sy: 0.8, w: 0.7 })
    }),
    ROW = {
      lettuce: { of: [head('#c9efa0', '#8fd07a')], dx: 0.86, dz: 1.1 },
      beets: { of: [head('#a8476e', '#5fae5a')], dx: 0.86, dz: 1.1 },
      leeks: { of: [leek], dx: 0.72, dz: 1.06 },
      squash: { of: [squash], dx: 1.4, dz: 1.5 },
    }
  for (const { x, z, w, d, kind, f } of FIELDS) {
    taken.push([x, z, w + 1, d + 1])
    if (kind === 'wheat') {
      wheat(at, { w, d, f })
      continue
    }
    if (kind === 'orchard') {
      // each tree as far from the next as from the ones in the rows beside it
      let n = 0
      for (let v = 1.4 - d; v < d - 1; v += 2.94, n++)
        for (let u = 1.4 - w + (n % 2) * 1.7; u < w - 0.8; u += 3.4) {
          const [p, r] = f.w(u, v),
            earth = Array.from({ length: 10 }, (_, i) => [p + Math.cos(i * 0.628) * 0.78, r + Math.sin(i * 0.628) * 0.6]) // prettier-ignore
          fill(at(p, r), earth, -0.004, '#b9a06a')
          stamp(fruit[n % 3], p, 0, r, q() * 6, 0.95 + q() * 0.16)
        }
      continue
    }
    const { of, dx, dz } = ROW[kind],
      rows = Math.floor((2 * d) / dz)
    for (let j = 0; j < rows; j++) {
      const v = (j + 0.5) * dz - d,
        n = 4
      for (let i = 0; i < n; i++) {
        const [u0, u1] = [(2 * w * i) / n - w, (2 * w * (i + 1)) / n - w]
        bank3(at(...f.w((u0 + u1) / 2, v)), f, u0, u1, v, dz * 0.4, 0.12, ['#a87a4c', WHEEL.soil], WHEEL.soilI) // prettier-ignore
      }
      for (let u = 0.5 - w; u < w - 0.3; u += dx) {
        const [p, r] = f.w(u, v)
        stamp(of[0], p, 0.08, r, q() * 6, 0.95 + q() * 0.15)
      }
    }
  }
}
/** A long low bank, from u0 to u1 along a field and w to each side of v: earth for a row to stand in, or the wheat itself. */
function bank3(k, f, u0, u1, v, w, h, [top, side], ink) {
  const at = (u, y, e) => {
      const [x, z] = f.w(u, v + e)
      return [x, y, z]
    },
    n = w * 0.45,
    p = [at(u0, -0.01, w), at(u1, -0.01, w), at(u1, h, n), at(u0, h, n), at(u1, h, -n), at(u0, h, -n), at(u1, -0.01, -w), at(u0, -0.01, -w)] // prettier-ignore
  k.solid(p, [[0, 1, 2, 3], [3, 2, 4, 5], [5, 4, 6, 7], [1, 6, 4, 2], [0, 3, 5, 7]], { flat: 1, c: (i) => (i === 1 ? top : side) }) // prettier-ignore
  for (const [i, j] of [[0, 1], [6, 7]]) k.seg(p[i], p[j], ink, 0.55) // prettier-ignore
  if (h > 0.3) for (const [i, j] of [[2, 3], [4, 5]]) k.seg(p[i], p[j], ink, 0.4) // prettier-ignore
}
function wheat(at, { w, d, f }) {
  const n = 5
  for (let v = 0.55 - d, j = 0; v < d - 0.3; v += 1.1, j++)
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [(2 * w * i) / n - w, (2 * w * (i + 1)) / n - w]
      bank3(at(...f.w((u0 + u1) / 2, v)), f, u0, u1, v, 0.46, 0.55, [j % 2 ? '#f6cf62' : '#e8b94c', '#d29f3a'], '#a8751c') // prettier-ignore
    }
}
