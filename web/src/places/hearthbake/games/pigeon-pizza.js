import { disc, rrect } from '../../../drawing/kit.js'
import { pigeon } from '../town.js'
// The pizza on its table, with pigeons waiting round it (specs/games/w04-hearthbake.md HG-701).
export const at = { x: -2.4, z: -5.9 },
  stand = [-4.0, -5.95],
  top = 1.05
const TABLE = 0.62,
  HIGH = 0.66
const BIRDS = [
  [0.5, 0.79],
  [1.75, 0.83],
  [3.3, 0.8],
]

export const solids = [{ x: at.x, z: at.z, r: 0.85 }]
export const box = { x: at.x, z: at.z, a: 0, w: 0.8, d: 0.8, h: 1.1 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' }
  k.lathe(
    0,
    0,
    0,
    [
      [0.3, 0],
      [0.26, 0.07],
      [0.09, 0.12],
      [0.08, HIGH - 0.1],
      [0.3, HIGH - 0.04],
    ],
    12,
    wood,
  )
  // the cloth hangs down all round, red and white by turns
  k.lathe(
    0,
    HIGH - 0.2,
    0,
    [
      [TABLE + 0.05, 0],
      [TABLE + 0.01, 0.2],
    ],
    24,
    { c: '#fff6ee', ink: '#6b1a14', wedges: ['#e0564a', '#fff6ee'] },
  )
  k.floor(disc(TABLE + 0.01, 24), HIGH + 0.002, '#fff6ee')
  const s = 0.17
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++)
      if ((i + j) % 2 === 0 && Math.hypot(Math.abs(i) * s + s / 2, Math.abs(j) * s + s / 2) < TABLE)
        k.floor(rrect(s, s, 0.005, 1, i * s, j * s), HIGH + 0.005, '#ee8478')
  // a plank, the pizza on it, and what is on the pizza
  k.cyl(0, HIGH + 0.005, 0, 0.5, 0.5, 0.035, 20, { c: '#d39351', tc: '#f0c48b', ink: '#5e3112' })
  k.lathe(
    0,
    HIGH + 0.04,
    0,
    [
      [0.42, 0],
      [0.45, 0.04],
      [0.41, 0.075],
      [0.37, 0.05],
    ],
    20,
    { c: '#e0a050', ink: '#7d4a0c', w: 0.8 },
  )
  k.floor(disc(0.38, 20), HIGH + 0.096, '#fbd05a')
  for (const [x, z, r] of [
    [0.02, 0.03, 0.075],
    [0.2, 0.12, 0.07],
    [-0.19, 0.14, 0.07],
    [0.04, -0.21, 0.072],
    [-0.21, -0.1, 0.066],
    [0.23, -0.11, 0.066],
    [0.0, 0.26, 0.06],
  ])
    k.cyl(x, HIGH + 0.095, z, r, r, 0.012, 9, { c: '#d64a35', ink: '#8d2a1c', w: 0.4 })
  // the dinner bell
  k.push().move(0.36, HIGH, 0.4)
  k.cyl(0, 0, 0, 0.1, 0.1, 0.025, 12, { c: '#8a5a2c', ink: '#4a2114', w: 0.6 })
  k.lathe(
    0,
    0.03,
    0,
    [
      [0.09, 0],
      [0.08, 0.05],
      [0.03, 0.09],
      [0.02, 0.12],
    ],
    12,
    { c: '#fbc84a', ink: '#7d4a0c', w: 0.6 },
  )
  k.pop()
  for (const [a, r] of BIRDS) {
    k.push()
      .move(Math.sin(a) * r, 0, Math.cos(a) * r)
      .ry(a + Math.PI)
    pigeon(k)
    k.pop()
  }
}

/** The fourth pigeon can't keep still. */
export function make({ add, calm, play }) {
  const a = 5.5,
    r = 0.82,
    bird = add(pigeon)
  bird.position.set(at.x + Math.sin(a) * r, at.y, at.z + Math.cos(a) * r)
  bird.rotation.y = a + Math.PI
  let t = 9
  return {
    stir() {
      t = 0
      play('coo')
    },
    step(now, dt) {
      if (calm || t > 1.2) return
      t += dt
      const u = Math.min(1, t / 1.2)
      bird.position.y = at.y + Math.abs(Math.sin(u * Math.PI * 3)) * 0.16 * (1 - u)
      bird.rotation.y = a + Math.PI + Math.sin(u * Math.PI * 2) * 0.35
    },
  }
}
