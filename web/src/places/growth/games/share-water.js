import * as THREE from 'three'
import { ALL } from '../../../town-games/share-water/hills.ts'
import { has, hillOf, isDone, NEW, read } from '../../../town-games/share-water/water.ts'
import { put } from '../../town/copies.js'
import { frameAt } from '../../town/parts.js'
import { C } from '../../world-09/look.js'
import { HILLSIDE } from '../land.js'
// A small hillside of terraces under the rim, with the water of the channel running down it to a few gardens (specs/games/w09-growth.md
// GG-901 to GG-907). What is at work in the town is the hillside that was last played, as it was left (GG-907).
const TAU = Math.PI * 2,
  F = frameAt(HILLSIDE.x, HILLSIDE.z, HILLSIDE.a, 0),
  W = 3.9,
  /** How high each terrace is, and how far from the front it begins. */
  STEPS = [
    [0.42, 0.5],
    [0.84, -0.02],
    [1.26, -0.54],
  ],
  BACK = -1.05,
  BED = { z: 0.82, d: 0.5 },
  FLOWERS = 3,
  MOST = 4,
  HEADS = ['#f4b93f', '#e2705c', '#8f7fd6', '#ee93b4']
export const at = { x: F.x, z: F.z },
  stand = F.w(0, 1.95)
const [BX, BZ] = F.w(0, 0.08)
export const solids = [{ x: BX, z: BZ, a: F.a, w: W / 2 + 0.05, d: 1.12 }]
export const box = { x: BX, z: BZ, a: F.a, w: W / 2 + 0.05, d: 1.12, h: 1.5 }
/** The gates: three, two and one, each on the face of its terrace. */
const WHEELS = [0, 1, 2].flatMap((row) =>
  Array.from({ length: 3 - row }, (_, i) => ({
    x: (i - (2 - row) / 2) * (W / 4),
    y: STEPS[row][0] - 0.2,
    z: STEPS[row][1] + 0.05,
  })),
)

export function still(k) {
  k.push().ry(F.a)
  // earth and grass, each terrace with an edge of layered rock
  STEPS.forEach(([high, z], i) => {
    const d = z - BACK,
      w = W - i * 0.3
    k.box(0, -0.35, z - d / 2, w, high + 0.35, d, {
      c: ['#dca78e', '#e3b59b', '#dca78e'][i],
      tc: ['#b5d09a', '#bfd8a4', '#b5d09a'][i],
      ink: C.clayI,
      w: 0.8,
    })
    k.box(0, high - 0.07, z - 0.05, w + 0.08, 0.1, 0.16, { c: C.stone, ink: C.stoneI, w: 0.7 })
  })
  // the pool on top, and the pipe that fills it: out of the rock, mended with gold
  const [top] = STEPS[2]
  k.box(0, top, -0.83, 1.1, 0.13, 0.4, { c: C.stone2, tc: C.water2, ink: C.stoneI, w: 0.8 })
  k.rod([1.75, 0.9, -1.35], [0.62, top + 0.42, -0.92], 0.085, 7, { c: C.slate, ink: C.slateI, w: 0.8 }) // prettier-ignore
  k.rod([0.62, top + 0.42, -0.92], [0.34, top + 0.34, -0.88], 0.1, 7, { c: C.gold, ink: C.goldI, w: 0.8 }) // prettier-ignore
  k.rod([0.33, top + 0.33, -0.88], [0.24, top + 0.1, -0.84], 0.05, 6, { c: C.water3, ink: C.waterI, w: 0.5 }) // prettier-ignore
  k.pop()
}

/** A runnel down all three terraces, one wide, with its foot at the front. */
const runs = (k) => {
  const line = [[STEPS[2][0] + 0.03, -0.62]]
  for (const [i, [high, z]] of [...STEPS.entries()].reverse()) {
    line.push([high + 0.055, z + 0.045], [(STEPS[i - 1]?.[0] ?? -0.02) + 0.055, z + 0.075])
  }
  line.slice(1).forEach(([y, z], i) => {
    const [y0, z0] = line[i]
    k.solid([[-0.5, y0, z0], [0.5, y0, z0], [0.5, y, z], [-0.5, y, z]], [[3, 2, 1, 0]], { flat: 1, c: i % 2 ? C.water3 : C.water2 }) // prettier-ignore
  })
}
// with few corners: there are many of them (TG-16)
const wheel = (k) => {
  const round = (r, n) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r]) // prettier-ignore
  k.slab(round(0.17, 9), -0.04, 0.05, { c: '#e0ad6a', ink: C.woodI, w: 0.8, edge: 0 })
  for (const [x, y] of round(0.2, 6)) k.face([[x - 0.035, y - 0.035], [x + 0.035, y - 0.035], [x + 0.035, y + 0.035], [x - 0.035, y + 0.035]], 0.03, C.gold) // prettier-ignore
  k.seg([0, -0.13, 0.06], [0, 0.13, 0.06], C.woodI, 1.6)
}
const bed = (k) => {
  k.box(0, -0.1, 0, 0.84, 0.25, BED.d, { c: C.wood2, tc: '#7a5138', ink: C.woodI, w: 0.8 })
}
/** One flower on its stem, its foot at 0, 0. Too dry or too wet, it is a smaller one, and hangs over. */
const plant = (c) => (k) => {
  k.path([[0, 0, 0], [0, 0.4, 0]], '#4d8f55', 1.3) // prettier-ignore
  k.path([[0, 0.12, 0], [0.09, 0.2, 0.02]], '#4d8f55', 2.2) // prettier-ignore
  k.ball(0, 0.42, 0, 0.09, { c, ink: C.stoneI, n: 6, m: 3, w: 0.6, sz: 0.7 })
  k.face([0, 1, 2, 3, 4].map((i) => [Math.sin((i / 5) * TAU) * 0.035, 0.43 + Math.cos((i / 5) * TAU) * 0.035]), 0.07, '#fff2c4') // prettier-ignore
}

export function make({ many, calm, play }) {
  const streams = many(runs, MOST),
    wheels = many(wheel, WHEELS.length),
    beds = many(bed, MOST),
    flowers = many((k, i) => plant(HEADS[Math.floor(i / FLOWERS)])(k), MOST * FLOWERS),
    m = new THREE.Matrix4(),
    size = new THREE.Vector3()
  let now = NEW,
    t = 9
  /** A place of the hillside, as the kit's parts are put there. wide: so many times as wide as it was made. */
  const place = (u, y, v, wide = 1, turn = 0) => {
    const [x, z] = F.w(u, v)
    return m.copy(put(x, at.y + y, z, F.a + turn)).scale(size.set(wide, 1, 1))
  }
  const lay = () => {
    const have = has(now),
      { needs } = hillOf(now),
      n = needs.length,
      each = W / n
    for (let i = 0; i < MOST; i++) {
      const u = (i - (n - 1) / 2) * each,
        here = i < n,
        right = here && have[i] === needs[i]
      streams.put(i, here && have[i] ? place(u, 0, 0, 0.07 + (have[i] / ALL) * 0.5) : null)
      beds.put(i, here ? place(u, 0, BED.z, Math.min(1.25, each * 0.95)) : null)
      for (let j = 0; j < FLOWERS; j++) {
        const [x, z] = F.w(u + (j - 1) * 0.25, BED.z + (j % 2 ? 0.05 : -0.06))
        flowers.put(i * FLOWERS + j, here ? put(x, at.y + 0.14, z, F.a + (right ? 0 : 0.5), right ? 1 : 0.66, right ? 0 : 0.5, right ? 0 : (j - 1) * 0.5 - 0.4) : null) // prettier-ignore
      }
    }
  }
  return {
    show(text) {
      now = (text && read(text)) || NEW
      lay()
    },
    /** A gate turns a little in the water, and back (TG-10). */
    stir() {
      t = 0
      play(isDone(now) ? 'drip' : 'creak')
    },
    step(_, dt) {
      t += dt
      WHEELS.forEach((w, i) => {
        const q = calm || t > 1.4 ? 0 : Math.sin(t * 9) * (1.4 - t) * 0.3 * (i % 2 ? 1 : -1)
        const [x, z] = F.w(w.x, w.z)
        wheels.put(i, put(x, at.y + w.y, z, F.a, 1, 0, q))
      })
    },
  }
}
