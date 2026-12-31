import { arch, disc, rrect } from '../../drawing/kit.js'
import { S } from '../world-09/land.js'
import { C } from '../world-09/look.js'
import { STALLS, height } from './land.js'
import { overGable, overLean } from './parts.js'
// The seven stalls that stand along the road beside the Culture Room (specs/design/world-09/growth/halflife-hollow.md §2, §4). Each has
// one true thing about its trade built into it, and is finished on every side (AD-10).

const PI = Math.PI
const STONE = { ink: C.stoneI }
/** Where a stall stands, level with the ground at its door. */
export const frame = (id, u = 0, up = 0) => {
  const { f } = STALLS[id]
  return { ...f, y: height(...f.w(u, 0.6)) + up }
}
/** So much higher where there is a doorstep, for the door to clear it as it swings (doorstep, ./parts.js). */
const STEP = 0.03

/* ---- Luthier: a guitar neck as tall as the shop ---- */
/** The string from the nut to the bridge, and how far each fret is from the nut: nearer the bridge by the same share each time. */
export const STRING = 5.6
export const fret = (n) => STRING * (1 - 2 ** (-n / 12))
export const FRETS = 19

function luthier(town) {
  const { zone, put, solid, vol, stall, left, side, rear, out } = town,
    { sign, win, doorway, backDoor, walls, gable, mend, pipe } = town
  const k = zone(),
    [w, d, h] = [5, 3.6, 2.8],
    f = frame('luthier', -1.3, STEP)
  put(f, () => {
    walls(k, w, d, h, C.warm)
    gable(k, w, d, h, 1.6, C.clay, { wall: C.warm })
    doorway(k, 'luthier', -1.25, 1.3, 2.25, { c: '#8a5846', ink: C.woodI, in: '#4a2c30' })
    win(k, 1.1, 0.95, 1.6, 1.15)
    sign(k, 0.75, 2.42, 0.2, 2.9, 0.64, 'Luthier')
    mend(k, [[-2.1, 2.45, 0.5, 0.3]])
    side(k, w / 2, (k) => {
      win(k, 2.4, 1, 1.1, 1.1)
      mend(k, [[3.2, 0.75, 0.4, 0.3]])
    })
    left(k, w / 2, (k) => win(k, -1.8, 1, 1.2, 1.1))
    rear(k, d, (k) => {
      win(k, 1.35, 1.05, 1, 1)
      win(k, 0, 3.05, 0.6, 0.6, { bars: 0, sill: 0 })
      backDoor(k, -1.3, 0.9, 1.95, C.slate, C.slateI)
      sign(k, 0.75, 2.3, 0.08, 2.1, 0.5, 'Luthier')
      pipe(k, -2.3, h)
      // boards drying: spruce for tops, rosewood for necks
      for (const [i, c] of ['#e2c391', '#8f5a44', '#d8b27c'].entries())
        k.box(2.05 + i * 0.13, 0, 0.42 - i * 0.04, 0.08, 1.7 - i * 0.2, 0.5, {
          c,
          ink: C.woodI,
          w: 0.7,
        })
    })
    // the neck, on a stone foot, with an iron tie to the shop
    k.push().move(3.4, 0, 0.1)
    k.box(0, -0.2, -0.05, 1.05, 0.5, 0.7, { c: C.stone2, ...STONE })
    k.box(-0.62, h - 0.42, -0.12, 0.75, 0.09, 0.09, { c: C.steel, ink: C.steelI, w: 0.7 })
    k.move(0, 0.3, 0)
    const top = STRING + 0.15,
      at = (n) => top - fret(n)
    k.slab(rrect(0.74, top + 0.06, 0.05, 1, 0, (top + 0.06) / 2), -0.12, 0.06, {
      c: C.wood2,
      ink: C.woodI,
    })
    for (let n = 1; n <= FRETS; n++)
      k.seg(
        [-0.36, at(n), 0.07],
        [0.36, at(n), 0.07],
        n === 12 ? C.gold2 : '#e8dcc8',
        n === 12 ? 2.4 : 1.2,
      )
    k.box(0, top - 0.02, 0.05, 0.74, 0.07, 0.07, { c: C.white, ink: C.woodI, w: 0.6 })
    const dot = (n, x = 0) => k.face(disc(0.065, 9, x, (at(n) + at(n - 1)) / 2), 0.075, C.white)
    for (const n of [3, 5, 7, 9, 15, 17, 19]) dot(n)
    for (const x of [-0.17, 0.17]) dot(12, x)
    for (let s = 0; s < 6; s++)
      k.seg([-0.27 + s * 0.108, 0.02, 0.1], [-0.27 + s * 0.108, top + 0.02, 0.1], '#d9ccd6', 0.35)
    k.slab(
      [
        [-0.4, top + 0.06],
        [0.4, top + 0.06],
        [0.52, top + 0.95],
        [0, top + 1.15],
        [-0.52, top + 0.95],
      ],
      -0.12,
      0.05,
      { c: C.wood, ink: C.woodI },
    )
    for (const s of [-1, 1])
      for (const j of [0, 1, 2])
        k.ball(s * (0.52 + j * 0.05), top + 0.3 + j * 0.27, 0, 0.11, {
          c: C.gold,
          ink: C.goldI,
          n: 8,
          m: 5,
          w: 0.6,
        })
    k.pop()
  })
  solid(f, -w / 2 - 0.1, w / 2 + 0.1, -d - 0.6, 0.12)
  solid(f, 2.86, 3.94, -0.32, 0.32)
  vol(f, -w / 2, w / 2, -d, 0, 0, h)
  vol(f, -w / 2 + 0.8, w / 2 - 0.8, -d, 0, h, h + 1.2)
  vol(f, 3.05, 3.75, -0.1, 0.2, 0, STRING + 1.2)
  stall('luthier', 'Luthier', f, [-1.25, 0.1], [-1.25, 1.8], [-w / 2, w / 2, -d, 0.2, h], {
    over: [...overGable(w, d, h, 1.6), [3, 3.8, -0.2, 0.3, STRING + 1.5, 0]],
    ...{ dw: 1.3, dh: 2.25 },
  })
  out.keepers.luthier = f.w(0.75, 1.15)
  out.serve.luthier = f.w(1.1, 2.7)
}

/* ---- Fine Print: its last bill hangs from the roof down to the street, with the small print at the end ---- */
/** Each line of its last bill is shorter than the one before, and closer to it, by the same share: [how far down, how long]. */
export const BILL = { share: 0.93, line: 0.42, gap: 0.16, top: 2.38, end: 0.36 }
export const billLines = () => {
  const { share, line, gap, top, end } = BILL,
    all = []
  for (let y = top, s = 1; y > end; y -= gap * s, s *= share) all.push([y, line * s])
  return all
}
function print(town) {
  const { zone, put, solid, vol, stall, left, side, rear, out } = town,
    { sign, win, doorway, backDoor, walls, lean, mend, pipe, bin } = town
  const k = zone(),
    [w, d, h] = [5.2, 3.6, 2.8],
    wall = '#cfa38e',
    f = frame('print', 1.45, STEP)
  put(f, () => {
    walls(k, w, d, h, wall)
    const top = lean(k, w, d, h, 1.1, C.slate, { wall })
    doorway(k, 'print', 1.45, 1.3, 2.25, { c: C.slate, ink: C.slateI })
    win(k, -1.8, 0.95, 0.95, 1.2)
    sign(k, 1.1, 2.5, 0.5, 2.8, 0.62, 'Fine Print')
    for (const x of [0.1, 2.1])
      k.box(x, 2.72, 0.22, 0.1, 0.1, 0.5, { c: C.steel, ink: C.steelI, w: 0.7 })
    // the bill: over the eaves and the sign, then down
    const p = [
      [1.18, 0.05],
      [0.86, 0.03],
      [0.62, 0.32],
      [0.6, 1.4],
      [0.6, 2.4],
      [0.6, 3.1],
      [0.42, 3.24],
      [-0.4, top(-0.4) + 0.22],
      [-1.3, top(-1.3) + 0.22],
    ]
    k.push().move(-0.78, 0, 0)
    p.slice(1).forEach(([z1, y1], i) => {
      const [z0, y0] = p[i]
      k.solid(
        [
          [-0.42, y0, z0],
          [0.42, y0, z0],
          [0.42, y1, z1],
          [-0.42, y1, z1],
        ],
        [
          [3, 2, 1, 0],
          [0, 1, 2, 3],
        ],
        { flat: 1, c: '#fffdf6' },
      )
    })
    for (const s of [-0.42, 0.42])
      k.path(
        p.map(([z, y]) => [s, y, z]),
        C.stoneI,
        0.6,
      )
    k.seg([-0.42, p[0][1], p[0][0]], [0.42, p[0][1], p[0][0]], C.stoneI, 0.6)
    // each line shorter and closer than the one before
    for (const [y, long] of billLines()) {
      const s = long / BILL.line,
        ink = ['#8c8299', 0.2 + 0.4 * s]
      k.seg([-0.33, y, 0.615], [-0.33 + long, y, 0.615], ...ink)
      k.seg([0.32 - 0.17 * s, y, 0.615], [0.32, y, 0.615], ...ink)
    }
    k.pop()
    side(k, w / 2, (k) => {
      win(k, 1.8, 1, 1.3, 1.1)
      mend(k, [
        [3.1, 0.7, 0.5, 0.3],
        [0.5, 2.3, 0.4, 0.3],
      ])
    })
    left(k, w / 2, (k) => win(k, -1.8, 1, 1.3, 1.1))
    rear(k, d, (k) => {
      sign(k, 0, 2.75, 0.1, 2.7, 0.56, 'Fine Print')
      win(k, 1.5, 1, 1.2, 1.2)
      win(k, -0.1, 1, 1.2, 1.2)
      backDoor(k, -1.7, 0.9, 1.95, C.clay2, C.clayI)
      pipe(k, 2.4, h + 0.8)
      bin(k, 0.7, 0.5, C.slate)
    })
  })
  solid(f, -w / 2 - 0.1, w / 2 + 0.1, -d - 0.12, 0.12)
  solid(f, -1.05, -0.35, -d - 0.85, -d)
  solid(f, -1.24, -0.32, 0, 1.2)
  vol(f, -w / 2, w / 2, -d, 0, 0, h + 0.2)
  vol(f, -w / 2, w / 2, -d, -1.6, h + 0.2, h + 0.9)
  stall('print', 'Fine Print', f, [1.45, 0.1], [1.45, 1.8], [-w / 2, w / 2, -d, 0.2, h], {
    over: [
      ...overLean(w, d, h, 1.1),
      [-1.22, -0.34, 0.3, 0.7, 3, 0], // the bill, and the end of it on the ground
      [-1.22, -0.34, 0.7, 1.2, 0.1, 0],
    ],
    ...{ dw: 1.3, dh: 2.25 },
  })
  out.keepers.print = f.w(-1.9, 1.05)
  out.serve.print = f.w(-1.9, 2.6)
}

/* ---- Savings Office: a little bank ---- */
function savings(town) {
  const { zone, put, solid, vol, stall, left, side, rear, out } = town,
    { sign, win, doorway, backDoor, gable, mend, pipe } = town
  const k = zone(),
    [w, d, h, porch] = [5, 4.2, 3.1, 1.3],
    f = frame('savings', 0)
  put(f, () => {
    k.box(0, -0.4, -d / 2, w + 0.3, 0.42, d + 0.3, { c: C.stone2, ...STONE })
    k.box(0, 0, -(d + porch) / 2, w, h, d - porch, { c: C.stone, ...STONE })
    for (const x of [-2.15, -0.9, 0.9, 2.15]) {
      k.cyl(x, 0.02, -0.16, 0.21, 0.17, 2.6, 11, { c: C.warm, ...STONE })
      k.box(x, 0.02, -0.16, 0.5, 0.14, 0.5, { c: C.stone, ...STONE, w: 0.8 })
      k.box(x, 2.58, -0.16, 0.48, 0.12, 0.48, { c: C.stone, ...STONE, w: 0.8 })
    }
    k.box(0, 2.7, -d / 2, w + 0.2, 0.4, d, { c: C.warm, ...STONE })
    gable(k, w + 0.1, d - 0.2, h, 1.15, C.slate, { wall: C.warm, ink: C.slateI })
    k.slab(disc(0.34, 16, 0, h + 0.46), 0, 0.07, { c: C.gold2, ink: C.goldI, w: 0.8 })
    k.face(disc(0.2, 14, 0, h + 0.46), 0.075, C.warm)
    sign(k, 0, 2.6, 0.16, 4.5, 0.58, 'Savings Office')
    k.push().move(0, 0, -porch)
    // its step lies on the porch, which is level
    doorway(k, 'savings', 0, 1.3, 2.25, { c: C.slate2, ink: C.slateI, step: 0.035 })
    for (const x of [-1.6, 1.6]) win(k, x, 0.95, 0.9, 1.2)
    k.pop()
    side(k, w / 2, (k) => {
      win(k, 2.1, 1, 0.9, 1.3, { arch: 1 })
      win(k, 3.4, 1, 0.9, 1.3, { arch: 1 })
    })
    left(k, w / 2, (k) => {
      win(k, -2.1, 1, 0.9, 1.3, { arch: 1 })
      win(k, -3.4, 1, 0.9, 1.3, { arch: 1 })
      mend(k, [[-2.7, 2.35, 0.5, 0.26]])
    })
    rear(k, d, (k) => {
      sign(k, 0, 2.66, 0.1, 3.4, 0.52, 'Savings Office')
      win(k, 1.5, 1, 0.9, 1.3, { arch: 1 })
      win(k, 0.1, 1, 0.9, 1.3, { arch: 1 })
      backDoor(k, -1.4, 0.95, 1.95, C.slate2, C.slateI)
      mend(k, [[2.25, 0.8, 0.36, 0.3]])
      pipe(k, -2.25, 2.7)
    })
  })
  solid(f, -w / 2 - 0.15, w / 2 + 0.15, -d - 0.15, 0.15)
  vol(f, -w / 2, w / 2, -d, -porch, 0, h)
  vol(f, -w / 2, w / 2, -d, 0, 2.7, h + 0.4)
  vol(f, -1.4, 1.4, -d, 0, h + 0.4, h + 1)
  stall('savings', 'Savings Office', f, [0, -porch + 0.1], [0, 1.5], [-w / 2, w / 2, -d, 0.2, h], {
    over: [...overGable(w + 0.1, d - 0.2, h, 1.15)],
    ...{ dw: 1.3, dh: 2.25 },
  })
  out.keepers.savings = f.w(1.55, 1.15)
  out.serve.savings = f.w(1.75, 2.7)
}

/* ---- Timber Lab: a slice of an old trunk, with a ring for every year ---- */
const LAB = { w: 5.4, d: 3.8, h: 2.8 }
/**
 * The open bay against its west wall, where it tries out its floors: x0 to x1 across, z0 to z1 deep, in the shop's own places (f).
 * floor: how high its boards are. Its roof falls from the shop to its outer post: eaves(x) is how high the underside is there.
 */
export const BAY = {
  f: frame('timber', -1.35, STEP),
  ...{ x0: -5.45, x1: -LAB.w / 2 - 0.06, z0: -1.5, z1: -0.02, floor: 0.1 },
  eaves: (x) => 2.47 + (x + LAB.w / 2) * 0.17,
}
function bay(k) {
  const { x0, x1, z0, z1, floor, eaves } = BAY,
    [mid, long] = [(x0 + x1) / 2, x1 - x0],
    wood = { c: C.wood, ink: C.woodI },
    top = floor + 0.004
  // a stretch of gym floor: varnished maple on a frame, its lines painted on
  k.box(mid, -0.4, (z0 + z1) / 2, long, 0.44, z1 - z0, { c: C.stone2, ...STONE })
  k.box(mid, 0.04, (z0 + z1) / 2, long, floor - 0.04, z1 - z0, {
    ...{ c: '#c98f52', tc: '#f0c98a', ink: C.woodI },
  })
  const rows = 9,
    deep = (z1 - z0) / rows
  for (let i = 0; i < rows; i++) {
    const z = z0 + i * deep
    if (i) k.seg([x0, top, z], [x1, top, z], '#cf9f62', 0.35)
    for (let x = x0 + 0.25 + ((i * 5) % 9) * 0.11; x < x1 - 0.1; x += 0.95)
      k.seg([x, top, z], [x, top, z + deep], '#cf9f62', 0.35)
  }
  const strip = (r) =>
    Array.from({ length: 15 }, (_, i) => {
      const a = (i / 14) * PI
      return [mid + 0.25 + Math.cos(a) * r, z0 + 0.14 + Math.sin(a) * r]
    })
  const [outer, inner] = [strip(0.92), strip(0.85)]
  outer.slice(1).forEach((p, i) =>
    k.solid(
      [outer[i], p, inner[i + 1], inner[i]].map(([x, z]) => [x, top + 0.002, z]),
      [[3, 2, 1, 0]],
      { flat: 1, c: C.white },
    ),
  )
  k.floor(
    [
      [x0 + 0.03, z1 - 0.13],
      [x1 - 0.03, z1 - 0.13],
      [x1 - 0.03, z1 - 0.05],
      [x0 + 0.03, z1 - 0.05],
    ],
    top + 0.002,
    '#3f7f9c',
  )
  // its back wall, two posts on the outer side, a beam along the front, and a brace that holds it up so that its corner is open
  const back = z0 + 0.05
  k.solid(
    [back - 0.05, back + 0.04].flatMap((z) => [
      [x0, floor, z],
      [x1, floor, z],
      [x1, eaves(x1), z],
      [x0, eaves(x0), z],
    ]),
    [
      [4, 5, 6, 7],
      [3, 2, 1, 0],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
      [7, 6, 2, 3],
      [0, 1, 5, 4],
    ],
    { c: '#b98e73', ink: C.woodI, edge: 0.62 },
  )
  for (let x = x0 + 0.33; x < x1 - 0.1; x += 0.33)
    for (const z of [back + 0.045, back - 0.055])
      k.seg([x, floor, z], [x, eaves(x) - 0.02, z], C.woodI, 0.4)
  for (const z of [z0 + 0.12, z1 - 0.72])
    k.box(x0 + 0.08, 0, z, 0.15, eaves(x0 + 0.08), 0.15, { ...wood, c: C.wood2 })
  const beam = (x, y) => [x, eaves(x) - y, z1 - 0.1]
  k.rod(beam(x0 - 0.06, 0.07), beam(x1, 0.07), 0.065, 4, { ...wood, c: C.wood2, edge: 0.5 })
  const side = (y, z) => [x0 + 0.08, y, z]
  k.rod(side(1.3, z1 - 0.68), side(eaves(x0) - 0.09, z1 - 0.12), 0.05, 5, {
    ...{ ...wood, c: C.wood2, w: 0.8 },
  })
  k.rod(side(eaves(x0) - 0.05, z0 + 0.1), side(eaves(x0) - 0.05, z1 - 0.04), 0.055, 4, {
    ...{ ...wood, c: C.wood2, edge: 0.5, w: 0.8 },
  })
  // its roof of wooden shingles, each row over the one below it
  const [a, b, n] = [-LAB.w / 2, x0 - 0.2, 6]
  for (let i = n - 1; i >= 0; i--) {
    const [u0, u1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1.12)) / n],
      [y0, y1] = [eaves(u0) + 0.02, eaves(u1) + 0.05],
      [front, rear] = [z1 + 0.08, z0 - 0.12],
      q = [
        [u1, y1, front],
        [u0, y0, front],
        [u0, y0, rear],
        [u1, y1, rear],
      ]
    k.solid(
      [...q, ...q.map(([x, y, z]) => [x, y + 0.06, z])],
      [
        [3, 2, 1, 0],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
      ],
      { c: i % 2 ? '#b9764f' : '#c98659', ink: C.woodI, edge: 0.5 },
    )
    const at = (u, z) => [u0 + (u1 - u0) * u, y0 + (y1 - y0) * u + 0.066, z]
    for (let z = rear + 0.18 + (i % 2) * 0.12; z < front - 0.05; z += 0.25)
      k.seg(at(0.12, z), at(1, z), C.woodI, 0.4)
  }
  // more floors waiting for their turn, leaning on the back wall
  for (const [i, [x, c, l]] of [
    [x1 - 0.42, '#8f5a44', '#6b3f33'],
    [x1 - 0.72, '#dfae6c', '#b98448'],
    [x1 - 1.08, '#7f9aa6', '#5a7683'],
  ].entries()) {
    k.push()
      .move(x, floor, back + 0.4 + i * 0.05)
      .rx(-0.24)
    k.slab(rrect(0.62, 1.2, 0.02, 1, 0, 0.6), -0.035, 0.035, { c, ink: C.woodI, w: 0.8 })
    for (const v of [-0.15, 0, 0.15]) k.seg([v, 0.04, 0.04], [v, 1.16, 0.04], l, 0.45)
    k.pop()
  }
  // what was found, on a clipboard by the post
  k.push().move(x0 + 1.05, 1.25, back + 0.05)
  k.slab(rrect(0.36, 0.5, 0.03, 2), 0, 0.04, { c: C.wood2, ink: C.woodI, w: 0.8 })
  k.face(rrect(0.29, 0.4, 0.01, 1, 0, -0.02), 0.045, C.white)
  for (let i = 0; i < 4; i++)
    k.seg(
      [-0.1, 0.1 - i * 0.08, 0.05],
      [0.1 - (i % 2) * 0.06, 0.1 - i * 0.08, 0.05],
      '#8c8299',
      0.7,
    )
  k.box(0, 0.19, 0.05, 0.14, 0.07, 0.03, { c: C.gold2, ink: C.goldI, w: 0.6 })
  k.pop()
}
function timber(town) {
  const { zone, put, solid, vol, stall, left, side, rear, out } = town,
    { sign, win, doorway, backDoor, walls, gable, mend, pipe } = town
  const k = zone(),
    { w, d, h } = LAB,
    wall = '#a98068',
    { f } = BAY,
    boards = (k, x0, x1) => {
      for (let x = x0 + 0.386; x < x1 - 0.1; x += 0.386)
        k.seg([x, 0.3, 0.006], [x, h, 0.006], C.woodI, 0.4)
    }
  put(f, () => {
    walls(k, w, d, h, wall, { ink: C.woodI })
    gable(k, w, d, h, 2, C.clay, { wall })
    boards(k, -w / 2, w / 2)
    k.push().move(0, h + 0.86, 0)
    k.slab(disc(0.78, 26), 0, 0.16, { c: '#7b5340', ink: C.woodI })
    for (let i = 0; i < 7; i++)
      k.face(
        disc(0.7 - 0.095 * i, 22, 0.02 * i, 0.01 * i),
        0.165 + 0.004 * i,
        i % 2 ? '#d9b07f' : '#efcf9f',
      )
    k.pop()
    doorway(k, 'timber', -1.35, 1.35, 2.25, { c: '#7b5340', ink: C.woodI, in: '#3d2430' })
    win(k, 1.2, 0.9, 1.8, 1.15)
    sign(k, 0.85, 2.36, 0.14, 2.9, 0.58, 'Timber Lab')
    side(k, w / 2, (k) => {
      boards(k, 0, d)
      win(k, 2.6, 1, 1.1, 1.1)
    })
    left(k, w / 2, (k) => {
      boards(k, -d, BAY.z0 - 0.1)
      win(k, -2.75, 1, 1.1, 1.1)
      mend(k, [[-1.86, 0.62, 0.3, 0.3]])
    })
    rear(k, d, (k) => {
      boards(k, -w / 2, w / 2)
      sign(k, 0, 2.4, 0.1, 2.6, 0.54, 'Timber Lab')
      win(k, 1.4, 0.95, 1.3, 1.1)
      win(k, 0, 3.3, 0.7, 0.7, { bars: 0, sill: 0 })
      backDoor(k, -1.3, 1, 1.95, C.slate, C.slateI)
      pipe(k, 2.5, h)
    })
    bay(k)
    // beams that have been sent in, stacked beside the shop
    k.push().move(3.85, 0, -0.9)
    for (const [z, y] of [
      [0.52, 0],
      [0, 0],
      [-0.52, 0],
      [0.26, 0.45],
      [-0.26, 0.45],
      [0, 0.9],
    ])
      k.push()
        .move(0, 0.25 + y, z)
        .rz(PI / 2)
        .cyl(0, -1, 0, 0.25, 0.25, 2, 10, { c: C.wood, tc: '#efcf9f', ink: C.woodI })
        .pop()
    for (const [z, y] of [
      [0.52, 0.25],
      [-0.52, 0.25],
      [0.26, 0.7],
      [0, 1.15],
    ])
      k.push()
        .move(1.005, y, z)
        .ry(PI / 2)
        .face(disc(0.14, 10), 0, '#d9b07f')
        .pop()
    k.pop()
  })
  solid(f, -w / 2 - 0.1, w / 2 + 0.1, -d - 0.12, 0.12)
  solid(f, 2.82, 4.9, -1.7, -0.1)
  // the back of the bay; its floor is what the bounce test stands on (./games/ring-the-bell.js)
  solid(f, BAY.x0 - 0.05, -w / 2 - 0.1, BAY.z0 - 0.05, BAY.z0 + 0.6)
  out.solids.at(-1).bay = true
  vol(f, BAY.x0, BAY.x1, BAY.z0, BAY.z0 + 0.1, 0, BAY.eaves(BAY.x0))
  vol(f, BAY.x0 - 0.2, BAY.x1, BAY.z0 - 0.1, BAY.z1 + 0.1, 2, 2.4)
  vol(f, -w / 2, w / 2, -d, 0, 0, h)
  vol(f, -w / 2 + 0.7, w / 2 - 0.7, -d, 0, h, h + 1.3)
  vol(f, 2.85, 4.85, -1.6, -0.2, 0, 1)
  stall('timber', 'Timber Lab', f, [-1.35, 0.1], [-1.35, 1.8], [-w / 2, w / 2, -d, 0.2, h], {
    over: [...overGable(w, d, h, 2)],
    ...{ dw: 1.35, dh: 2.25 },
  })
  out.keepers.timber = f.w(1, 1.15)
  out.serve.timber = f.w(1.1, 2.7)
}

/* ---- Rumor Mill: on its roof one row of blocks grows by the same amount each time, and the other doubles ---- */
export const FLYERS = [1, 2, 3, 4],
  SHARES = [1, 2, 4, 8]
const ROWS = [
  { x: -1.9, tall: FLYERS, unit: 0.24, c: C.gold2, ink: C.goldI },
  { x: 0.35, tall: SHARES, unit: 0.15, c: C.water2, ink: C.waterI },
]
function rumor(town) {
  const { zone, put, solid, vol, stall, left, side, rear, out } = town,
    { sign, win, doorway, backDoor, walls, lean, mend, pipe } = town
  const k = zone(),
    [w, d, h] = [4.6, 2.6, 2.7],
    wall = '#b9a0b4',
    f = frame('rumor', -1.2, STEP)
  put(f, () => {
    walls(k, w, d, h, wall)
    const top = lean(k, w, d, h, 0.8, C.plum, { wall, ink: C.ink })
    doorway(k, 'rumor', -1.2, 1.25, 2.2, { c: C.plum, ink: C.ink })
    win(k, 1, 0.95, 1.5, 1.05)
    sign(k, 0.75, 2.3, 0.42, 2.6, 0.54, 'Rumor Mill')
    // each row on a level shelf of its own
    for (const { x, tall, unit, c, ink } of ROWS) {
      const y = top(-1.52) + 0.2
      k.box(x + 0.63, top(-1.12) + 0.16, -1.3, 1.7, y - top(-1.12) - 0.16, 0.42, {
        c: C.stone,
        ...STONE,
        w: 0.7,
      })
      for (const [i, n] of tall.entries())
        k.box(x + i * 0.42, y, -1.3, 0.32, unit * n, 0.3, { c, ink, w: 0.8 })
    }
    side(k, w / 2, (k) => win(k, 1.3, 1, 1, 1.05))
    left(k, w / 2, (k) => {
      win(k, -1.3, 1, 1, 1.05)
      mend(k, [[-0.45, 0.7, 0.4, 0.3]])
    })
    rear(k, d, (k) => {
      sign(k, 0, 2.45, 0.1, 2.4, 0.5, 'Rumor Mill')
      win(k, 1.3, 1, 1, 1.05)
      win(k, 0, 1, 1, 1.05)
      backDoor(k, -1.35, 0.9, 1.9, C.slate2, C.slateI)
      pipe(k, 2.1, h + 0.55)
    })
  })
  solid(f, -w / 2 - 0.1, w / 2 + 0.1, -d - 0.12, 0.12)
  vol(f, -w / 2, w / 2, -d, 0, 0, h + 0.3)
  vol(f, -w / 2, w / 2, -d, -1.2, h + 0.3, h + 0.8)
  stall('rumor', 'Rumor Mill', f, [-1.2, 0.1], [-1.2, 1.7], [-w / 2, w / 2, -d, 0.2, h], {
    over: [
      ...overLean(w, d, h, 0.8),
      ...ROWS.flatMap(({ x, tall, unit }) =>
        tall.map((n, i) => {
          const at = x + i * 0.42
          return [at - 0.2, at + 0.2, -1.5, -1.1, h + 0.68 + unit * n, h + 0.4]
        }),
      ),
    ],
    ...{ dw: 1.25, dh: 2.2 },
  })
  out.keepers.rumor = f.w(1.15, 0.95)
  out.serve.rumor = f.w(1.35, 2.5)
}

/* ---- Seed Bank: a vault door in a mound of rock ---- */
function seeds(town) {
  const { zone, put, solid, vol, stall, rear, out } = town,
    { sign, win, leaf, backDoor, doorstep } = town
  const k = zone(),
    f = frame('seeds', 0)
  put(f, () => {
    const layers = (x, y) => (y > 0.45 ? S.sage : y > 0.18 ? S.cream : y > -0.1 ? S.rose : S.red)
    k.soft(0, 0.35, -1.15, 2.1, 2.2, 1.12, 0.6, { c: S.rose, ink: S.ink, n: 24, m: 14, at: layers })
    for (const [x, y, z] of [
      [-0.9, 2.42, -0.9],
      [0.7, 2.46, -1.3],
      [-0.2, 2.5, -1.6],
    ])
      k.path(
        [
          [x - 0.12, y + 0.16, z],
          [x - 0.03, y, z],
          [x, y + 0.22, z],
          [x + 0.05, y, z],
          [x + 0.15, y + 0.15, z],
        ],
        C.cyp,
        0.8,
      )
    k.slab(arch(2.5, 2.45, 14, 0, 0), -0.5, 0.14, { c: C.stone, ...STONE })
    k.slab(arch(2.5, 0.4, 2, 0, -0.4), -0.5, 0.14, { c: C.stone2, ...STONE })
    k.face(disc(0.98, 26, 0, 1.06), 0.145, C.slateI)
    k.path(
      disc(0.98, 26, 0, 1.06).map((p) => [...p, 0.15]),
      C.stoneI,
      0.8,
      true,
    )
    doorstep(k, rrect(1.9, 0.32, 0.08, 2, 0, 0.2))
    leaf('seeds', k.P([-0.94, 0, 0.17]), f.a, (d) => {
      d.move(0.94, 1.06, 0)
      d.slab(disc(0.92, 26), 0, 0.13, { c: C.steel, ink: C.steelI })
      d.face(disc(0.68, 24), 0.135, '#a9b5c2')
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        d.ball(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.13, 0.045, {
          c: '#c8d0d8',
          ink: C.steelI,
          n: 6,
          m: 4,
          w: 0.5,
        })
      }
      for (let i = 0; i < 3; i++) {
        const a = (i * PI) / 3 + 0.3,
          p = [Math.cos(a) * 0.44, Math.sin(a) * 0.44]
        d.rod([-p[0], -p[1], 0.2], [...p, 0.2], 0.035, 5, { c: C.gold2, ink: C.goldI, w: 0.6 })
      }
      d.ball(0, 0, 0.2, 0.12, { c: C.gold, ink: C.goldI, n: 9, m: 6 })
    })
    sign(k, 0, 2.5, 0.12, 2.4, 0.5, 'Seed Bank')
    rear(k, 2.05, (k) => {
      k.slab(arch(3, 2, 12, 0, 0), -0.5, 0.2, { c: C.stone, ...STONE })
      k.slab(rrect(3, 0.5, 0.02, 1, 0, -0.2), -0.5, 0.2, { c: C.stone2, ...STONE })
      k.push().move(0, 0, 0.2)
      // a narrow step: the way across goes by it
      backDoor(k, -0.55, 0.85, 1.5, C.slate, C.slateI, 0.4)
      win(k, 0.65, 0.6, 0.7, 0.7)
      k.pop()
      sign(k, 0, 1.95, 0.24, 2, 0.46, 'Seed Bank')
    })
  })
  solid(f, -2.05, 2.05, -2.3, 0.16)
  vol(f, -1.8, 1.8, -2.1, -0.2, 0, 2.2)
  stall('seeds', 'Seed Bank', f, [0, 0.2], [0, 1.75], [-1.8, 1.8, -2.1, 0.2, 1.6], {
    // a mound is narrower the higher you go
    over: [
      [-1.45, 1.45, -2, 0.2, 2.4, 1.6],
      [-0.9, 0.9, -1.6, 0, 2.6, 2.4],
      [-1.2, 1.2, 0, 0.2, 3, 2.4], // its name
    ],
    ...{ dw: 1.7, dh: 2.05 },
  })
  out.keepers.seeds = f.w(2.75, -1.2)
  out.serve.seeds = f.w(3.1, 0.4)
}

/* ---- Vine Wall: out in the open. The vine doubles its height for every step along the trellis, and the rule says how high ---- */
export const VINE = { w: 3.6, top: 3.2, doublings: 4 }
export const vine = (t) => VINE.top * 2 ** ((t - 1) * VINE.doublings)
/** How high the soil is, and the marks of the rule: from there up, so that the vine is 1, 2, 4, 8 and 16 of them high. */
export const SOIL = 0.12
export const mark = (n) => SOIL + n * vine(0)
function vineWall(town) {
  const { zone, put, solid, vol, stall, out } = town,
    { sign } = town
  const k = zone(),
    f = frame('vine', 0),
    { w } = VINE,
    h = 3.6
  put(f, () => {
    k.box(0, -0.4, 0, w + 1.7, 0.52, 0.8, { c: C.stone, tc: '#8a6a5a', ...STONE })
    for (const s of [-1, 1])
      k.box((s * w) / 2, 0.1, 0, 0.2, h + 0.3, 0.2, { c: C.wood, ink: C.woodI })
    for (let i = 0; i < 5; i++)
      k.box(0, 0.6 + i * 0.7, 0, w, 0.09, 0.1, { c: C.wood, ink: C.woodI, w: 0.7 })
    // an upright for every time it has doubled
    for (let i = 0; i < 5; i++)
      k.box(-w / 2 + 0.3 + i * 0.75, 0.12, 0, 0.07, h + 0.1, 0.07, {
        c: C.wood2,
        ink: C.woodI,
        w: 0.6,
      })
    const v = Array.from({ length: 27 }, (_, i) => {
      const t = i / 26
      return [-w / 2 + 0.3 + t * (w - 0.6), SOIL + vine(t), 0]
    })
    // on both sides, so that it is as green from behind
    for (const z of [0.12, -0.12])
      k.path(
        v.map(([x, y]) => [x, y, z]),
        C.cyp2,
        2.4,
      )
    v.forEach(([x, y], i) => {
      if (i % 2)
        for (const s of [-1, 1])
          k.ball(x + s * 0.05, y + 0.09, s * 0.16, 0.12 + 0.004 * i, {
            c: i % 4 === 1 ? C.oli2 : C.cyp,
            ink: C.treeI,
            n: 7,
            m: 5,
            w: 0.6,
          })
    })
    // the rule: read from in front and from behind
    k.box(w / 2 + 0.45, 0.1, 0, 0.34, h, 0.1, { c: C.white, ...STONE })
    for (const s of [-1, 1])
      for (let i = 0; i < 17; i++) {
        const x = w / 2 + 0.45 - s * 0.16,
          y = mark(i)
        k.seg([x, y, s * 0.056], [x + s * (i % 4 ? 0.12 : 0.24), y, s * 0.056], C.ink, 0.7)
      }
    // buckets for the watering
    for (const [x, z] of [
      [-w / 2 - 0.45, 0.02],
      [-w / 2 - 0.42, 0.66],
    ])
      k.lathe(
        x,
        z > 0.5 ? 0 : 0.12,
        z,
        [
          [0.15, 0],
          [0.21, 0.36],
          [0.17, 0.36],
        ],
        11,
        { c: C.slate, ink: C.slateI, w: 0.8 },
      )
    sign(k, 0, h + 0.12, 0.17, 2.7, 0.54, 'Vine Wall')
    k.push().ry(PI)
    sign(k, 0, h + 0.12, 0.17, 2.7, 0.54, 'Vine Wall')
    k.pop()
  })
  solid(f, -w / 2 - 0.85, w / 2 + 0.85, -0.42, 0.42)
  solid(f, -w / 2 - 0.65, -w / 2 - 0.21, 0.42, 0.87)
  vol(f, -w / 2, w / 2, -0.1, 0.1, 0.2, h)
  stall(
    'vine',
    'Vine Wall',
    f,
    [0, 0.4],
    [-0.2, 1.7],
    [-w / 2 - 0.3, w / 2 + 0.7, -0.3, 0.3, h + 0.6],
  )
  out.keepers.vine = f.w(1.55, 1.05)
  out.serve.vine = f.w(1.3, 2.4)
}

export function buildShops(town) {
  for (const build of [luthier, print, savings, timber, rumor, seeds, vineWall]) build(town)
}
