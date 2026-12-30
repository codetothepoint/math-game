import { C } from '../../town/parts.js'
import { TABLES } from '../festival.js'
import { SPOTS } from '../land.js'
// The festival's tables on the Hall's lawn (specs/games/w04-cogsworth.md CG-801). They are the town's own (../festival.js); what is here
// is the goose who has a chair at the one that stands apart.
export const at = { x: SPOTS.tables.x, z: SPOTS.tables.z },
  stand = SPOTS.tables.from
/** All the tables that are pushed together; and the one apart. */
const BOXES = [
  { x: 24.52, z: -11.24, a: 0, w: 2.1, d: 1.55, y: 0, h: 0.95 },
  { x: 28.2, z: -9.6, a: 0, w: 1.15, d: 1.15, y: 0, h: 1 },
]
export const box = BOXES[0]
const LONE = TABLES.at(-1),
  SEAT = [LONE.x, 0.42, LONE.z - 0.86]

export function make({ add, calm, play }) {
  const white = { c: '#fffdf6', ink: '#6e7488' },
    beak = { c: '#f58a2c', ink: '#7a360b' }
  const body = add((k) => {
      k.soft(0, 0.17, -0.02, 0.15, 0.15, 0.21, 0.9, { ...white, n: 8, m: 5, w: 0.8 })
      k.solid([[-0.07, 0.2, -0.18], [0.07, 0.2, -0.18], [0, 0.12, -0.2], [0, 0.3, -0.33]], [[0, 3, 1], [1, 3, 2], [2, 3, 0]], { ...white, w: 0.7 }) // prettier-ignore
      for (const s of [-1, 1]) {
        k.ball(s * 0.13, 0.19, -0.04, 0.1, { c: C.white, ink: '#6e7488', n: 7, m: 4, sx: 0.45, sz: 1.5, w: 0.6 }) // prettier-ignore
        k.box(s * 0.06, 0, 0.16, 0.06, 0.03, 0.12, { ...beak, w: 0.4, edge: 0 })
      }
    }),
    head = add((k) => {
      k.rod([0, 0, 0], [0, 0.3, 0.05], 0.062, 8, { ...white, r1: 0.05, w: 0.7 })
      k.ball(0, 0.36, 0.07, 0.08, { ...white, n: 8, m: 4, w: 0.7 })
      k.rod([0, 0.35, 0.13], [0, 0.33, 0.25], 0.036, 6, { ...beak, r1: 0.016, w: 0.5 })
      for (const s of [-1, 1]) k.ball(s * 0.06, 0.385, 0.11, 0.014, { c: '#1d1413', flat: 1, n: 5, m: 3 }) // prettier-ignore
      // its napkin
      k.lathe(0, 0.0, 0.01, [[0.12, 0], [0.066, 0.1], [0.066, 0.13]], 9, { c: '#e4573d', ink: '#6b1a14', w: 0.6 }) // prettier-ignore
    })
  body.add(head)
  head.position.set(0, 0.24, 0.12)
  head.rotation.order = 'YXZ'
  body.position.set(SEAT[0], at.y + SEAT[1], SEAT[2])
  let t = 9
  return {
    boxes: () => BOXES,
    // it stretches its neck, to see whether lunch is coming
    stir() {
      t = 0
      play('quack', 0)
    },
    step(now, dt) {
      t += dt
      const up = t < 1.8 && !calm ? Math.sin((t / 1.8) * Math.PI) : 0
      head.scale.set(1, 1 + up * 0.35, 1)
      head.rotation.set(-0.1 - up * 0.15, calm ? 0.4 : Math.sin(now * 0.7) * 0.7 * (1 - up) + Math.sin(t * 6) * up * 0.7, 0) // prettier-ignore
    },
  }
}
