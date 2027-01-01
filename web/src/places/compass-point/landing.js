import { disc } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { BEACH, LANDING, SPOTS, WATER, sand, seen } from './land.js'
import { BRASS, EW, WHITE, seeded } from './parts.js'
// Eulerwick's landing (TS-43, TS-55; specs/design/world-04/compass-point/eulerwick.md §3): a stage from the sand out into the sea, level
// with both the way to it and the steamer's deck, and the arch over it. And the rock pool, and an old boat on the sand.

/** Two posts that gulls sit on: [x, how high, z, which way they look]. */
export const PERCHES = [
  [LANDING.x1 + 6.6, BEACH + 0.81, LANDING.z + LANDING.w - 0.14, 0.4],
  [LANDING.x1 + 9.8, BEACH + 0.81, LANDING.z - LANDING.w + 0.14, -0.7],
]

export function buildLanding(town) {
  const { zone, moor, out } = town,
    k = zone(),
    { z, w, x0, x1 } = LANDING,
    Y = BEACH,
    post = { c: C.woodD, ink: C.woodI, tc: C.woodL }
  k.box((x0 + x1) / 2, Y - 0.3, z, x0 - x1, 0.31, w * 2, { c: '#d9a566', ink: C.woodI, tc: '#e6bd84' }) // prettier-ignore
  for (let x = x1 + 0.42; x < x0; x += 0.42) k.seg([x, Y + 0.016, z - w], [x, Y + 0.016, z + w], '#a5743f', 0.5) // prettier-ignore
  const posts = [x1 + 3.4, x1 + 6.6, x1 + 9.8, x0 - 0.2]
  for (const s of [-1, 1]) {
    posts.forEach((x, i) => {
      const v = z + s * (w - 0.14)
      k.cyl(x, WATER - 1.4, v, 0.18, 0.18, 2.95, 8, post)
      k.cyl(x, Y + 0.72, v, 0.2, 0.2, 0.09, 8, { ...WHITE, w: 0.8 })
      out.solids.push({ x, z: v, r: 0.22 })
      // a rope from each to the next, but not where the steamer lies
      const on = posts[i + 1]
      if (!on) return
      const p = [0, 0.25, 0.5, 0.75, 1].map((t) => [x + (on - x) * t, Y + 0.62 - 0.5 * t * (1 - t), v]) // prettier-ignore
      k.path(p, EW.ropeI, 1.6)
      k.path(p.map(([a, b, c]) => [a, b + 0.004, c]), '#e8c48c', 0.9) // prettier-ignore
      out.solids.push({ x: (x + on) / 2, z: v, w: (on - x) / 2, d: 0.08, a: 0 })
    })
    k.lathe(x0 - 0.5, Y, z + s * (w - 0.8), [[0.14, 0], [0.12, 0.3], [0.2, 0.36], [0.17, 0.46], [0.05, 0.5]], 10, BRASS) // prettier-ignore
    out.solids.push({ x: x0 - 0.5, z: z + s * (w - 0.8), r: 0.2 })
  }
  gate(town, k, x1 + 1.4, z)
  moor({ edge: [x0, z], face: Math.PI / 2, lie: Math.PI, stand: [x0 - 1.1, z], y: Y })
  bell(town, k, x0 - 1.7, z - w + 0.14)
  pool(town, k)
  oldBoat(town, k)
}

/** The arch over the way in: two small lighthouses for its posts, and a board with the town's name on both sides. */
function gate(town, k, gx, z) {
  const { out, board } = town,
    U = 2.16,
    H = 3.3
  k.push().move(gx, BEACH, z).ry(-Math.PI / 2) // prettier-ignore
  for (const s of [-1, 1]) {
    k.cyl(s * U, -0.5, 0, 0.36, 0.34, 0.72, 10, { c: EW.chalk, ink: '#8a7d63' })
    for (let i = 0; i < 4; i++) k.cyl(s * U, 0.22 + i * 0.7, 0, 0.25 - i * 0.02, 0.23 - i * 0.02, 0.7, 10, { c: i % 2 ? EW.white : EW.coral, ink: EW.coralI, w: 0.8, rim: 0 }) // prettier-ignore
    k.cyl(s * U, 3.02, 0, 0.28, 0.28, 0.09, 10, BRASS)
    k.cyl(s * U, 3.1, 0, 0.14, 0.14, 0.34, 6, { c: '#ffe9a0', ink: EW.brassI, round: false, edge: 0.5, w: 0.8 }) // prettier-ignore
    k.cyl(s * U, 3.44, 0, 0.26, 0.03, 0.24, 8, { c: EW.slate, ink: EW.slateI, w: 0.8 })
    k.ball(s * U, 3.72, 0, 0.07, BRASS)
  }
  // the bow over them, and eight rays in it
  const n = 16,
    arcAt = (r, y = H) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(Math.PI - (i / n) * Math.PI) * (U - 0.1) * r, y + Math.sin((i / n) * Math.PI) * 1.02 * r]) // prettier-ignore
  const outer = arcAt(1),
    inner = arcAt(0.84)
  for (let i = 0; i < n; i++) k.slab([outer[i], outer[i + 1], inner[i + 1], inner[i]], -0.1, 0.1, { c: i % 4 < 2 ? EW.sea : EW.cream, ink: EW.seaI, edge: 0, w: 0.75 }) // prettier-ignore
  for (let i = 2; i < n; i += 2) k.rod([...inner[i], 0], [Math.cos(Math.PI - (i / n) * Math.PI) * 0.34, H + Math.sin((i / n) * Math.PI) * 0.34, 0], 0.035, 5, { c: EW.brass, ink: EW.brassI, w: 0.6 }) // prettier-ignore
  k.slab(disc(0.36, 14, 0, H, 0, Math.PI), -0.12, 0.12, { c: EW.brass, ink: EW.brassI, w: 0.8 })
  for (const a of [0, Math.PI]) {
    k.push().ry(a).move(0, 0, 0.1) // prettier-ignore
    board(k, 0, 2.86, 0, 4, 0.92, 'Eulerwick', { rim: EW.sea, ink: EW.seaI, c: EW.cream, t: '#1f5670' }) // prettier-ignore
    k.pop()
  }
  k.pop()
  for (const s of [-1, 1]) out.solids.push({ x: gx, z: z + s * U, r: 0.36, gate: true })
}

/** The steamer's own bell, on a post of the stage. */
function bell({ live, out }, k, x, z) {
  const y = BEACH
  k.box(x, y, z, 0.16, 1.9, 0.16, { c: C.wood, ink: C.woodI })
  k.box(x, y + 1.78, z + 0.24, 0.12, 0.12, 0.64, { c: C.wood, ink: C.woodI })
  out.solids.push({ x, z, r: 0.2 })
  const hold = live.hold(x, y + 1.76, z + 0.44),
    node = live.add((k) => {
      k.lathe(0, -0.48, 0, [[0.23, 0], [0.19, 0.1], [0.15, 0.3], [0.07, 0.4], [0.03, 0.46]], 12, BRASS) // prettier-ignore
      k.rod([0, -0.5, 0], [0, -0.66, 0], 0.03, 5, { c: EW.coral, ink: EW.coralI, w: 0.5 })
    }, hold)
  let t = 99
  live.moves((_, dt) => {
    if (t > 3) return
    t += dt
    node.rotation.x = t < 3 ? Math.sin(t * 9) * 0.6 * (1 - t / 3) : 0
  })
  out.answers.push({
    id: 'steamer’s bell',
    at: { x, z },
    boxes: () => [{ x, z: z + 0.2, a: 0, w: 0.3, d: 0.5, y, h: 1.95 }],
    touch(how) {
      t = how.calm ? 99 : 0
      how.play('bell')
      return 'The steamer’s bell rings.'
    },
  })
}

/** A ring of rocks with the sea still in it. What lives there belongs to a game. */
function pool({ out }, k) {
  const q = seeded(31),
    { x, z } = SPOTS.pool,
    // its water is level, over the highest sand that is in it
    y = Math.max(...Array.from({ length: 16 }, (_, i) => sand(x + Math.cos(i * 0.3927) * 1.4, z + Math.sin(i * 0.3927) * 1.3))) // prettier-ignore
  const edge = (r) => Array.from({ length: 22 }, (_, i) => {
      const t = (i / 22) * 6.283,
        e = r * (1 + 0.1 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5))
      return [x + Math.cos(t) * e * 1.12, z + Math.sin(t) * e]
    }) // prettier-ignore
  k.floor(edge(1.24), y + 0.03, '#3f9fc0')
  k.floor(edge(1.02), y + 0.036, '#6cc9de')
  k.floor(edge(0.6).map(([u, v]) => [u - 0.12, v - 0.1]), y + 0.042, '#93dfe9') // prettier-ignore
  const n = 13
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 6.283 + q() * 0.16,
      r = 1.36 + q() * 0.14,
      s = 0.27 + q() * 0.16,
      [u, v] = [x + Math.cos(t) * r * 1.12, z + Math.sin(t) * r]
    k.ball(u, y + s * 0.3, v, s, { c: ['#9aa0a8', '#b4b2ae', '#8a8f9b'][i % 3], ink: '#3a3c46', n: 8, m: 5, sy: 0.72, sx: 1.15, w: 0.85 }) // prettier-ignore
    if (i % 4 === 1) k.ball(u - 0.05, y + s * 0.72, v, s * 0.55, { c: '#6fa35a', ink: '#2c4a26', n: 7, m: 4, sy: 0.5, w: 0.6 }) // prettier-ignore
  }
  out.solids.push({ x, z, r: 1.62 })
}

/** Keel up on the sand for the winter, between two trestles that have sunk in. */
function oldBoat({ spotFrame, put, solid, vol }, k) {
  const [x, z] = seen(54.6, -11),
    f = spotFrame(x, z, 0.5, sand(x, z))
  put(f, () => {
    const rows = [[-2.1, 0.12, 0.3], [-1.4, 0.66, 0.62], [0, 0.86, 0.74], [1.3, 0.7, 0.66], [2, 0.34, 0.5], [2.5, 0.03, 0.34]], // prettier-ignore
      m = 8,
      p = rows.flatMap(([v, w, h]) => Array.from({ length: m + 1 }, (_, i) => [-Math.cos((i / m) * Math.PI) * w, Math.sin((i / m) * Math.PI) ** 0.8 * h, v])), // prettier-ignore
      face = []
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < m; i++) {
        const a = j * (m + 1) + i
        face.push([a, a + 1, a + m + 2, a + m + 1].reverse())
      }
    face.push(Array.from({ length: m + 1 }, (_, i) => i).reverse())
    k.solid(p, face, { c: (i) => (i % m === 0 || i % m === m - 1 ? EW.white : EW.teal), ink: EW.tealI, smooth: 1 }) // prettier-ignore
    for (const e of [1, 2, 6, 7]) k.path(rows.slice(1).map((_, j) => p[(j + 1) * (m + 1) + e]).map(([a, b, c]) => [a * 1.01, b + 0.01, c]), EW.tealI, 0.45) // prettier-ignore
    k.path(
      rows.map(([v, , h]) => [0, h + 0.05, v]),
      EW.coral,
      2.2,
    )
  })
  solid(f, -0.8, 0.8, -2.1, 2.3)
  vol(f, -0.7, 0.7, -2, 2, 0, 0.7)
}
