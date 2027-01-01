import { YAW, seen } from './land.js'
import { EW } from './parts.js'
// The gulls of Eulerwick: three that ride the wind along the cliff, and two that sit on the posts of the landing and look at whoever comes.

const INK = '#4c5666',
  WHITE = { c: '#fffdf6', ink: INK, w: 0.8 }
/** One of them, looking along +z. */
export function body(k) {
  k.ball(0, 0, 0, 0.17, { ...WHITE, n: 9, m: 6, sz: 1.75, sy: 0.92 })
  k.ball(0, 0.15, 0.27, 0.115, { ...WHITE, n: 8, m: 6 })
  k.solid([[-0.035, 0.15, 0.37], [0.035, 0.15, 0.37], [0, 0.19, 0.36], [0, 0.11, 0.53]], [[0, 1, 3], [1, 2, 3], [2, 0, 3]], { c: EW.orange, ink: EW.orangeI, w: 0.5 }) // prettier-ignore
  for (const s of [-1, 1]) k.ball(s * 0.075, 0.18, 0.345, 0.023, { c: '#231512', ink: '#120a08', n: 5, m: 4, w: 0.2 }) // prettier-ignore
  const tail = [[-0.08, 0.02, -0.24], [0.08, 0.02, -0.24], [0.14, 0.01, -0.5], [-0.14, 0.01, -0.5]] // prettier-ignore
  k.solid(tail, [[0, 1, 2, 3], [3, 2, 1, 0]], { c: WHITE.c, flat: 1 }) // prettier-ignore
  k.path(tail, INK, 0.6, true)
}
/** A wing to one side: grey, with a dark tip. s: 1 to its left, -1 to its right. */
export const wing = (s) => (k) => {
  // a sheet as thin as this has its line drawn round it by itself
  const both = (list, c) => {
    const p = list.map(([x, z]) => [x * s, 0, z]),
      i = p.map((_, i) => i)
    k.solid(p, [i, [...i].reverse()], { c, flat: 1 })
    k.path(p, INK, 0.7, true)
  }
  both([[0, 0.16], [0.46, 0.2], [0.44, -0.1], [0, -0.14]], '#c3cedb') // prettier-ignore
  both([[0.46, 0.2], [0.78, 0.08], [0.72, -0.12], [0.44, -0.1]], '#c3cedb') // prettier-ignore
  both([[0.78, 0.08], [1, -0.12], [0.72, -0.12]], '#4c5666') // prettier-ignore
}
/** Round what each goes: its middle as the usual view shows it, how far to each side, how high, and how fast. */
const ROUNDS = [
  { at: [12, 45], a: 15, b: 6, y: 7.5, v: 0.2, late: 0 },
  { at: [47, 13], a: 11, b: 9, y: 5.4, v: -0.24, late: 2 },
  { at: [-24, 47], a: 14, b: 5, y: 6.4, v: 0.18, late: 4 },
]
/** Posts to sit on: [x, height, z], and which way they look. */
export function buildGulls({ live }, posts) {
  ROUNDS.forEach(({ at, a, b, y, v, late }) => {
    const hold = live.hold(),
      bird = live.add(body, hold),
      wings = [1, -1].map((s) => {
        const w = live.add(wing(s), bird)
        w.position.set(s * 0.1, 0.06, 0.02)
        return w
      })
    bird.scale.setScalar(1.35)
    live.moves((t) => {
      const u = t * v + late,
        spot = (u) => seen(at[0] + Math.cos(u) * a + Math.sin(u * 2) * 2, at[1] + Math.sin(u) * b),
        [x, z] = spot(u),
        [nx, nz] = spot(u + 0.02 * Math.sign(v)),
        // it flaps for a while, and then only leans on the wind
        busy = Math.max(0, Math.sin(t * 0.45 + late * 3))
      hold.position.set(x, y + Math.sin(t * 0.7 + late) * 0.6, z)
      bird.rotation.set(0, Math.atan2(nx - x, nz - z), 0)
      bird.rotation.z = -Math.sign(v) * 0.24
      wings.forEach((w, i) => {
        w.rotation.z = (i ? -1 : 1) * (0.16 + Math.sin(t * 7 + late) * 0.5 * busy)
      })
    })
  })
  posts.forEach(([x, y, z, turn], i) => {
    const bird = live.add((k) => {
      for (const s of [-1, 1]) k.rod([s * 0.06, -0.15, 0], [s * 0.06, -0.3, 0.02], 0.016, 4, { c: EW.orange, ink: EW.orangeI, w: 0.45 }) // prettier-ignore
      body(k)
      for (const s of [-1, 1]) k.ball(s * 0.13, 0.03, -0.08, 0.13, { c: '#c3cedb', ink: INK, n: 7, m: 5, sx: 0.45, sz: 2, sy: 0.8, w: 0.6 }) // prettier-ignore
    })
    bird.position.set(x, y + 0.34, z)
    bird.scale.setScalar(1.15)
    live.moves((t) => {
      bird.rotation.y = YAW + turn + Math.round(Math.sin(t * 0.31 + i * 2)) * 0.6
      bird.rotation.x = Math.max(0, Math.sin(t * 1.3 + i) - 0.92) * 3
    })
  })
}
