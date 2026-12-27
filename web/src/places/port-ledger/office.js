import { arch, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { OFFICE } from './land.js'
import { chalk, sheet } from './props.js'
// Ledger Office (specs/design/world-04/port-ledger/port-myriad.md §3, §4): a narrow, tall wooden office, and its roof is an open
// book. Each row of tiles on it is a line of the ledger, and the two pages, different line by line, come to the same: 50 and 50.
export const PAGES = [
  [9, 4, 7, 2, 8, 6, 5, 9],
  [6, 8, 3, 10, 5, 7, 4, 7],
]
const WALL = '#a9d6b4',
  WALLL = '#6fa883',
  WALLI = '#2c5a41',
  PLUM = '#a8475e',
  PLUMI = '#4a1626',
  PAGE = '#fffaf0',
  PAGEI = '#8a6a45'

export function buildOffice(town) {
  const { out, zone, put, solid, round, vol, stall, spotFrame, PORT } = town,
    { side, left, rear, win, doorway, board, aboard, backDoor, apart } = town
  const k = zone(),
    { w: W, d: D } = OFFICE,
    f = spotFrame(OFFICE.x, OFFICE.z, OFFICE.a),
    H = 5.5,
    MID = 2.95, // where the upper floor begins
    white = { c: C.white, ink: WALLI },
    pane = { f: C.white, ink: WALLI },
    sign = { rim: PLUM, ink: PLUMI, c: PORT.cream, t: PLUMI }
  put(f, () => {
    k.box(0, 0, -D / 2, W, H, D, { c: WALL, ink: WALLI })
    k.box(0, 0, -D / 2, W + 0.14, 0.34, D + 0.14, { c: PORT.stone, ink: PORT.stoneI })
    const planks = (k, x0, x1) => {
      for (let y = 0.6; y < H - 0.1; y += 0.27) k.seg([x0, y, 0.005], [x1, y, 0.005], WALLL, 0.5)
    }
    // white boards at the corners and between the floors
    for (const x of [-W / 2, W / 2])
      for (const z of [0, -D]) k.box(x, 0.3, z, 0.24, H - 0.3, 0.24, white)
    k.box(0, MID, -D / 2, W + 0.12, 0.2, D + 0.12, white)
    k.box(0, H - 0.26, -D / 2, W + 0.12, 0.26, D + 0.12, white)
    planks(k, -W / 2, W / 2)
    doorway(k, 'ledger', -1.12, 1.25, 2.1, {
      ...{ c: PLUM, cI: PLUMI, cs: '#86344a', cl: '#c76b80', trim: PORT.yellow },
    })
    // the big window, where Dorothy's desk is
    k.push().move(1.02, 0.95, 0)
    k.slab(arch(1.86, 1.62, 12, 0, -0.08), -0.02, 0.1, white)
    k.face(arch(1.6, 1.42, 12), 0.104, C.glass)
    // on the desk: a pile of ledgers, an ink bottle and a quill
    k.face(rrect(1.6, 0.16, 0.02, 1, 0, 0.09), 0.106, '#c98546')
    ;[PLUM, PORT.teal, PORT.yellow].forEach((c, i) =>
      k.face(rrect(0.6 - i * 0.05, 0.12, 0.02, 1, -0.38 + i * 0.02, 0.24 + i * 0.13), 0.108, c),
    )
    k.face(rrect(0.2, 0.2, 0.04, 2, 0.4, 0.27), 0.108, '#2f4674')
    k.face(
      [
        [0.4, 0.34],
        [0.5, 0.6],
        [0.68, 0.94],
        [0.64, 0.66],
        [0.46, 0.36],
      ],
      0.109,
      '#fffdf6',
    )
    k.seg([0.4, 0.34, 0.111], [0.66, 0.9, 0.111], '#8a6a45', 0.45)
    k.face(
      [
        [-0.66, 0.72],
        [-0.62, 0.9],
        [-0.3, 1.22],
        [-0.16, 1.28],
      ],
      0.11,
      '#ffffff',
    )
    k.box(0, -0.16, 0.12, 2.1, 0.13, 0.3, white)
    k.pop()
    board(k, 0, MID + 0.07, 0.1, 4.2, 0.8, 'Ledger Office', sign)
    const flowers = { ...pane, box: PLUM }
    for (const x of [-1.2, 1.2]) win(k, x, 4.12, 0.95, 0.98, flowers)
    const flank = (k, s) => {
      planks(k, Math.min(0, s * D), Math.max(0, s * D))
      for (const u of [1.45, 3.75]) {
        win(k, s * u, 1.05, 0.95, 1.2, pane)
        win(k, s * u, 3.85, 0.95, 1.1, pane)
      }
    }
    side(k, W / 2, (k) => flank(k, 1))
    apart(() => {
      left(k, W / 2, (k) => flank(k, -1))
      rear(k, D, (k) => {
        planks(k, -W / 2, W / 2)
        backDoor(k, 1.1, 1.05, 2, PLUM, PLUMI)
        win(k, -0.95, 1.05, 1.3, 1.15, { ...pane, box: PLUM })
        board(k, 0, MID + 0.12, 0.1, 4, 0.78, 'Ledger Office', sign)
        for (const x of [-1.2, 1.2]) win(k, x, 3.98, 0.95, 1.05, pane)
      })
    })

    /* ---- the roof: a book lying open on the house, its back along the middle ---- */
    const [Z0, Z1] = [-D - 0.55, 0.55],
      HALF = 2.72,
      // how high a page is, so far from the middle: up out of the fold, and gently down to its edge
      rise = (u) => 0.1 + 1.02 * Math.sin(Math.min(1, u / 0.26) * (Math.PI / 2)) ** 1.1 * (1 - 0.72 * Math.max(0, (u - 0.26) / 0.74) ** 1.6) // prettier-ignore
    k.box(0, H, (Z0 + Z1) / 2, HALF * 2 + 0.34, 0.16, Z1 - Z0 + 0.3, { c: PLUM, ink: PLUMI })
    k.box(0, H - 0.05, (Z0 + Z1) / 2, 0.5, 0.26, Z1 - Z0 + 0.36, { c: '#86344a', ink: PLUMI })
    for (const s of [-1, 1]) {
      const y = (x) => H + 0.16 + rise(Math.abs(x) / HALF)
      sheet(k, s < 0 ? -HALF : 0.02, s < 0 ? -0.02 : HALF, 18, Z0, Z1, y, () => H + 0.16, {
        ...{ c: PAGE, ink: PAGEI, crease: 0.5 },
      })
      // the edges of all its pages
      for (const [z, e] of [
        [Z1 + 0.006, 1],
        [Z0 - 0.006, -1],
      ])
        for (const t of [0.25, 0.5, 0.75]) {
          const p = []
          for (let i = 1; i <= 12; i++) {
            const u = (i / 12) * 0.985
            p.push([s * u * HALF, H + 0.16 + rise(u) * t, z + e * 0.002])
          }
          k.path(p, '#d3bd92', 0.5)
        }
      for (const t of [0.3, 0.6])
        k.seg(
          [s * (HALF + 0.006), H + 0.16 + rise(1) * t, Z0 + 0.05],
          [s * (HALF + 0.006), H + 0.16 + rise(1) * t, Z1 - 0.05],
          '#d3bd92',
          0.5,
        )
      // the lines, from the back to the front, each of so many tiles
      const TILE = 0.18,
        rows = PAGES[s < 0 ? 0 : 1],
        pitch = (Z1 - Z0 - 0.5) / rows.length,
        colors = [PORT.teal, PORT.red, PORT.yellow, '#7f8fc9'],
        inks = [PORT.tealI, C.brickI, C.yellowI, '#2c3668']
      rows.forEach((n, r) => {
        const z = Z0 + 0.25 + (r + 0.5) * pitch,
          c = (r * 3 + (s < 0 ? 0 : 1)) % 4
        for (let i = 0; i < n; i++) {
          // both pages are written from left to right
          const x0 = (s < 0 ? -HALF + 0.18 : 0.6) + i * 0.2,
            x1 = x0 + TILE,
            [y0, y1] = [y(x0) + 0.014, y(x1) + 0.014]
          k.solid(
            [
              [x0, y0, z + 0.17],
              [x1, y1, z + 0.17],
              [x1, y1, z - 0.17],
              [x0, y0, z - 0.17],
            ],
            [[0, 1, 2, 3]],
            { flat: 1, c: colors[c] },
          )
          k.path(
            [
              [x0, y0 + 0.004, z + 0.17],
              [x1, y1 + 0.004, z + 0.17],
              [x1, y1 + 0.004, z - 0.17],
              [x0, y0 + 0.004, z - 0.17],
            ],
            inks[c],
            0.4,
            true,
          )
        }
      })
    }
    // its ribbon hangs down in front
    k.slab(
      [
        [-0.16, H + 0.24],
        [0.16, H + 0.24],
        [0.16, H - 1.35],
        [0, H - 1.16],
        [-0.16, H - 1.35],
      ],
      Z1 + 0.18,
      Z1 + 0.23,
      { c: PORT.yellow, ink: C.yellowI },
    )
    k.box(0, H + 0.2, Z1 - 0.02, 0.32, 0.05, 0.5, { c: PORT.yellow, ink: C.yellowI })

    // a letter box: letters come and go here all day
    k.push().move(-2.95, 0, 0.75)
    const red = { c: PORT.red, ink: C.brickI }
    k.cyl(0, 0, 0, 0.32, 0.32, 0.14, 16, { c: '#3a3f49', ink: '#15181e' })
    k.cyl(0, 0.14, 0, 0.27, 0.27, 1, 16, red)
    k.lathe(
      0,
      1.14,
      0,
      [
        [0.34, 0],
        [0.34, 0.09],
        [0.22, 0.22],
        [0.05, 0.27],
      ],
      16,
      red,
    )
    k.box(0, 0.88, 0.25, 0.3, 0.05, 0.06, { c: '#15181e', ink: '#15181e', w: 0.5 })
    k.slab(rrect(0.26, 0.24, 0.03, 1, 0, 0.62), 0.25, 0.285, { c: C.white, ink: C.brickI, w: 0.5 })
    k.pop()
  })
  aboard(k, ...f.w(2.35, 1.1), f.a + 0.25, chalk(['253', '−', '127']))

  solid(f, -W / 2 - 0.14, W / 2 + 0.14, -D - 0.14, 0.14)
  round(f, -2.95, 0.75, 0.34)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -2.8, 2.8, -D - 0.6, 0.6, H, H + 0.75)
  stall('ledger', 'Ledger Office', f, [-1.12, 0], [-1.12, 1.4], [-W / 2, W / 2, -D, 0.2, H], {
    over: [[-2.9, 2.9, -D - 0.65, 0.65, H + 1.2, H]],
    ...{ dw: 1.25, dh: 2.1 },
  })
  out.keepers.ledger = f.w(0.55, 1.15)
  out.serve.ledger = f.w(0.7, 2.45)
}
