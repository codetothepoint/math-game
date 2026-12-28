import { Matrix4, Vector3 } from 'three'
import { read, strike, write } from '../../../town-games/mouse-and-clock/mouse.ts'
import { clamp, ease } from '../../town/copies.js'
import { FACE, SPOTS } from '../land.js'
// The mouse that runs up the clock (specs/games/w04-cogsworth.md CG-401 to CG-403): out of its hole at the foot of the tower, up the corner
// stones, round the edge of the face to the twelve, and down again.
export { read }
const { x: X, z: Z, a: A, u: U } = SPOTS.mouse,
  [S, N] = [Math.sin(A), Math.cos(A)]
/** From the tower's own right and front to where that is in the town. */
const w = (u, v) => [X + u * N + v * S, Z - u * S + v * N]
const EDGE = FACE.r + 0.47, // how far from the middle of the face it runs round it
  UP = FACE.y - 0.1, // the way up the wall, and then a quarter round the face
  ROUND = (EDGE * Math.PI) / 2,
  WAY = UP + ROUND
/** Seconds: up, between two strokes, and down. */
const [CLIMB, STROKE, DOWN, LOOK] = [2.6, 0.85, 1.5, 0.75]
export const at = (([x, z]) => ({ x, z }))(w(U - 0.1, 0.35))
export const near = 9.5

export function still(k) {
  const [x, z] = w(U - 0.1, 0.156)
  k.push()
    .move(x - at.x, 0, z - at.z)
    .ry(A)
  const arch = [[-0.16, 0.02], [0.16, 0.02], ...Array.from({ length: 7 }, (_, i) => [Math.cos((i / 6) * Math.PI) * 0.16, 0.22 + Math.sin((i / 6) * Math.PI) * 0.16])] // prettier-ignore
  k.face(arch, 0.004, '#2b1d1a')
  k.path(arch.map((p) => [...p, 0.01]), '#6b4a3a', 1, true) // prettier-ignore
  k.pop()
}

/** Running along z, its feet at 0. spiky: with its fur on end. */
function mouse(k, spiky) {
  const fur = { c: '#8d8794', ink: '#33303c', w: 0.9 }
  k.soft(0, 0.13, -0.02, 0.14, 0.13, 0.23, 0.92, { ...fur, n: 9, m: 6 })
  k.soft(0, 0.15, 0.25, 0.1, 0.095, 0.13, 0.9, { ...fur, n: 9, m: 5 })
  k.ball(0, 0.13, 0.385, 0.032, { c: '#f08a95', ink: '#7a2a3a', n: 7, m: 5, w: 0.5 })
  for (const s of [-1, 1]) {
    k.soft(s * 0.105, 0.25, 0.19, 0.095, 0.095, 0.028, 0.9, { ...fur, n: 8, m: 4 })
    k.soft(s * 0.105, 0.25, 0.212, 0.062, 0.062, 0.015, 0.9, { c: '#ffb3bd', flat: 1, n: 7, m: 3 })
    k.ball(s * 0.052, 0.2, 0.335, 0.026, { c: '#1d1a24', n: 6, m: 4, flat: 1 })
    k.ball(s * 0.047, 0.212, 0.358, 0.009, { c: '#ffffff', n: 5, m: 3, flat: 1 })
    for (const z of [-0.16, 0.12]) k.soft(s * 0.12, 0.025, z, 0.035, 0.025, 0.055, 0.9, { c: '#f3a9b2', ink: '#7a2a3a', n: 7, m: 4, w: 0.5 }) // prettier-ignore
    for (const d of [-0.03, 0.02])
      k.seg([s * 0.05, 0.135, 0.35], [s * 0.21, 0.14 + d, 0.33], '#4a4654', 0.4)
  }
  k.tube([[0, 0.12, -0.23], [0.05, 0.1, -0.36], [-0.04, 0.09, -0.5], [0.05, 0.1, -0.64]], 0.018, 5, { c: '#f3a9b2', ink: '#7a2a3a', w: 0.5 }) // prettier-ignore
  if (spiky)
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        t = -0.95 + (i / 21) * 1.9,
        r = Math.sqrt(1 - t * t),
        [x, y, z] = [Math.sin(a) * r, Math.abs(Math.cos(a)) * r, t]
      k.rod([x * 0.12, 0.13 + y * 0.11, -0.02 + z * 0.2], [x * 0.29, 0.13 + y * 0.28, -0.02 + z * 0.36], 0.034, 4, { ...fur, r1: 0.003, w: 0.6 }) // prettier-ignore
    }
}

export function make({ town, add, calm, play, keep, player }) {
  const [smooth, wild] = [add((k) => mouse(k, false)), add((k) => mouse(k, true))],
    m = new Matrix4(),
    [on, over, side] = [new Vector3(), new Vector3(), new Vector3()]
  for (const g of [smooth, wild]) {
    g.matrixAutoUpdate = false
    g.visible = false
  }
  let last = 0,
    n = 0, // how many it strikes this time, or none while the mouse is at home
    t = 0, // how far through it all it is, in seconds
    fast = 1,
    look = 9,
    rung = 0,
    peek = 9,
    sway = 0
  /** Where it is so far along its way, and which way it heads: 1 is up. */
  function put(d, way, turn, size) {
    const wall = d < UP,
      a = wall ? 0 : (d - UP) / EDGE,
      [u, y] = wall
        ? [U + ((EDGE - U) * d) / UP, 0.1 + d]
        : [Math.cos(a) * EDGE, FACE.y + Math.sin(a) * EDGE],
      // in front of the tower's foot, then on its wall
      v = 0.17 - 0.2 * clamp((y - 0.35) / 0.4),
      [x, z] = w(u, v),
      lie = (way > 0 ? 0 : Math.PI) + a + turn
    // along the wall: straight up, turned by lie toward the left; its back is to the front
    on.set(-Math.sin(lie) * N, Math.cos(lie), Math.sin(lie) * S)
    over.set(S, 0, N)
    side.crossVectors(over, on)
    m.makeBasis(side, over, on).setPosition(x, y, z)
    return m.scale(side.setScalar(size))
  }
  const end = () => CLIMB + n * STROKE + DOWN
  return {
    show(text) {
      last = (text && read(text)) || 0
    },
    boxes: () => {
      const [x, z] = w(0, 0.12),
        [p, q] = w(U - 0.1, 0.2)
      return [
        { x, z, a: A, w: FACE.r + 0.36, d: 0.28, y: FACE.y - FACE.r - 0.3, h: 2 * FACE.r + 0.9 },
        { x: p, z: q, a: A, w: 0.4, d: 0.3, y: 0, h: 0.8 },
      ]
    },
    touch() {
      if (n) {
        // it stops, looks round, and goes on in more of a hurry (CG-401)
        if (look > LOOK) {
          look = 0
          fast = 1.9
          play('squeak')
        }
        return ''
      }
      last = n = strike(last)
      keep(write(last))
      ;[t, fast, look, rung] = [0, 1, 9, 0]
      play('squeak')
      play('patter')
      player('curious', 3)
      return `A mouse runs up the clock. The clock strikes ${last === 1 ? 'one' : last}, and down the mouse runs.`
    },
    stir() {
      if (n) return
      peek = 0
      play('squeak')
    },
    step(now, dt) {
      peek += dt
      look += dt
      sway = Math.max(0, sway - dt * 0.5)
      town.clock.swing = calm ? 0 : sway
      const body = (which) => {
        smooth.visible = which === smooth
        wild.visible = which === wild
      }
      if (!n) {
        // now and then it puts its head out
        const u = peek < 1.6 && !calm ? Math.sin((peek / 1.6) * Math.PI) : 0
        body(u > 0.02 ? smooth : null)
        if (u > 0.02) {
          const [x, z] = w(U - 0.1, -0.12 + ease(u) * 0.26)
          m.makeRotationY(A + Math.sin(peek * 9) * 0.3 * u).setPosition(x, 0.02, z)
          smooth.matrix.copy(m)
        }
        return
      }
      if (look > LOOK || calm) t += dt * fast
      const strokes = (t - CLIMB) / STROKE
      while (rung < n && strokes >= rung) {
        rung++
        play('strike')
        sway = 1
        if (rung === n) player('glad', 2)
      }
      const looking = look < LOOK ? Math.sin((look / LOOK) * Math.PI * 4) * 0.45 : 0,
        run = look < LOOK ? 0 : Math.sin(now * 34) * 0.09
      if (t >= end()) {
        n = 0
        peek = 9
        body(null)
        play('pop')
        return
      }
      if (t < CLIMB && !calm) {
        body(smooth)
        smooth.matrix.copy(
          put(ease(t / CLIMB) * 0.3 * WAY + (t / CLIMB) * 0.7 * WAY, 1, run + looking, 1.5),
        )
        if (Math.floor(t / 0.55) !== Math.floor((t - dt * fast) / 0.55)) play('patter')
      } else if (strokes < n || calm) {
        // it has to hold on for all of it
        const late = strokes - Math.floor(strokes),
          shake = calm ? 0 : Math.sin(now * 70) * 0.12 * (1 - late)
        body(late < 0.75 ? wild : smooth)
        const it = late < 0.75 ? wild : smooth
        it.matrix.copy(put(WAY, 1, shake + looking, 1.5 + (calm ? 0 : 0.18 * (1 - late) ** 2)))
      } else {
        const v = (t - CLIMB - n * STROKE) / DOWN
        body(wild)
        wild.matrix.copy(put(WAY * (1 - v), -1, run * 1.4 + looking, 1.5))
        if (Math.floor(v * 4) !== Math.floor((v - (dt * fast) / DOWN) * 4)) play('patter')
      }
    },
  }
}
