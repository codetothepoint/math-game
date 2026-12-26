import { BOTTLES, MARKS, NEW, read } from '../../../town-games/bottle-band/bottles.ts'
// The eight bottles on their bench, and the mouse at the end (specs/games/w04-hearthbake.md HG-1001, HG-1003). They are as full as
// the player left them.
export const at = { x: 11.3, z: 8.6 },
  stand = [12, 9.5]
const TURN = 0.7,
  HIGH = 0.5,
  APART = 0.235,
  R = 0.082,
  FULL = 0.33,
  FIRST = -1.0,
  COLOURS = ['#e4574c', '#f0883a', '#f7bf3c', '#8dc63f', '#3fb59a', '#4a9fdc', '#7f77d8', '#d769b0']

export const solids = [{ x: at.x, z: at.z, a: TURN, w: 1.22, d: 0.24 }]
export const box = { x: at.x, z: at.z, a: TURN, w: 1.25, d: 0.27, h: 1.05 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' }
  k.push().ry(TURN)
  for (const x of [-1.05, 1.05])
    for (const z of [-0.14, 0.14]) k.box(x, 0, z, 0.08, HIGH - 0.06, 0.08, wood)
  k.box(0, 0.16, 0, 2.1, 0.05, 0.08, wood)
  k.box(0, HIGH - 0.07, 0, 2.4, 0.07, 0.44, { c: '#c98e4e', tc: '#e3b074', ink: '#5e3112' })
  k.pop()
}

const bottle = (k) =>
  k.lathe(
    0,
    0,
    0,
    [
      [R * 0.9, 0],
      [R, 0.015],
      [R, 0.29],
      [R * 0.82, 0.335],
      [R * 0.36, 0.37],
      [R * 0.36, 0.42],
      [R * 0.48, 0.42],
      [R * 0.48, 0.44],
    ],
    12,
    { c: '#eef9fc', ink: '#3b5966', w: 0.6 },
  )
function mouse(k) {
  const grey = { c: '#a9adbd', ink: '#3b3a4a', w: 0.6 }
  k.soft(0, 0.07, 0, 0.12, 0.065, 0.07, 0.9, { ...grey, n: 14, m: 8 })
  k.soft(0.12, 0.055, 0, 0.05, 0.035, 0.035, 0.95, { ...grey, n: 10, m: 6 })
  k.ball(0.17, 0.055, 0, 0.014, { c: '#2b2230', n: 7, m: 5, flat: 1 })
  for (const s of [-1, 1]) {
    k.ball(0.06, 0.135, s * 0.05, 0.036, { c: '#f0b3bd', ink: '#3b3a4a', n: 10, m: 6, w: 0.5 })
    k.ball(0.125, 0.08, s * 0.03, 0.011, { c: '#2b2230', n: 7, m: 5, flat: 1 })
    for (const x of [-0.06, 0.07]) {
      k.push()
        .move(x, 0.03, s * 0.07)
        .rx((s * Math.PI) / 2)
      k.cyl(0, 0, 0, 0.032, 0.032, 0.016, 10, { c: '#e2714f', ink: '#6b2a14', w: 0.5 })
      k.pop()
    }
  }
  k.tube(
    [
      [-0.11, 0.05, 0],
      [-0.17, 0.07, 0.02],
      [-0.21, 0.04, 0.0],
    ],
    0.01,
    6,
    { c: '#d99aa6', ink: '#7a4450', w: 0.4 },
  )
}

export function make({ add, calm, play }) {
  const band = add(() => undefined),
    bottles = COLOURS.map(() => add(bottle)),
    juices = COLOURS.map((c) =>
      add((k) =>
        k.cyl(0, 0, 0, R + 0.006, R + 0.006, FULL, 12, {
          c,
          tc: '#ffffff',
          ink: '#3b2a30',
          w: 0.6,
        }),
      ),
    ),
    runner = add(mouse),
    stick = add((k) => {
      k.rod([0, 0, 0], [0, 0.14, 0], 0.008, 5, { c: '#8a5a2c', ink: '#4a2114', w: 0.4 })
      k.ball(0, 0.155, 0, 0.026, { c: '#fff6dd', ink: '#7d4a0c', n: 9, m: 6, w: 0.5 })
    }),
    X = (i) => FIRST + i * APART
  band.position.set(at.x, at.y + HIGH, at.z)
  band.rotation.y = TURN
  bottles.forEach((g, i) => {
    g.position.x = X(i)
    band.add(g)
    juices[i].position.y = 0.004
    g.add(juices[i])
  })
  const home = X(BOTTLES) - 0.02
  runner.position.x = home
  stick.position.set(0.05, 0.1, 0)
  runner.add(stick)
  band.add(runner)
  let t = 9,
    marks = NEW,
    next = 0
  return {
    show(text) {
      marks = (text && read(text)) || NEW
      juices.forEach((g, i) => {
        g.scale.y = (marks[i] / MARKS) * 0.86
      })
    },
    stir() {
      t = 0
      next = 0
    },
    // now and then the mouse tries the last bottle, three times
    step(now, dt) {
      if (calm || t > 1.5) return
      t += dt
      const u = Math.min(1.5, t)
      stick.rotation.z = Math.max(0, Math.sin(u * Math.PI * 2 - 0.6)) * 0.9
      const last = bottles[BOTTLES - 1]
      if (next < 3 && t > next * 0.42 + 0.3) {
        next++
        play('tick')
      }
      last.rotation.z = t > 1.5 ? 0 : Math.sin(u * 40) * 0.02
      if (t > 1.5) stick.rotation.z = 0
    },
  }
}
