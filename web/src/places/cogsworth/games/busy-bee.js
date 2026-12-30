import { gardenOf, isHome, NEW, read } from '../../../town-games/busy-bee/gardens.ts'
import { C } from '../../town/parts.js'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
// The bee's round bed in the garden's cog (specs/games/w04-cogsworth.md CG-201, CG-205): one hive, seven flowers and the lanes between
// them. As many of them are open as fits how many the bee has been to in the garden up close, and at least one once it
// has been anywhere.
export const at = { x: SPOTS.bee.x, z: SPOTS.bee.z },
  stand = [SPOTS.bee.x - 0.05, SPOTS.bee.z + 1.97]
export const solids = [{ x: at.x, z: at.z, r: 1.16 }]
export const box = { x: at.x, z: at.z, a: 0, w: 1.05, d: 1.05, h: 0.95 }
/** The hive, and the flowers in the order the bee goes round them. */
export const CORNERS = [[-0.66, 0.44], [-0.72, -0.44], [0.02, -0.84], [-0.14, -0.22], [0.26, 0.2], [0.8, -0.32], [0.68, 0.52], [0, 0.86]] // prettier-ignore
export const LANES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 3], [2, 5], [4, 6], [1, 3]] // prettier-ignore
const PETALS = ['#fbc231', '#8d63c9', '#f58a2c', '#5b9ff0', '#ef5a4c', '#ffffff', '#ff8fb8']
const LAP = 7.5

/** A strip on the ground from one corner to another, so far to each side. */
const strip = (k, a, b, half, y, c) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [u, v] = [((b[1] - a[1]) / l) * half, ((a[0] - b[0]) / l) * half]
  k.floor([[a[0] - u, a[1] - v], [a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v]], y, c) // prettier-ignore
}
const STALK = 0.3
export function still(k) {
  for (const [half, y, c] of [
    [0.05, 0.05, '#7a5230'],
    [0.032, 0.056, '#ffe2a8'],
  ])
    // prettier-ignore
    for (const l of LANES) strip(k, ...l.map((i) => CORNERS[i]), half, y, c)
  k.push().move(CORNERS[0][0], 0.02, CORNERS[0][1])
  k.cyl(0, 0, 0, 0.36, 0.36, 0.07, 14, { c: C.woodL, ink: C.woodI, w: 0.7 })
  k.lathe(0, 0.07, 0, [[0.3, 0], [0.32, 0.12], [0.31, 0.26], [0.26, 0.4], [0.16, 0.52], [0.04, 0.58]], 14, { c: '#f0c95e', ink: '#8a5c17', bands: ['#e8bf5e', '#f8dc8c', '#e8bf5e', '#f8dc8c', '#e8bf5e'] }) // prettier-ignore
  k.ball(0.2, 0.2, 0.2, 0.09, { c: '#4a2a12', flat: 1, n: 8, m: 5 })
  k.pop()
  // what the flowers stand on
  for (const [x, z] of CORNERS.slice(1)) {
    k.push().move(x, 0.03, z)
    k.ball(0, 0, 0, 0.13, { c: '#c08a58', flat: 1, n: 8, m: 2, sy: 0.35 })
    k.rod([0, 0, 0], [0, STALK, 0], 0.022, 4, { c: '#5aa84e', ink: C.leafI, w: 0.5 })
    for (const s of [-1, 1]) k.rod([0, 0.06, 0], [s * 0.13, 0.17, 0.03], 0.014, 4, { r1: 0.042, c: C.leafL, flat: 1 }) // prettier-ignore
    k.pop()
  }
}
/** A flower's head, from the top of its stalk: shut, and open with its face to the usual view. */
function bud(k, i) {
  k.lathe(0, -0.03, 0, [[0.03, 0], [0.105, 0.07], [0.1, 0.16], [0.05, 0.26], [0.004, 0.31]], 6, { c: PETALS[i], ink: '#5a2a3a', w: 0.7 }) // prettier-ignore
  k.lathe(
    0,
    -0.05,
    0,
    [
      [0.03, 0],
      [0.116, 0.09],
      [0.107, 0.13],
    ],
    7,
    { c: C.leafL, flat: 1 },
  )
}
function flower(k, i) {
  k.push().move(0, 0.05, 0).rx(0.55)
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * Math.PI * 2
    k.ball(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12, 0.1, { c: PETALS[i], ink: '#5a2a3a', n: 6, m: 2, sy: 0.5, w: 0.6 }) // prettier-ignore
  }
  k.ball(0, 0.035, 0, 0.08, { c: '#fff1c4', ink: '#7d4a0c', n: 7, m: 3, sy: 0.7, w: 0.5 })
  k.pop()
}
function bee(k) {
  const ink = '#3a2510'
  k.ball(0, 0, 0, 0.12, { c: '#fbc231', ink, n: 8, m: 5, sz: 1.35, w: 0.8 })
  for (const [z, r] of [
    [-0.07, 0.112],
    [0.04, 0.121],
  ]) {
    // prettier-ignore
    k.push()
      .move(0, 0, z - 0.02)
      .rx(Math.PI / 2)
    k.cyl(0, 0, 0, r, r, 0.04, 10, { c: '#2b2230', flat: 1 })
    k.pop()
  }
  k.ball(0, 0.03, 0.17, 0.085, { c: '#fbc231', ink, n: 8, m: 5, w: 0.7 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.04, 0.05, 0.24, 0.016, { c: '#1d1413', flat: 1, n: 5, m: 3 })
    k.path([[s * 0.03, 0.1, 0.2], [s * 0.05, 0.18, 0.25], [s * 0.08, 0.19, 0.29]], ink, 0.7) // prettier-ignore
  }
}
const wings = (k) => {
  for (const s of [-1, 1])
    k.ball(s * 0.12, 0, 0, 0.11, { c: '#e8f7ff', ink: '#5b7f97', n: 8, m: 4, sy: 0.18, sz: 0.7, w: 0.5 }) // prettier-ignore
}

export function make({ add, many, calm, play }) {
  const [buds, flowers] = [many(bud, 7), many(flower, 7)],
    [it, flaps] = [add(bee), add(wings)]
  it.add(flaps)
  flaps.position.set(0, 0.13, -0.01)
  it.rotation.order = 'YXZ'
  let been = 0,
    t = 99
  const over = (i) => {
    const [x, z] = CORNERS[i % CORNERS.length]
    return [at.x + x, at.y + (i % CORNERS.length ? 0.78 : 1.02), at.z + z]
  }
  return {
    show(text) {
      const r = (text && read(text)) || NEW
      const there = r.way.length - 1
      been = isHome(r) ? 7 : Math.max(Math.min(1, there), Math.round((7 * there) / (gardenOf(r).n - 1))) // prettier-ignore
    },
    // it goes all the way round its flowers
    stir() {
      t = 0
      play('pop')
    },
    step(now, dt) {
      t += dt
      for (let i = 0; i < 7; i++) {
        const [x, z] = CORNERS[i + 1],
          m = put(at.x + x, at.y + 0.03 + STALK, at.z + z, Math.PI / 4, 1, 0, calm ? 0 : Math.sin(now * 1.3 + i * 2) * 0.05) // prettier-ignore
        buds.put(i, i < been ? null : m)
        flowers.put(i, i < been ? m : null)
      }
      const u = clamp(t / LAP) * CORNERS.length,
        i = Math.min(CORNERS.length - 1, Math.floor(u)),
        // a moment over each, and on
        v = ease(clamp(((u - i) * LAP) / CORNERS.length / 0.6)),
        [a, b] = t < LAP ? [over(i), over(i + 1)] : [over(0), over(0)]
      const p = a.map((c, k) => c + (b[k] - c) * v),
        sway = calm ? 0 : Math.sin(now * 3.1)
      it.position.set(p[0] + sway * 0.03, p[1] + (calm ? 0 : Math.sin(now * 4.3) * 0.04), p[2])
      it.rotation.set(0, t < LAP && v > 0 && v < 1 ? Math.atan2(b[0] - a[0], b[2] - a[2]) : 0.9 + sway * 0.2, 0) // prettier-ignore
      flaps.rotation.z = calm ? 0 : Math.sin(now * 47) * 0.35
    },
  }
}
