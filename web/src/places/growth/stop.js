import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../world-09/look.js'
import { START, STOP, beside } from './land.js'
// The cable car's stop on the rim, where the road starts (specs/design/world-09/growth/halflife-hollow.md §3; TS-55). The car's floor
// is level with the platform and the platform with the road, so nobody needs a step (TS-43).

const STEEL = { c: C.steel, ink: C.steelI }
/**
 * How high the cable is at the stop, and the masts it goes on to, up the line and down it: [how far, how high]. The second ones are
 * further off than the view goes from anywhere in town, in any window, so the cable is never seen to end.
 */
const ROPE = 5.6
export const MASTS = [
  [
    [62, 9],
    [126, 10],
  ],
  [
    [-66, 8],
    [-132, 9],
  ],
]

/** The posts of the board that says where this is. */
const SIGN = [1.3, 4.6]

export function buildStop(town) {
  const { zone, slim, put, solid, vol, add, out, sign } = town
  const { f, back } = STOP,
    k = zone(),
    line = back - 1.3 // the cable runs over the middle of the car
  slim.push().move(f.x, 0, f.z).ry(f.a)
  put(f, () => {
    // the platform: pale stone, with a gold edge where the car is
    k.plate(rrect(9, 4.9, 0.3, 4, -0.2, 0.12), -0.3, 0.02, {
      c: C.warm,
      sc: C.stone2,
      ink: C.stoneI,
      edge: 0,
    })
    for (let x = -3.6; x < 4.2; x += 1.2) k.seg([x, 0.026, -2.25], [x, 0.026, 2.5], C.stone3, 0.4)
    k.floor(
      [
        [-1.1, back + 0.05],
        [1.1, back + 0.05],
        [1.1, back + 0.3],
        [-1.1, back + 0.3],
      ],
      0.03,
      C.gold2,
    )
    // a rail on both sides of the way aboard
    for (const s of [-1, 1]) {
      const post = (x) =>
        k.rod([x, 0, back + 0.18], [x, 1.02, back + 0.18], 0.05, 6, { ...STEEL, w: 0.7 })
      for (const x of [1.35, 2.5, 3.65]) post(s * x)
      for (const y of [0.55, 1.02])
        k.rod([s * 1.35, y, back + 0.18], [s * 3.65, y, back + 0.18], 0.04, 6, { ...STEEL, w: 0.6 })
    }
    // the mast, behind the car, with its arm out over it
    k.box(0, -0.2, line - 1.9, 1.1, 0.7, 1, { c: C.stone, ink: C.stoneI })
    k.box(0, 0.5, line - 1.9, 0.46, ROPE + 0.5, 0.46, { c: C.slate, ink: C.slateI, top: 0.8 })
    k.box(0, ROPE + 0.35, line - 0.85, 0.34, 0.34, 2.6, { c: C.slate, ink: C.slateI })
    k.push().move(0, ROPE + 0.2, line)
    for (const x of [-0.55, 0.55])
      k.slab(disc(0.26, 14, x, 0), -0.08, 0.08, { c: C.gold, ink: C.goldI, w: 0.8 })
    k.box(0, -0.06, 0, 1.3, 0.12, 0.2, STEEL)
    k.pop()
    // whoever waits
    k.box(3, 0, 1.6, 1.9, 0.42, 0.5, { c: C.stone, ink: C.stoneI })
    k.box(3, 0.42, 1.6, 2, 0.08, 0.58, { c: C.wood, ink: C.woodI })
    // where this is, to be read from both sides
    for (const x of SIGN) slim.rod([x, 0, 2.75], [x, 3.2, 2.75], 0.06, 6, { ...STEEL, w: 0.7 })
    k.push().move((SIGN[0] + SIGN[1]) / 2, 0, 2.75)
    sign(k, 0, 2.55, 0.1, 3.5, 0.62, 'Halflife Hollow')
    k.ry(Math.PI)
    sign(k, 0, 2.55, 0.1, 3.5, 0.62, 'Halflife Hollow')
    k.pop()
  })
  slim.pop()
  // the cable itself, sagging from mast to mast each way
  const rope = ([from, low], [far, tall]) => {
    const P = (t) => {
      const [x, z] = f.w(from + (far - from) * t, line)
      return [x, low + (tall - low) * t - 2.6 * Math.sin(Math.PI * t), z]
    }
    slim.path(
      Array.from({ length: 25 }, (_, i) => P(i / 24)),
      C.steelI,
      1.5,
    )
    const [x, y, z] = P(1)
    k.push().move(x, 0, z).ry(f.a)
    k.box(0, -0.1, -1, 1.2, 0.8, 1.2, { c: C.stone, ink: C.stoneI })
    k.box(0, 0.6, -1, 0.5, y - 0.2, 0.5, { c: C.slate, ink: C.slateI, top: 0.7 })
    k.box(0, y - 0.05, -0.45, 0.34, 0.3, 1.5, { c: C.slate, ink: C.slateI })
    k.pop()
  }
  for (const way of MASTS) way.forEach((m, i) => rope(i ? way[i - 1] : [0, ROPE + 0.46], m))

  // the car: a round-cornered cabin with windows all round and its door toward the platform
  const deck = f.w(0, line + 0.15),
    [cw, cd, ch] = [3.5, 2.1, 2.7]
  const car = add(
    (k) => {
      k.plate(rrect(cw, cd, 0.5, 5), -0.34, 0.02, { c: C.clay, ink: C.clayI, w: 1.2 })
      k.plate(rrect(cw - 0.3, cd - 0.3, 0.4, 5), 0.02, 0.035, {
        c: '#e6c79a',
        ink: C.woodI,
        edge: 0,
        flat: 1,
      })
      // sides, open where the platform is
      const post = (x, z, h = ch) =>
        k.box(x, 0.02, z, 0.13, h, 0.13, { c: C.white, ink: C.clayI, w: 0.8 })
      const panel = (x, z, l, t) => {
        k.push().move(x, 0, z).ry(t)
        k.box(0, 0.02, 0, l, 0.85, 0.09, { c: C.clay, ink: C.clayI, w: 0.9 })
        k.box(0, 0.85, 0, l + 0.04, 0.09, 0.13, { c: C.gold2, ink: C.goldI, w: 0.7 })
        k.pop()
      }
      const [X, Z] = [cw / 2 - 0.16, cd / 2 - 0.14]
      panel(0, -Z, cw - 0.4, 0)
      for (const s of [-1, 1]) {
        panel(s * X, 0, cd - 0.36, Math.PI / 2)
        panel(s * (X - 0.36), Z, 0.72, 0)
        for (const z of [-Z, Z]) post(s * X, z)
        post(s * 0.72, Z)
        post(s * 0.6, -Z)
      }
      k.plate(rrect(cw + 0.1, cd + 0.1, 0.5, 5), ch, ch + 0.2, { c: C.clay, ink: C.clayI })
      k.plate(rrect(cw - 0.6, cd - 0.6, 0.4, 4), ch + 0.2, ch + 0.34, {
        c: C.white,
        ink: C.clayI,
        edge: 0.4,
      })
      k.rod([0, ch + 0.3, 0], [0, ROPE + 0.1, 0], 0.09, 7, STEEL)
      k.box(0, ROPE - 0.12, 0, 0.9, 0.2, 0.16, STEEL)
    },
    0,
    0,
    0,
    true,
  )
  const [cx, cz] = f.w(0, line)
  car.position.set(cx, 0.02, cz)
  car.rotation.y = f.a
  // it hangs, so it stirs a little, about where it hangs from; the floor by the platform hardly moves
  out.moving.push((t) => {
    car.position.y = 0.02 + Math.sin(t * 1.3) * 0.008
  })
  out.car = car
  // the plate from the platform into it
  put(f, () => k.box(0, 0.0, back - 0.12, 1.4, 0.045, 0.62, { c: C.gold, ink: C.goldI, w: 0.7 }))

  solid(f, 2, 4, 1.3, 1.9)
  for (const s of [-1, 1])
    solid(f, s < 0 ? -3.75 : 1.25, s < 0 ? -1.25 : 3.75, back + 0.08, back + 0.28)
  for (const x of SIGN) {
    const [px, pz] = f.w(x, 2.75)
    out.solids.push({ x: px, z: pz, r: 0.16 })
  }
  vol(f, -cw / 2, cw / 2, line - cd / 2, line + cd / 2, 0, ch)
  out.ride = {
    ...{ id: 'ride', name: 'Cable car', stand: f.w(0, back + 1.75), deck, face: f.a + Math.PI },
    /** What a tap on it is a tap on: the cabin. */
    boxes: [{ x: cx, z: cz, w: cw / 2 + 0.1, d: cd / 2 + 0.1, a: f.a, y: -0.3, h: ch + 0.7 }],
    pin: [cx, ch + 0.75, cz],
    /** AST-3R gets off and looks down the road. */
    then: (() => {
      const [a, b] = [f.w(0, back + 1.75), beside(START + 0.12)]
      return Math.atan2(b[0] - a[0], b[1] - a[1])
    })(),
  }
}
