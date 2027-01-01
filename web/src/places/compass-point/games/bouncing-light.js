import { NEW, read, isDone } from '../../../town-games/bouncing-light/light.ts'
import { spotAt } from '../../fairgrounds/games/spot.js'
import { KNOLL, SPOTS } from '../land.js'
import { CAVE } from '../knoll.js'
import { BRASS, EW, WHITE } from '../parts.js'
// The cave in the knoll, with somebody in the dark of it, a lamp on a post before it, and two mirrors on their feet
// (specs/games/w04-compass-point.md CO-201, CO-203).
const S = SPOTS.cave,
  F = spotAt(KNOLL),
  LAMP = [-2.5, 1.15], // from the middle of the mouth: to its side, and out
  MIRRORS = [
    [2.45, 1.2, -0.7],
    [-2.5, 2.45, 0.6],
  ]
export const at = { x: S.x, z: S.z },
  stand = S.from
export const solids = [LAMP, ...MIRRORS].map(([u, v], i) => {
  const [x, z] = F.w(u, v)
  return { x, z, r: i ? 0.24 : 0.2 }
})
export const box = (() => {
  const [x, z] = F.w(0, 0.2)
  return { x, z, a: KNOLL.a, w: CAVE.w / 2 + 0.2, d: 0.5, h: CAVE.h + 0.2 }
})()

export function still(k) {
  k.push().ry(KNOLL.a)
  // the lamp: a post with a red lantern whose mouth looks at the cave
  const [u, v] = LAMP
  k.cyl(u, 0, v, 0.2, 0.16, 0.12, 10, { c: EW.chalkS, ink: EW.chalkL })
  k.rod([u, 0.1, v], [u, 1.32, v], 0.055, 8, WHITE)
  k.push().move(u, 1.5, v).ry(Math.PI - 0.95) // prettier-ignore
  k.cyl(0, -0.2, 0, 0.17, 0.17, 0.36, 12, { c: EW.red, ink: EW.redI })
  k.cyl(0, 0.16, 0, 0.2, 0.06, 0.14, 12, BRASS)
  k.ball(0, 0.34, 0, 0.045, BRASS)
  k.push().move(0, -0.02, 0.12).rx(Math.PI / 2) // prettier-ignore
  k.cyl(0, 0, 0, 0.1, 0.17, 0.17, 12, { ...BRASS, tc: '#fff3b0' })
  k.pop()
  k.pop()
  for (const [x, z, turn] of MIRRORS) {
    k.push().move(x, 0, z).ry(turn) // prettier-ignore
    k.cyl(0, 0, 0, 0.22, 0.17, 0.08, 12, { c: EW.slateL, ink: EW.slateI })
    k.rod([0, 0.06, 0], [0, 0.34, 0], 0.035, 6, BRASS)
    k.box(0, 0.32, 0, 0.56, 0.68, 0.07, BRASS)
    for (const [z, a] of [
      [0.037, 0],
      [-0.037, Math.PI],
    ]) {
      // prettier-ignore
      k.push().move(0, 0.32, z).ry(a) // prettier-ignore
      k.face([[-0.23, 0.06], [0.23, 0.06], [0.23, 0.62], [-0.23, 0.62]], 0.002, '#a9e2f7') // prettier-ignore
      k.face([[-0.19, 0.3], [0.02, 0.58], [0.12, 0.58], [-0.19, 0.17]], 0.004, '#e6f9ff') // prettier-ignore
      k.pop()
    }
    k.pop()
  }
  k.pop()
}

export function make({ add, calm, play }) {
  const eyes = [-1, 1].map((s) =>
      add((k) => {
        k.ball(0, 0, 0, 0.1, { c: '#fffbe0', n: 10, m: 7, sz: 0.3, sy: 1.15, flat: 1 })
        k.ball(s * 0.008, -0.005, 0.03, 0.05, { c: '#1d1426', n: 8, m: 6, sz: 0.3, sy: 1.2, flat: 1 }) // prettier-ignore
      }),
    ),
    glow = add((k) => {
      // the light in the cave, once it has been brought there
      const arc = Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * 0.78, 0.62 + Math.sin((i / 12) * Math.PI) * 0.86]) // prettier-ignore
      k.face([[0.78, 0], ...arc, [-0.78, 0]], 0, '#ffe48a')
    })
  let lit = false,
    stir = 9,
    wait = 3,
    blink = 0
  const [gx, gz] = F.w(0, 0.088)
  glow.position.set(gx, at.y, gz)
  glow.rotation.y = KNOLL.a
  return {
    show(text) {
      lit = isDone((text && read(text)) || NEW)
    },
    // they come nearer, look about, and go back
    stir() {
      stir = 0
      play('squeak')
    },
    step(t, dt) {
      stir += dt
      if ((wait -= dt) < 0) {
        wait = 1.6 + (Math.sin(t * 7) + 1) * 1.4
        blink = calm ? 0 : 1
      }
      blink = Math.max(0, blink - dt * 7)
      glow.visible = lit
      const near = stir < 2.6 && !calm ? Math.sin((stir / 2.6) * Math.PI) : 0,
        u = calm ? 0 : Math.sin(t * 0.5) * 0.26 + Math.sin(stir * 4) * 0.1 * near,
        y = 0.66 + near * 0.16 + (calm ? 0 : Math.sin(t * 1.1) * 0.02),
        size = 1 + near * 0.55
      eyes.forEach((e, i) => {
        const [x, z] = F.w(u + (i ? 0.15 : -0.15) * size, 0.1)
        e.position.set(x, at.y + y, z)
        e.rotation.y = KNOLL.a
        e.scale.set(size, size * (1 - blink * 0.9), size)
      })
    },
  }
}
