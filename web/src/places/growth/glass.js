import { arch } from '../../drawing/kit.js'
import { C, rnd } from '../world-09/look.js'
import { FLOOR, GLASS } from './land.js'
// The glasshouse at the heart of the Hollow, half its panes back and the new ones in gold frames
// (specs/design/world-09/growth/halflife-hollow.md §2).

const PI = Math.PI
export function buildGlasshouse(town) {
  const { zone, out } = town
  const k = zone(),
    { x, z, r } = GLASS,
    tall = 4.6,
    base = 0.7,
    [sides, rows] = [20, 7],
    stone = { c: C.stone, ink: C.stoneI }
  k.push().move(x, FLOOR, z)
  k.cyl(0, -0.1, 0, r + 0.22, r + 0.18, base + 0.1, 40, stone)
  // what grows in it, seen where the glass is out
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      R = 0.9 + (i % 5) * 0.5
    k.ball(Math.cos(a) * R, 1.2 + (i % 4) * 0.75 * (1 - R / 5), Math.sin(a) * R, 0.72, {
      ...{ c: [C.cyp, C.oli, C.cyp2, '#6fa07e'][i % 4], ink: C.treeI, n: 9, m: 5 },
    })
  }
  k.lathe(
    0,
    0.6,
    0,
    [
      [0.12, 0],
      [0.16, 2.6],
      [0.1, 3.3],
    ],
    7,
    { c: C.trunk, ink: C.woodI },
  )
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7,
      leaf = [
        [0, 3.7, 0],
        [Math.cos(a) * 0.8, 4, Math.sin(a) * 0.8],
        [Math.cos(a) * 1.5, 3.4, Math.sin(a) * 1.5],
        [Math.cos(a + 0.24) * 0.8, 3.85, Math.sin(a + 0.24) * 0.8],
      ]
    k.solid(
      leaf,
      [
        [0, 1, 2, 3],
        [3, 2, 1, 0],
      ],
      { flat: 1, c: i % 2 ? '#6fa07e' : C.cyp },
    )
  }
  const at = (a, e) => [
      Math.cos(a) * Math.cos(e) * r,
      base + Math.sin(e) * tall,
      Math.sin(a) * Math.cos(e) * r,
    ],
    between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    q = rnd(17)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const [A, B] = [i, i + 1].map((n) => (n / sides) * 2 * PI),
        [u, v] = [j, j + 1].map((n) => ((n / rows) * PI) / 2),
        p = [at(A, u), at(B, u), at(B, v), at(A, v)],
        mid = (A + B) / 2,
        // the door is in the south
        door = j < 2 && Math.abs(mid - PI / 2) < 0.24,
        // the wind came from the south and the north-east, so that is where most of it broke
        worn =
          (Math.sin(mid) > -0.1 && Math.cos(mid) > -0.25 && Math.cos(mid) < 0.8) ||
          (Math.sin(mid) < -0.3 && Math.cos(mid) > 0.2),
        gone = door || (worn && j > 1 && j < 6 && q() < 0.6),
        mended = !gone && q() < 0.2
      if (!gone) {
        k.solid(p, [[3, 2, 1, 0]], {
          flat: 1,
          c: mended ? '#f6e2ae' : [C.glass, C.glass2, C.glass3, C.glass][(i * 3 + j * 2) % 4],
        })
        if ((i + j) % 2) k.seg(between(p[0], p[2], 0.25), between(p[0], p[2], 0.55), '#ffffff', 0.7)
      }
      if (door && !j) continue
      const c = mended ? C.gold : C.white,
        frame = { c, ink: C.glassI, w: 0.5 }
      k.rod(p[0], p[3], mended ? 0.055 : 0.045, 4, frame)
      if (j) k.rod(p[0], p[1], mended ? 0.05 : 0.035, 4, frame)
    }
  k.cyl(0, base + tall - 0.1, 0, 0.42, 0.3, 0.4, 12, { c: C.gold, ink: C.goldI })
  k.ball(0, base + tall + 0.45, 0, 0.2, { c: C.gold2, ink: C.goldI, n: 10, m: 7 })
  k.push().move(0, 0, r + 0.1)
  k.slab(arch(1.8, 2.6, 12, 0, 0), -0.4, 0.12, stone)
  k.face(arch(1.35, 2.25, 12, 0, 0), 0.13, '#35564f')
  // two green leaves, just inside the way in
  for (const [s, c] of [
    [-1, C.cyp],
    [1, C.oli],
  ])
    k.face(
      [
        [s * 0.66, 0.02],
        [s * 0.2, 0.5],
        [s * 0.3, 1.1],
        [s * 0.66, 0.8],
      ],
      0.135,
      c,
    )
  k.plate(
    [
      [-0.75, 0.1],
      [0.75, 0.1],
      [0.95, 1.7],
      [-0.95, 1.7],
    ],
    -0.14,
    0.03,
    { c: C.warm, ink: C.stoneI, edge: 0 },
  )
  k.pop()
  k.pop()
  out.solids.push({ x, z, r: r + 0.24 })
  // as round as the glass and just inside it, so that what can be seen past it is not taken for it. A tap on it is a tap at its foot
  for (const [y, R] of [
    [base, r - 0.06],
    [base + tall - 3.46, 3.4],
  ])
    out.shades.push({ x, y: FLOOR + y, z, r: R, foot: r + 1 })
}
