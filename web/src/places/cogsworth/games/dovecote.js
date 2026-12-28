import { DOORS, NEW, read } from '../../../town-games/dovecote/doors.ts'
import { C } from '../../town/parts.js'
import { put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
import { WHEEL } from '../parts.js'
import { digits } from './digits.js'
// The barn's dovecote on its pole (specs/games/w04-cogsworth.md CG-301, CG-305): twelve doors all round it, as the player left them, and a dove
// on the wire over each one that somebody waits at.
export const at = { x: SPOTS.dovecote.x, z: SPOTS.dovecote.z },
  stand = [-12.6, 13.1]
const [FOOT, R, HIGH] = [1.2, 0.7, 1.12],
  OUT = R + 0.16, // how far out the wire runs, so that the doves on it are clear of the roof
  WIRE = FOOT + 0.8,
  TURN = Math.PI / DOORS
export const solids = [{ x: at.x, z: at.z, r: 0.5 }]
export const box = { x: at.x, z: at.z, a: 0, w: 0.72, d: 0.72, h: 3.4 }
/** Which way the ith door faces: the first is to the left of whoever stands north of it. */
const facing = (i) => Math.PI + TURN + (DOORS / 4 - 1 - i) * 2 * TURN

export function still(k) {
  const post = { c: '#a5743f', ink: C.woodI }
  k.cyl(0, 0, 0, 0.42, 0.36, 0.14, 12, { c: C.stone, ink: C.stoneL })
  k.box(0, 0.1, 0, 0.24, FOOT - 0.1, 0.24, post)
  for (const a of [0, 1, 2, 3]) {
    k.push().ry((a * Math.PI) / 2)
    k.rod([0, FOOT - 0.42, 0.1], [0, FOOT + 0.02, 0.5], 0.05, 5, post)
    k.pop()
  }
  k.cyl(0, FOOT - 0.03, 0, R + 0.1, R + 0.1, 0.09, 18, { c: '#c98d4c', ink: C.woodI })
  // a white wall of twelve sides
  k.cyl(0, FOOT + 0.05, 0, R, R, HIGH, DOORS, {
    c: '#fffaf0',
    ink: '#8a7a66',
    round: false,
    edge: 0.4,
  })
  k.lathe(0, FOOT + HIGH + 0.02, 0, [[R + 0.07, 0], [R + 0.05, 0.08], [0.42, 0.34], [0.16, 0.7], [0.02, 0.98]], 18, { c: WHEEL.redL, ink: WHEEL.redI }) // prettier-ignore
  k.ball(0, FOOT + HIGH + 1.02, 0, 0.09, { c: WHEEL.brass, ink: WHEEL.brassI, n: 9, m: 6 })
  const wire = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * 2 * Math.PI
    return [Math.sin(a) * OUT, WIRE, Math.cos(a) * OUT]
  })
  k.path(wire, '#5b6677', 0.8, true)
  for (const i of [0, 1, 2, 3, 4, 5]) {
    const a = TURN * 2 * (2 * i),
      [s, c] = [Math.sin(a), Math.cos(a)]
    k.seg([s * R, WIRE, c * R], [s * OUT, WIRE, c * OUT], '#5b6677', 0.8)
  }
  const deep = R * Math.cos(TURN)
  for (let i = 0; i < DOORS; i++) {
    k.push().ry(facing(i))
    k.face(way(0.2, 0.34, FOOT + 0.35), deep + 0.004, '#4a2f24')
    k.path(
      way(0.225, 0.36, FOOT + 0.34).map((p) => [...p, deep + 0.008]),
      '#a5743f',
      1.1,
      true,
    )
    k.rod([-0.11, FOOT + 0.31, deep + 0.05], [0.11, FOOT + 0.31, deep + 0.05], 0.02, 5, { c: '#e2ac6c', ink: C.woodI, w: 0.5 }) // prettier-ignore
    digits(k, i + 1, 0, FOOT + 0.185, deep + 0.012, 0.17, '#4a2318', 0.8)
    k.pop()
  }
}
/** An arched way in: how wide, how high, and where its foot is. */
const way = (w, h, y) => [
  [-w / 2, y],
  [w / 2, y],
  ...Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI
    return [(Math.cos(a) * w) / 2, y + h - w / 2 + (Math.sin(a) * w) / 2]
  }),
]
function dove(k) {
  k.size(1.3)
  const white = { c: '#ffffff', ink: '#5b6677', w: 0.6 },
    grey = { c: '#c3d3e6', ink: '#5b6677', w: 0.5 }
  k.soft(0, 0.085, -0.01, 0.066, 0.078, 0.088, 0.9, { ...white, n: 7, m: 4 })
  k.ball(0, 0.185, 0.035, 0.052, { ...white, n: 7, m: 4 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.055, 0.095, -0.035, 0.05, { ...grey, n: 5, m: 3, sx: 0.4, sz: 1.7 })
    k.ball(s * 0.028, 0.195, 0.078, 0.01, { c: '#22202a', flat: 1, n: 4, m: 3 })
  }
  k.rod([0, 0.18, 0.08], [0, 0.17, 0.12], 0.014, 4, {
    r1: 0.003,
    c: '#ffb23d',
    ink: '#7a4a0b',
    w: 0.4,
  })
  k.solid([[-0.03, 0.05, -0.08], [0.03, 0.05, -0.08], [0.045, 0, -0.2], [-0.045, 0, -0.2]], [[0, 1, 2, 3], [3, 2, 1, 0]], grey) // prettier-ignore
}

export function make({ many, calm, play }) {
  const doors = many((k) => {
      // hung on its left side
      k.slab(
        way(0.2, 0.34, 0).map(([x, y]) => [x + 0.1, y]),
        0,
        0.02,
        { c: '#6fb8a4', ink: WHEEL.greenI, w: 0.6 },
      )
      k.ball(0.165, 0.14, 0.03, 0.014, { c: WHEEL.brassL, ink: WHEEL.brassI, n: 4, m: 2, w: 0.4 })
    }, DOORS),
    doves = many(dove, DOORS),
    deep = R * Math.cos(TURN) + 0.012
  let now = NEW,
    t = 9
  return {
    show(text) {
      now = (text && read(text)) || NEW
      for (let i = 0; i < DOORS; i++) {
        const a = facing(i),
          [s, c] = [Math.sin(a), Math.cos(a)]
        doors.put(
          i,
          put(at.x + s * deep - c * 0.1, at.y + FOOT + 0.35, at.z + c * deep + s * 0.1, a - (now.open[i] ? 1.9 : 0)), // prettier-ignore
        )
      }
    },
    stir() {
      t = 0
      play('coo')
    },
    step(time, dt) {
      t += dt
      const hop = t < 0.6 && !calm ? Math.abs(Math.sin((t / 0.6) * Math.PI * 2)) * 0.06 : 0
      for (let i = 0; i < DOORS; i++) {
        const a = facing(i)
        doves.put(
          i,
          now.doves[i]
            ? put(at.x + Math.sin(a) * OUT, at.y + WIRE + hop, at.z + Math.cos(a) * OUT, a + (calm ? 0 : Math.sin(time * 0.6 + i * 2) * 0.35)) // prettier-ignore
            : null,
        )
      }
    },
  }
}
