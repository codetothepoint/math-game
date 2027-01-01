import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { SHOP } from './land.js'
import { BRASS, EW, IRON, PALE, WOOD, sill } from './parts.js'
// Road Crew (specs/design/world-04/compass-point/eulerwick.md §3): a long low yard shed, orange and cream, with its wide bay open, a
// steam roller standing ready before it, and a rack of signposts.

const X0 = -2.15, // its left end and its right one
  X1 = 9.3,
  D = 6.1,
  H = 3.15,
  MID = (X0 + X1) / 2,
  BAY = { x: 5.7, w: 5.4, h: 2.6 },
  ORANGE = { c: EW.orange, ink: EW.orangeI },
  LOOK = { rim: EW.orange, ink: EW.orangeI, c: EW.cream, t: '#8a3d06' }

export function buildRoads(town) {
  const { out, zone, put, spotFrame, stall, vol, solid, round, aboard, doorway, board, win, rear, apart, backDoor, left, side, crate } = town, // prettier-ignore
    k = zone(),
    { x, z, a } = SHOP.roads,
    f = spotFrame(x, z, a),
    w = X1 - X0
  put(f, () => {
    /* ---- the shed: back and ends, and the front round the bay ---- */
    k.box(MID, 0, -D + 0.1, w, H, 0.2, { c: EW.creamD, ink: EW.orangeI })
    for (const [u, c] of [[X0 + 0.1, EW.cream], [X1 - 0.1, EW.cream]]) k.box(u, 0, -D / 2, 0.2, H, D, { c, ink: EW.orangeI }) // prettier-ignore
    k.box((X0 + BAY.x - BAY.w / 2) / 2, 0, -1.2, BAY.x - BAY.w / 2 - X0, H, 2.4, { c: EW.cream, ink: EW.orangeI }) // prettier-ignore
    k.box(MID, 0, -D / 2, w - 0.3, 0.02, D - 0.3, { c: '#cfc3b2', ink: EW.orangeI, edge: 0 })
    planks(k, X0, BAY.x - BAY.w / 2, 0, H)
    planks(k, BAY.x + BAY.w / 2, X1, 0, H)
    for (const s of [-1, 1]) k.box(BAY.x + (s * BAY.w) / 2, 0, 0, 0.26, H, 0.3, { ...ORANGE, w: 0.9 }) // prettier-ignore
    inside(k, crate)
    // a tall front over all of it, stepped up in the middle
    const top = [[X0 - 0.1, BAY.h], [X1 + 0.1, BAY.h], [X1 + 0.1, 3.75], [X1 - 2.1, 3.75], [X1 - 2.5, 4.42], [X0 + 2.5, 4.42], [X0 + 2.1, 3.75], [X0 - 0.1, 3.75]] // prettier-ignore
    k.slab([[X0 - 0.1, 2.62], [X1 + 0.1, 2.62], [X1 + 0.1, 3.75], [X0 - 0.1, 3.75]], -0.16, 0.12, ORANGE) // prettier-ignore
    k.slab([[X0 + 2.1, 3.75], [X1 - 2.1, 3.75], [X1 - 2.5, 4.42], [X0 + 2.5, 4.42]], -0.16, 0.12, ORANGE) // prettier-ignore
    k.path(top.slice(2).map((p) => [...p, 0.13]), EW.cream, 2.2) // prettier-ignore
    for (let i = 0; i < 12; i++) {
      // the slanting stripes that every road crew has
      const u = X0 + 0.2 + i * 0.955
      if (u > MID - 3 && u < MID + 2.4) continue
      k.face([[u, 2.74], [u + 0.45, 2.74], [u + 0.83, 3.5], [u + 0.38, 3.5]], 0.126, EW.cream) // prettier-ignore
    }
    board(k, MID, 3.55, 0.12, 5.3, 1.06, 'Road Crew', LOOK)
    // its roof of ridged iron, in one slope down to the back
    const [y0, y1] = [3.72, 2.95],
      n = 23
    k.solid([[X0 - 0.15, y0, -0.1], [X1 + 0.15, y0, -0.1], [X1 + 0.15, y1, -D - 0.3], [X0 - 0.15, y1, -D - 0.3], [X0 - 0.15, y0 - 0.14, -0.1], [X1 + 0.15, y0 - 0.14, -0.1], [X1 + 0.15, y1 - 0.14, -D - 0.3], [X0 - 0.15, y1 - 0.14, -D - 0.3]], [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]], { c: (i) => (i ? EW.slateD : EW.slateL), ink: EW.slateI }) // prettier-ignore
    for (let i = 1; i < n; i++) {
      const u = X0 + ((X1 - X0) * i) / n
      k.seg([u, y0 + 0.012, -0.2], [u, y1 + 0.012, -D - 0.3], i % 2 ? EW.slateD : '#9fb6cc', 1.1)
    }
    k.cyl(7.6, 3.1, -4, 0.2, 0.2, 1.7, 9, IRON)
    k.cyl(7.6, 4.78, -4, 0.32, 0.05, 0.24, 9, IRON)
    sill(k, 2.8)
    doorway(k, 'roads', 0, 2, 2.4, { step: 0, frame: '#f2ead6', c: EW.orange, cl: '#f9b06a', cI: EW.orangeI, trim: EW.cream }) // prettier-ignore
    const pane = { f: '#fffaf0', ink: EW.orangeI }
    side(k, X1, (k) => {
      win(k, 1.7, 1.1, 1.1, 0.9, pane)
      win(k, 4.2, 1.1, 1.1, 0.9, pane)
    })
    apart(() => {
      left(k, -X0, (k) => {
        win(k, -1.7, 1.1, 1.1, 0.9, pane)
        win(k, -4.2, 1.1, 1.1, 0.9, pane)
      })
      rear(k, D, (k) => {
        board(k, -MID, 2.3, 0.04, 4.6, 0.84, 'Road Crew', LOOK)
        win(k, -MID + 3.9, 1, 1.2, 0.9, pane)
        win(k, -MID - 3.9, 1, 1.2, 0.9, pane)
        backDoor(k, -MID, 1, 1.75, EW.orange, EW.orangeI)
      })
    })
    /* ---- what stands before it ---- */
    signs(k, 2.35, 0.55)
    k.push().move(6.15, 0, 1.6).ry(Math.PI / 2 + 0.16) // prettier-ignore
    roller(k)
    k.pop()
    for (const [u, v] of [[9.5, 0.7], [9.95, 1.5], [3.3, 2.3]]) cone(k, u, v) // prettier-ignore
  })
  aboard(k, ...f.w(-1.95, 0.95), f.a + 0.2, crossing)
  solid(f, X0 - 0.1, X1 + 0.1, -D - 0.2, 0.14)
  solid(f, 1.65, 3.05, 0.2, 0.9)
  solid(f, 4.3, 8, 0.72, 2.5)
  for (const [u, v] of [[9.5, 0.7], [9.95, 1.5], [3.3, 2.3]]) round(f, u, v, 0.26) // prettier-ignore
  vol(f, X0, X1, -D, 0, 0, 3.3)
  vol(f, X0, X1, -0.3, 0.1, 3.3, 4.2)
  stall('roads', 'Road Crew', f, [0, 0.05], [0, 1.6], [X0, X1, -D, 0.2, 3.5], {
    over: [
      [X0 + 2.3, X1 - 2.3, -0.2, 0.3, 4.4, 3.5],
      // the signposts, the roller and the board are its as well
      [1.6, 3.1, 0.15, 0.95, 2.3, 0.01],
      [4.2, 8.1, 0.7, 2.55, 1.9, 0.01],
      [-2.4, -1.5, 0.55, 1.35, 1.2, 0.01],
    ],
    ...{ dw: 2, dh: 2.4 },
  })
  out.keepers.roads = f.w(-1.15, 1.95)
  out.serve.roads = f.w(-0.6, 3.5)
}

/** Upright planks in orange and cream. */
function planks(k, x0, x1, y0, y1) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.42)),
    s = (x1 - x0) / n
  for (let i = 0; i < n; i++) k.box(x0 + (i + 0.5) * s, y0, 0.02, s, y1 - y0, 0.12, { c: i % 2 ? '#f9b06a' : EW.cream, ink: EW.orangeI, edge: 0, w: 0.6 }) // prettier-ignore
}

/** What can be seen in the bay: barrels of tar, shovels, a heap of gravel and a lamp. */
function inside(k, crate) {
  k.box(BAY.x, 0.02, -D + 0.24, BAY.w, H - 0.1, 0.1, { c: '#8f5b34', ink: EW.orangeI, edge: 0 })
  for (let i = 1; i < 11; i++) k.seg([BAY.x - BAY.w / 2 + i * 0.49, 0.05, -D + 0.3], [BAY.x - BAY.w / 2 + i * 0.49, H, -D + 0.3], '#6b3f20', 0.6) // prettier-ignore
  const barrel = (u, v, y = 0) => k.lathe(u, y, v, [[0.3, 0], [0.38, 0.24], [0.38, 0.6], [0.3, 0.84]], 10, { c: '#4a4650', ink: '#17151c', bands: ['#4a4650', EW.orange, '#4a4650'] }) // prettier-ignore
  for (const [u, v] of [[3.75, -3.3], [4.55, -3.5], [4.1, -2.6]]) barrel(u, v) // prettier-ignore
  k.lathe(7.1, 0, -3, [[1.05, 0], [0.78, 0.36], [0.4, 0.66], [0.05, 0.84]], 12, { c: '#b9b2a8', ink: '#5a544c', smooth: 0 }) // prettier-ignore
  for (const [u, c] of [
    [5.3, EW.red],
    [5.65, EW.blue],
    [6, EW.yellow],
  ]) {
    k.rod([u, 0.1, -1.9], [u + 0.1, 1.7, -2.3], 0.035, 5, { ...PALE, w: 0.6 })
    k.push().move(u + 0.1, 1.7, -2.3) // prettier-ignore
    k.slab([[-0.14, 0], [0.14, 0], [0.15, 0.26], [0, 0.4], [-0.15, 0.26]], -0.02, 0.02, { c, ink: EW.ink, w: 0.6 }) // prettier-ignore
    k.pop()
  }
  crate(k, 7.5, 0, -1.2, 0.8, 0.5, 0.6, { c: EW.orange, tc: EW.orangeD, ry: 0.2 })
}

/** A rack with signposts in it, waiting for a road: each a board on a pole. */
function signs(k, x, z) {
  k.push().move(x, 0, z)
  for (const y of [0.3, 0.86]) k.box(0, y, 0, 1.36, 0.09, 0.5, { ...WOOD, w: 0.8 })
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(s * 0.62, 0, e * 0.2, 0.09, 0.95, 0.09, { ...WOOD, w: 0.7, edge: 0 }) // prettier-ignore
  const plate = (u, v, h, tilt, p, c, draw) => {
    k.push().move(u, 0.06, v).rz(tilt) // prettier-ignore
    k.cyl(0, 0, 0, 0.045, 0.045, h, 6, { c: '#d8dde0', ink: EW.ironI, w: 0.7, rim: 0 })
    k.push().move(0, h, 0.05)
    k.slab(p, 0, 0.05, { c, ink: EW.ink, w: 0.8 })
    draw()
    k.pop()
    k.pop()
  }
  plate(-0.4, -0.1, 1.62, 0.1, [[-0.3, 0], [0, -0.3], [0.3, 0], [0, 0.3]], EW.yellow, () => k.path([[-0.1, -0.13, 0.06], [-0.1, 0.02, 0.06], [0.09, 0.08, 0.06], [0.09, 0.16, 0.06]], EW.ink, 1.5)) // prettier-ignore
  plate(0.06, 0.04, 1.4, -0.03, disc(0.27, 8, 0, 0, Math.PI / 8, Math.PI / 8 + 6.2832).slice(0, 8), EW.red, () => k.face(rrect(0.36, 0.09, 0.02, 1), 0.055, '#fffaf0')) // prettier-ignore
  plate(0.46, -0.04, 1.58, -0.12, [[-0.3, -0.16], [0.16, -0.16], [0.36, 0], [0.16, 0.16], [-0.3, 0.16]], '#fffaf0', () => k.path([[-0.2, 0, 0.06], [0.14, 0, 0.06]], EW.ink, 1.5)) // prettier-ignore
  k.pop()
}
function cone(k, x, z) {
  k.push().move(x, 0, z)
  k.box(0, 0, 0, 0.46, 0.07, 0.46, { c: EW.orangeD, ink: EW.orangeI, w: 0.7 })
  k.lathe(0, 0.07, 0, [[0.18, 0], [0.135, 0.2], [0.095, 0.38], [0.04, 0.62]], 10, { c: EW.orange, ink: EW.orangeI, bands: [EW.orange, '#fffaf0', EW.orange], w: 0.8 }) // prettier-ignore
  k.pop()
}

/** A steam roller, looking along +z: a great iron drum before, two wide wheels behind, a boiler with its funnel, and a roof. */
function roller(k) {
  const green = { c: EW.teal, ink: EW.tealI },
    drum = (x, z, r, w, c) => {
      k.push().move(x - w / 2, r, z).rz(-Math.PI / 2) // prettier-ignore
      k.cyl(0, 0, 0, r, r, w, 20, c)
      k.pop()
    }
  drum(0, 1.2, 0.5, 1.34, { c: '#8d99a3', tc: '#c4ced5', ink: EW.ironI })
  for (const s of [-1, 1]) drum(s * 0.66, -0.85, 0.62, 0.36, { c: '#8d99a3', tc: EW.coral, ink: EW.ironI }) // prettier-ignore
  for (const s of [-1, 1]) {
    k.push().move(s * 0.85, 0.62, -0.85).ry((s * Math.PI) / 2) // prettier-ignore
    for (let i = 0; i < 6; i++) k.rod([0, 0, 0], [Math.cos(i * 1.0472) * 0.5, Math.sin(i * 1.0472) * 0.5, 0], 0.035, 4, { c: EW.cream, ink: EW.coralI, w: 0.5 }) // prettier-ignore
    k.ball(0, 0, 0.02, 0.11, { ...BRASS, n: 8, m: 5 })
    k.pop()
    k.box(s * 0.78, 0.5, 1.2, 0.08, 0.5, 0.2, { ...green, w: 0.7, edge: 0 })
  }
  // fork, boiler, funnel
  k.box(0, 0.98, 1.2, 1.66, 0.14, 0.26, { ...green, w: 0.8 })
  k.push().move(0, 1.2, -0.35).rx(Math.PI / 2) // prettier-ignore
  k.cyl(0, 0, 0, 0.42, 0.42, 1.9, 14, { c: EW.teal, tc: '#4a4650', ink: EW.tealI })
  for (const y of [0.3, 0.95, 1.6])
    k.cyl(0, y, 0, 0.44, 0.44, 0.09, 14, { ...BRASS, w: 0.5, rim: 0 })
  k.pop()
  k.cyl(0, 1.5, 1.22, 0.13, 0.11, 0.86, 9, { c: '#4a4650', ink: '#17151c' })
  k.cyl(0, 2.34, 1.22, 0.14, 0.23, 0.2, 9, BRASS)
  k.cyl(0, 1.58, 0.5, 0.11, 0.11, 0.2, 9, BRASS)
  k.ball(0, 1.8, 0.5, 0.13, BRASS)
  // where the driver stands, and the roof on four posts
  k.box(0, 0.56, -0.95, 1, 0.66, 1.1, green)
  k.box(0, 1.22, -1.2, 0.84, 0.1, 0.5, { c: '#8a4a2a', ink: C.woodI, w: 0.7 })
  for (const s of [-1, 1]) for (const v of [-1.46, 0.42]) k.rod([s * 0.5, 1.15, v], [s * 0.5, 2.16, v], 0.035, 5, { ...BRASS, w: 0.5 }) // prettier-ignore
  k.box(0, 2.16, -0.52, 1.34, 0.1, 2.24, { c: EW.cream, ink: EW.tealI, tc: EW.cream })
  for (let i = 0; i < 4; i++) k.box(0, 2.262, -1.36 + i * 0.56, 1.36, 0.02, 0.28, { c: EW.orange, ink: EW.orangeI, edge: 0, w: 0.4 }) // prettier-ignore
  k.push().move(0, 1.5, -0.42).rx(-0.9) // prettier-ignore
  k.path(disc(0.2, 12).map((p) => [...p, 0]), '#17151c', 1.8, true) // prettier-ignore
  k.pop()
}
/** Two roads side by side, and a third over both. */
function crossing(c, w, h) {
  c.strokeStyle = '#fffaf0'
  c.lineCap = 'round'
  c.lineWidth = w * 0.055
  c.beginPath()
  for (const y of [0.34, 0.66]) {
    c.moveTo(w * 0.14, h * y)
    c.lineTo(w * 0.86, h * y)
  }
  c.stroke()
  c.strokeStyle = '#ffd06a'
  c.beginPath()
  c.moveTo(w * 0.3, h * 0.88)
  c.lineTo(w * 0.7, h * 0.12)
  c.stroke()
}
