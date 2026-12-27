import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { HALL } from './land.js'
import { chalk, outline } from './props.js'
// Counting House (specs/design/world-04/port-ledger/port-myriad.md §3, §4): a low stone hall with pillars, like a bank. In its
// gables, front and back, is a counting board of the kind Zu Chongzhi used, with a single rod laid on it: 10,000.
const STONE = '#f8edd4',
  STONED = '#e6d3ab',
  GOLD = '#f4bd48',
  GOLDI = '#7d4a0c',
  BLUE = '#3f7fc4',
  BLUED = '#2c5f9b',
  BLUEI = '#14315a',
  ROD = { c: '#d9483b', ink: '#6b1a14', w: 0.7 }

/**
 * How a number is laid out in counting rods, from its biggest place. Rods stand up in the ones, the hundreds and the ten
 * thousands, and lie flat in the places between, so that no two neighbors can be mixed up. An empty place is a zero. (Six to
 * nine have a way of their own, which nothing here needs.)
 */
export const countingRods = (number) =>
  [...String(number)].map((digit, i, { length }) =>
    digit === '0' ? {} : { [(length - 1 - i) % 2 ? 'flat' : 'up']: Number(digit) },
  )

/** A counting board seen from in front, with a square for each place of the number on it. */
function countingBoard(k, x, y, z, w, h, number) {
  const places = countingRods(number),
    s = (w - 0.2) / places.length
  k.push().move(x, y, z)
  k.slab(rrect(w, h, 0.08, 2), 0, 0.12, { c: C.wood, ink: C.woodI })
  k.face(rrect(w - 0.2, h - 0.2, 0.03, 1), 0.124, '#fff6e0')
  places.forEach(({ up, flat }, i) => {
    const mid = -w / 2 + 0.1 + (i + 0.5) * s,
      n = up ?? flat ?? 0
    if (i)
      k.box(mid - s / 2, 0.1 - h / 2, 0.135, 0.06, h - 0.2, 0.05, {
        ...{ c: C.wood, ink: C.woodI, w: 0.5, edge: 0 },
      })
    k.push().move(mid, 0, 0.17)
    if (flat) k.rz(Math.PI / 2)
    for (let r = 0; r < n; r++)
      k.box((r - (n - 1) / 2) * 0.12, -h * 0.29, 0, 0.09, h * 0.58, 0.07, ROD)
    k.pop()
  })
  k.pop()
}

export function buildHall(town) {
  const { out, zone, put, solid, round, vol, stall, spotFrame, PORT } = town,
    { side, left, rear, win, doorway, board, aboard, backDoor, gable, pot, apart } = town
  const k = zone(),
    { w: W, d: D, porch } = HALL,
    f = spotFrame(HALL.x, HALL.z, -Math.PI / 2),
    stone = { c: STONE, ink: C.stoneL },
    trim = { c: STONED, ink: C.stoneL },
    H = 3, // under the beam
    EAVES = H + 0.5,
    RISE = 2.1,
    pane = { f: C.white, ink: C.stoneL, arch: 1 },
    sign = { rim: GOLD, ink: GOLDI, c: PORT.cream, t: BLUEI }
  put(f, () => {
    // the floor of the porch is level with the quay
    k.plate(rrect(W + 0.5, porch + 0.7, 0.08, 2, 0, -porch / 2 + 0.2), -0.02, 0.018, {
      ...{ c: '#fdf4df', ink: C.stoneL, edge: 0 },
    })
    k.box(0, 0, -(D + porch) / 2, W, H, D - porch, stone)
    k.box(0, 0, -(D + porch) / 2, W + 0.16, 0.42, D - porch + 0.16, trim)
    // the beam all round, on six pillars in front
    k.box(0, H, -D / 2 + 0.05, W + 0.3, 0.5, D + 0.34, stone)
    k.box(0, H + 0.44, -D / 2 + 0.05, W + 0.5, 0.12, D + 0.54, trim)
    for (const s of [-1, 1])
      for (const x of [1.75, 3.05, 4.35]) {
        k.box(s * x, 0, -0.28, 0.62, 0.2, 0.62, trim)
        k.lathe(
          s * x,
          0.2,
          -0.28,
          [
            [0.27, 0],
            [0.23, 0.12],
            [0.235, 0.9],
            [0.2, 2.42],
            [0.27, 2.52],
          ],
          14,
          { ...stone, c: '#fffaf0' },
        )
        k.box(s * x, 2.72, -0.28, 0.62, 0.28, 0.62, trim)
        // a few lines down it, as if it were cut in the stone
        for (const a of [-0.9, -0.3, 0.3, 0.9, 2.2, 3.1, 4])
          k.seg(
            [s * x + Math.sin(a) * 0.237, 0.42, -0.28 + Math.cos(a) * 0.237],
            [s * x + Math.sin(a) * 0.208, 2.58, -0.28 + Math.cos(a) * 0.208],
            '#d3bd92',
            0.5,
          )
      }
    // the wall in the shade of the porch
    k.push().move(0, 0, -porch)
    doorway(k, 'counting', 0, 1.35, 2.15, {
      ...{ c: BLUE, cI: BLUEI, cs: BLUED, cl: '#6ba3dd', trim: GOLD, step: 0 },
    })
    for (const x of [-2.9, 2.9]) win(k, x, 0.95, 1.2, 1.35, pane)
    k.pop()
    // half pillars along the sides and the back, with a tall window in each space
    const bay = (k, x) => {
        k.box(x, 0.42, 0.05, 0.42, H - 0.42, 0.16, { ...stone, c: '#fffaf0', edge: 0.5 })
        k.box(x, H - 0.24, 0.07, 0.54, 0.24, 0.24, trim)
      },
      flank = (k, s) => {
        for (const u of [porch + 0.22, 3.2, 4.8, D - 0.22]) bay(k, s * u)
        for (const u of [2.39, 4, 5.6]) win(k, s * u, 0.95, 0.8, 1.45, pane)
      }
    side(k, W / 2, (k) => flank(k, 1))
    apart(() => {
      left(k, W / 2, (k) => flank(k, -1))
      rear(k, D, (k) => {
        for (const x of [-4.48, -1.5, 1.5, 4.48]) bay(k, x)
        for (const x of [-3, 3]) win(k, x, 0.95, 1.2, 1.35, pane)
        // clear of the stone foot of the wall, which would hide the bottom of it
        k.push().move(0, 0, 0.05)
        backDoor(k, 0, 1.1, 2.05, BLUE, BLUEI)
        k.pop()
        board(k, 0, 3.16, 0.24, 4.7, 0.84, 'Counting House', sign)
      })
    })
    // the roof, in golden tiles
    k.push().move(0, 0, 0.1)
    gable(k, W + 0.2, D + 0.2, EAVES + 0.04, RISE, {
      ...{ c: GOLD, over: 0.34, wall: '#fff3d9', ink: GOLDI, ink2: C.stoneL, line: '#b97a1c' },
      rows: 6,
    })
    k.box(0, EAVES + RISE + 0.12, -D / 2 - 0.1, 0.42, 0.18, D + 0.98, {
      ...{ c: '#fdf0d0', ink: GOLDI },
    })
    k.pop()
    for (const z of [0.42, -D - 0.42])
      k.ball(0, EAVES + RISE + 0.5, z, 0.22, { c: PORT.red, ink: C.brickI, n: 12, m: 8 })
    countingBoard(k, 0, EAVES + 0.72, 0.1, 3.8, 0.78, 10_000)
    k.push()
      .move(0, 0, -D - 0.1)
      .ry(Math.PI)
    countingBoard(k, 0, EAVES + 0.72, 0, 3.8, 0.78, 10_000)
    k.pop()
    board(k, 0, 3.16, 0.24, 4.7, 0.84, 'Counting House', sign)

    // rods to count with, red ones and black ones, in a basket by the pillars
    k.push().move(3.4, 0, 0.8)
    k.lathe(
      0,
      0,
      0,
      [
        [0.3, 0],
        [0.4, 0.34],
        [0.37, 0.62],
        [0.42, 0.68],
        [0.3, 0.68],
        [0.28, 0.5],
      ],
      14,
      { c: '#e0b26a', ink: C.woodI, bands: ['#e0b26a', '#d19c50', '#f0c988'] },
    )
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        r = 0.07 + (i % 3) * 0.07
      k.push()
        .move(Math.cos(a) * r, 0.4, Math.sin(a) * r)
        .rz(-Math.cos(a) * 0.22)
        .rx(Math.sin(a) * 0.22)
      k.box(0, 0, 0, 0.075, 0.78 + (i % 4) * 0.07, 0.075, {
        ...ROD,
        ...(i % 2 && { c: '#3a3f49', ink: '#15181e' }),
      })
      k.pop()
    }
    k.pop()
    // a brass plate beside the door with ten nail heads on it, and nothing else
    k.push().move(1.45, 1.62, -porch)
    k.slab(rrect(0.62, 0.34, 0.05, 2), 0, 0.05, { c: GOLD, ink: GOLDI, w: 0.6 })
    outline(k, 0.52, 0.24, 0.03, 0, 0, 0.055, GOLDI, 0.4)
    for (let i = 0; i < 10; i++)
      k.face(
        rrect(0.04, 0.04, 0.015, 1, -0.18 + (i % 5) * 0.09, i < 5 ? 0.045 : -0.045),
        0.056,
        GOLDI,
      )
    k.pop()
  })
  const at = (x, z) => f.w(x, z)
  aboard(k, ...at(2.1, 1.35), f.a + 0.3, chalk(['10', '×', '100']))
  for (const x of [-5.15, 5.15]) pot(k, ...at(x, 0.35), 'ball')

  solid(f, -W / 2 - 0.12, W / 2 + 0.12, -D - 0.12, -porch)
  // in the porch there is only the way to the door
  for (const s of [-1, 1])
    solid(
      f,
      Math.min(s * 1.4, s * (W / 2 + 0.12)),
      Math.max(s * 1.4, s * (W / 2 + 0.12)),
      -porch,
      0.06,
    )
  round(f, 3.4, 0.8, 0.44)
  vol(f, -W / 2, W / 2, -D, -porch, 0, H)
  for (const s of [-1, 1])
    for (const x of [1.75, 3.05, 4.35]) vol(f, s * x - 0.24, s * x + 0.24, -0.52, -0.04, 0, H)
  vol(f, -W / 2 - 0.2, W / 2 + 0.2, -D - 0.1, 0.2, H, EAVES + 0.5)
  vol(f, -3.6, 3.6, -D - 0.3, 0.3, EAVES + 0.5, EAVES + 1.2)
  vol(f, -1.7, 1.7, -D - 0.3, 0.3, EAVES + 1.2, EAVES + RISE)
  stall(
    'counting',
    'Counting House',
    f,
    [0, -porch],
    [0, 0.05],
    [-W / 2 - 0.2, W / 2 + 0.2, -D - 0.1, 0.35, EAVES],
    {
      over: [
        [-4.3, 4.3, -D - 0.3, 0.45, EAVES + 0.8, EAVES],
        [-2.6, 2.6, -D - 0.3, 0.45, EAVES + 1.5, EAVES + 0.8],
        [-1.1, 1.1, -D - 0.3, 0.45, EAVES + RISE + 0.3, EAVES + 1.5],
      ],
      ...{ dw: 1.35, dh: 2.15 },
    },
  )
  out.keepers.counting = f.w(-1.9, 1.15)
  out.serve.counting = f.w(-2.1, 2.55)
}
