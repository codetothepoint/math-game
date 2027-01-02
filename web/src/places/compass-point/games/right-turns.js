import { spotAt } from '../../fairgrounds/games/spot.js'
import { ease } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { BRASS, EW, WHITE } from '../parts.js'
// The ice cream cart beside Road Crew (specs/games/w04-compass-point.md CO-901): three tubs under a striped awning, a great cone on top,
// and a wheel that has been tied up with a cloth, because it is stuck.
const S = SPOTS.ices,
  A = YAW + 0.16,
  F = spotAt({ x: S.x, z: S.z, a: A }),
  W = 0.84, // half as long as it is, and half as deep
  D = 0.5,
  BED = 0.42,
  TOP = 1.16,
  ROOF = 2.02,
  CREAMS = ['#f9a8c0', '#fff1c9', '#a9e0c4'],
  LINE = '#7a3550'
export const at = { x: S.x, z: S.z },
  stand = S.from
const PLATE = F.w(1.42, 0.3)
export const solids = [
  { x: S.x, z: S.z, a: A, w: W + 0.12, d: D + 0.16 },
  { x: PLATE[0], z: PLATE[1], r: 0.2 },
]
export const box = { x: S.x, z: S.z, a: A, w: W + 0.1, d: D + 0.1, h: ROOF + 0.3 }

export function still(k) {
  const PINK = { c: EW.pink, ink: EW.pinkI }
  k.push().ry(A)
  // the box of it, cream below and pink above, with a cone painted on its front
  k.box(0, BED, 0, 2 * W, 0.46, 2 * D, { c: EW.cream, ink: EW.pinkI })
  k.box(0, BED + 0.46, 0, 2 * W + 0.06, TOP - BED - 0.46, 2 * D + 0.06, PINK)
  for (let i = 0; i < 6; i++) k.box(-W + 0.14 + i * 0.28, BED + 0.03, D + 0.008, 0.13, 0.4, 0.02, { ...PINK, edge: 0, w: 0.5 }) // prettier-ignore
  // three tubs in its top, each with a heap in it
  CREAMS.forEach((c, i) => {
    k.cyl(-0.52 + i * 0.52, TOP - 0.02, 0, 0.22, 0.22, 0.07, 14, { c: '#d8e2e8', ink: EW.ironI, w: 0.7 }) // prettier-ignore
    k.ball(-0.52 + i * 0.52, TOP + 0.05, 0, 0.19, { c, ink: LINE, n: 11, m: 6, sy: 0.72, w: 0.8 })
  })
  // four wheels; the one before on the left is red, and has a cloth tied round it
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const stuck = u < 0 && v > 0
      k.push().move(u * 0.56, 0.3, v * (D + 0.06)).rx(Math.PI / 2).rz(stuck ? 0.24 : 0) // prettier-ignore
      k.cyl(0, -0.05, 0, 0.3, 0.3, 0.1, 16, stuck ? { c: EW.red, ink: EW.redI } : { c: EW.slate, ink: EW.slateI }) // prettier-ignore
      k.cyl(0, -0.06, 0, 0.19, 0.19, 0.12, 16, { c: EW.cream, ink: EW.slateI, w: 0.6 })
      k.cyl(0, -0.075, 0, 0.06, 0.06, 0.15, 8, BRASS)
      if (stuck) {
        k.box(0.2, -0.085, 0, 0.17, 0.17, 0.3, { ...WHITE, edge: 0, w: 0.6 })
        k.ball(0.22, v * 0.1, 0.02, 0.07, { ...WHITE, n: 7, m: 5, w: 0.6 })
      }
      k.pop()
    }
  // the handle it is pushed by
  for (const s of [-1, 1]) k.rod([-W, TOP - 0.2, s * 0.3], [-W - 0.42, TOP + 0.02, s * 0.3], 0.03, 6, { ...BRASS, w: 0.7 }) // prettier-ignore
  k.rod([-W - 0.41, TOP + 0.02, -0.36], [-W - 0.41, TOP + 0.02, 0.36], 0.035, 6, { ...PINK, w: 0.8 }) // prettier-ignore
  // four thin posts and the awning, in pink and cream
  for (const u of [-1, 1]) for (const v of [-1, 1]) k.rod([u * (W - 0.05), TOP, v * (D - 0.05)], [u * (W - 0.05), ROOF, v * (D - 0.05)], 0.028, 6, { c: EW.cream, ink: EW.pinkI, w: 0.7 }) // prettier-ignore
  const n = 7
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((j) => -W - 0.12 + ((2 * W + 0.24) * j) / n),
      look = i % 2 ? { c: EW.cream, ink: EW.pinkI, w: 0.7 } : { ...PINK, w: 0.7 }
    k.solid([[a, ROOF, D + 0.16], [b, ROOF, D + 0.16], [b, ROOF + 0.3, 0], [a, ROOF + 0.3, 0], [b, ROOF, -D - 0.16], [a, ROOF, -D - 0.16]], [[0, 1, 2, 3], [3, 2, 4, 5], [1, 0, 5, 4], [1, 4, 2], [0, 3, 5]], look) // prettier-ignore
    for (const s of [-1, 1]) {
      const hem = [[a, ROOF, s * (D + 0.17)], [b, ROOF, s * (D + 0.17)], [b, ROOF - 0.1, s * (D + 0.18)], [(a + b) / 2, ROOF - 0.16, s * (D + 0.18)], [a, ROOF - 0.1, s * (D + 0.18)]] // prettier-ignore
      k.solid(hem, [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0]], { c: look.c, flat: 1 }) // prettier-ignore
      k.path([hem[1], hem[2], hem[3], hem[4], hem[0]], look.ink, 0.8)
    }
  }
  k.pop()
  // the sign beside it: white arrows on blue, straight on and to the right
  const [u, v] = [PLATE[0] - S.x, PLATE[1] - S.z]
  k.cyl(u, 0, v, 0.17, 0.15, 0.08, 12, { c: EW.chalk, ink: '#8a7d63' })
  k.cyl(u, 0.08, v, 0.04, 0.04, 1.3, 7, { c: '#d8dde0', ink: EW.ironI, w: 0.7 })
  k.push().move(u, 1.54, v).ry(A) // prettier-ignore
  // a square board with its corners rounded off
  const board = (r, c = 0.09) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], q) => [0, 1, 2].map((i) => [a * (r - c) + Math.cos((q - 1 + i / 2) * (Math.PI / 2)) * c, b * (r - c) + Math.sin((q - 1 + i / 2) * (Math.PI / 2)) * c])) // prettier-ignore
  const line = (p) => k.path(p.map(([u, v]) => [u, v, 0.085]), '#ffffff', 1.9) // prettier-ignore
  for (const s of [1, -1]) {
    k.push()
    if (s < 0) k.ry(Math.PI)
    k.slab(board(0.4), 0.03, 0.07, { c: '#fffdf6', ink: EW.blueI })
    k.face(board(0.355, 0.07), 0.074, EW.blue)
    line([[-0.13, -0.26], [-0.13, 0.25]]) // prettier-ignore
    line([[-0.24, 0.14], [-0.13, 0.26], [-0.02, 0.14]]) // prettier-ignore
    line([[-0.13, -0.24], [-0.1, -0.13], [0, -0.09], [0.24, -0.09]]) // prettier-ignore
    line([[0.14, 0.02], [0.25, -0.09], [0.14, -0.2]]) // prettier-ignore
    k.pop()
  }
  k.pop()
}
/** The great cone on its roof. */
function cone(k) {
  k.cyl(0, 0, 0, 0.03, 0.2, 0.44, 12, { c: '#e9b46a', ink: '#7a4a16' })
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * 2 * Math.PI
    for (const e of [0.9, -0.9]) k.seg([Math.cos(t) * 0.035, 0.03, Math.sin(t) * 0.035], [Math.cos(t + e) * 0.2, 0.43, Math.sin(t + e) * 0.2], '#b97c34', 0.6) // prettier-ignore
  }
  k.ball(0, 0.52, 0, 0.23, { c: CREAMS[0], ink: LINE, n: 13, m: 8 })
  k.ball(0.01, 0.8, 0, 0.18, { c: CREAMS[1], ink: LINE, n: 12, m: 7 })
  k.ball(0, 1, 0, 0.065, { c: EW.red, ink: EW.redI, n: 8, m: 5, w: 0.7 })
}

export function make({ add, calm, play }) {
  const top = add(cone)
  top.position.set(at.x, at.y + ROOF + 0.24, at.z)
  top.rotation.order = 'YXZ'
  let t = 9
  return {
    // the cone on the roof wobbles
    stir() {
      t = 0
      play('boing')
    },
    step(now, dt) {
      t += dt
      const on = t < 1.8 && !calm ? 1 - t / 1.8 : 0
      top.rotation.set(0, A, Math.sin(t * 11) * 0.22 * on * on)
      top.scale.setScalar(1 + Math.sin(t * 15) * 0.04 * ease(on))
    },
  }
}
