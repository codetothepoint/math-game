import * as THREE from 'three'
import { hat, NEW, ORDERS, read, shuffle, write } from '../../../town-games/duck-shuffle/ducks.ts'
import { bankL } from '../town.js'
// The three ducks on the river (HG-201 to HG-204). They swim in a line, up one side of their stretch and down the other.
const LONG = 2.1, // half of each straight
  TURN = 0.45, // how far the two straights are from the middle
  ROUND = 4 * LONG + 2 * Math.PI * TURN,
  APART = 0.92,
  PACE = 0.34,
  WATER = -0.47,
  DOWN = 0.45,
  UNDER = 1.05,
  NEXT = 0.36, // seconds from one coming up to the next
  UP = 0.45,
  DUCKS = [
    { size: 1, c: '#ffffff', ink: '#6e7488' },
    { size: 0.8, c: '#b9834f', ink: '#5e3112', neck: '#3f7f5c' },
    { size: 0.6, c: '#ffe08a', ink: '#8a5a14' },
  ],
  SAID = ['the big white duck', 'the brown duck', 'the little yellow duck']
export { read }
/** They are out on the water, and their line has to be seen from the lane. */
export const beside = 5.5
/** Below them on the screen, so that it hides neither them nor AST-3R on the bank. */
export const front = 4.2
export const at = { x: bankL(-3.4) + 2.1, z: -3.4 }

function duck(k, { size, c, ink, neck }) {
  k.push().size(size)
  k.ball(0, 0.08, 0, 0.26, { c, ink, n: 10, m: 6, sx: 0.85, sy: 0.7, sz: 1.25, w: 0.8 })
  k.ball(0, 0.36, 0.24, 0.16, { c: neck ?? c, ink, n: 9, m: 5, w: 0.8 })
  // a tail that turns up, and folded wings
  k.solid(
    [
      [-0.09, 0.12, -0.24],
      [0.09, 0.12, -0.24],
      [0, 0.02, -0.26],
      [0, 0.27, -0.42],
    ],
    [
      [0, 3, 1],
      [1, 3, 2],
      [2, 3, 0],
      [0, 1, 2],
    ],
    { c, ink, w: 0.8 },
  )
  for (const s of [-1, 1])
    k.ball(s * 0.19, 0.13, -0.05, 0.13, {
      c,
      ink,
      n: 8,
      m: 5,
      sx: 0.45,
      sy: 0.75,
      sz: 1.35,
      w: 0.7,
    })
  k.solid(
    [
      [-0.07, 0.35, 0.38],
      [0.07, 0.35, 0.38],
      [0, 0.33, 0.54],
      [0, 0.4, 0.38],
    ],
    [
      [0, 2, 1],
      [0, 1, 3],
      [1, 2, 3],
      [2, 0, 3],
    ],
    { c: '#ff9a3d', ink: '#7a360b', w: 0.6 },
  )
  for (const s of [-1, 1]) k.ball(s * 0.1, 0.4, 0.35, 0.025, { c: '#1d1413', flat: 1, n: 5, m: 4 })
  k.pop()
}
function sailor(k) {
  const s = DUCKS[2].size
  k.push()
    .move(0, 0.49 * s, 0.22 * s)
    .rx(-0.12)
  k.cyl(0, 0, 0, 0.1, 0.11, 0.045, 12, { c: '#2f5fa8', ink: '#16294d', w: 0.6 })
  k.lathe(
    0,
    0.04,
    0,
    [
      [0.1, 0],
      [0.16, 0.035],
      [0.13, 0.075],
      [0.02, 0.085],
    ],
    12,
    { c: '#fffdf6', ink: '#6e7488', w: 0.7 },
  )
  k.ball(0, 0.135, 0, 0.026, { c: '#e0564a', ink: '#6b1a14', n: 6, m: 4, w: 0.4 })
  k.pop()
}

/** Where on the river s is, and which way it swims there. */
function along(s) {
  s = ((s % ROUND) + ROUND) % ROUND
  const bend = Math.PI * TURN
  let u, v, way
  if (s < 2 * LONG) [u, v, way] = [TURN, LONG - s, Math.PI]
  else if (s < 2 * LONG + bend) {
    const a = (s - 2 * LONG) / TURN
    ;[u, v, way] = [Math.cos(a) * TURN, -LONG - Math.sin(a) * TURN, Math.PI + a]
  } else if (s < 4 * LONG + bend) [u, v, way] = [-TURN, s - 3 * LONG - bend, 0]
  else {
    const a = (s - 4 * LONG - bend) / TURN
    ;[u, v, way] = [-Math.cos(a) * TURN, LONG + Math.sin(a) * TURN, a]
  }
  const z = at.z + v,
    lean = Math.atan2(bankL(z + 0.4) - bankL(z - 0.4), 0.8)
  return [bankL(z) + 2.1 + u, z, way + lean]
}

export function make({ add, many, calm, play, keep, player }) {
  const birds = DUCKS.map((d) => add((k) => duck(k, d))),
    cap = add(sailor),
    rings = many((k) => {
      const rim = (r) =>
        Array.from({ length: 18 }, (_, i) => {
          const a = (i / 18) * 2 * Math.PI
          return [Math.sin(a) * r, 0, Math.cos(a) * r]
        })
      k.solid(
        [...rim(1), ...rim(0.86)],
        Array.from({ length: 18 }, (_, i) => [i, (i + 1) % 18, 18 + ((i + 1) % 18), 18 + i]),
        { c: '#dff5fd', flat: 1 },
      )
    }, 3),
    bubbles = many((k) => k.ball(0, 0, 0, 1, { c: '#eefaff', ink: '#5fa9cf', n: 6, m: 4 }), 9),
    m = new THREE.Matrix4(),
    foam = Array.from({ length: 9 }, () => ({ t: 9, x: 0, z: 0, s: 0 }))
  cap.visible = false
  birds[2].add(cap)
  let ducks = NEW,
    line = ORDERS[0], // as they show, which is behind the rules while they are under
    wore = false,
    t = 9,
    swum = 3,
    bob = 9,
    who = 0,
    turn = 0
  const length = UNDER + 2 * NEXT + UP,
    blow = (x, z) => {
      const b = foam[turn++ % foam.length]
      Object.assign(b, {
        t: 0,
        x: x + (Math.random() - 0.5) * 0.5,
        z: z + (Math.random() - 0.5) * 0.5,
      })
      b.s = 0.055 + Math.random() * 0.045
    }
  function settle() {
    line = ORDERS[ducks.order]
    cap.visible = wore = hat(ducks)
  }
  return {
    show(text) {
      ducks = (text && read(text)) || NEW
      t = 9
      settle()
    },
    boxes: () =>
      birds.map((g, i) => {
        const r = Math.max(0.34, 0.42 * DUCKS[i].size)
        return {
          x: g.position.x,
          z: g.position.z,
          a: 0,
          w: r,
          d: r,
          y: WATER - 0.1,
          h: 0.2 + 0.5 * DUCKS[i].size,
        }
      }),
    touch() {
      if (t < length) {
        play('pop')
        for (const g of birds) blow(g.position.x, g.position.z)
        return 'Bubbles come up.'
      }
      ducks = shuffle(ducks)
      keep(write(ducks))
      play('splash')
      t = 0
      player('glad', 1.4)
      const names = ORDERS[ducks.order].map((i) => SAID[i])
      return `They dive and come up again: ${names.join(', ')}.${hat(ducks) && !wore ? ' The little one has a sailor hat on.' : ''}`
    },
    stir() {
      if (t < length) return
      who = Math.floor(Math.random() * 3)
      bob = 0
      play('quack', who)
    },
    step(now, dt) {
      const before = t
      t = Math.min(length + 1, t + dt)
      bob += dt
      swum += dt * PACE
      const passed = (at) => before < at && t >= at
      if (passed(DOWN)) for (const g of birds) blow(g.position.x, g.position.z)
      if (passed(UNDER - 0.2)) line = ORDERS[ducks.order]
      line.forEach((i, slot) => {
        const g = birds[i],
          rise = UNDER + slot * NEXT,
          [x, z, way] = along(swum - slot * APART)
        let y = WATER + (calm ? 0 : Math.sin(now * 2 + i) * 0.02),
          tip = 0
        if (calm) {
          // only where they were, and where they are (TG-50)
        } else if (t < rise) {
          const v = Math.min(1, t / DOWN)
          y -= 1.1 * v * v - 0.18 * Math.sin(Math.PI * Math.min(1, v * 1.6)) * (v < 0.62)
          tip = 1.5 * v
        } else if (t < rise + UP) {
          const v = (t - rise) / UP
          y += -0.75 * (1 - v) ** 2 + Math.sin(Math.PI * v) * 0.3
          tip = -0.9 * (1 - v)
        }
        if (passed(rise)) {
          play('quack', i)
          if (i === 2 && hat(ducks) && !wore) {
            cap.visible = wore = true
            play('star')
            player('glad', 2.4)
          }
        }
        if (bob < 0.6 && i === who && t > length) tip = Math.sin(bob * 21) * 0.16
        g.position.set(x, y, z)
        g.rotation.set(0, way, 0)
        g.rotateX(tip)
        // a ring on the water where each comes up
        const w = (t - rise) / 0.9,
          s = w > 0 && w < 1 && !calm ? 0.25 + 0.55 * w : 0
        rings.put(slot, s ? m.makeScale(s, 1, s).setPosition(x, WATER - 0.02 - w * 0.02, z) : null)
      })
      foam.forEach((b, i) => {
        b.t += dt
        const v = b.t / 0.8,
          s = b.s * (0.5 + v)
        bubbles.put(
          i,
          v < 1 && !calm
            ? m.makeScale(s, s, s).setPosition(b.x, WATER - 0.05 + v * 0.35, b.z)
            : null,
        )
      })
    },
  }
}
