import * as THREE from 'three'
import { fall, R, STACK, tumble } from '../../../town-games/orange-pyramid/oranges.ts'
import { gap, height } from '../town.js'
// The orange pyramid on its crate, on the grass up from Emmy’s stand (HG-301 to HG-303).
export const at = { x: -5.6, z: 9.2 }
const HIGH = 0.32,
  HALF = 0.52,
  FALL = 1.5,
  LIE = 3.1, // when the first goes back
  LAYER = 0.55,
  BACK = 0.5,
  HOP = 0.55,
  END = LIE + 2 * LAYER + BACK + 0.4

export const solids = [{ x: at.x, z: at.z, a: 0, w: HALF, d: HALF }]
const WHOLE = { x: at.x, z: at.z, a: 0, w: HALF, d: HALF, h: 1.15 }
export const box = WHOLE

export function still(k) {
  const wood = { c: '#d39351', tc: '#f0c48b', ink: '#5e3112', w: 0.8 }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) k.box(x * 0.46, 0, z * 0.46, 0.09, HIGH, 0.09, wood)
  for (const s of [-1, 1])
    for (const y of [0.05, 0.19]) {
      k.box(0, y, s * 0.5, 1.04, 0.1, 0.04, wood)
      k.box(s * 0.5, y, 0, 0.04, 0.1, 1.04, wood)
    }
  k.box(0, HIGH - 0.05, 0, 0.96, 0.05, 0.96, wood)
}

export function make({ many, calm, play, person, player, town }) {
  const fruit = many((k) => {
      k.ball(0, 0, 0, R, { c: '#ff9a2e', ink: '#8a4208', n: 10, m: 7, w: 0.7 })
      // the green star at its top, which shows it roll
      k.push().move(0, R * 0.97, 0)
      for (let i = 0; i < 5; i++) {
        k.push().ry((i / 5) * Math.PI * 2)
        k.floor(
          [
            [-0.018, 0],
            [0.018, 0],
            [0, 0.062],
          ],
          0.012,
          '#3f8f4a',
        )
        k.pop()
      }
      k.pop()
    }, STACK.length),
    [m, pos, one] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)],
    q = STACK.map((_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * 2.4, 0))),
    spun = new THREE.Quaternion(),
    axis = new THREE.Vector3(),
    spot = STACK.map((s) => ({ x: at.x + s.x, y: 0, z: at.z + s.z }))
  let t = 99,
    rest = [],
    late = [], // each starts at its own moment, the top one first
    hop = STACK.map(() => 9),
    wobble = 9,
    drawn = false
  const base = () => at.y + HIGH
  function put(i, x, y, z, turn = q[i]) {
    spot[i] = { x, y, z }
    fruit.put(i, m.compose(pos.set(x, y, z), turn, one))
  }
  function stacked() {
    STACK.forEach((s, i) => {
      const lean =
        calm || wobble > 0.9 ? 0 : Math.sin(wobble * 24) * 0.03 * (0.9 - wobble) * s.layer
      put(i, at.x + s.x + lean, base() + s.y, at.z + s.z + lean)
    })
  }
  return {
    show() {
      t = 99
      drawn = false
    },
    boxes: () =>
      t > END
        ? [WHOLE]
        : spot.map(({ x, y, z }) => ({ x, z, a: 0, w: R * 1.7, d: R * 1.7, y: y - R, h: R * 2.4 })),
    /** me: nothing rolls into whoever is looking. */
    touch(me) {
      if (t <= END) {
        // one of the loose ones hops
        const lying = STACK.map((_, i) => i).filter(
          (i) => rest[i] && t > late[i] + FALL && hop[i] > HOP,
        )
        const i = lying[Math.floor(Math.random() * lying.length)]
        if (i !== undefined && t < LIE) hop[i] = 0
        play('hop')
        return 'One of the oranges hops.'
      }
      const free = (u, v) => {
        const [x, z] = [at.x + u, at.z + v]
        return (
          Math.hypot(x - me.x, z - me.z) > 0.95 &&
          !town.onRoad(x, z, R + 0.05) &&
          !town.blocked(x, z, R + 0.05) &&
          Math.abs(height(x, z) - at.y) < 0.08 &&
          town.solids.every((s) => (s.x === at.x && s.z === at.z) || gap(s, x, z) > R + 0.05)
        )
      }
      rest = tumble(free)
      late = STACK.map((s, i) => (2 - s.layer) * 0.11 + (i % 5) * 0.03)
      hop = STACK.map(() => 9)
      t = calm ? LIE - 1.2 : 0
      play('tumble')
      person('produce', 'sigh', 2.4, 0.9)
      player('puzzled', 1.6)
      return 'All 14 oranges tumble down. Emmy stacks them again: 9, 4 and 1.'
    },
    stir() {
      wobble = 0
    },
    step(now, dt) {
      if (t > END && wobble > 0.9 && drawn) return
      const was = t
      t += dt
      wobble += dt
      if (t > END) {
        stacked()
        drawn = true
        return
      }
      drawn = false
      STACK.forEach((s, i) => {
        const home = [at.x + s.x, base() + s.y, at.z + s.z],
          back = LIE + s.layer * LAYER + (i % 9) * 0.035
        if (!rest[i]) {
          // nowhere to roll: it only jumps
          const v = Math.min(1, Math.max(0, (t - late[i]) / 0.6))
          return put(i, home[0], home[1] + (calm ? 0 : Math.sin(Math.PI * v) * 0.3), home[2])
        }
        const [ux, uz] = [rest[i][0] - s.x, rest[i][1] - s.z],
          far = Math.hypot(ux, uz),
          roll = (v) =>
            spun.setFromAxisAngle(axis.set(uz / far, 0, -ux / far), (v * far) / R).multiply(q[i])
        if (t < back) {
          const v = Math.min(1, Math.max(0, (t - late[i]) / FALL)),
            { along, y } = fall(HIGH + s.y, v),
            h = (hop[i] += dt) < HOP && !calm ? Math.sin((Math.PI * hop[i]) / HOP) * 0.42 : 0
          if (i % 3 === 0 && was < late[i] + FALL * 0.4 && t >= late[i] + FALL * 0.4) play('bounce')
          return put(i, home[0] + ux * along, at.y + y + h, home[2] + uz * along, roll(along))
        }
        const v = calm ? 1 : Math.min(1, (t - back) / BACK),
          e = v * v * (3 - 2 * v)
        if (was < back + BACK && t >= back + BACK && i % 3 === 0) play('bounce')
        put(
          i,
          home[0] + ux * (1 - e),
          at.y + R + (HIGH + s.y - R) * e + Math.sin(Math.PI * v) * 0.75,
          home[2] + uz * (1 - e),
          roll(1 - e),
        )
      })
    },
  }
}
