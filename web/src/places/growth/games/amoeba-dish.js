import { count, NEW, read, ROOM } from '../../../town-games/amoeba-dish/dish.ts'
import { rrect } from '../../../drawing/kit.js'
import { put } from '../../town/copies.js'
import { C } from '../../world-09/look.js'
import { CABINET, GOLDEN } from '../culture.js'
import { STALLS } from '../land.js'
// The amoebas in the dish in the Culture Room's cabinet (../culture.js), and a trolley beside it with what they are looked after with
// (specs/games/w09-growth.md GG-101, GG-107).
const F = STALLS.culture.f,
  /** In front of the cabinet's door. */
  [X, Z] = F.w(CABINET.x, 0.3)
export const at = { x: X, z: Z },
  stand = F.w(CABINET.x, 1.9)
const CART = { u: -5.86, v: 0.52, w: 0.72, d: 0.46, top: 0.74 },
  [CX, CZ] = F.w(CART.u, CART.v)
export const solids = [{ x: CX, z: CZ, a: F.a, w: CART.w / 2 + 0.02, d: CART.d / 2 + 0.02 }]
const [BX, BZ] = F.w(CABINET.x, 0.12)
/** Up to the middle of its round window. */
export const box = { x: BX, z: BZ, a: F.a, w: 0.98, d: 0.45, h: CABINET.pane.y }

export function still(k) {
  const [u, v] = [CX - X, CZ - Z],
    steel = { c: C.steel, ink: C.steelI, w: 0.7 },
    { w, d, top } = CART
  k.push().move(u, 0, v).ry(F.a)
  // two shelves on four posts, on wheels
  for (const y of [0.24, top - 0.05])
    k.box(0, y, 0, w, 0.05, d, { c: '#d5dde2', tc: '#eef2f3', ink: C.steelI, w: 0.8 })
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const [x, z] = [(a * (w - 0.06)) / 2, (b * (d - 0.06)) / 2]
      k.rod([x, 0.1, z], [x, top + 0.02, z], 0.02, 6, steel)
      k.ball(x, 0.06, z, 0.06, { c: C.slateI, ink: C.ink, n: 7, m: 5, w: 0.5 })
    }
  // a dropper in its stand
  k.push().move(-0.2, top, -0.04)
  k.box(0, 0, 0, 0.24, 0.04, 0.18, steel)
  k.rod([0, 0.04, -0.05], [0, 0.5, -0.05], 0.014, 6, { ...steel, w: 0.5 })
  k.rod([0, 0.42, -0.05], [0, 0.42, 0.06], 0.012, 6, { ...steel, w: 0.5 })
  k.rod([0, 0.12, 0.06], [0, 0.42, 0.06], 0.02, 7, { c: C.glass, ink: C.glassI, w: 0.6 })
  k.ball(0, 0.47, 0.06, 0.05, { c: C.clay, ink: C.clayI, n: 9, m: 6, sy: 1.3, w: 0.7 })
  k.pop()
  // a slate, leaning back
  k.push()
    .move(0.14, top + 0.01, 0.06)
    .rx(-0.32)
  k.slab(rrect(0.36, 0.28, 0.03, 2, 0, 0.14), -0.02, 0.02, { c: C.slate2, ink: C.slateI, w: 0.8 })
  k.path(
    [
      [-0.1, 0.16, 0.024],
      [-0.03, 0.1, 0.024],
      [0.1, 0.2, 0.024],
    ],
    C.white,
    0.8,
  )
  k.pop()
  // two flasks on the shelf below
  for (const [x, c] of [
    [-0.16, '#e39a78'],
    [0.08, '#8fc3b0'],
  ])
    k.lathe(
      x,
      0.29,
      0.02,
      [
        [0.085, 0],
        [0.09, 0.03],
        [0.03, 0.17],
        [0.03, 0.25],
      ],
      9,
      { c, ink: C.glassI, w: 0.6, bands: [c, c, C.glass3] },
    )
  k.pop()
}

// paler than up close, for the shade that nothing small is let out of
const blob = (k) =>
  k.soft(0, 0, 0, 1, 0.55, 0.82, 0.95, { c: '#86dcb4', ink: '#1f4d3f', n: 7, m: 3, w: 0.45 })

export function make({ many, calm, play }) {
  const all = many(blob, ROOM),
    { x: middle, shelf, dish } = CABINET
  let n = count(NEW),
    t = 9
  return {
    /** All of the cabinet is a tap on it. */
    boxes: () => [{ ...box, y: at.y, h: 2.95 }],
    show(text) {
      n = count((text && read(text)) || NEW)
    },
    stir() {
      t = 0
      play('drip')
    },
    step(now, dt) {
      t += dt
      const size = Math.min(0.1, 0.27 / Math.sqrt(n + 2)),
        glad = t < 1.2 && !calm ? Math.sin((t / 1.2) * Math.PI) * 0.03 : 0
      for (let i = 0; i < ROOM; i++) {
        if (i >= n) {
          all.put(i, null)
          continue
        }
        const a = i * GOLDEN,
          r = n === 1 ? 0 : (dish.r - 0.1) * Math.sqrt((i + 0.5) / n),
          [x, z] = F.w(middle + Math.cos(a) * r, dish.z + Math.sin(a) * r),
          sway = calm ? 0 : Math.sin(now * 1.1 + i * 1.7)
        all.put(
          i,
          put(
            x,
            at.y + shelf + 0.075 + size * 0.2 + glad * Math.abs(Math.sin(t * 8 + i)),
            z,
            F.a + a + sway * 0.3,
            size * (1 + sway * 0.04),
          ),
        )
      }
    },
  }
}
