import { over, read } from '../../../town-games/silly-seesaw/seesaw.ts'
import { FOUR, LOADS } from './animals.js'
// The seesaw in the playground (specs/games/w04-hearthbake.md HG-1501): the load the player left on it, and who is on.
export const at = { x: 4.8, z: 12.4 },
  stand = [5.9, 13.5]
const TURN = Math.PI / 4,
  HIGH = 0.36,
  ARM = 0.78

export const solids = [{ x: at.x, z: at.z, a: TURN, w: 1.05, d: 0.55 }]
export const box = { x: at.x, z: at.z, a: TURN, w: 1.1, d: 0.6, h: 1 }

export function still(k) {
  k.push().ry(TURN)
  k.solid(
    [
      [-0.2, 0, -0.16],
      [0.2, 0, -0.16],
      [0.2, 0, 0.16],
      [-0.2, 0, 0.16],
      [-0.05, HIGH, -0.12],
      [0.05, HIGH, -0.12],
      [0.05, HIGH, 0.12],
      [-0.05, HIGH, 0.12],
    ],
    [
      [0, 1, 2, 3],
      [3, 2, 6, 7],
      [1, 0, 4, 5],
      [2, 1, 5, 6],
      [0, 3, 7, 4],
      [7, 6, 5, 4],
    ],
    { c: '#d9603f', ink: '#5d2114' },
  )
  k.pop()
}

export function make({ add, calm, play }) {
  const base = add(() => undefined),
    beam = add((k) => {
      k.box(0, 0, 0, 2.06, 0.06, 0.3, { c: '#fbc84a', tc: '#ffe08a', ink: '#7d4a0c' })
      k.push()
        .move(0, 0.02, 0.18)
        .rx(-Math.PI / 2)
      k.cyl(0, 0, 0, 0.034, 0.034, 0.33, 10, { c: '#6d7f92', ink: '#33404d', w: 0.6 })
      k.pop()
    }),
    loads = LOADS.map((f) => add(f)),
    four = FOUR.map((f) => add(f.make)),
    waits = FOUR.map((_, i) => [-0.5 + i * 0.36, 0.42])
  base.position.set(at.x, at.y, at.z)
  base.rotation.y = TURN
  beam.position.y = HIGH
  base.add(beam)
  for (const g of loads) {
    g.position.set(-ARM, 0.06, 0)
    beam.add(g)
  }
  for (const g of four) base.add(g)
  let t = 9,
    tip = 0,
    low = null // which end is down
  return {
    show(text) {
      // Before it has been played there is a trunk on it, and all four wait.
      const s = (text && read(text)) || { load: 3, look: 0, on: [false, false, false, false] }
      const by = over(s)
      low = by
      tip = -Math.sign(by) * 0.3 * (1 - Math.exp(-Math.abs(by) / 4.6))
      beam.rotation.z = tip
      loads.forEach((g, i) => {
        g.visible = i === s.look
      })
      // the heaviest at the bottom, each on the last one's back
      let up = 0.06
      for (let i = 3; i >= 0; i--) {
        const g = four[i]
        if (s.on[i]) {
          beam.add(g)
          g.position.set(ARM, up, 0)
          up += FOUR[i].high
        } else {
          base.add(g)
          g.position.set(waits[i][0], 0, waits[i][1])
        }
      }
    },
    stir() {
      t = 0
      play('creak')
    },
    step(now, dt) {
      if (calm || t > 1.2) return
      t += dt
      const u = Math.min(1, t / 1.2)
      // the end in the air gives a little hop and comes back
      beam.rotation.z = tip + Math.sign(low) * Math.abs(Math.sin(u * Math.PI * 2)) * 0.06 * (1 - u)
    },
  }
}
