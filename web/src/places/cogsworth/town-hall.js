import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { HALL } from './land.js'
import { BAND, WHEEL, chalk } from './parts.js'
// The Town Hall, where the Harvest Festival is planned (specs/design/world-04/cogsworth/evenwheel.md §3): red brick, with a white portico that is level with the way to it,
// a balcony over that with bunting for the festival, and a sheaf of wheat in the gable where other towns have a clock.
const SLATE = '#5f7fa6',
  SLATEL = '#7093ba',
  SLATEI = '#1d3350',
  SIGN = { rim: WHEEL.brass, ink: WHEEL.brassI, c: WHEEL.cream, t: '#7a2f1c' }

export function buildTownHall(town) {
  const { out, zone, put, solid, vol, stall, spotFrame, pot, apart } = town,
    { win, doorway, board, aboard, backDoor, bricks, side, left, rear } = town
  const k = zone(),
    { w: W, d: D, porch } = HALL,
    f = spotFrame(HALL.x, HALL.z, HALL.a),
    H = 6.1,
    MID = 3.35, // the balcony
    MW = 6, // how wide the middle is, which stands forward
    RISE = 2.3,
    brick = { c: WHEEL.brick, ink: C.brickI },
    white = { c: '#fffaf0', ink: C.stoneL },
    trim = { c: WHEEL.cream, ink: C.stoneL },
    pane = { f: C.white, ink: C.stoneL }

  put(f, () => {
    k.plate(rrect(MW + 1, porch + 1, 0.1, 2, 0, porch / 2 + 0.05), -0.02, 0.018, {
      ...{ c: '#fdf4df', ink: C.stoneL, edge: 0 },
    })
    k.box(0, 0, -D / 2, W, H, D, brick)
    k.box(0, 0, -D / 2, W + 0.16, 0.42, D + 0.16, { c: C.stone, ink: C.stoneL })
    k.box(0, MID - 0.05, -D / 2, W + 0.14, 0.2, D + 0.14, trim)
    k.box(0, H - 0.28, -D / 2, W + 0.24, 0.3, D + 0.24, trim)
    const corner = (x, z, dx, dz) => {
      for (let i = 0; i < 12; i++) {
        const long = i % 2 ? 0.6 : 0.4
        k.box(x + dx * (long / 2 - 0.05), 0.46 + i * 0.47, z + dz * (long / 2 - 0.05), long, 0.38, long, { ...trim, edge: 0.4, w: 0.6 }) // prettier-ignore
      }
    }
    for (const s of [-1, 1]) {
      corner((s * W) / 2, 0, -s, -1)
      corner((s * W) / 2, -D, -s, 1)
    }

    /* ---- the front: a window to each side of the porch, above and below ---- */
    bricks(k, -W / 2 + 0.6, W / 2 - 0.6, 0.6, 3.2, 0.006, 26)
    bricks(k, -W / 2 + 0.6, W / 2 - 0.6, 3.7, H - 0.4, 0.006, 26)
    for (const s of [-1, 1]) {
      win(k, s * 3.85, 0.95, 1.05, 1.45, { ...pane, arch: 1, box: WHEEL.green })
      win(k, s * 3.85, 4, 1.05, 1.35, { ...pane, box: WHEEL.green, fl: BAND.slice(1) })
      win(k, s * 1.95, 0.85, 0.75, 1.5, { ...pane, arch: 1 })
    }
    doorway(k, 'hall', 0, 1.7, 2.45, {
      ...{ c: WHEEL.red, cI: WHEEL.redI, cs: '#9c3220', cl: WHEEL.redL, trim: WHEEL.brass },
      ...{ frame: '#fffaf0', step: 0 },
    })
    // up on the balcony, a tall pair of glass doors, and a window beside each
    win(k, 0, MID + 0.2, 1.5, 2.05, { ...pane, arch: 1, sill: 0 })
    for (const s of [-1, 1]) win(k, s * 1.95, 4, 0.85, 1.35, pane)

    /* ---- the portico: four pillars, the balcony on them, and the gable over it all ---- */
    for (const x of [-2.75, -1.45, 1.45, 2.75]) {
      const z = porch - 0.42
      k.box(x, 0, z, 0.6, 0.2, 0.6, trim)
      k.lathe(x, 0.2, z, [[0.26, 0], [0.21, 0.12], [0.215, 0.9], [0.185, 2.6], [0.25, 2.7]], 14, white) // prettier-ignore
      k.box(x, 2.9, z, 0.58, 0.2, 0.58, trim)
    }
    k.box(0, 3.1, (porch - 0.1) / 2, MW + 0.4, 0.42, porch + 0.1, white)
    k.box(0, 3.48, (porch - 0.1) / 2, MW + 0.6, 0.12, porch + 0.3, trim)
    // the balcony's rail
    {
      const z = porch - 0.12,
        x = MW / 2 + 0.05,
        top = 4.32
      for (const [u, v] of [[-x, z], [x, z], [-x, 0.2], [x, 0.2]]) k.box(u, 3.6, v, 0.26, 0.82, 0.26, white) // prettier-ignore
      for (let i = 1; i < 18; i++)
        k.cyl(-x + (2 * x * i) / 18, 3.6, z, 0.055, 0.055, top - 3.6, 5, {
          ...white,
          w: 0.6,
          rim: 0,
        })
      for (const s of [-1, 1])
        for (let i = 1; i < 5; i++)
          k.cyl(s * x, 3.6, 0.2 + ((z - 0.2) * i) / 5, 0.055, 0.055, top - 3.6, 5, { ...white, w: 0.6, rim: 0 }) // prettier-ignore
      k.box(0, top, z, 2 * x, 0.12, 0.2, trim)
      for (const s of [-1, 1]) k.box(s * x, top, (z + 0.2) / 2, 0.2, 0.12, z - 0.2, trim)
      // half rounds of bunting hang from it, in the four colors
      for (let i = 0; i < 5; i++) {
        const w = (2 * x - 0.3) / 5,
          u = -x + 0.15 + (i + 0.5) * w
        for (const [r, c] of [[1, BAND[(i + 2) % 4]], [0.7, '#fffaf0'], [0.42, BAND[i % 4]]]) // prettier-ignore
          k.face(disc((w / 2 - 0.03) * r, 12, u, top - 0.02, Math.PI, 2 * Math.PI), z + 0.115 + (1 - r) * 0.01, c) // prettier-ignore
        k.path(disc(w / 2 - 0.03, 12, u, top - 0.02, Math.PI, 2 * Math.PI).slice(0, 13).map((p) => [...p, z + 0.122]), '#4a2318', 0.6) // prettier-ignore
      }
    }
    // the sign, under the balcony's edge and in front of it
    board(k, 0, 3.3, porch - 0.02, 5.7, 0.74, 'Harvest Festival', SIGN)

    /* ---- the roof ---- */
    roof(k, W, D, H, RISE)
    gableFront(k, MW, H)

    const flank = (k) => {
      bricks(k, -D / 2 + 0.6, D / 2 - 0.6, 0.6, 3.2, 0.006, 16)
      bricks(k, -D / 2 + 0.6, D / 2 - 0.6, 3.7, H - 0.4, 0.006, 16)
      for (const u of [-1.5, 1.5]) {
        win(k, u, 0.95, 1.05, 1.45, { ...pane, arch: 1 })
        win(k, u, 4, 1.05, 1.35, pane)
      }
    }
    side(k, W / 2, (k) => {
      k.push().move(D / 2, 0, 0)
      flank(k)
      k.pop()
    })
    apart(() => {
      left(k, W / 2, (k) => {
        k.push().move(-D / 2, 0, 0)
        flank(k)
        k.pop()
      })
      rear(k, D, (k) => {
        bricks(k, -W / 2 + 0.6, W / 2 - 0.6, 0.6, 3.2, 0.006, 26)
        bricks(k, -W / 2 + 0.6, W / 2 - 0.6, 3.7, H - 0.4, 0.006, 26)
        for (const x of [-3.6, -1.8, 1.8, 3.6]) {
          win(k, x, 0.95, 1, 1.4, { ...pane, arch: 1 })
          win(k, x, 4.05, 1, 1.25, pane)
        }
        k.push().move(0, 0, 0.07)
        backDoor(k, 0, 1.15, 2.1, WHEEL.red, WHEEL.redI)
        k.pop()
        win(k, 0, 4.05, 1, 1.25, pane)
        board(k, 0, 3.45, 0.16, 5.6, 0.78, 'Harvest Festival', SIGN)
      })
    })
  })
  aboard(k, ...f.w(3.75, 1.75), f.a + 0.35, chalk(['5 × 8', '+ 6', '= 46']))
  for (const x of [-3.9, 5]) pot(k, ...f.w(x, x < 0 ? 1.3 : 0.5), 'ball')

  solid(f, -W / 2 - 0.12, W / 2 + 0.12, -D - 0.12, 0.12)
  for (const x of [-2.1, 2.1]) solid(f, x - 0.96, x + 0.96, 0, porch + 0.02)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -W / 2 - 0.3, W / 2 + 0.3, -D - 0.3, 0.3, H, H + 0.8)
  vol(f, -W / 2 - 0.3, W / 2 + 0.3, -D / 2 - 1.6, -D / 2 + 1.6, H + 0.8, H + RISE)
  vol(f, -MW / 2 - 0.2, MW / 2 + 0.2, 0, porch, 3.1, 4.4)
  vol(f, -MW / 2, MW / 2, 0, 0.7, H, H + 1)
  stall('hall', 'Harvest Festival', f, [0, 0.05], [0, porch + 0.35], [-W / 2, W / 2, -D, 0.2, H], {
    over: [
      [-W / 2 - 0.3, W / 2 + 0.3, -D - 0.3, 0.3, H + 0.9, H],
      [-W / 2 - 0.3, W / 2 + 0.3, -D / 2 - 1.7, -D / 2 + 1.7, H + RISE, H + 0.9],
      [-MW / 2 - 0.2, MW / 2 + 0.2, 0.2, porch + 0.1, 4.4, 0.01],
    ],
    ...{ dw: 1.7, dh: 2.45 },
  })
  out.keepers.hall = f.w(-1.75, porch + 0.75)
  out.serve.hall = f.w(-1.9, porch + 2.1)
}

/** Slates on two slopes, with the ridge along the hall, and a chimney at each end. */
function roof(k, W, D, H, RISE) {
  const over = 0.42,
    run = D / 2 + over,
    a = Math.atan2(RISE, run),
    L = Math.hypot(RISE, run) + 0.06,
    long = W + 0.9
  for (const s of [-1, 1]) {
    k.push()
      .move((s * W) / 2 - s * 0.06, 0, 0)
      .ry(Math.PI / 2)
    k.slab([[0, H], [D, H], [D / 2, H + RISE * (D / 2 / run)]], -0.06, 0.06, { c: WHEEL.brick, ink: C.brickI }) // prettier-ignore
    k.pop()
    k.push()
      .move((s * W) / 2, 0, -D / 2)
      .ry((s * Math.PI) / 2)
    k.slab(disc(0.42, 16, 0, H + 0.8), 0, 0.08, { c: WHEEL.cream, ink: C.stoneL })
    k.face(disc(0.31, 16, 0, H + 0.8), 0.085, C.glass)
    for (const t of [0, Math.PI / 2]) k.seg([Math.cos(t) * 0.31, H + 0.8 + Math.sin(t) * 0.31, 0.09], [-Math.cos(t) * 0.31, H + 0.8 - Math.sin(t) * 0.31, 0.09], C.stoneL, 0.8) // prettier-ignore
    k.pop()
  }
  for (const s of [0, 1]) {
    k.push()
      .move(0, H + RISE + 0.05, -D / 2)
      .ry(s * Math.PI)
      .rx(a)
    k.box(0, -0.18, L / 2, long, 0.18, L, { c: SLATE, ink: SLATEI })
    for (let i = 1; i < 7; i++) {
      const z = (L * i) / 7
      k.seg([-long / 2, 0.006, z], [long / 2, 0.006, z], SLATEI, 0.45)
      for (let j = 0; j < 22; j++) {
        const x = -long / 2 + ((j + (i % 2 ? 0.25 : 0.75)) * long) / 22
        k.seg([x, 0.006, z], [x, 0.006, z - L / 7], '#3f5c82', 0.35)
        if ((i * 5 + j * 7) % 9 === 0)
          k.floor([[x, z - L / 7 + 0.02], [x + long / 22 - 0.03, z - L / 7 + 0.02], [x + long / 22 - 0.03, z - 0.02], [x, z - 0.02]], 0.004, SLATEL) // prettier-ignore
      }
    }
    k.pop()
  }
  k.box(0, H + RISE - 0.02, -D / 2, long + 0.1, 0.16, 0.3, { c: WHEEL.cream, ink: C.stoneL })
  for (const x of [-3.6, 3.6]) {
    k.box(x, H + 1, -D / 2 - 0.9, 0.75, 2.2, 0.75, { c: WHEEL.brick, ink: C.brickI })
    k.box(x, H + 3.1, -D / 2 - 0.9, 0.95, 0.16, 0.95, { c: WHEEL.cream, ink: C.stoneL })
    for (const u of [-0.18, 0.18])
      k.cyl(x + u, H + 3.26, -D / 2 - 0.9, 0.13, 0.11, 0.3, 8, { c: '#dd7a59', ink: C.brickI })
  }
}

/** The gable over the middle of the front, with the sheaf in it. */
function gableFront(k, w, H) {
  const h = 2.1,
    half = w / 2 + 0.25,
    a = Math.atan2(h, half),
    L = Math.hypot(h, half) + 0.12,
    z = 0.62
  k.slab([[-half, H], [half, H], [0, H + h]], -2.6, z, { c: '#fffaf0', ink: C.stoneL }) // prettier-ignore
  k.box(0, H - 0.3, z / 2, w + 0.7, 0.3, z + 0.3, { c: WHEEL.cream, ink: C.stoneL })
  for (const s of [-1, 1]) {
    k.push()
      .move(0, H + h + 0.09, z + 0.14)
      .rz(-s * a)
    k.box((s * L) / 2, -0.13, -1.8, L, 0.17, 3.6, { c: SLATE, ink: SLATEI })
    for (let i = 1; i < 6; i++) {
      const x = (s * L * i) / 6
      k.seg([x, 0.046, -3.6], [x, 0.046, 0], SLATEI, 0.45)
      for (let j = 0; j < 8; j++) {
        const v = -0.12 - (j + (i % 2) / 2) * 0.46
        k.seg([x, 0.046, v], [x - (s * L) / 6, 0.046, v], '#3f5c82', 0.35)
      }
    }
    k.pop()
  }
  // the sheaf: twelve ears of wheat, tied with a band
  k.push()
    .move(0, H + 0.12, z + 0.01)
    .size(1.32)
  for (let i = 0; i < 12; i++) {
    const t = ((i - 5.5) / 5.5) * 0.62,
      top = 1.18 - Math.abs(t) * 0.42,
      [x, y] = [Math.sin(t) * top, 0.12 + Math.cos(t) * top * 0.92]
    k.seg([-t * 0.42, 0.02, 0.01 + i * 0.001], [x * 0.8, y * 0.8, 0.01 + i * 0.001], '#c98f22', 1.1)
    k.push()
      .move(x * 0.88, y * 0.88, 0.02)
      .rz(-t * 1.15)
    k.slab(rrect(0.1, 0.34, 0.05, 2), 0, 0.04, { c: i % 2 ? WHEEL.brass : WHEEL.brassL, ink: WHEEL.brassI, w: 0.6, edge: 0 }) // prettier-ignore
    k.pop()
  }
  k.slab(rrect(0.42, 0.13, 0.04, 2, 0, 0.42), 0.04, 0.09, { c: WHEEL.red, ink: WHEEL.redI, w: 0.6 })
  k.pop()
}
