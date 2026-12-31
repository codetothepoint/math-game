import { arch, disc, rrect } from '../../drawing/kit.js'
import { C, cut, newKit } from '../world-09/look.js'
import { STALLS, TERRACE } from './land.js'
import { overLean } from './parts.js'
// The Culture Room (specs/design/world-09/growth/halflife-hollow.md §2, §4): an old arcade with clear glass set into its arches, lab
// benches behind, and five round dishes along the edge of its roof.

const STONE = { ink: C.stoneI }
/** How many colonies there are in each of the five dishes. */
export const DISHES = [1, 2, 4, 8, 16]
/** The turn from one to the next that packs them best (as the seeds of a sunflower are): in radians, about 137.5 degrees. */
export const GOLDEN = Math.PI * (3 - Math.sqrt(5))
/** rise: how much higher its roof is at the back. All of it shows on a phone held sideways, with AST-3R at the door. */
export const HOUSE = { w: 11.4, d: 4, h: 3.2, rise: 0.65, door: 2.6 }
/**
 * The cabinet that the Culture Room keeps its cultures in, let into the wall in the first arch of its arcade: cool and dim, as they
 * like it. x: its middle; pane: the round window in its door; shelf: how high the wire shelf in it is. In the building's own places.
 */
export const CABINET = {
  ...{ x: -4.35, w: 1.66, h: 2.44, y: 0.34, deep: 0.82 },
  pane: { y: 1.38, r: 0.58 },
  shelf: 0.98,
  dish: { z: -0.34, r: 0.36 },
}

/** The old front wall, as deep as the cabinet that stands in it, and the rest of the house behind. */
function shell(k) {
  const { w, d, h } = HOUSE,
    { x, y, deep } = CABINET,
    plain = { c: C.warm, ...STONE, edge: 0 }
  k.box(0, -0.4, -(d + deep) / 2, w, h + 0.4, d - deep, plain)
  cut(
    k,
    [
      [-w / 2, -0.4],
      [w / 2, -0.4],
      [w / 2, h],
      [-w / 2, h],
    ],
    [arch(CABINET.w, CABINET.h, 12, x, y)],
    -deep,
    0,
    { ...plain, sc: C.stone2 },
  )
  for (const u of [-w / 2, w / 2])
    for (const z of [0, -d]) k.seg([u, 0.28, z], [u, h, z], C.stoneI, 0.62)
  k.box(0, -0.4, -d / 2, w + 0.16, 0.68, d + 0.16, { c: C.stone2, ...STONE })
}

/** The cabinet, its door shut. Its lamp is what lights the inside, so no shadow falls in there. */
function cabinet(town, f) {
  const { x, w, h, y, deep, pane, shelf, dish } = CABINET,
    { R, out } = town,
    k = newKit(),
    steel = { c: C.steel, ink: C.steelI },
    [a, floor, top, back, front] = [w / 2 - 0.1, y + 0.1, y + h - 0.34, 0.03 - deep, 0]
  k.push().move(f.x, f.y, f.z).ry(f.a).move(x, 0, 0)
  // the inside: its back, its two sides and its floor, all to be seen from the front
  const flat = (points, c) => k.solid(points, [[0, 1, 2, 3]], { flat: 1, c })
  flat(
    [
      [-a, floor, back],
      [a, floor, back],
      [a, top, back],
      [-a, top, back],
    ],
    '#ffe6a6',
  )
  for (const s of [-1, 1])
    k.solid(
      [
        [s * a, floor, front],
        [s * a, floor, back],
        [s * a, top, back],
        [s * a, top, front],
      ],
      [s < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]],
      { flat: 1, c: '#ecd294' },
    )
  flat(
    [
      [-a, floor, front],
      [a, floor, front],
      [a, floor, back],
      [-a, floor, back],
    ],
    '#dcc186',
  )
  k.seg([-a, floor, back + 0.01], [a, floor, back + 0.01], C.stone3, 0.6)
  for (const s of [-1, 1]) k.seg([s * a, floor, back], [s * a, top, back], C.stone3, 0.6)
  // the wire shelf
  for (let i = 0; i < 7; i++)
    k.box((i - 3) * 0.225, shelf - 0.03, back / 2 - 0.02, 0.035, 0.03, -back - 0.1, {
      ...{ c: '#b9c4cf', ink: C.steelI, w: 0.45 },
    })
  for (const z of [back + 0.08, -0.1])
    k.box(0, shelf - 0.05, z, 2 * a, 0.035, 0.035, { ...steel, c: '#b9c4cf', w: 0.5 })
  // jars of what they eat, on the floor of it
  for (const [u, v, low, c] of [
    [-0.28, -0.3, floor, '#8fc3b0'],
    [0.14, -0.34, floor, '#e39a78'],
  ])
    k.lathe(
      u,
      low,
      v,
      [
        [0.095, 0],
        [0.1, 0.03],
        [0.1, 0.17],
        [0.075, 0.21],
        [0.075, 0.26],
      ],
      10,
      { c, ink: C.glassI, w: 0.6, bands: [c, c, C.glass3, C.slate] },
    )
  // the dish: glass, with a pale bottom
  k.push().move(0, shelf, dish.z)
  k.cyl(0, 0, 0, dish.r, dish.r, 0.07, 22, { c: C.glass3, tc: '#fffaf0', ink: C.glassI })
  k.path(
    disc(dish.r - 0.035, 22).map(([u, v]) => [u, 0.072, v]),
    C.glassI,
    0.5,
    true,
  )
  k.pop()
  // the door: cream enamel, with a teal rim round its window
  const leaf = arch(w - 0.05, h - 0.03, 12, 0, y + 0.01),
    round = (r, n = 26) => disc(r, n, 0, pane.y)
  cut(k, leaf, [round(pane.r + 0.05)], front, 0.09, { c: '#f8f0dc', sc: '#e6dabd', ink: C.ink })
  cut(k, round(pane.r + 0.09), [round(pane.r)], front, 0.15, {
    ...{ c: '#3f9c94', ink: '#17474a' },
  })
  k.path(
    arch(w - 0.2, h - 0.17, 12, 0, y + 0.08).map((p) => [...p, 0.095]),
    '#3f9c94',
    0.8,
    true,
  )
  // light on the glass
  for (const [u, l] of [
    [-0.36, 0.3],
    [-0.23, 0.44],
  ])
    k.seg([u - 0.12, pane.y - l / 5, 0.12], [u + 0.1, pane.y + l * 0.75, 0.12], '#ffffff', 1.1)
  // the cooler under it, behind its slats
  k.slab(rrect(1.2, 0.24, 0.05, 2, 0, y + 0.18), 0.08, 0.12, { c: '#3f9c94', ink: '#17474a' })
  for (let i = 0; i < 3; i++)
    k.seg([-0.5, y + 0.11 + i * 0.07, 0.125], [0.5, y + 0.11 + i * 0.07, 0.125], '#17474a', 0.6)
  // its handle, and a dial that says how cool it is
  k.rod([-0.745, 1.14, 0.17], [-0.745, 1.62, 0.17], 0.035, 7, { ...steel, w: 0.7 })
  for (const v of [1.18, 1.58])
    k.rod([-0.745, v, 0.08], [-0.745, v, 0.17], 0.025, 6, { ...steel, w: 0.6 })
  const dial = disc(0.16, 18, 0, 2.3)
  k.slab(dial, 0.08, 0.13, { c: C.white, ink: C.ink, w: 0.8 })
  k.solid(
    disc(0.125, 8, 0, 2.3, Math.PI * 0.62, Math.PI * 1.15).map((p) => [...p, 0.134]),
    [Array.from({ length: 10 }, (_, i) => i)],
    { flat: 1, c: C.water2 },
  )
  k.seg([0, 2.3, 0.14], [-0.09, 2.36, 0.14], C.clay, 1)
  k.pop()
  out.root.add(R.build(k, { cast: false, receive: false }))
}

export function buildCultureRoom(town) {
  const { zone, put, solid, vol, stall, left, side, rear, out } = town,
    { sign, win, doorway, backDoor, lean, mend, pipe, bin } = town
  const k = zone(),
    { w, d, h, rise, door } = HOUSE,
    f = { ...STALLS.culture.f, y: TERRACE.y }
  put(f, () => {
    shell(k)
    const top = lean(k, w, d, h, rise, C.slate, { wall: C.warm })
    // the old arcade: the first arch stands forward, over the cabinet, and there is new glass in the other two
    cut(
      k,
      arch(1.98, 2.66, 12, CABINET.x, 0.3),
      [arch(CABINET.w, CABINET.h, 12, CABINET.x, CABINET.y)],
      -0.02,
      0.27,
      { c: C.stone, ...STONE },
    )
    for (const [n, x] of [-2.15, 0.05].entries()) {
      k.slab(arch(1.98, 2.66, 12, x, 0.3), -0.02, 0.1, { c: C.stone, ...STONE })
      const pane = arch(1.66, 2.44, 12, x, 0.34)
      k.face(pane, 0.105, C.glass)
      k.path(
        pane.map((p) => [...p, 0.11]),
        C.glassI,
        0.7,
        true,
      )
      // a bench behind it, with flasks on it
      k.face(
        [
          [x - 0.83, 0.34],
          [x + 0.83, 0.34],
          [x + 0.83, 0.98],
          [x - 0.83, 0.98],
        ],
        0.112,
        '#e9dfd0',
      )
      k.seg([x - 0.83, 0.98, 0.115], [x + 0.83, 0.98, 0.115], C.stoneI, 0.7)
      for (let i = 0; i < 3; i++) {
        const a = x - 0.52 + i * 0.5,
          c = ['#e2c66a', '#8fc3b0', '#e39a78'][(i + n) % 3],
          flask = (y) => [
            [a - 0.17, y],
            [a + 0.17, y],
            [a + 0.06, y + 0.4],
            [a + 0.06, y + 0.58],
            [a - 0.06, y + 0.58],
            [a - 0.06, y + 0.4],
          ]
        k.face(
          [
            [a - 0.17, 1],
            [a + 0.17, 1],
            [a + 0.06, 1.4],
            [a - 0.06, 1.4],
          ],
          0.116,
          c,
        )
        k.path(
          flask(1).map((p) => [...p, 0.12]),
          C.ink,
          0.5,
          true,
        )
      }
      k.seg([x, 1.72, 0.115], [x, 2.76, 0.115], C.white, 1)
      k.seg([x - 0.6, 2, 0.116], [x - 0.25, 2.45, 0.116], '#ffffff', 0.9)
    }
    doorway(k, 'culture', door, 1.7, 2.45, {
      c: C.slate2,
      ink: C.slateI,
      glass: true,
      in: '#3a5564',
    })
    // the growing cabinet, with today's curve on its screen
    k.box(4.6, 0, 0.18, 1.5, 2.2, 0.36, { c: C.steel, ink: C.steelI })
    k.face(rrect(1.2, 0.8, 0.05, 2, 4.6, 1.45), 0.365, '#2f3d52')
    k.path(
      Array.from({ length: 9 }, (_, i) => [4.12 + i * 0.12, 1.13 + 0.04 * 2 ** (i / 2), 0.37]),
      C.gold2,
      1.1,
    )
    k.seg([4.05, 0.72, 0.37], [5.15, 0.72, 0.37], C.steelI, 0.6)
    sign(k, -1.05, 2.86, 0.42, 4.4, 0.7, 'Culture Room', { c: C.slateI, t: '#fbf6ec', ink: C.ink })
    for (const x of [-2.8, 0.7])
      k.box(x, 3.14, 0.22, 0.1, 0.1, 0.36, { c: C.steel, ink: C.steelI, w: 0.7 })
    // the dishes
    for (const [n, N] of DISHES.entries()) {
      const r = 0.82
      k.push().move(-4.4 + n * 2.2, h + 1.22, -0.05)
      k.slab(disc(r, 26), -0.1, 0.1, { c: C.white, ...STONE })
      k.face(disc(r * 0.86, 26), 0.105, '#f6e3bd')
      for (const [x, y, s] of colonies(N, r * 0.86)) k.face(disc(s, 9, x, y), 0.112, C.clay)
      k.push().ry(Math.PI)
      k.face(disc(r * 0.86, 26), 0.105, C.stone)
      k.path(
        disc(r * 0.6, 22).map((p) => [...p, 0.11]),
        C.stone3,
        0.8,
        true,
      )
      k.pop()
      k.rod([0, -r + 0.02, 0], [0, -1.12 + top(-0.05) - h, 0], 0.07, 6, {
        c: C.steel,
        ink: C.steelI,
        w: 0.6,
      })
      k.pop()
    }
    // new stone in the old wall
    mend(k, [
      [-5.4, 2.4, 0.44, 0.4],
      [-5.5, 2, 0.3, 0.4],
      [1.42, 0.6, 0.34, 0.36],
      [1.5, 0.96, 0.26, 0.34],
    ])
    side(k, w / 2, (k) => {
      win(k, 1.5, 0.95, 1.2, 1.7, { arch: 1 })
      win(k, 3.3, 0.95, 1.2, 1.7, { arch: 1 })
      mend(k, [
        [0.45, 2.7, 0.44, 0.3],
        [2.4, 3.05, 0.6, 0.3],
      ])
    })
    left(k, w / 2, (k) => {
      win(k, -1.5, 0.95, 1.2, 1.7, { arch: 1 })
      win(k, -3.3, 0.95, 1.2, 1.7, { arch: 1 })
    })
    rear(k, d, (k) => {
      sign(k, 0, 2.95, 0.1, 4, 0.66, 'Culture Room', { c: C.slateI, t: '#fbf6ec', ink: C.ink })
      for (const x of [-4.4, -2.6, 0, 1.9]) win(k, x, 0.95, 1.2, 1.7, { arch: 1 })
      backDoor(k, 3.7, 1, 2.05, C.slate2, C.slateI)
      mend(k, [
        [4.75, 2.6, 0.5, 0.3],
        [-3.5, 0.65, 0.4, 0.28],
      ])
      pipe(k, 5.35, h + rise - 0.05)
      pipe(k, -5.35, h + rise - 0.05)
      // what a lab puts out at the back
      bin(k, 2.75, 0.45, C.slate)
      bin(k, -1.3, 0.45, C.oli)
    })
  })
  solid(f, -w / 2 - 0.1, w / 2 + 0.1, -d - 0.85, 0.12)
  solid(f, 3.84, 5.36, 0, 0.38)
  solid(f, -5.4, -3.3, 0, 0.3)
  cabinet(town, f)
  vol(f, -w / 2, w / 2, -d, 0, 0, h + 0.2)
  vol(f, -w / 2, w / 2, -d, -1.6, h + 0.2, h + rise)
  vol(f, -5.2, 5.2, -0.2, 0.1, h + 0.3, h + 2)
  stall('culture', 'Culture Room', f, [door, 0.1], [door, 1.75], [-w / 2, w / 2, -d, 0.3, h], {
    over: [...overLean(w, d, h, rise), [-5.3, 5.3, -0.2, 0.2, h + 2.1, h + 0.4]],
    ...{ dw: 1.7, dh: 2.45 },
  })
  // a bench on the terrace, and a crate of cut stone that has been sent to be mended
  put(f, () => {
    k.box(-7.6, 0, -1.4, 0.5, 0.42, 1.9, { c: C.stone, ...STONE })
    k.box(-7.6, 0.42, -1.4, 0.58, 0.08, 2, { c: C.wood, ink: C.woodI })
    for (const [x, y, z, c] of [
      [5.9, 0, 1.4, C.stone],
      [5.92, 0.42, 1.45, C.gold2],
    ])
      k.box(x, y, z, 0.8, 0.42, 0.6, { c, ink: c === C.stone ? C.stoneI : C.goldI, w: 0.8 })
  })
  solid(f, -7.9, -7.3, -2.4, -0.4)
  solid(f, 5.5, 6.32, 1.08, 1.76)
  out.keepers.culture = f.w(0.45, 0.95)
  out.serve.culture = f.w(-0.4, 2.3)
}
/** Where n colonies sit in a dish of radius r, and how big each is: [x, y, size]. */
export const colonies = (n, r) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * GOLDEN,
      R = n === 1 ? 0 : r * 0.86 * Math.sqrt((i + 0.5) / n)
    return [Math.cos(a) * R, Math.sin(a) * R, n < 8 ? 0.13 : 0.1]
  })
