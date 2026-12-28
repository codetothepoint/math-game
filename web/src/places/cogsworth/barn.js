import * as THREE from 'three'
import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { BARN } from './land.js'
import { WHEEL, chalk } from './parts.js'
// Feed Barn (specs/design/world-04/cogsworth/evenwheel.md §3, §4): a big red barn with a white edge to its roof, hay in the loft and a
// hoist to get it there, and a shed on its side that is a third as long.
const SLATE = '#7d8794',
  SLATEL = '#8f99a6',
  SLATEI = '#333c48',
  HAY = '#e8bf5e',
  HAYL = '#f8dc8c',
  HAYI = '#8a5c17',
  SIGN = { rim: '#fffaf0', ink: WHEEL.redI, c: WHEEL.cream, t: WHEEL.red }

/** A square bale of hay with its strings, w long. */
export function bale(k, x, y, z, a = 0, w = 0.92) {
  k.push().move(x, y, z).ry(a)
  k.box(0, 0, 0, w, 0.46, 0.52, { c: HAY, tc: HAYL, ink: HAYI, w: 0.85 })
  for (const u of [-w / 4, w / 4]) {
    k.seg([u, 0.464, -0.26], [u, 0.464, 0.26], '#a9743a', 0.55)
    for (const s of [-1, 1]) k.seg([u, 0, s * 0.264], [u, 0.46, s * 0.264], '#a9743a', 0.55)
  }
  for (const [u, v] of [[-0.3, 0.1], [0.05, -0.12], [0.33, 0.07]]) k.seg([u, 0.466, v], [u + 0.12, 0.466, v + 0.05], HAYI, 0.35) // prettier-ignore
  k.pop()
}

/** The outline of a roof with two slopes to a side: half of it, from the ridge out and down. h: the wall, w: half its width. */
const slopes = (w, h, rise) => [
  [0, h + rise],
  [w * 0.68, h + rise * 0.62],
  [w * 1.07, h - 0.16],
]

export function buildBarn(town) {
  const { out, zone, put, solid, round, vol, stall, spotFrame, apart } = town,
    { win, board, aboard, backDoor, side, left, rear, sack, barrel } = town
  const k = zone(),
    { w: W, d: D } = BARN,
    f = spotFrame(BARN.x, BARN.z, BARN.a),
    H = 3.5,
    RISE = 3.9,
    red = { c: WHEEL.red, ink: WHEEL.redI },
    white = { c: '#fffaf0', ink: WHEEL.redI },
    pane = { f: '#fffaf0', ink: WHEEL.redI }
  const boards = (k, x0, x1, top, y0 = 0.3) => {
    for (let x = x0 + 0.4; x < x1 - 0.1; x += 0.4) k.seg([x, y0, 0.005], [x, top(x), 0.005], '#a5371f', 0.55)
  }
  /** The height of the gable's edge over x. */
  const under = (x) => {
    const [a, b, c] = slopes(W / 2, H, RISE),
      u = Math.abs(x),
      [p, q] = u < b[0] ? [a, b] : [b, c]
    return p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]) - 0.1
  }
  put(f, () => {
    k.box(0, 0, -D / 2, W + 0.16, 0.3, D + 0.16, { c: C.stone, ink: C.stoneL })
    // both ends go up into the roof
    const [r0, r1] = slopes(W / 2, H, RISE)
    k.slab([[-W / 2, 0.2], [W / 2, 0.2], [W / 2, H], [r1[0], r1[1] - 0.12], [0, r0[1] - 0.12], [-r1[0], r1[1] - 0.12], [-W / 2, H]], -D, 0, { ...red, edge: 0.6 }) // prettier-ignore
    boards(k, -W / 2, W / 2, under)

    /* ---- the front: a wide way in with its two doors slid aside, and the loft over it ---- */
    k.slab(rrect(3.1, 3.1, 0.04, 1, 0, 1.55), -0.02, 0.1, white)
    k.face(rrect(2.6, 2.84, 0.03, 1, 0, 1.42), 0.105, '#5b2a1c')
    k.face([[-1.3, 0], [1.3, 0], [0.85, 0.8], [-0.85, 0.8]], 0.11, '#c98a4a')
    // what shows inside: hay, one row on another
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++) {
        const [x, y] = [-0.83 + (i + j / 2) * 0.42, 0.8 + j * 0.27]
        k.face(rrect(0.4, 0.25, 0.03, 1, x + 0.2, y + 0.13), 0.112 + j * 0.001, i % 2 ? HAY : '#dcae4a')
        k.path(rrect(0.4, 0.25, 0.03, 1, x + 0.2, y + 0.13).map((p) => [...p, 0.115 + j * 0.001]), HAYI, 0.45, true) // prettier-ignore
      }
    k.path([[-1.3, 0.02, 0.118], [-1.3, 2.84, 0.118], [1.3, 2.84, 0.118], [1.3, 0.02, 0.118]], WHEEL.redI, 0.8) // prettier-ignore
    k.box(0, 3.06, 0.2, 6.6, 0.12, 0.12, { c: '#5f6f78', ink: '#1f2a30', w: 0.7 })
    for (const s of [-1, 1]) leaf(k, s * 2.34, 0.12, 1.5, 2.86, 0.14, red, white)
    board(k, 0, 3.72, 0.16, 4.2, 0.86, 'Feed Barn', SIGN)
    loft(k, white, red)

    const flank = (k) => {
      boards(k, -D / 2, D / 2, () => H)
      k.box(0, H - 0.34, 0.03, D, 0.2, 0.08, white)
    }
    // the side to the north has windows all along; the shed stands on the other one
    side(k, W / 2, (k) => {
      k.push().move(D / 2, 0, 0)
      flank(k)
      for (const u of [-3.1, 0, 3.1]) win(k, u, 1.1, 1.05, 1.15, pane)
      k.pop()
    })
    apart(() => {
      left(k, W / 2, (k) => {
        k.push().move(-D / 2, 0, 0)
        flank(k)
        for (const u of [-3.2, -1]) stable(k, u, white, red)
        k.pop()
      })
      rear(k, D, (k) => {
        boards(k, -W / 2, W / 2, under)
        k.push().move(0, 0, 0.08)
        backDoor(k, 0, 1.2, 2.15, '#fffaf0', WHEEL.redI)
        k.pop()
        for (const x of [-2.2, 2.2]) win(k, x, 1.1, 1.05, 1.15, pane)
        win(k, 0, 5, 1, 1.05, pane)
        board(k, 0, 3.7, 0.16, 4.2, 0.86, 'Feed Barn', SIGN)
      })
    })
    k.push().move(0, 0, -D / 2)
    roof(k, W / 2, H, RISE, D + 0.9)
    k.pop()
    // a vent on the ridge, with a cock on it
    k.box(0, H + RISE - 0.1, -D / 2, 1, 0.9, 1, white)
    for (const y of [0.15, 0.35, 0.55])
      for (const a of [0, 1]) {
        k.push().move(0, H + RISE + y, -D / 2).ry((a * Math.PI) / 2) // prettier-ignore
        k.box(0, 0, 0.5, 0.66, 0.08, 0.06, { c: SLATE, ink: SLATEI, w: 0.5 })
        k.box(0, 0, -0.5, 0.66, 0.08, 0.06, { c: SLATE, ink: SLATEI, w: 0.5 })
        k.pop()
      }
    k.cyl(0, H + RISE + 0.78, -D / 2, 1, 0.06, 0.72, 4, { c: SLATE, ink: SLATEI, round: false, turn: Math.PI / 4, edge: 0.6 }) // prettier-ignore
  })
  cock(town, f, H + RISE + 1.46, -D / 2)
  put(f, () => {
    // four bales by the door, and four and three more: two ways to have more than somebody
    bale(k, 3.05, 0, 0.75, 0.1)
    bale(k, 3.1, 0.46, 0.75, -0.06)
    bale(k, 4.05, 0, 0.7, 0.05)
    sack(k, -3.25, 0, 0.75, 0.95)
    sack(k, -3.75, 0, 0.45, 0.86)
  })
  aboard(k, ...f.w(-2.3, 1.7), f.a - 0.3, chalk(['3 × 4', 'or', '4 + 3']))
  barrel(...f.w(-4.45, 0.5))
  shed(town, f, { red, white })

  solid(f, -W / 2 - 0.12, W / 2 + 0.12, -D - 0.12, 0.2)
  solid(f, 2.5, 4.6, 0.3, 1.12)
  round(f, -3.25, 0.75, 0.4)
  round(f, -3.78, 0.45, 0.34)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -W / 2 - 0.2, W / 2 + 0.2, -D - 0.4, 0.4, H, H + 1.4)
  vol(f, -W / 2 + 0.7, W / 2 - 0.7, -D - 0.4, 0.4, H + 1.4, H + 2.6)
  vol(f, -1.6, 1.6, -D - 0.4, 0.4, H + 2.6, H + RISE)
  stall('barn', 'Feed Barn', f, [0, 0.12], [0, 1.6], [-W / 2, W / 2, -D, 0.25, H], {
    over: [
      [-W / 2 - 0.2, W / 2 + 0.2, -D - 0.45, 0.45, H + 1.4, H],
      [-W / 2 + 0.6, W / 2 - 0.6, -D - 0.45, 0.45, H + 2.7, H + 1.4],
      [-1.7, 1.7, -D - 0.45, 0.45, H + RISE + 0.1, H + 2.7],
      [-W / 2 - 2.7, -W / 2, -3.2, -0.1, 2.9, 0.01],
    ],
    ...{ dw: 2.6, dh: 2.84 },
  })
  // always open: there is no leaf to swing
  out.doors.barn = { g: new THREE.Group(), yaw: 0, a: 0, to: 0 }
  out.keepers.barn = f.w(1.9, 1.25)
  out.serve.barn = f.w(1.8, 2.6)
}

/** A sliding door: boards, a white frame and a white cross. */
function leaf(k, x, y, w, h, z, red, white) {
  k.push().move(x, y, z)
  k.slab(rrect(w, h, 0.03, 1, 0, h / 2), 0, 0.08, red)
  const bar = (p) => k.slab(p, 0.08, 0.12, { ...white, w: 0.6, edge: 0.4 }),
    [a, b] = [w / 2, 0.15],
    cross = (s) => bar([[s * (b - a), b], [s * (b + 0.17 - a), b], [s * (a - b), h - b], [s * (a - b - 0.17), h - b]]) // prettier-ignore
  cross(1)
  cross(-1)
  for (const s of [-1, 1]) bar(rrect(b, h, 0.01, 1, s * (a - b / 2), h / 2))
  for (const v of [b / 2, h - b / 2]) bar(rrect(w - 2 * b, b, 0.01, 1, 0, v))
  k.pop()
}
/** A half door, open at the top, with somebody's stall behind it. */
function stable(k, x, white, red) {
  k.slab(rrect(1.5, 2.36, 0.03, 1, x, 1.2), -0.02, 0.07, white)
  k.face(rrect(1.22, 2.1, 0.02, 1, x, 1.14), 0.075, '#4a2218')
  leaf(k, x, 0.1, 1.22, 1.1, 0.06, red, white)
}

/** The loft: an open door full of hay, a beam that sticks out over it, and a bale on the way up. */
function loft(k, white, red) {
  const y = 4.55
  k.slab(rrect(1.75, 1.75, 0.03, 1, 0, y + 0.82), -0.02, 0.1, white)
  k.face(rrect(1.4, 1.42, 0.02, 1, 0, y + 0.82), 0.105, '#5b2a1c')
  // its two shutters lie open against the wall
  for (const s of [-1, 1]) {
    k.push().move(s * 1.3, y + 0.1, 0.02)
    k.slab(rrect(0.72, 1.46, 0.02, 1, 0, 0.72), 0, 0.07, white)
    k.face(rrect(0.54, 1.28, 0.02, 1, 0, 0.72), 0.074, WHEEL.redL)
    k.path([[s * -0.25, 0.1, 0.08], [s * 0.25, 1.34, 0.08]], '#fffaf0', 2.2) // prettier-ignore
    k.pop()
  }
  for (const [u, v, r] of [[-0.42, 0.24, 0.32], [0.4, 0.22, 0.34], [0, 0.3, 0.4], [-0.16, 0.62, 0.3], [0.26, 0.58, 0.28]]) // prettier-ignore
    k.ball(u, y + v, 0.12, r, { c: v > 0.5 ? HAYL : HAY, ink: HAYI, n: 9, m: 5, sz: 0.8, sy: 0.9 })
  for (const [u, l] of [[-0.55, 0.3], [-0.2, 0.42], [0.18, 0.36], [0.52, 0.28]]) k.seg([u, y + 0.12, 0.4], [u + 0.05, y + 0.12 - l, 0.42], HAYI, 0.8) // prettier-ignore
  // the hoist
  k.box(0, y + 1.92, 0.5, 0.2, 0.22, 1.5, { c: C.woodL, ink: C.woodI })
  k.push().move(0, y + 1.78, 1.05).ry(Math.PI / 2) // prettier-ignore
  k.slab(disc(0.16, 12), -0.06, 0.06, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 })
  k.pop()
  k.seg([0.02, y + 1.66, 1.05], [0.02, y + 1.22, 1.05], '#4a2318', 0.9)
  k.path([[0.02, y + 1.24, 1.05], [0.12, y + 1.14, 1.05], [0.08, y + 1.02, 1.05], [-0.04, y + 1.04, 1.05]], '#3a4a56', 1.4) // prettier-ignore
}

/** The roof: two slopes to a side, slates in rows, and a white board along every edge. long: from end to end, its middle at the origin. */
function roof(k, w, h, rise, long) {
  const line = slopes(w, h, rise)
  for (const s of [-1, 1])
    line.slice(1).forEach((q, i) => {
      const p = line[i],
        L = Math.hypot(q[0] - p[0], q[1] - p[1]),
        a = Math.atan2(q[1] - p[1], q[0] - p[0])
      k.push().move(s * p[0], p[1], 0).rz(s * a) // prettier-ignore
      k.box((s * L) / 2, -0.12, 0, L + 0.04, 0.16, long - 0.2, { c: SLATE, ink: SLATEI })
      const rows = Math.round(L / 0.62)
      for (let r = 0; r < rows; r++) {
        const [u, v] = [(s * L * r) / rows, (s * L * (r + 1)) / rows],
          n = Math.round(long / 0.62)
        if (r) k.seg([u, 0.046, 0.1 - long / 2], [u, 0.046, long / 2 - 0.1], SLATEI, 0.45)
        for (let j = 0; j < n; j++) {
          const z = 0.1 - long / 2 + ((long - 0.2) * (j + (r % 2) / 2)) / n,
            z1 = z + (long - 0.2) / n
          if (z1 > long / 2 - 0.09) continue
          k.seg([u, 0.046, z], [v, 0.046, z], '#5a6472', 0.35)
          if ((r * 3 + j * 5 + i * 2) % 8 === 0) k.floor([[u, z + 0.03], [v, z + 0.03], [v, z1 - 0.03], [u, z1 - 0.03]], 0.043, SLATEL) // prettier-ignore
        }
      }
      for (const e of [-1, 1]) k.box((s * L) / 2, -0.17, e * (long / 2 - 0.02), L + 0.08, 0.27, 0.2, { c: '#fffaf0', ink: WHEEL.redI }) // prettier-ignore
      if (i) k.box(s * L, -0.15, 0, 0.14, 0.22, long + 0.04, { c: '#fffaf0', ink: WHEEL.redI })
      k.pop()
    })
  k.box(0, h + rise - 0.03, 0, 0.36, 0.14, long + 0.06, { c: '#fffaf0', ink: WHEEL.redI })
}

/** The shed: the barn over again at a third of the length. */
function shed(town, f, { red, white }) {
  const { out, zone, put, solid, vol, side, left, rear, apart } = town
  const k = zone(),
    [w, d] = [2.5, BARN.d / 3],
    h = 1.75,
    rise = 1.3,
    x = -BARN.w / 2 - w / 2 - 0.12
  put(f, () => {
    k.push().move(x, 0, -0.2)
    k.box(0, 0, -d / 2, w + 0.12, 0.22, d + 0.12, { c: C.stone, ink: C.stoneL })
    const [r0, r1] = slopes(w / 2, h, rise)
    k.slab([[-w / 2, 0.1], [w / 2, 0.1], [w / 2, h], [r1[0], r1[1] - 0.1], [0, r0[1] - 0.1], [-r1[0], r1[1] - 0.1], [-w / 2, h]], -d, 0, { ...red, edge: 0.6 }) // prettier-ignore
    k.slab(rrect(1.3, 1.6, 0.03, 1, 0, 0.8), -0.02, 0.07, white)
    leaf(k, 0, 0.04, 1.08, 1.44, 0.05, red, white)
    k.slab(rrect(0.5, 0.42, 0.03, 1, 0, h + 0.42), -0.02, 0.07, white)
    k.face(rrect(0.32, 0.26, 0.02, 1, 0, h + 0.42), 0.075, '#5b2a1c')
    side(k, w / 2, () => undefined)
    apart(() => {
      left(k, w / 2, (k) => {
        k.push().move(-d / 2, 0, 0)
        for (const u of [-0.75, 0.75]) {
          k.slab(rrect(0.8, 0.7, 0.03, 1, u, 0.98), -0.02, 0.07, white)
          k.face(rrect(0.56, 0.48, 0.02, 1, u, 0.98), 0.075, C.glass)
          k.seg([u, 0.74, 0.08], [u, 1.22, 0.08], '#fffaf0', 1.3)
        }
        k.pop()
      })
      rear(k, d, (k) => {
        k.slab(rrect(0.8, 0.7, 0.03, 1, 0, 1), -0.02, 0.07, white)
        k.face(rrect(0.56, 0.48, 0.02, 1, 0, 1), 0.075, C.glass)
        k.seg([0, 0.76, 0.08], [0, 1.24, 0.08], '#fffaf0', 1.3)
      })
    })
    k.push().move(0, 0, -d / 2)
    roof(k, w / 2, h, rise, d + 0.5)
    k.pop()
    k.pop()
  })
  solid(f, x - w / 2 - 0.1, x + w / 2 + 0.1, -d - 0.3, -0.1)
  vol(f, x - w / 2, x + w / 2, -d - 0.2, -0.2, 0, h + 0.6)
  void out
}

function cock({ slim }, f, y, v) {
  const [x, z] = f.w(0, v),
    gold = { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 }
  slim.push().move(x, y, z).ry(0.9)
  slim.rod([0, 0, 0], [0, 0.7, 0], 0.04, 6, { c: '#5f6f78', ink: '#1f2a30', w: 0.6 })
  slim.rod([-0.45, 0.35, 0], [0.45, 0.35, 0], 0.03, 5, { c: '#5f6f78', ink: '#1f2a30', w: 0.6 })
  slim.slab(
    [[-0.12, 0.7], [0.16, 0.7], [0.3, 0.86], [0.32, 1.12], [0.48, 1.1], [0.34, 1.2], [0.26, 1.3], [0.16, 1.16], [0.08, 0.98], [-0.14, 0.98], [-0.3, 1.24], [-0.46, 1.16], [-0.4, 0.9]], // prettier-ignore
    -0.03,
    0.03,
    gold,
  )
  slim.pop()
}
