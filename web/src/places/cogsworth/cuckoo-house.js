import { arch, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { WHEEL } from './parts.js'
// The house that is a cuckoo clock (specs/games/w04-cogsworth.md CG-1201): a low wooden one by the road to Octus Valley, carved along its
// eaves, with four windows that have shutters and a carved bird over its door. What moves is in ./games/cuckoo-house.js.
export const HOUSE = { x: -30.3, z: -14.6, a: 0.6, w: 6, d: 3.6, h: 2.3, rise: 2, over: 0.35 }
/**
 * Its windows, in the order they open: where along the front, how high, how wide and how tall. Three for the birds, and under the roof
 * the one of whoever lives there.
 */
export const WINDOWS = [
  { x: -2.16, y: 0.84, w: 0.74, h: 0.98 },
  { x: -0.72, y: 0.84, w: 0.74, h: 0.98 },
  { x: 2.16, y: 0.84, w: 0.74, h: 0.98 },
  { x: 0, y: 2.5, w: 1.04, h: 1.08 },
]
/** How far in front of the wall the painted dark of a window lies. */
export const DARK = 0.075
export const WOOD = { c: '#d99a58', ink: '#5a2c10' },
  CARVED = { c: '#8a4b26', ink: '#3a1a0a' }
const GILT = { c: '#f2bd35', ink: WHEEL.brassI },
  TRIM = { c: '#fff3d9', ink: '#5a2c10' },
  DOOR = { x: 0.96, w: 0.86, h: 1.5 }
/** Half of a window's shutters, closed, from its hinge at 0 to the middle. s: 1 for the one on the left, -1 for the one on the right. */
export const leafOf = ({ w, h }, s, grow = 0) => {
  const r = w / 2,
    n = 4,
    p = [[0, -grow], [r, -grow]] // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * (Math.PI / 2)
    p.push([r + Math.cos(a) * (r + grow), h - r + Math.sin(a) * (r + grow)])
  }
  return p.map(([x, y]) => [x * s, y])
}

export function buildCuckooHouse(town) {
  const { put, solid, vol, spotFrame, win, gable, side, left, rear, apart, backDoor, flowers } =
      town,
    { w: W, d: D, h: H, rise: RISE, over } = HOUSE,
    f = spotFrame(HOUSE.x, HOUSE.z, HOUSE.a)
  solid(f, -W / 2 - 0.12, W / 2 + 0.12, -D - 0.1, 0.1)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -W / 2, W / 2, -D - 0.3, 0.3, H, H + 1)
  vol(f, -W / 4, W / 4, -D - 0.3, 0.3, H + 1, H + RISE)
  put(f, (k) => {
    k.box(0, 0, -D / 2, W, H, D, WOOD)
    k.box(0, 0, -D / 2, W + 0.12, 0.3, D + 0.12, { c: C.stone, ink: C.stoneL })
    gable(k, W, D, H, RISE, {
      ...{ c: WHEEL.green, over, wall: WOOD.c, ink: WHEEL.greenI, ink2: WOOD.ink },
      ...{ line: WHEEL.greenI, rows: 5 },
    })
    k.box(1.5, H + 0.5, -2.5, 0.5, 1.7, 0.5, { c: C.brick, ink: C.brickI })
    // logs at the corners, and a beam under the gable
    for (const x of [-W / 2, W / 2])
      for (const z of [0, -D]) k.box(x, 0.3, z, 0.22, H - 0.3, 0.22, CARVED)
    k.box(0, H - 0.12, 0.04, W + 0.1, 0.2, 0.16, CARVED)
    for (const y of [0.62, 0.96, 1.3, 1.64, 1.98]) k.seg([-W / 2, y, 0.004], [W / 2, y, 0.004], '#b87a3e', 0.5) // prettier-ignore
    eaves(k)
    frontDoor(k)
    WINDOWS.forEach(({ x, y, w, h }, i) => {
      k.push().move(x, y, 0)
      k.slab(arch(w + 0.2, h + 0.16, 11, 0, -0.06), -0.02, 0.05, TRIM)
      k.face(arch(w, h, 11), DARK, '#4a2418')
      k.box(0, -0.16, 0.1, w + 0.36, 0.11, 0.24, TRIM)
      k.pop()
      if (i < 3) return
      // a box of flowers, which whoever leans out is behind
      k.box(x, y - 0.3, 0.56, w + 0.3, 0.24, 0.3, CARVED)
      for (const s of [-1, 1]) k.box(x + s * 0.4, y - 0.28, 0.26, 0.09, 0.09, 0.4, CARVED)
      flowers(k, x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.02, 0.56, 6)
    })
    side(k, W / 2, (k) => win(k, D / 2, 0.9, 1, 0.9, { f: TRIM.c, ink: WOOD.ink }))
    apart(() => {
      left(k, W / 2, (k) => win(k, -D / 2, 0.9, 1, 0.9, { f: TRIM.c, ink: WOOD.ink }))
      rear(k, D, (k) => {
        win(k, 1.5, 0.9, 0.85, 0.9, { f: TRIM.c, ink: WOOD.ink, box: C.wood })
        win(k, 0, 2.6, 0.7, 0.7, { f: TRIM.c, ink: WOOD.ink, sill: 0 })
        backDoor(k, -1.2, 0.86, 1.5, CARVED.c, CARVED.ink)
      })
    })
  })
}

/** A carved board along each slope of the roof, its lower edge in leaves. */
function eaves(k) {
  const run = HOUSE.w / 2 + HOUSE.over,
    a = Math.atan2(HOUSE.rise, run),
    L = Math.hypot(HOUSE.rise, run),
    n = 9
  for (const s of [-1, 1]) {
    k.push().move(0, HOUSE.h - 0.05, 0.36)
    if (s > 0) k.mul([-1, 0, 0, 0, 1, 0, 0, 0, 1])
    k.move(-run, 0, 0).rz(a)
    k.slab([[0, -0.04], [L, -0.04], [L, 0.17], [0, 0.17]], 0, 0.07, CARVED) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * L) / n,
        r = L / n / 2
      k.slab([[x - r, 0], [x - r * 0.75, -0.13], [x, -0.24], [x + r * 0.75, -0.13], [x + r, 0]], 0.01, 0.05, { ...TRIM, edge: 0 }) // prettier-ignore
    }
    k.pop()
  }
}

/** The door, and the bird carved over it with its wings out. */
function frontDoor(k) {
  const { x, w, h } = DOOR
  k.push().move(x, 0, 0)
  k.slab(arch(w + 0.2, h + 0.1, 11), -0.02, 0.05, TRIM)
  k.slab(arch(w, h, 11), 0, 0.08, { c: WHEEL.red, ink: WHEEL.redI })
  for (const u of [-0.2, 0, 0.2]) k.seg([u, 0.05, 0.085], [u, h - 0.1, 0.085], WHEEL.redI, 0.45)
  k.ball(w * 0.32, 0.72, 0.12, 0.05, { c: C.yellow, ink: C.yellowI, n: 6, m: 4, w: 0.6 })
  k.plate(rrect(w + 0.5, 0.6, 0.12, 2, 0, 0.3), 0, 0.022, { c: C.stone, ink: C.stoneL, edge: 0 })
  k.push().move(0, h + 0.16, 0.1)
  for (const s of [-1, 1]) {
    k.push()
    if (s < 0) k.mul([-1, 0, 0, 0, 1, 0, 0, 0, 1])
    k.slab([[0.02, 0.02], [0.3, 0.06], [0.52, 0.3], [0.34, 0.27], [0.28, 0.34], [0.16, 0.25], [0.02, 0.26]], -0.04, 0.05, GILT) // prettier-ignore
    k.pop()
  }
  k.ball(0, 0.16, 0.06, 0.13, { ...GILT, n: 9, m: 6, sy: 1.3, w: 0.8 })
  k.ball(0, 0.38, 0.1, 0.1, { ...GILT, n: 9, m: 6, w: 0.8 })
  k.rod([0, 0.37, 0.18], [0, 0.34, 0.3], 0.04, 6, { c: WHEEL.red, ink: WHEEL.redI, r1: 0.006, w: 0.6 }) // prettier-ignore
  k.pop()
  k.pop()
}
