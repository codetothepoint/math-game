import { C } from '../town/parts.js'
import { YAW, height, seen } from './land.js'
import { SCOPE } from './down.js'
import { BRASS, EW, WHITE } from './parts.js'
// What grows and stands between Eulerwick's shops (specs/design/world-04/compass-point/eulerwick.md §3): trees that the wind has bent, gorse
// in flower, five cottages, benches, lamps, signposts and a telescope. One thing to a field, never two. All places are as the usual view
// shows them: so far to the right of the middle, and so far up.

/** [r, u, size] */
export const TREES = [
  ...[[-25.5, 15.5, 1.25], [25.6, -1.4, 1.1], [-18.6, -29.5, 0.95], [-41.5, 23.5, 1.15], [-48.5, -8.5, 1.1]], // prettier-ignore
  ...[[-22.5, 35.5, 1.2], [-11, 39.5, 1], [-53, 18.5, 1.05], [-21, -41.5, 1.15], [9.5, -43, 1.2], [39.5, -36, 1.05]], // prettier-ignore
  ...[[-43.5, -37.5, 1.15], [-35, -38, 1], [-38.5, 32.5, 0.95]], // prettier-ignore
]
export const GORSE = [
  ...[[11.5, 33.5, 1.1], [24.8, 31.4, 1.05], [33.4, 14.6, 0.95], [-9.5, 36, 1], [-33, 26.5, 1.1], [-28.5, 24.5, 0.85]], // prettier-ignore
  ...[[-7.8, 22.5, 0.9], [38.4, 3.2, 0.9], [-36.8, -33, 1.1], [-4.5, -41.4, 1.15], [3, -42.5, 0.9], [31.5, -33.5, 1]], // prettier-ignore
  ...[[-50.5, -17.5, 1.1], [-54, 2, 1.1], [41.3, -29.5, 0.9], [-16.5, 31.8, 0.9], [13, -41, 0.95]], // prettier-ignore
]
/** [r, u, the way the door looks from the usual view: 0 is toward it, more is to the right] */
export const COTTAGES = [
  [-51.5, -33.5, 0.5],
  [-28, -47, 0.16],
  [5, -50.5, -0.1],
  [33.6, -51.5, -0.2],
  [-31, 37.5, 0.3],
]
/** [r, u, the way it looks] */
export const BENCHES = [
  [13.6, -19.8, -0.5],
  [-22.6, 14.2, 0.6],
  [6.4, 37.4, Math.PI],
  [30.6, 20.2, 2.4],
  [-53.4, -3.2, 0.95],
]
export const LAMPS = [
  ...[[-5.2, 31.2], [-20.6, 4], [20.6, 1.6], [-4.4, -22.6], [-34.9, -19.2], [24.4, -22.4]], // prettier-ignore
  ...[[-7.6, -1.6], [8.4, -1.6], [-36.5, 1.5], [37.3, -27.2]], // prettier-ignore
]
/** [r, u, [name, the way its arrow points: from east towards north]] */
export const SIGNPOSTS = [
  [-41.4, -20.3, ['Fourfair', Math.PI * 0.79]],
  [26.2, -35, ['Port Myriad', -Math.PI * 0.56]],
]

export function buildPlants(town) {
  const { zone, cottage, bench, q, slim, lamp } = town,
    k = zone()
  for (const [r, u, s] of TREES) windTree(town, k, ...seen(r, u), s)
  for (const [r, u, s] of GORSE) gorse(town, k, ...seen(r, u), s, q)
  for (const [r, u, a] of BENCHES) bench(...seen(r, u), YAW + a)
  for (const [r, u] of LAMPS) lamp(slim, ...seen(r, u))
  for (const [r, u, arm] of SIGNPOSTS) signpost(town, k, ...seen(r, u), arm)
  const h = zone()
  COTTAGES.forEach(([r, u, turn], i) => {
    const [x, z] = seen(r, u),
      a = YAW + turn
    cottage(x, z, a, EW.white, EW.whiteI, i % 2 ? EW.slate : EW.slateL, EW.slateI, 1.12)
    garden(town, h, x, z, a, i)
  })
  telescope(town, k)
}

/** A tree that has stood in the wind all its life: its trunk leans the way that blows, as the flags do, and its crown more. */
export function windTree({ out, q }, k, x, z, s = 1) {
  const y = height(x, z),
    lean = YAW + 1.25 + (q() - 0.5) * 0.4 // out to sea
  k.push().move(x, y, z).ry(lean).size(s) // prettier-ignore
  k.tube([[0, 0, 0], [0.02, 0.5, 0.1], [0, 0.95, 0.34], [-0.02, 1.3, 0.72]], 0.15, 7, { c: '#a8693a', ink: C.woodI, r1: 0.13 }) // prettier-ignore
  k.rod([0, 0.9, 0.3], [0.3, 1.4, 0.2], 0.07, 6, { c: '#a8693a', ink: C.woodI })
  const leaf = (u, h, v, r, c, sy = 0.66) => k.ball(u, h, v, r, { c, ink: C.leafI, n: 11, m: 6, sy, sz: 1.18 }) // prettier-ignore
  leaf(0, 1.72, 0.5, 0.98, C.leaf)
  leaf(0.5, 1.55, 1.05, 0.62, C.leafD)
  leaf(-0.48, 1.6, 1.12, 0.66, C.leaf)
  leaf(0.04, 1.86, 1.5, 0.56, C.leafD)
  leaf(0.06, 2.16, 0.28, 0.66, C.leafL)
  leaf(-0.16, 2.08, 1, 0.5, C.leafL)
  k.pop()
  const [dx, dz] = [Math.sin(lean) * 0.6 * s, Math.cos(lean) * 0.6 * s]
  out.shades.push({ x: x + dx, y: y + 1.8 * s, z: z + dz, r: 1.1 * s })
  out.solids.push({ x: x + dx * 0.7, z: z + dz * 0.7, r: 1.3 * s })
}

/** Dark and prickly, and all over yellow. */
export function gorse({ out }, k, x, z, s, q) {
  const y = height(x, z)
  k.push().move(x, y, z).ry(q() * 6).size(s) // prettier-ignore
  const tufts = [[0, 0.34, 0, 0.5], [0.46, 0.26, 0.14, 0.38], [-0.44, 0.28, 0.1, 0.4], [0.08, 0.22, -0.46, 0.36]] // prettier-ignore
  tufts.forEach(([u, h, v, r], i) => k.ball(u, h, v, r, { c: i % 2 ? '#5f9a4c' : '#4f8a46', ink: C.leafI, n: 9, m: 5, sy: 0.92 })) // prettier-ignore
  for (const [u, h, v, r] of tufts)
    for (let i = 0; i < 6; i++) {
      const [t, e] = [i * 1.05 + u * 9, 0.5 + (i % 3) * 0.32]
      k.ball(u + Math.sin(t) * Math.sin(e) * r, h + Math.cos(e) * r * 0.96, v + Math.cos(t) * Math.sin(e) * r, 0.075, { c: i % 2 ? '#ffd23f' : '#ffe27a', ink: '#8f6a10', n: 5, m: 3, w: 0.45 }) // prettier-ignore
    }
  k.pop()
  out.solids.push({ x, z, r: 0.78 * s })
}

/** A low white fence round a few rows of something good, beside each cottage. */
function garden({ out }, k, x, z, a, i) {
  const at = (u, v) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)],
    s = i % 2 ? -1 : 1,
    [u0, u1, v0, v1] = [s * 2.6, s * 5.6, -3, 0.2],
    line = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => at(...p)) // prettier-ignore
  k.floor(line, -0.012, '#b48a5c')
  line.forEach((p, j) => {
    const b = line[(j + 1) % 4],
      L = Math.hypot(b[0] - p[0], b[1] - p[1]),
      n = Math.round(L / 0.5)
    for (let m = 0; m < n; m++) {
      const [u, v] = [0, 1].map((e) => p[e] + ((b[e] - p[e]) * m) / n)
      k.box(u, 0, v, 0.1, 0.52, 0.1, { ...WHITE, edge: 0, w: 0.6, top: 0.5 })
    }
    k.rod([p[0], 0.34, p[1]], [b[0], 0.34, b[1]], 0.035, 4, { ...WHITE, w: 0.5 })
    out.solids.push({ x: (p[0] + b[0]) / 2, z: (p[1] + b[1]) / 2, w: L / 2, d: 0.08, a: Math.atan2(-(b[1] - p[1]), b[0] - p[0]) }) // prettier-ignore
  })
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 5; c++) {
      const [u, v] = at(u0 + ((u1 - u0) * (c + 0.7)) / 5.4, v0 + 0.6 + r * 0.95),
        kind = (i + r) % 3
      if (kind === 0) k.ball(u, 0.14, v, 0.2, { c: '#8fcf74', ink: C.leafI, n: 7, m: 4, w: 0.6 })
      else if (kind === 1) {
        k.ball(u, 0.16, v, 0.15, { c: C.leaf, ink: C.leafI, n: 6, m: 4, w: 0.5 })
        k.ball(u, 0.36, v, 0.1, { c: [EW.coral, EW.yellow, '#f27fa0'][c % 3], ink: EW.coralI, n: 6, m: 4, w: 0.5 }) // prettier-ignore
      } else k.cyl(u, 0, v, 0.13, 0.001, 0.5, 6, { c: '#6fbb63', ink: C.leafI, w: 0.6, rim: 0 })
    }
}

/** Which way a road goes. Its arrow can be read from both sides. */
function signpost({ out, paint, word }, k, x, z, [text, a]) {
  k.box(x, 0, z, 0.18, 2.5, 0.18, { ...WHITE })
  for (let i = 0; i < 2; i++) k.box(x, 0.5 + i * 0.7, z, 0.2, 0.34, 0.2, { c: EW.coral, ink: EW.coralI, edge: 0, w: 0.6 }) // prettier-ignore
  k.ball(x, 2.6, z, 0.15, BRASS)
  k.push().move(x, 2, z).ry(a) // prettier-ignore
  const p = [[-0.36, -0.24], [2.06, -0.24], [2.4, 0], [2.06, 0.24], [-0.36, 0.24]] // prettier-ignore
  for (const [lo, hi] of [[0.09, 0.17], [-0.17, -0.09]]) k.slab(p, lo, hi, { c: EW.cream, ink: EW.seaI }) // prettier-ignore
  paint(k, 0.86, 0, 0.176, 2.3, 0.42, word(text, '#1f5670', 0.86))
  k.push().ry(Math.PI)
  paint(k, -0.86, 0, 0.176, 2.3, 0.42, word(text, '#1f5670', 0.86))
  k.pop()
  k.pop()
  out.solids.push({ x, z, r: 0.22 })
}

/** On a post by the rail, for whoever wants to see a long way off. What it shows is out at sea. */
function telescope({ out, live }, k) {
  const { x, z, a } = SCOPE
  k.push().move(x, 0, z).ry(a) // prettier-ignore
  k.cyl(0, 0, 0, 0.3, 0.26, 0.12, 12, { c: EW.chalk, ink: '#8a7d63' })
  k.cyl(0, 0.12, 0, 0.1, 0.08, 0.86, 9, { c: EW.iron, ink: EW.ironI })
  k.ball(0, 1, 0, 0.13, BRASS)
  k.push().move(0, 1.16, 0).rx(-0.08) // prettier-ignore
  k.push().rx(Math.PI / 2)
  k.cyl(0, -0.55, 0, 0.1, 0.12, 0.66, 11, { c: EW.sea, ink: EW.seaI })
  k.cyl(0, 0.11, 0, 0.15, 0.17, 0.52, 12, { ...BRASS, tc: '#8fd0ea', w: 1 })
  k.cyl(0, -0.66, 0, 0.13, 0.08, 0.12, 10, { c: '#4a4650', ink: '#17151c' })
  k.pop()
  k.pop()
  k.pop()
  out.solids.push({ x, z, r: 0.34 })
  whale(out, live, { x, z, a })
}
/** A tail comes up far out, waves, and goes down again. */
function whale(out, live, scope) {
  const [x, z] = seen(37, 54),
    hold = live.hold(x, -2, z, YAW + 0.25),
    tail = live.add((k) => {
      const dark = { c: '#4b6d92', ink: '#142a42' }
      k.tube([[0, -1.6, -0.5], [0, 0, -0.15], [0, 1.3, 0]], 0.42, 9, { ...dark, r1: 0.2 })
      for (const s of [-1, 1]) {
        k.slab([[0, 1.1], [s * 0.9, 1.5], [s * 1.75, 2.35], [s * 1.1, 2.2], [s * 0.3, 1.95], [0, 1.72]], -0.09, 0.09, { ...dark, w: 1 }) // prettier-ignore
        k.slab([[s * 0.2, 1.36], [s * 0.86, 1.62], [s * 1.3, 2.08], [s * 0.3, 1.74]], 0.085, 0.1, { c: '#8fb0cc', ink: '#142a42', edge: 0, w: 0.3 }) // prettier-ignore
      }
    }, hold),
    rings = [0, 1].map((i) =>
      live.add((k) => {
        const rim = (r) => Array.from({ length: 20 }, (_, j) => [Math.sin(j * 0.314159) * r, 0, Math.cos(j * 0.314159) * r]) // prettier-ignore
        k.solid([...rim(1.2), ...rim(1.05)], Array.from({ length: 20 }, (_, j) => [j, (j + 1) % 20, 20 + ((j + 1) % 20), 20 + j]), { c: '#e6f8ff', flat: 1 }) // prettier-ignore
      }, hold),
    ) // prettier-ignore
  const LONG = 5.5
  let t = 99,
    calm = false
  const show = (on) => {
    for (const o of [tail, ...rings]) o.visible = on
  }
  show(false)
  live.moves((_, dt) => {
    if (t > LONG) return
    t += dt
    show(t < LONG)
    const up = calm ? 1 : Math.min(1, t / 1.1) * Math.min(1, Math.max(0, (LONG - t) / 1.2)),
      e = up * up * (3 - 2 * up)
    tail.position.y = -2.7 + e * 2.7
    tail.rotation.x = calm ? 0 : Math.sin(t * 2.2) * 0.12
    tail.rotation.z = calm ? 0 : Math.sin(t * 1.5) * 0.1
    rings.forEach((r, i) => {
      const s = calm ? 1 + i * 0.6 : 0.8 + ((t * 0.5 + i * 0.5) % 1) * 1.6
      r.position.y = 0.05
      r.scale.set(s, 1, s)
    })
  })
  out.answers.push({
    id: 'telescope',
    at: { x: scope.x, z: scope.z },
    boxes: () => [{ x: scope.x, z: scope.z, a: scope.a, w: 0.4, d: 0.75, y: 0, h: 1.6 }],
    touch(how) {
      t = 0
      calm = how.calm
      how.play('whale')
      return 'Through the telescope a whale’s tail shows far out at sea. It waves, and goes down again.'
    },
  })
}
