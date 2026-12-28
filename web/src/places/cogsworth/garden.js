import { arch, disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { SHED } from './land.js'
import { WHEEL, chalk, fence, fill, rule } from './parts.js'
// Garden Plots (specs/design/world-04/cogsworth/evenwheel.md §3, §4): a low potting shed of green wood with glass in its roof, and its
// beds. Three of them are ways of planting twelve, and the long row of thirteen cabbages is the only way there is of planting that.
const WOOD = '#5f9f5a',
  WOODL = '#7bb873',
  WOODI = '#1f4a26',
  SIGN = { rim: WHEEL.brass, ink: WHEEL.brassI, c: WHEEL.cream, t: '#2c5a2c' }

/** The beds: the middle of each, how many plants along x and along z, and how far apart they are. */
export const PLOTS = [
  { id: 'cabbages', x: 19.7, z: 10.4, nx: 13, nz: 1, step: 0.62 },
  { id: 'beans', x: 29.3, z: 5.2, nx: 1, nz: 12, step: 0.62 },
  { id: 'carrots', x: 26.7, z: 10.2, nx: 6, nz: 2, step: 0.62 },
  { id: 'pumpkins', x: 26.2, z: 4.6, nx: 3, nz: 4, step: 0.86 },
]
/** Where each plant of a bed is. */
export const plants = ({ x, z, nx, nz, step }) =>
  Array.from({ length: nx * nz }, (_, i) => [
    x + ((i % nx) - (nx - 1) / 2) * step,
    z + (Math.floor(i / nx) - (nz - 1) / 2) * step,
  ])

export function buildGarden(town) {
  shed(town)
  beds(town)
}

function shed(town) {
  const { out, zone, put, solid, round, vol, stall, spotFrame, apart } = town,
    { win, doorway, board, aboard, backDoor, side, left, rear, paint } = town
  const k = zone(),
    { w: W, d: D } = SHED,
    f = spotFrame(SHED.x, SHED.z, SHED.a),
    H = 2.45,
    RISE = 1.55,
    wood = { c: WOOD, ink: WOODI },
    white = { c: '#fffaf0', ink: WOODI },
    pane = { f: C.white, ink: WOODI }
  const boards = (k, x0, x1, y1 = H) => {
    for (let x = x0 + 0.32; x < x1 - 0.1; x += 0.32) k.seg([x, 0.3, 0.005], [x, y1, 0.005], '#3f7a42', 0.5)
  }
  put(f, () => {
    k.box(0, 0, -D / 2, W, H, D, wood)
    k.box(0, 0, -D / 2, W + 0.14, 0.3, D + 0.14, { c: C.brick, ink: C.brickI })
    for (const x of [-W / 2, W / 2])
      for (const z of [0, -D]) k.box(x, 0.3, z, 0.2, H - 0.3, 0.2, white)
    boards(k, -W / 2, W / 2)
    doorway(k, 'garden', -1.4, 1.3, 2.1, {
      ...{ c: '#f2bd35', cI: C.yellowI, cs: '#c98f1c', cl: '#ffd669', trim: C.white },
      ...{ frame: '#fffaf0', ink: WOODI },
    })
    // a long window, and under it the bench where pots wait
    win(k, 1.35, 1.05, 2.6, 1.05, { ...pane, bars: 0 })
    for (const x of [0.7, 2]) k.box(x, 1.05, 0.11, 0.075, 1.05, 0.03, { ...white, w: 0.5, edge: 0 })
    k.box(1.35, 0.62, 0.42, 2.7, 0.1, 0.62, { c: C.woodL, ink: C.woodI })
    for (const x of [0.2, 2.5]) k.box(x, 0, 0.55, 0.12, 0.62, 0.12, { c: C.wood, ink: C.woodI })
    for (let i = 0; i < 5; i++) {
      const x = 0.3 + i * 0.5
      k.push().move(x, 0.72, 0.42)
      k.lathe(0, 0, 0, [[0.12, 0], [0.17, 0.22], [0.19, 0.22], [0.19, 0.29], [0.13, 0.29]], 10, { c: C.brickL, ink: C.brickI, w: 0.7 }) // prettier-ignore
      if (i !== 3)
        for (const [u, v] of [[-0.05, 0], [0.06, 0.03]]) k.ball(u, 0.36 + (i % 3) * 0.05, v, 0.1, { c: i % 2 ? C.leafL : C.leaf, ink: C.leafI, n: 6, m: 4, w: 0.6 }) // prettier-ignore
      k.pop()
    }
    const gable = (k) => {
      k.slab([[-D / 2, H - 0.02], [D / 2, H - 0.02], [0, H + RISE * 0.93]], -0.08, 0, wood) // prettier-ignore
      boards(k, -D / 2, D / 2, H + 0.02)
      k.seg([-D / 2, H, 0.008], [D / 2, H, 0.008], WOODI, 0.6)
      win(k, 0, 0.95, 1.3, 1.05, { ...pane, box: C.wood })
      win(k, 0, H + 0.3, 0.6, 0.6, { ...pane, sill: 0 })
    }
    side(k, W / 2, (k) => {
      k.push().move(D / 2, 0, 0)
      gable(k)
      k.pop()
    })
    apart(() => {
      left(k, W / 2, (k) => {
        k.push().move(-D / 2, 0, 0)
        gable(k)
        k.pop()
      })
      rear(k, D, (k) => {
        boards(k, -W / 2, W / 2)
        win(k, -1.6, 1, 1.4, 1.05, pane)
        k.push().move(0, 0, 0.07)
        backDoor(k, 1.7, 1.05, 2, '#f2bd35', C.yellowI)
        k.pop()
        // its back shows over the roof, so that is plain green wood
        k.slab(rrect(3.8, 0.74, 0.1, 2, -0.1, H + 0.1), 0.42, 0.52, wood)
        for (const x of [-1.6, 1.4]) k.box(x, H - 0.3, 0.38, 0.1, 0.74, 0.1, { c: C.wood, ink: C.woodI }) // prettier-ignore
        board(k, -0.1, H + 0.1, 0.52, 3.6, 0.68, 'Garden Plots', SIGN)
      })
    })

    /* ---- the roof: panes in white bars, but for the end over the door, which is tiled in wood ---- */
    const over = 0.4,
      run = D / 2 + over,
      L = Math.hypot(RISE, run) + 0.05,
      long = W + 0.7
    for (const s of [0, 1]) {
      k.push()
        .move(0, H + RISE + 0.04, -D / 2)
        .ry(s * Math.PI)
        .rx(Math.atan2(RISE, run))
      k.box(0, -0.14, L / 2, long, 0.14, L, white)
      const n = 10,
        w = (long - 0.16) / n
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          const [x0, x1] = [-long / 2 + 0.08 + i * w + 0.05, -long / 2 + 0.08 + (i + 1) * w - 0.05],
            [z0, z1] = [0.1 + j * (L / 2 - 0.05), (j + 1) * (L / 2 - 0.05)],
            glass = ['#c4ecf4', '#d4f3f2', '#b7e3ee'][(i * 2 + j) % 3]
          k.floor([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.004, glass)
          k.floor([[x0 + 0.08, z1 - 0.08], [x0 + 0.2, z1 - 0.08], [x1 - 0.1, z0 + 0.1], [x1 - 0.2, z0 + 0.1]], 0.007, '#f4fdff') // prettier-ignore
          k.path([[x0, 0.008, z0], [x1, 0.008, z0], [x1, 0.008, z1], [x0, 0.008, z1]], '#4f8f86', 0.4, true) // prettier-ignore
        }
      k.pop()
    }
    // one pane stands open, for the heat
    k.push().move(1.7, H + RISE * 0.72, -D / 2 + run * 0.26).rx(0.1)
    k.box(0, 0, 0.42, 1.28, 0.07, 0.86, { ...white, w: 0.7 })
    k.floor([[-0.54, 0.1], [0.54, 0.1], [0.54, 0.76], [-0.54, 0.76]], 0.075, '#d4f3f2')
    k.pop()
    k.box(0, H + RISE - 0.02, -D / 2, long + 0.06, 0.14, 0.24, white)

    // the sign stands on the edge of the roof, over the door
    for (const x of [-2.75, -0.35]) k.box(x, H - 0.1, 0.5, 0.1, 0.8, 0.1, { c: C.wood, ink: C.woodI })
    board(k, -1.4, H + 0.42, 0.56, 3.6, 0.8, 'Garden Plots', SIGN)

    // two watering cans, and seed packets on sticks
    can(k, -2.75, 0.75, 0.6, '#5b9fc9', '#1f4a6b')
    can(k, 3.05, 1.2, -2.5, WHEEL.red, WHEEL.redI)
    ;[
      [-3.6, 0.2, 0.1, 'tomato'],
    ].forEach(([x, z, a, kind]) => packet(k, paint, x, z, a, kind))
  })
  aboard(k, ...f.w(-3.6, 1.6), f.a + 0.4, chalk(['12 =', '3 × 4', '= 2 × 6']))
  solid(f, -W / 2 - 0.12, W / 2 + 0.12, -D - 0.12, 0.12)
  solid(f, 0, 2.7, 0.1, 0.74)
  round(f, -2.75, 0.75, 0.32)
  round(f, 3.05, 1.2, 0.32)
  round(f, -3.6, 0.2, 0.2)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -W / 2 - 0.3, W / 2 + 0.3, -D - 0.3, 0.3, H, H + 0.6)
  vol(f, -W / 2 - 0.3, W / 2 + 0.3, -D / 2 - 1, -D / 2 + 1, H + 0.6, H + RISE)
  stall('garden', 'Garden Plots', f, [-1.4, 0.05], [-1.4, 1.45], [-W / 2, W / 2, -D, 0.2, H], {
    over: [
      [-W / 2 - 0.3, W / 2 + 0.3, -D - 0.4, 0.4, H + 0.7, H],
      [-W / 2 - 0.3, W / 2 + 0.3, -D / 2 - 1.1, -D / 2 + 1.1, H + RISE, H + 0.7],
    ],
    ...{ dw: 1.3, dh: 2.1 },
  })
  out.keepers.garden = f.w(0.5, 1.45)
  out.serve.garden = f.w(0.3, 2.75)
}

/** A watering can, its spout turned to `a`. */
function can(k, x, z, a, c, ink) {
  k.push().move(x, 0, z).ry(a)
  k.cyl(0, 0, 0, 0.24, 0.2, 0.42, 12, { c, ink })
  k.cyl(0, 0.41, 0.03, 0.15, 0.15, 0.02, 10, { c: '#3a4a56', ink, w: 0.5 })
  k.rod([0.18, 0.12, 0], [0.56, 0.5, 0], 0.05, 7, { c, ink, w: 0.7 })
  k.rod([0.54, 0.48, 0], [0.62, 0.56, 0], 0.06, 9, { r1: 0.13, c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 })
  k.tube([[-0.2, 0.1, 0], [-0.42, 0.24, 0], [-0.4, 0.44, 0], [-0.17, 0.44, 0]], 0.032, 5, { c, ink, w: 0.6 }) // prettier-ignore
  k.pop()
}

/** A seed packet on a stick, with its picture on both sides. */
const PACKET = {
  tomato: (c, w, h) => {
    blob(c, w * 0.5, h * 0.62, w * 0.3, '#e0453a', '#7a1f14')
    leaf(c, w, h, 0.42)
  },
  carrot: (c, w, h) => {
    c.fillStyle = '#ff9a3d'
    c.strokeStyle = '#7a360b'
    c.lineWidth = h * 0.02
    c.beginPath()
    c.moveTo(w * 0.34, h * 0.46)
    c.quadraticCurveTo(w * 0.36, h * 0.72, w * 0.5, h * 0.92)
    c.quadraticCurveTo(w * 0.64, h * 0.72, w * 0.66, h * 0.46)
    c.closePath()
    c.fill()
    c.stroke()
    leaf(c, w, h, 0.46)
  },
  cabbage: (c, w, h) => {
    blob(c, w * 0.5, h * 0.64, w * 0.32, '#a5dc7c', '#23582d')
    blob(c, w * 0.5, h * 0.66, w * 0.18, '#c9efa0', '#4f9f57')
  },
  bean: (c, w, h) => {
    for (const [x, y] of [[0.36, 0.5], [0.6, 0.62], [0.42, 0.78]]) blob(c, w * x, h * y, w * 0.13, '#6fbb63', '#23582d') // prettier-ignore
  },
  pumpkin: (c, w, h) => {
    for (const d of [-0.16, 0.16, 0]) blob(c, w * (0.5 + d), h * 0.66, w * 0.2, '#ff9a3d', '#7a360b')
    leaf(c, w, h, 0.46)
  },
}
const blob = (c, x, y, r, fillC, line) => {
    c.fillStyle = fillC
    c.strokeStyle = line
    c.lineWidth = r * 0.14
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    c.stroke()
  },
  leaf = (c, w, h, y) => {
    c.fillStyle = '#4f9f57'
    for (const s of [-1, 0, 1]) {
      c.beginPath()
      c.ellipse(w * (0.5 + s * 0.11), h * (y - 0.03), w * 0.05, h * 0.09, s * 0.7, 0, Math.PI * 2)
      c.fill()
    }
  }
export function packet(k, paint, x, z, a, kind) {
  k.push().move(x, 0, z).ry(a)
  k.box(0, 0, 0, 0.07, 0.7, 0.05, { c: C.wood, ink: C.woodI, w: 0.6 })
  k.slab(rrect(0.56, 0.74, 0.03, 1, 0, 0.94), 0.02, 0.07, { c: WHEEL.cream, ink: C.woodI, w: 0.8 })
  for (const s of [0, 1]) {
    k.push().move(0, 0, 0.045).ry(s * Math.PI)
    k.face(rrect(0.48, 0.14, 0.02, 1, 0, 1.2), 0.028, ['#5fae5a', '#e0564a'][kind === 'carrot' || kind === 'pumpkin' ? 0 : 1]) // prettier-ignore
    paint(k, 0, 0.9, 0.034, 0.5, 0.6, PACKET[kind])
    k.pop()
  }
  k.pop()
}

function beds(town) {
  const { zone, out, paint, q } = town
  const k = zone()
  for (const bed of PLOTS) {
    const { x, z, nx, nz, step } = bed,
      [w, d] = [(nx * step) / 2 + 0.12, (nz * step) / 2 + 0.12]
    // a frame of boards round good earth
    for (const s of [-1, 1]) {
      k.box(x, 0, z + s * d, 2 * w + 0.12, 0.2, 0.12, { c: C.wood, ink: C.woodI, w: 0.8 })
      k.box(x + s * w, 0, z, 0.12, 0.2, 2 * d - 0.12, { c: C.wood, ink: C.woodI, w: 0.8 })
    }
    fill(k, [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]], 0.13, WHEEL.soil) // prettier-ignore
    plants(bed).forEach(([u, v], i) => {
      rule(k, disc(0.2, 10, u, v), 0.136, WHEEL.soilI, 0.45, true)
      PLANT[bed.id](k, u, v, i, q)
    })
    out.solids.push({ x, z, w: w + 0.08, d: d + 0.08, a: 0 })
  }
  // beans climb a wire between two posts, along the fence
  const beans = PLOTS[1],
    long = (beans.nz * beans.step) / 2
  for (const s of [-1, 1])
    k.box(beans.x, 0.13, beans.z + s * (long + 0.02), 0.1, 1.5, 0.1, { c: C.woodL, ink: C.woodI, w: 0.7 })
  for (const y of [0.85, 1.5]) k.seg([beans.x, y, beans.z - long], [beans.x, y, beans.z + long], C.woodI, 0.5) // prettier-ignore
  fence(town, k, [[30.35, -0.6], [30.35, 10.6]]) // prettier-ignore
  packet(k, paint, 15.1, 10.75, 0.2, 'cabbage')
  packet(k, paint, 24.35, 9.9, 0.2, 'carrot')
  packet(k, paint, 24.4, 6.1, 0.2, 'pumpkin')
  packet(k, paint, 28.55, 9.4, 0.3, 'bean')
  for (const [x, z] of [[15.1, 10.75], [24.35, 9.9], [24.4, 6.1], [28.55, 9.4]]) out.solids.push({ x, z, r: 0.2 }) // prettier-ignore
}
const PLANT = {
  cabbages(k, x, z, i) {
    const s = 0.94 + ((i * 7) % 5) * 0.03
    for (let j = 0; j < 5; j++) {
      const t = (j / 5) * Math.PI * 2 + i
      k.ball(x + Math.cos(t) * 0.17, 0.2, z + Math.sin(t) * 0.17, 0.14 * s, { c: '#7cc468', ink: C.leafI, n: 6, m: 3, w: 0.6 }) // prettier-ignore
    }
    k.ball(x, 0.31, z, 0.21 * s, { c: '#a5dc7c', ink: C.leafI, n: 9, m: 5, w: 0.75 })
    k.path([[x - 0.12, 0.44, z + 0.12], [x, 0.53, z + 0.02], [x + 0.13, 0.45, z + 0.1]], '#5fae5a', 0.6) // prettier-ignore
  },
  beans(k, x, z, i) {
    k.seg([x, 0.13, z], [x, 1.55, z], '#4f9f57', 1.2)
    for (let j = 0; j < 4; j++) {
      const y = 0.4 + j * 0.34,
        s = (i + j) % 2 ? 1 : -1
      k.ball(x + s * 0.1, y, z + s * 0.06, 0.17, { c: j % 2 ? C.leaf : C.leafL, ink: C.leafI, n: 7, m: 4, w: 0.65 }) // prettier-ignore
      if (j % 2) k.rod([x + s * 0.24, y + 0.02, z], [x + s * 0.26, y - 0.28, z], 0.035, 5, { c: '#e0564a', ink: C.redI, w: 0.5 }) // prettier-ignore
    }
  },
  carrots(k, x, z, i) {
    k.cyl(x, 0.13, z, 0.1, 0.08, 0.1, 8, { c: '#ff9a3d', ink: '#7a360b', w: 0.6 })
    for (let j = 0; j < 5; j++) {
      const t = (j / 5) * Math.PI * 2 + i * 0.7
      k.rod([x, 0.22, z], [x + Math.cos(t) * 0.16, 0.52, z + Math.sin(t) * 0.16], 0.022, 4, { r1: 0.05, c: j % 2 ? C.leafD : C.leaf, ink: C.leafI, w: 0.55 }) // prettier-ignore
    }
  },
  pumpkins(k, x, z, i, q) {
    for (const [u, v] of [[-0.24, -0.16], [0.26, -0.1], [-0.1, 0.24]]) k.ball(x + u, 0.24, z + v, 0.17, { c: C.leafD, ink: C.leafI, n: 6, m: 3, sy: 0.7, w: 0.6 }) // prettier-ignore
    const r = 0.23 + q() * 0.03
    k.push().move(x, 0.33, z).ry(i)
    for (let j = 0; j < 6; j++) {
      const t = (j / 6) * Math.PI * 2
      k.ball(Math.cos(t) * r * 0.45, 0, Math.sin(t) * r * 0.45, r * 0.72, { c: j % 2 ? '#ff9a3d' : '#f58a2a', ink: '#7a360b', n: 7, m: 5, w: 0.6 }) // prettier-ignore
    }
    k.rod([0, 0.14, 0], [0.04, 0.32, 0.02], 0.04, 5, { c: '#4f8a46', ink: C.leafI, w: 0.6 })
    k.pop()
  },
}
void arch
