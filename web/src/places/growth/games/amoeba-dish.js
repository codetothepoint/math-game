import { count, NEW, read, ROOM } from '../../../town-games/amoeba-dish/dish.ts'
import { disc, rrect } from '../../../drawing/kit.js'
import { put } from '../../town/copies.js'
import { C } from '../../world-09/look.js'
import { GOLDEN } from '../culture.js'
import { STALLS } from '../land.js'
// A lab bench on the Culture Room's terrace, with a dish of amoebas on it (specs/games/w09-growth.md GG-101, GG-107).
const F = STALLS.culture.f,
  HERE = [-7.45, 1.15],
  [X, Z] = F.w(...HERE)
export const at = { x: X, z: Z },
  stand = F.w(HERE[0], 2.55)
const [W, D, TOP] = [1.9, 0.86, 0.72],
  DISH = { x: -0.28, z: 0.02, r: 0.36 }
export const solids = [{ x: X, z: Z, a: F.a, w: W / 2, d: D / 2 }]
export const box = { x: X, z: Z, a: F.a, w: W / 2, d: D / 2, h: 1.35 }

export function still(k) {
  k.push().ry(F.a)
  const wood = { c: C.wood, ink: C.woodI }
  k.box(0, TOP - 0.08, 0, W, 0.08, D, { ...wood, tc: '#c9a077' })
  for (const u of [-0.84, 0.84])
    for (const v of [-0.33, 0.33]) k.box(u, 0, v, 0.08, TOP - 0.08, 0.08, { ...wood, w: 0.8 })
  k.box(0, 0.2, 0, W - 0.24, 0.05, D - 0.24, { ...wood, c: C.wood2, w: 0.8 })
  // the dish: glass, with a pale bottom
  k.push().move(DISH.x, TOP, DISH.z)
  k.cyl(0, 0, 0, DISH.r, DISH.r, 0.07, 20, { c: C.glass3, tc: '#f6e3bd', ink: C.glassI })
  k.path(
    disc(DISH.r - 0.035, 20).map(([u, v]) => [u, 0.072, v]),
    C.glassI,
    0.5,
    true,
  )
  k.pop()
  // a dropper in its stand
  k.push().move(0.38, TOP, -0.16)
  k.box(0, 0, 0, 0.26, 0.04, 0.2, { c: C.steel, ink: C.steelI, w: 0.7 })
  k.rod([0, 0.04, -0.05], [0, 0.5, -0.05], 0.014, 6, { c: C.steel, ink: C.steelI, w: 0.5 })
  k.rod([0, 0.42, -0.05], [0, 0.42, 0.06], 0.012, 6, { c: C.steel, ink: C.steelI, w: 0.5 })
  k.rod([0, 0.12, 0.06], [0, 0.42, 0.06], 0.02, 7, { c: C.glass, ink: C.glassI, w: 0.6 })
  k.ball(0, 0.47, 0.06, 0.05, { c: C.clay, ink: C.clayI, n: 9, m: 6, sy: 1.3, w: 0.7 })
  k.pop()
  // a slate and a card, leaning on the back
  k.push()
    .move(0.62, TOP + 0.01, 0.12)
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
  k.box(0.46, TOP, 0.24, 0.16, 0.01, 0.12, { c: C.white, ink: C.stoneI, w: 0.5 })
  // two flasks of what they eat
  for (const [u, v, c] of [
    [-0.8, -0.2, '#e39a78'],
    [-0.8, 0.1, '#8fc3b0'],
  ])
    k.lathe(
      u,
      TOP,
      v,
      [
        [0.085, 0],
        [0.09, 0.03],
        [0.03, 0.17],
        [0.03, 0.25],
      ],
      10,
      { c, ink: C.glassI, w: 0.6, bands: [c, c, C.glass3] },
    )
  k.pop()
}

const blob = (k) =>
  k.soft(0, 0, 0, 1, 0.55, 0.82, 0.95, { c: '#5fae8f', ink: '#1f4d3f', n: 7, m: 3, w: 0.45 })

export function make({ many, calm, play }) {
  const all = many(blob, ROOM)
  let n = count(NEW),
    t = 9
  return {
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
          r = n === 1 ? 0 : (DISH.r - 0.1) * Math.sqrt((i + 0.5) / n),
          [x, z] = F.w(HERE[0] + DISH.x + Math.cos(a) * r, HERE[1] + DISH.z + Math.sin(a) * r),
          sway = calm ? 0 : Math.sin(now * 1.1 + i * 1.7)
        all.put(
          i,
          put(
            x,
            at.y + TOP + 0.075 + size * 0.2 + glad * Math.abs(Math.sin(t * 8 + i)),
            z,
            a + sway * 0.3,
            size * (1 + sway * 0.04),
          ),
        )
      }
    },
  }
}
