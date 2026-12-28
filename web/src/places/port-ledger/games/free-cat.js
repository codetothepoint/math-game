import {
  cat as catAt,
  crates,
  isFree,
  NEW,
  read,
  SIDE,
  STEPS,
} from '../../../town-games/free-cat/yard.ts'
import { C } from '../../town/parts.js'
import { cat, GINGER } from './animals.js'
// The yard where the harbor crane sets its crates down, with a cat boxed in (specs/games/w04-port-ledger.md PG-301, PG-307). Its
// columns run south and its rows toward the water, as whoever stands on the water's side sees it.
export const at = { x: 6.3, z: -10.7 },
  stand = [4.25, -10.7]
const CELL = 0.42,
  HALF = (SIDE / 2) * CELL,
  HIGH = 0.3
export const solids = [{ x: at.x, z: at.z, a: 0, w: HALF + 0.1, d: HALF + 0.1 }]
export const box = { x: at.x, z: at.z, a: 0, w: HALF + 0.1, d: HALF + 0.1, h: 0.55 }
/** Where a square is, from the middle of the yard. */
const spot = (x, y) => [(2.5 - y) * CELL, (x - 2.5) * CELL]
/** The most crates of each size there are in any one yard. */
const [SHORT, LONG] = [2, 3].map((n) =>
  Math.max(...STEPS.flat().map((now) => crates(now).filter((c) => c.long === n).length)),
)
const LOOKS = [
  { c: '#e2ac6c', tc: '#efc286' },
  { c: '#2f9c93', tc: '#5cbab2' },
  { c: '#d95b45', tc: '#ea8472' },
  { c: '#fbc84a', tc: '#ffdc80' },
]

export function still(k) {
  const wood = { c: '#c98d4c', ink: C.woodI },
    o = HALF + 0.05
  k.box(0, 0, 0, 2 * HALF + 0.1, 0.02, 2 * HALF + 0.1, { c: '#e7d3a8', ink: '#8a6a45', edge: 0 })
  for (let i = 1; i < SIDE; i++) {
    const v = -HALF + i * CELL
    k.seg([v, 0.023, -HALF], [v, 0.023, HALF], '#cdb892', 0.45)
    k.seg([-HALF, 0.023, v], [HALF, 0.023, v], '#cdb892', 0.45)
  }
  const post = (x, z) => k.box(x, 0, z, 0.1, 0.3, 0.1, { ...wood, tc: '#fbc84a' }),
    rail = (x0, z0, x1, z1) =>
      k.box(
        (x0 + x1) / 2,
        0.12,
        (z0 + z1) / 2,
        Math.abs(x1 - x0) + 0.05,
        0.08,
        Math.abs(z1 - z0) + 0.05,
        wood,
      )
  const [near, far] = [spot(0, 3)[0] + CELL / 2, spot(0, 1)[0] - CELL / 2] // either side of the gap
  for (const [x, z] of [
    [-o, -o],
    [-o, o],
    [o, -o],
    [o, o],
    [near, o],
    [far, o],
  ])
    post(x, z)
  rail(-o, -o, o, -o)
  rail(-o, -o, -o, o)
  rail(o, -o, o, o)
  rail(-o, o, near, o)
  rail(far, o, o, o)
}

export function make({ add, calm, play }) {
  const one = (long, i) =>
      add((k) => {
        const { c, tc } = LOOKS[(long === 3 ? i + 1 : i) % LOOKS.length],
          l = long * CELL - 0.05
        k.box(0, 0.02, 0, CELL - 0.05, HIGH, l, { c, tc, ink: C.woodI })
        for (let n = 1; n < long; n++) {
          const z = -l / 2 + (n * l) / long
          k.seg(
            [-CELL / 2 + 0.03, HIGH + 0.024, z],
            [CELL / 2 - 0.03, HIGH + 0.024, z],
            C.woodI,
            0.5,
          )
        }
      }),
    some = {
      2: Array.from({ length: SHORT }, (_, i) => one(2, i)),
      3: Array.from({ length: LONG }, (_, i) => one(3, i)),
    },
    puss = add((k) => cat(k, GINGER))
  let t = 9
  return {
    show(text) {
      const { now } = (text && read(text)) || NEW,
        next = { 2: 0, 3: 0 }
      for (const node of [...some[2], ...some[3]]) node.visible = false
      for (const c of crates(now)) {
        const node = some[c.long][next[c.long]++],
          mid = c.from + (c.long - 1) / 2,
          [x, z] = c.tall ? spot(c.line, mid) : spot(mid, c.line)
        node.visible = true
        node.position.set(at.x + x, at.y, at.z + z)
        node.rotation.y = c.tall ? Math.PI / 2 : 0
      }
      const [x, z] = spot(...catAt(now))
      puss.position.set(at.x + x, at.y + 0.02, at.z + z)
      puss.rotation.y = -Math.PI / 2
      // once it is free it is off
      puss.visible = !isFree(now)
    },
    stir() {
      if (!puss.visible) return
      t = 0
      play('meow')
    },
    step(now, dt) {
      if (calm) return
      t += dt
      const hop = t < 0.6 ? Math.sin((t / 0.6) * Math.PI) : 0
      puss.position.y = at.y + 0.02 + hop * 0.1
      puss.rotation.y = -Math.PI / 2 + Math.sin(now * 0.6) * 0.25
    },
  }
}
