import { mapOf, NEW, read } from '../../../town-games/lamplighter/lanes.ts'
import { spotAt } from '../../fairgrounds/games/spot.js'
import { put } from '../../town/copies.js'
import { C } from '../../town/parts.js'
import { SPOTS, YAW } from '../land.js'
import { BRASS, EW, WOOD } from '../parts.js'
// Lewis's cart on the green, with lanterns hanging under its awning (specs/games/w04-compass-point.md CO-101, CO-107). As many of them burn
// as he has lit of the lamps of his map.
const S = SPOTS.cart,
  A = YAW + 0.12,
  F = spotAt({ x: S.x, z: S.z, a: A }),
  W = 0.92, // half as long as it is
  D = 0.46,
  BED = 0.62,
  TOP = 2.02,
  MANY = 7
export const at = { x: S.x, z: S.z },
  stand = S.from
export const solids = [{ x: S.x, z: S.z, a: A, w: W + 0.12, d: D + 0.1 }]
export const box = { x: S.x, z: S.z, a: A, w: W + 0.1, d: D + 0.1, h: TOP + 0.3 }

export function still(k) {
  const SEA = { c: EW.sea, ink: EW.seaI }
  k.push().ry(A)
  // the bed of it, with boards round it
  k.box(0, BED, 0, 2 * W, 0.1, 2 * D, { ...WOOD, tc: C.woodL })
  for (const s of [-1, 1]) k.box(0, BED + 0.1, s * (D - 0.03), 2 * W, 0.2, 0.06, WOOD)
  for (const s of [-1, 1]) k.box(s * (W - 0.03), BED + 0.1, 0, 0.06, 0.2, 2 * D - 0.12, WOOD)
  // two big wheels, and a leg that it rests on
  for (const s of [-1, 1]) {
    k.push().move(-0.2, 0.44, s * (D + 0.08)).rx(Math.PI / 2) // prettier-ignore
    k.cyl(0, -0.045, 0, 0.44, 0.44, 0.09, 20, { c: EW.coral, ink: EW.coralI })
    k.cyl(0, -0.055, 0, 0.34, 0.34, 0.11, 20, { c: EW.cream, ink: EW.coralI, w: 0.7 })
    for (let i = 0; i < 4; i++) {
      k.push().ry((i * Math.PI) / 4)
      k.box(0, -0.062, 0, 0.68, 0.124, 0.055, { c: EW.coral, ink: EW.coralI, w: 0.55, edge: 0 })
      k.pop()
    }
    k.cyl(0, -0.08, 0, 0.09, 0.09, 0.16, 10, BRASS)
    k.pop()
  }
  k.rod([0.68, BED, 0], [0.72, 0, 0], 0.045, 6, WOOD)
  for (const s of [-1, 1]) k.rod([W, BED + 0.06, s * 0.28], [W + 0.62, BED + 0.34, s * 0.28], 0.035, 6, WOOD) // prettier-ignore
  k.rod([W + 0.6, BED + 0.33, -0.32], [W + 0.6, BED + 0.33, 0.32], 0.035, 6, WOOD)
  // four posts, and the awning in stripes
  for (const u of [-1, 1]) for (const v of [-1, 1]) k.rod([u * (W - 0.06), BED, v * (D - 0.06)], [u * (W - 0.06), TOP, v * (D - 0.06)], 0.035, 6, { c: EW.cream, ink: EW.seaI, w: 0.8 }) // prettier-ignore
  const n = 7
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((j) => -W - 0.1 + ((2 * W + 0.2) * j) / n),
      look = i % 2 ? { c: EW.cream, ink: EW.seaI, w: 0.7 } : { ...SEA, w: 0.7 }
    // each stripe is closed underneath
    k.solid([[a, TOP, D + 0.14], [b, TOP, D + 0.14], [b, TOP + 0.34, 0], [a, TOP + 0.34, 0], [b, TOP, -D - 0.14], [a, TOP, -D - 0.14]], [[0, 1, 2, 3], [3, 2, 4, 5], [1, 0, 5, 4], [1, 4, 2], [0, 3, 5]], look) // prettier-ignore
    for (const s of [-1, 1]) {
      const hem = [[a, TOP, s * (D + 0.15)], [b, TOP, s * (D + 0.15)], [b, TOP - 0.1, s * (D + 0.16)], [(a + b) / 2, TOP - 0.16, s * (D + 0.16)], [a, TOP - 0.1, s * (D + 0.16)]] // prettier-ignore
      k.solid(
        hem,
        [
          [0, 1, 2, 3, 4],
          [4, 3, 2, 1, 0],
        ],
        { c: look.c, flat: 1 },
      )
      k.path([hem[1], hem[2], hem[3], hem[4], hem[0]], look.ink, 0.8)
    }
  }
  // the rail that the lanterns hang from
  k.rod([-W + 0.06, TOP - 0.06, D + 0.1], [W - 0.06, TOP - 0.06, D + 0.1], 0.025, 6, BRASS)
  // in it: a can of oil, a folded ladder, a coil of rope
  k.cyl(-0.58, BED + 0.1, 0.06, 0.16, 0.14, 0.3, 12, { c: EW.teal, ink: EW.tealI })
  k.cyl(-0.58, BED + 0.4, 0.06, 0.05, 0.04, 0.09, 8, BRASS)
  k.rod([-0.5, BED + 0.36, 0.06], [-0.28, BED + 0.56, 0.06], 0.025, 5, { c: EW.teal, ink: EW.tealI, w: 0.7 }) // prettier-ignore
  k.cyl(0.5, BED + 0.1, 0.02, 0.2, 0.2, 0.09, 14, { c: EW.rope, ink: EW.ropeI })
  k.cyl(0.5, BED + 0.19, 0.02, 0.17, 0.17, 0.07, 14, { c: '#dcb277', ink: EW.ropeI })
  k.pop()
}
/** A lantern, hung from its ring at 0. */
function lantern(k, lit) {
  const glass = { c: lit ? '#ffe27a' : '#a9c3d4', ink: lit ? '#9a6a10' : EW.slateI, w: 0.7 }
  k.rod([0, 0, 0], [0, -0.1, 0], 0.012, 5, { ...BRASS, w: 0.5 })
  k.cyl(0, -0.19, 0, 0.1, 0.03, 0.09, 8, BRASS)
  k.cyl(0, -0.38, 0, 0.075, 0.095, 0.19, 8, glass)
  if (lit) k.ball(0, -0.29, 0, 0.045, { c: '#ff9d3a', n: 7, m: 5, flat: 1 })
  k.cyl(0, -0.42, 0, 0.09, 0.09, 0.045, 8, BRASS)
}

export function make({ many, calm, play }) {
  const all = many((k, i) => lantern(k, i >= MANY), 2 * MANY)
  let lit = 0,
    stir = 9
  return {
    show(text) {
      const w = (text && read(text)) || NEW
      // the last of them only once the map is done
      lit = Math.floor((MANY * w.way.length) / mapOf(w).lanes.length)
    },
    // a breath of wind goes along the lanterns
    stir() {
      stir = 0
      play('clack')
    },
    step(t, dt) {
      stir += dt
      for (let i = 0; i < MANY; i++) {
        const u = -0.75 + (1.5 * i) / (MANY - 1),
          [x, z] = F.w(u, D + 0.1),
          late = stir - i * 0.12,
          swing = calm ? 0 : Math.sin(t * 1.3 + i) * 0.05 + (late > 0 && late < 2 ? Math.sin(late * 9) * 0.34 * (1 - late / 2) : 0), // prettier-ignore
          m = put(x, at.y + TOP - 0.08, z, A, 1.02, swing)
        all.put(i, i < lit ? null : m)
        all.put(i + MANY, i < lit ? m : null)
      }
    },
  }
}
