import { GULLS, NEW, read } from '../../../town-games/cat-leftovers/leftovers.ts'
import { C } from '../../town/parts.js'
import { put } from '../../town/copies.js'
import { cat, gull, TUXEDO } from './animals.js'
// Where the yellow boat lands its catch: a crate of fish, gulls on the rail and a cat with a dish
// (specs/games/w04-port-ledger.md PG-202, PG-206).
export const at = { x: 3, z: 29 },
  stand = [1.2, 29]
const RAIL = { x: 0.8, high: 0.5, apart: 0.3 },
  MOST = GULLS[1]
export const solids = [
  { x: at.x + RAIL.x, z: at.z, a: 0, w: 0.1, d: 1.5 },
  { x: at.x - 0.1, z: at.z + 0.62, a: 0, w: 0.42, d: 0.36 },
  { x: at.x - 0.05, z: at.z - 0.62, r: 0.3 },
]
export const box = { x: at.x + 0.15, z: at.z, a: 0, w: 0.85, d: 1.5, h: 0.95 }

function fish(k, x, y, z, a, c = '#8fc3d9') {
  k.push().move(x, y, z).ry(a)
  k.soft(0, 0, 0, 0.045, 0.04, 0.12, 0.95, { c, ink: '#2f5a70', n: 8, m: 5, w: 0.5 })
  k.solid(
    [
      [0, 0, -0.1],
      [-0.055, 0.01, -0.19],
      [0.055, 0.01, -0.19],
    ],
    [
      [0, 1, 2],
      [2, 1, 0],
    ],
    { c, ink: '#2f5a70', w: 0.5 },
  )
  k.pop()
}
export function still(k) {
  const wood = { c: '#c98d4c', ink: C.woodI }
  // the rail they sit on
  for (const z of [-1.4, 0, 1.4]) k.box(RAIL.x, 0, z, 0.13, RAIL.high - 0.06, 0.13, wood)
  k.box(RAIL.x, RAIL.high - 0.08, 0, 0.16, 0.08, 3, { ...wood, tc: '#dba868' })
  // the crate, open, with fish to the brim
  k.push().move(-0.1, 0, 0.62)
  k.box(0, 0, 0, 0.8, 0.44, 0.68, { c: '#e2ac6c', tc: '#cfe6ee', ink: C.woodI })
  for (const s of [-1, 1]) {
    k.box(s * 0.38, 0.1, 0, 0.06, 0.38, 0.72, { c: '#efc286', ink: C.woodI, w: 0.8 })
    k.box(0, 0.1, s * 0.33, 0.82, 0.38, 0.06, { c: '#efc286', ink: C.woodI, w: 0.8 })
  }
  ;[
    [-0.2, 0.47, -0.12, 0.5],
    [0.05, 0.49, -0.1, -0.4],
    [0.22, 0.47, 0.08, 1.2],
    [-0.14, 0.49, 0.12, 2],
    [0.05, 0.52, 0.02, 0.1],
  ].forEach(([x, y, z, a], i) => fish(k, x, y, z, a, i % 2 ? '#a9d3e4' : '#8fc3d9'))
  k.pop()
  // and the dish
  k.lathe(
    -0.42,
    0,
    -0.5,
    [
      [0.1, 0],
      [0.17, 0.05],
      [0.185, 0.06],
      [0.13, 0.035],
    ],
    14,
    { c: '#d95b45', ink: '#6b1a14', w: 0.7 },
  )
}

export function make({ add, many, calm, play }) {
  const flock = many((k) => gull(k, false), MOST),
    puss = add((k) => cat(k, TUXEDO))
  puss.position.set(at.x - 0.05, at.y, at.z - 0.62)
  puss.rotation.y = -1.1
  let n = NEW.gulls,
    t = 9,
    who = 0
  return {
    show(text) {
      n = ((text && read(text)) || NEW).gulls
    },
    stir() {
      t = 0
      who = Math.floor(Math.random() * n)
      play(who % 2 ? 'gull' : 'meow')
    },
    step(now, dt) {
      t += dt
      const hop = t < 0.6 && !calm ? Math.sin((t / 0.6) * Math.PI) : 0
      for (let i = 0; i < MOST; i++)
        flock.put(
          i,
          i < n
            ? put(
                at.x + RAIL.x,
                at.y + RAIL.high + (i === who && who % 2 ? hop * 0.12 : 0),
                at.z + (i - (n - 1) / 2) * RAIL.apart,
                -Math.PI / 2 + (calm ? 0 : Math.sin(now * 0.5 + i * 2) * 0.4),
              )
            : null,
        )
      puss.rotation.z = who % 2 ? 0 : hop * 0.12
    },
  }
}
