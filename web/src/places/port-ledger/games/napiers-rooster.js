import { read, SOOTY } from '../../../town-games/napiers-rooster/rooster.ts'
import { C } from '../../town/parts.js'
import { YAW } from '../land.js'
import { put, spare } from '../../town/copies.js'
// Napier's black rooster on the landing (specs/games/w04-port-ledger.md PG-601 to PG-603).
export { read }
export const at = { x: -2.3, z: 3.5 }
/** Where AST-3R is to pet it. */
export const beside = [-2.3, 2.5]
const TOP = 0.44,
  CROW = 1.1 // seconds
export const solids = [{ x: at.x, z: at.z, a: 0, w: 0.32, d: 0.32 }]
export const box = { x: at.x, z: at.z, a: 0, w: 0.4, d: 0.4, h: 1.25 }

export function still(k) {
  k.box(0, 0, 0, 0.6, TOP, 0.6, { c: '#e2ac6c', tc: '#efc286', ink: C.woodI })
  for (const s of [-1, 1]) {
    k.seg([-0.28, 0.06, s * 0.303], [0.28, TOP - 0.06, s * 0.303], C.woodI, 0.5)
    k.seg([s * 0.303, 0.06, -0.28], [s * 0.303, TOP - 0.06, 0.28], C.woodI, 0.5)
  }
}
const FEATHER = { c: '#2f2d3a', ink: '#0f0e16' }
function body(k) {
  for (const s of [-1, 1])
    k.rod([s * 0.06, 0.16, 0], [s * 0.06, 0, 0.02], 0.016, 5, { c: '#e0a33a', flat: 1 })
  k.soft(0, 0.27, 0, 0.16, 0.15, 0.21, 0.9, { ...FEATHER, n: 12, m: 8, w: 0.8 })
  for (const s of [-1, 1])
    k.soft(s * 0.15, 0.29, -0.03, 0.04, 0.1, 0.15, 0.9, {
      ...FEATHER,
      c: '#454257',
      n: 9,
      m: 5,
      w: 0.6,
    })
  // a tail like a fountain
  for (const [a, l, c] of [
    [0.25, 0.42, '#3d5a63'],
    [0.7, 0.44, '#2f2d3a'],
    [1.15, 0.36, '#4d4370'],
  ])
    k.tube(
      Array.from({ length: 5 }, (_, i) => {
        const u = i / 4,
          b = a + u * 1.25
        return [
          0,
          0.33 + Math.cos(a) * l * u - 0.25 * u * u * Math.sin(b),
          -0.15 - l * Math.sin(b) * u,
        ]
      }),
      0.036,
      6,
      { ...FEATHER, c, w: 0.6 },
    )
}
function head(k) {
  k.rod([0, -0.1, -0.03], [0, 0.17, 0.03], 0.085, 8, { ...FEATHER, r1: 0.06, w: 0.8 })
  k.ball(0, 0.21, 0.04, 0.085, { ...FEATHER, n: 9, m: 6, w: 0.8 })
  const red = { c: '#e0433c', ink: '#6b1a14', w: 0.6 }
  for (const [z, y] of [
    [0.09, 0.29],
    [0.035, 0.32],
    [-0.02, 0.295],
  ])
    k.ball(0, y, z, 0.034, { ...red, n: 7, m: 4 })
  k.soft(0, 0.13, 0.11, 0.02, 0.045, 0.022, 0.9, { ...red, n: 7, m: 4 })
  k.push()
    .move(0, 0.205, 0.11)
    .rx(Math.PI / 2)
  k.cyl(0, 0, 0, 0.026, 0, 0.09, 6, { c: '#fbc84a', ink: '#7d4a0c', w: 0.5 })
  k.pop()
  for (const s of [-1, 1]) {
    k.ball(s * 0.063, 0.225, 0.085, 0.022, { c: '#fff8ea', n: 7, m: 5, flat: 1 })
    k.ball(s * 0.072, 0.226, 0.096, 0.012, { c: '#0f0e16', n: 6, m: 4, flat: 1 })
  }
}

export function make({ add, many, calm, play, keep, player, soot }) {
  const [bird, neck] = [add(spare(body)), add(spare(head))],
    puffs = many(
      (k, i) =>
        k.ball(0, 0, 0, 0.13, { c: ['#4b4954', '#625f6c', '#3a3843'][i % 3], n: 7, m: 5, flat: 1 }),
      12,
    )
  let t = 9,
    look = 9
  bird.position.set(at.x, at.y + TOP, at.z)
  bird.rotation.order = 'YXZ'
  bird.rotation.y = YAW - 0.25
  neck.position.set(0, 0.4, 0.13)
  bird.add(neck)
  return {
    beside,
    touch() {
      // one tap while it crows ends that, and is no more (TG-26)
      if (t < CROW + 0.4) {
        t = 9
        return ''
      }
      t = 0
      play('crow')
      keep('1')
      player('puzzled', 2.6)
      soot(SOOTY)
      return 'AST-3R pets the black rooster, and comes away covered in soot.'
    },
    stir() {
      if (t < 2) return
      look = 0
      play('cluck')
    },
    step(now, dt) {
      t += dt
      look += dt
      if (!calm) {
        const crow = t < CROW ? Math.sin((t / CROW) * Math.PI) : 0,
          peck = look < 0.8 ? Math.abs(Math.sin((look / 0.8) * Math.PI * 2)) : 0
        neck.position.y = 0.4 + crow * 0.07
        neck.rotation.set(-crow * 0.5 + peck * 0.5, Math.sin(now * 0.7) * 0.35 * (1 - crow), 0)
        bird.position.y =
          at.y + TOP + (t < 0.5 ? Math.abs(Math.sin((t / 0.5) * Math.PI * 2)) * 0.09 : 0)
      }
      for (let i = 0; i < 12; i++) {
        const v = (t - (i % 4) * 0.06) / 1.5,
          a = i * 2.4,
          far = (0.2 + (i % 3) * 0.16) * (1 - (1 - v) ** 2) * 1.5
        puffs.put(
          i,
          v > 0 && v < 1 && !calm
            ? put(
                at.x + Math.sin(a) * far,
                at.y + TOP + 0.3 + v * 0.7 + (i % 2) * 0.1,
                at.z + Math.cos(a) * far,
                0,
                (0.6 + v * 1.1) * Math.min(1, (1 - v) * 3),
              )
            : null,
        )
      }
    },
  }
}
