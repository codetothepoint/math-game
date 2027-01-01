import { along, CORNERS, HALF, isRead, SIDES } from '../../../town-games/square-crab/square.ts'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { EW } from '../parts.js'
import { makeClock } from './moment.js'
// The square crab (specs/games/w04-compass-point.md CO-501 to CO-503): it goes sideways, as crabs do, along the four sides of a perfect
// square, turns a square corner at each pebble, and its feet leave the square in the sand.
export const read = (text) => (isRead(text) ? text : null)
const S = SPOTS.crab,
  A = YAW, // its square lies straight to the usual view
  [C0, S0] = [Math.cos(A), Math.sin(A)],
  to = ([u, v]) => [S.x + u * C0 + v * S0, S.z - u * S0 + v * C0]
export const at = { x: S.x, z: S.z }
/** The sand inside its four pebbles is its own. */
export const solids = [{ x: S.x, z: S.z, a: A, w: HALF + 0.5, d: HALF + 0.5 }]
const RED = { c: '#e4573d', ink: '#641709', w: 0.8 },
  LIGHT = { c: '#f58a6c', ink: '#641709', w: 0.7 },
  WALK = 1.15,
  TURN = 0.42,
  EACH = WALK + TURN,
  PROUD = 1.5,
  PRINTS = 13 // to a side

export function still(k) {
  // a pebble outside every corner
  k.push().ry(A)
  CORNERS.forEach(([u, v], i) => {
    const s = (HALF + 0.5) / HALF
    k.ball(u * s, 0.03, v * s, 0.12, { c: ['#f4eedd', '#cfd8df', '#f7c9b4', '#dfe3c8'][i], ink: '#8a7d63', n: 9, m: 5, sy: 0.6, sx: 1.25 }) // prettier-ignore
  })
  k.pop()
}
function shell(k) {
  k.ball(0, 0.2, 0, 0.24, { ...RED, n: 14, m: 8, sy: 0.62, sz: 0.78 })
  k.ball(0, 0.15, 0.04, 0.2, { c: LIGHT.c, n: 12, m: 6, sy: 0.5, sz: 0.8, flat: 1 })
  for (const [u, v] of [[-0.09, 0.02], [0.1, -0.03], [0, -0.1]]) k.ball(u, 0.335, v, 0.028, { c: '#ffb89f', n: 6, m: 4, sy: 0.4, flat: 1 }) // prettier-ignore
  for (const s of [-1, 1]) {
    k.rod([s * 0.08, 0.3, 0.12], [s * 0.095, 0.44, 0.15], 0.02, 5, RED)
    k.ball(s * 0.095, 0.47, 0.155, 0.052, { c: '#ffffff', ink: '#641709', n: 9, m: 6, w: 0.5 })
    k.ball(s * 0.095, 0.475, 0.2, 0.025, { c: '#17121f', n: 6, m: 4, flat: 1 })
  }
  k.path([[-0.07, 0.19, 0.187], [-0.03, 0.165, 0.198], [0.03, 0.165, 0.198], [0.07, 0.19, 0.187]], '#641709', 1.1) // prettier-ignore
}
/** Every other leg of its six: they go in turn. */
const walkers = (odd) => (k) => {
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      if ((i + (s > 0 ? 1 : 0)) % 2 !== odd) continue
      const z = -0.1 + i * 0.09
      k.rod([s * 0.18, 0.16, z], [s * 0.34, 0.2, z * 1.5], 0.026, 5, RED)
      k.rod([s * 0.34, 0.2, z * 1.5], [s * 0.41, 0, z * 1.9], 0.02, 5, RED)
    }
}
const claw = (s) => (k) => {
  k.rod([0, 0, 0], [s * 0.1, 0.08, 0.1], 0.034, 6, RED)
  k.push().move(s * 0.12, 0.13, 0.13).rz(s * -0.3) // prettier-ignore
  k.ball(0, 0, 0, 0.085, { ...LIGHT, n: 9, m: 6, sz: 0.7 })
  for (const e of [-1, 1]) k.solid([[e * 0.02, 0.03, 0.03], [e * 0.085, 0.03, 0.02], [e * 0.05, 0.03, -0.04], [e * 0.045, 0.2, 0]], [[0, 1, 3], [1, 2, 3], [2, 0, 3], [1, 0, 3], [2, 1, 3], [0, 2, 3]], LIGHT) // prettier-ignore
  k.pop()
}

export function make({ add, many, calm, play, keep, player, town }) {
  const crab = add(shell),
    legs = [0, 1].map((i) => add(walkers(i))),
    claws = [1, -1].map((s) => add(claw(s))),
    prints = many((k) => {
      k.box(0, 0, 0, 0.13, 0.012, 0.06, { c: EW.wet, ink: '#a8834a', w: 0.35, edge: 0 })
    }, PRINTS * SIDES)
  crab.add(...legs, ...claws)
  const clock = makeClock(calm)
  let drawn = 0, // how many sides of its square are in the sand
    stir = 9,
    heard = -1
  const lasts = SIDES * EACH + PROUD
  const busy = () => clock.t < lasts
  const ground = (x, z) => town.height(x, z)
  return {
    boxes: () => [{ x: crab.position.x, z: crab.position.z, a: A, w: 0.5, d: 0.42, y: crab.position.y, h: 0.55 }], // prettier-ignore
    show(text) {
      drawn = text ? SIDES : 0
    },
    touch() {
      if (busy()) {
        clock.end()
        drawn = SIDES
        return ''
      }
      keep('1')
      // or still: across from where it began, with half of its square behind it
      clock.start(2 * EACH + TURN)
      drawn = 0
      heard = -1
      play('patter')
      player('curious', 3)
      return 'A crab goes sideways along the four sides of a square. It turns a square corner at every pebble, and leaves a perfect square in the sand.'
    },
    // it puts up its claws
    stir() {
      if (busy()) return
      stir = 0
      play('clack')
    },
    step(now, dt) {
      clock.step(dt)
      const { t } = clock
      stir += dt
      const on = busy(),
        side = on ? Math.min(SIDES, Math.floor(t / EACH)) : SIDES,
        u = on && side < SIDES ? t - side * EACH : 0,
        go = side < SIDES ? ease(clamp((u - TURN) / WALK)) : 0,
        // at a corner it stops, and turns
        turned = side < SIDES ? (side ? ease(clamp(u / TURN)) : 1) : 1,
        { p, turn } = side < SIDES && on ? along(side + Math.min(go, 0.9999), turned) : along(0), // prettier-ignore
        home = on && side === SIDES ? ease(clamp((t - SIDES * EACH) / 0.35)) : 1,
        [x, z] = to(p),
        walks = go > 0 && go < 1
      if (on) drawn = side + (side < SIDES ? go : 0)
      else if (drawn) drawn = SIDES
      if (on && side > heard && side <= SIDES) {
        heard = side
        play(side === SIDES ? 'clap' : side ? 'tick' : 'patter')
      }
      const proud = on && side === SIDES ? Math.sin(clamp((t - SIDES * EACH) / PROUD) * Math.PI) : stir < 1.4 && !calm ? Math.sin((stir / 1.4) * Math.PI) : 0, // prettier-ignore
        step = walks && !calm ? Math.sin(t * 34) : 0
      crab.position.set(x, ground(x, z) + Math.abs(step) * 0.02 + proud * 0.03, z)
      // home again it turns once more, to be as it was
      crab.rotation.set(0, A + (on && side === SIDES ? along(3).turn + (home * Math.PI) / 2 : turn), step * 0.05, 'YXZ') // prettier-ignore
      crab.scale.setScalar(1.25)
      legs.forEach((l, i) => {
        l.rotation.z = (i ? -1 : 1) * step * 0.16
        l.position.y = Math.max(0, (i ? -1 : 1) * step) * 0.035
      })
      claws.forEach((c, i) => {
        const s = i ? -1 : 1
        c.position.set(s * 0.2, 0.25, 0.1)
        c.rotation.set(-0.5 * proud + (calm ? 0 : Math.sin(now * 1.7 + i) * 0.06), 0, s * (proud * 0.5 + (proud ? Math.sin(t * 16 + stir * 14) * 0.25 * proud : 0))) // prettier-ignore
      })
      for (let i = 0; i < PRINTS * SIDES; i++) {
        const s = (i + 0.5) / PRINTS
        if (s > drawn) {
          prints.put(i, null)
          continue
        }
        const n = along(s),
          // two feet, one to each side of its way
          off = (i % 2 ? 0.045 : -0.045) * 1.2,
          out = [Math.sin(n.turn), Math.cos(n.turn)],
          [px, pz] = to([n.p[0] + out[0] * off, n.p[1] + out[1] * off])
        prints.put(i, put(px, ground(px, pz) + 0.004, pz, A + n.turn))
      }
    },
  }
}
