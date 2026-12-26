import { NEW, PLANTS, read } from '../../../town-games/thirsty-pots/pots.ts'
import { flower, HEADS } from './animals.js'
// The rain barrel, the bench with the two jugs and the pot, and the shelf behind them (specs/games/w04-hearthbake.md HG-1401,
// HG-1406). Everything holds what the player left in it.
export const at = { x: 9.2, z: 17.2 },
  stand = [10.3, 18.3]
const TURN = Math.PI / 4,
  HIGH = 0.42,
  CUP = 0.052,
  R = 0.082,
  POT = { x: 0.62, r: 0.13 }

export const solids = [{ x: at.x, z: at.z, a: TURN, w: 0.95, d: 0.36 }]
export const box = { x: at.x, z: at.z, a: TURN, w: 1, d: 0.4, h: 1.35 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' },
    top = { c: '#c98e4e', tc: '#e3b074', ink: '#5e3112' }
  k.push().ry(TURN)
  k.box(0.22, HIGH - 0.06, 0.06, 1.3, 0.06, 0.4, top)
  for (const x of [-0.36, 0.8])
    for (const z of [-0.08, 0.2]) k.box(x, 0, z, 0.07, HIGH - 0.06, 0.07, wood)
  // the shelf at the back
  for (const x of [-0.36, 0.8]) k.box(x, HIGH, -0.24, 0.06, 0.52, 0.06, wood)
  k.box(0.22, HIGH + 0.48, -0.22, 1.36, 0.045, 0.2, top)
  // the barrel
  k.lathe(
    -0.66,
    0,
    0.02,
    [
      [0.2, 0],
      [0.245, 0.2],
      [0.245, 0.4],
      [0.2, 0.62],
      [0.17, 0.62],
      [0.17, 0.57],
    ],
    12,
    {
      c: '#c98e4e',
      ink: '#5e3112',
      bands: ['#b97f42', '#d39351', '#b97f42', '#a5642f', '#a5642f'],
    },
  )
  for (const y of [0.13, 0.45])
    k.cyl(-0.66, y, 0.02, 0.247, 0.25, 0.035, 12, { c: '#6d7f92', ink: '#33404d', w: 0.5 })
  k.cyl(-0.66, 0.55, 0.02, 0.17, 0.17, 0.02, 12, {
    c: '#5fb8e2',
    tc: '#7ccaec',
    ink: '#2f6f96',
    w: 0.5,
  })
  k.rod([-0.46, 0.24, 0.12], [-0.37, 0.24, 0.16], 0.022, 7, {
    c: '#d9b24a',
    ink: '#7d4a0c',
    w: 0.5,
  })
  k.pop()
}
const glass = { c: '#eef9fc', ink: '#3b5966', w: 0.6 }
function jug(k) {
  // one cup high: it is drawn out to its size
  k.lathe(
    0,
    0,
    0,
    [
      [R * 0.94, 0],
      [R, 0.05],
      [R, 0.92],
      [R * 1.08, 1],
      [R * 0.9, 1],
      [R * 0.86, 0.96],
    ],
    10,
    glass,
  )
}
const blue = { c: '#5fb8e2', tc: '#a6dcf4', ink: '#2f6f96', w: 0.6 }

export function make({ add, calm, play }) {
  const bench = add(() => undefined),
    jugs = [-0.12, 0.2].map((x) => {
      const g = add(jug),
        water = add((k) => k.cyl(0, 0, 0, R + 0.005, R + 0.005, 1, 9, blue)),
        handle = add((k) =>
          k.tube(
            [
              [R, 0.13, 0],
              [R + 0.055, 0.12, 0],
              [R + 0.055, 0.05, 0],
              [R, 0.04, 0],
            ],
            0.012,
            6,
            glass,
          ),
        )
      g.position.set(x, HIGH, 0.08)
      water.position.set(x, HIGH + 0.012, 0.08)
      handle.position.set(x, HIGH + 0.02, 0.08)
      return { g, water, handle }
    }),
    pot = add((k) => {
      k.lathe(
        0,
        0,
        0,
        [
          [POT.r * 0.95, 0],
          [POT.r, 0.03],
          [POT.r, 0.17],
          [POT.r * 1.12, 0.17],
          [POT.r * 1.12, 0.21],
          [POT.r * 0.9, 0.21],
        ],
        10,
        { ...glass, bands: ['#eef9fc', '#eef9fc', '#d9825a', '#d9825a', '#7a4a24'] },
      )
      k.cyl(0, 0.195, 0, POT.r * 0.92, POT.r * 0.92, 0.012, 10, {
        c: '#7a4a24',
        ink: '#4a2114',
        flat: 1,
      })
    }),
    inPot = add((k) => k.cyl(0, 0, 0, POT.r + 0.005, POT.r + 0.005, 1, 10, blue)),
    // the plant in it hangs its head
    plants = Array.from({ length: PLANTS }, (_, i) =>
      add((k) => {
        if (i === 4) return flower(k, i, 0.16, 0.03)
        k.tube(
          [
            [0, 0, 0],
            [0, 0.14, 0],
            [0.05, 0.19, 0.01],
            [0.11, 0.15, 0.02],
          ],
          0.012,
          6,
          { c: '#4d9a45', ink: '#2f4a22', w: 0.5 },
        )
        for (const s of [-1, 1])
          k.soft(s * 0.045, 0.02, 0, 0.045, 0.012, 0.022, 0.9, {
            c: '#7cc05a',
            ink: '#2f4a22',
            n: 8,
            m: 4,
            flat: 1,
          })
        k.ball(0.12, 0.12, 0.02, 0.04, { c: HEADS[i].c, ink: '#5a3a5a', n: 7, m: 5, w: 0.5 })
      }),
    ),
    // one of each: no two on the shelf are alike
    shelf = Array.from({ length: PLANTS }, (_, i) =>
      add((k) => {
        k.cyl(0, 0, 0, 0.045, 0.06, 0.075, 8, { c: '#d9825a', ink: '#6b2a14', w: 0.6 })
        k.push().move(0, 0.07, 0)
        flower(k, i, 0.13, 0.075)
        k.pop()
      }),
    )
  bench.position.set(at.x, at.y, at.z)
  bench.rotation.y = TURN
  for (const { g, water, handle } of jugs) bench.add(g, water, handle)
  pot.position.set(POT.x, HIGH, 0.08)
  inPot.position.set(POT.x, HIGH + 0.012, 0.08)
  bench.add(pot, inPot)
  for (const g of plants) {
    g.position.set(POT.x, HIGH + 0.2, 0.08)
    bench.add(g)
  }
  for (const g of shelf) bench.add(g)
  let t = 9,
    here = 0
  return {
    show(text) {
      const s = (text && read(text)) || NEW
      jugs.forEach(({ g, water }, i) => {
        g.scale.y = s.jugs[i] * CUP + 0.03
        water.visible = s.water[i] > 0
        water.scale.y = Math.max(0.01, s.water[i] * CUP)
      })
      inPot.visible = s.pot > 0
      inPot.scale.y = Math.max(0.01, (s.pot / s.line) * 0.13)
      here = s.plant
      plants.forEach((g, i) => {
        g.visible = i === here
      })
      shelf.forEach((g, i) => {
        const k = s.shelf.indexOf(i)
        g.visible = k >= 0
        g.position.set(-0.3 + k * 0.26, HIGH + 0.525, -0.22)
      })
    },
    stir() {
      t = 0
      play('stream')
    },
    step(now, dt) {
      if (calm || t > 1) return
      t = Math.min(1.01, t + dt)
      plants[here].rotation.z = t > 1 ? 0 : Math.sin(t * 16) * 0.16 * (1 - t)
    },
  }
}
