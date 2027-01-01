import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { front, guys, nameOn, roof, valance, walls } from '../fairgrounds/canvas.js'
import { SHOP, SPOTS } from './land.js'
import { BRASS, EW, PALE, chalk } from './parts.js'
// The Surveyor's Tent (specs/design/world-04/compass-point/eulerwick.md §3): square, of honey-colored canvas, with a weathervane on its
// pole, and beside it a brass theodolite on its three legs, ranging poles and a table with a map.

const W = 3.45, // half as wide, and half as deep
  MID = -3.6,
  EAVE = 2.75,
  PEAK = 6.1,
  COLS = [EW.honey, EW.cream],
  INK = EW.honeyI,
  LOOK = { rim: EW.honeyD, ink: EW.honeyI, c: EW.cream, t: '#6e4406' }
const square = (w, n = 4) => {
  const p = []
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < n; i++) {
      const t = -w + (2 * w * i) / n
      p.push([[t, w], [w, -t], [-t, -w], [-w, t]][s]) // prettier-ignore
    }
  return p.map(([u, v]) => [u, v + MID])
}

export function buildTent(town, R) {
  const { out, zone, put, spotFrame, stall, vol, solid, round, aboard, rear, apart } = town,
    k = zone(),
    { x, z, a } = SHOP.tent,
    f = spotFrame(x, z, a),
    eave = square(W + 0.1)
  put(f, () => {
    walls(k, { line: square(W - 0.2), y: EAVE, cols: COLS, ink: INK })
    roof(k, { eave, y: EAVE, ridge: () => [0, PEAK, MID], cols: COLS, ink: INK, swoop: 1.5, dip: 0.07, rows: 7 }) // prettier-ignore
    valance(k, { eave, y: EAVE, cols: [EW.sea, EW.cream], ink: EW.seaI, drop: 0.4 })
    k.cyl(0, PEAK - 0.16, MID, 0.28, 0.16, 0.26, 10, { c: EW.sea, ink: EW.seaI })
    front(town, k, R, 'tent', {
      ...{ W: 3.5, H: 2.7, w: 2, h: 2.3, deep: 0.5, cols: [EW.cream, EW.honey], ink: INK },
      trim: EW.sea,
      inside: shelf,
    })
    nameOn(town, k, 'Surveyor’s Tent', { v: 0.34, u: 2.3, y: 3, w: 4.5, h: 0.84, look: LOOK, c: EW.sea, ink: EW.seaI }) // prettier-ignore
    apart(() =>
      rear(
        k,
        -MID + W,
        (k) =>
        nameOn(town, k, 'Surveyor’s Tent', { v: 0.5, u: 2.3, y: 1.85, w: 4.5, h: 0.84, look: LOOK, c: EW.sea, ink: EW.seaI }), // prettier-ignore
      ),
    )
    theodolite(k, 4.3, -1.7)
    poles(k, -4.05, -0.1)
    chest(k, 2.95, 0.34)
  })
  vane(town)
  aboard(k, ...f.w(-2.85, 0.75), f.a + 0.25, chalk(['N 60°']))
  const pegs = square(W + 1)
  guys(town, f, pegs.map((p, i) => [[eave[i][0], EAVE - 0.02, eave[i][1]], p]).filter((_, i) => i > 6 && i !== 10 && i < 15)) // prettier-ignore
  solid(f, -W + 0.1, W - 0.1, MID - W + 0.1, 0.1)
  for (const s of [-1, 1]) for (const v of [0.34, MID - W - 0.5]) round(f, s * 2.3, v, 0.16)
  round(f, 4.3, -1.7, 0.6)
  round(f, -4.05, -0.1, 0.36)
  solid(f, 2.5, 3.4, 0.08, 0.6)
  vol(f, -W + 0.2, W - 0.2, MID - W, MID + W, 0, EAVE + 0.2)
  vol(f, -2, 2, MID - 2, MID + 2, EAVE + 0.2, 4.2)
  vol(f, -0.9, 0.9, MID - 0.9, MID + 0.9, 4.2, PEAK)
  stall('tent', 'Surveyor’s Tent', f, [0, 0.05], [0, 1.6], [-W, W, MID - W, 0.1, EAVE], {
    over: [
      [-2.3, 2.3, MID - 2.3, MID + 2.3, 4.1, EAVE],
      [-1, 1, MID - 1, MID + 1, PEAK, 4.1],
      [-2.4, 2.4, 0.1, 0.5, 3.5, 2.6],
      // what stands beside it is its as well
      [3.7, 4.9, -2.3, -1.1, 2.3, 0.01],
      [-4.4, -3.7, -0.45, 0.25, 2, 0.01],
      [-3.3, -2.4, 0.35, 1.15, 1.2, 0.01],
      [2.45, 3.45, 0.05, 0.65, 1.1, 0.01],
    ],
    ...{ dw: 1.9, dh: 2.3 },
  })
  out.keepers.tent = f.w(1.8, 1.25)
  out.serve.tent = f.w(1.85, 2.75)
}

/** A telescope in a round frame, on three long legs: as tall as a grown-up. */
function theodolite(k, x, z) {
  k.push().move(x, 0, z).ry(0.5) // prettier-ignore
  for (let i = 0; i < 3; i++) {
    const t = (i * 6.28319) / 3 + 0.5
    k.rod([Math.sin(t) * 0.56, 0, Math.cos(t) * 0.56], [Math.sin(t) * 0.09, 1.32, Math.cos(t) * 0.09], 0.05, 6, { ...PALE, w: 0.8 }) // prettier-ignore
    k.ball(Math.sin(t) * 0.56, 0.03, Math.cos(t) * 0.56, 0.06, { ...BRASS, n: 7, m: 4 })
  }
  k.cyl(0, 1.28, 0, 0.19, 0.19, 0.09, 12, BRASS)
  k.cyl(0, 1.37, 0, 0.32, 0.32, 0.07, 18, { c: '#fff6e0', ink: EW.brassI, w: 0.8 })
  for (let i = 0; i < 18; i++) k.seg([Math.sin(i * 0.349) * 0.31, 1.446, Math.cos(i * 0.349) * 0.31], [Math.sin(i * 0.349) * (i % 3 ? 0.25 : 0.19), 1.446, Math.cos(i * 0.349) * (i % 3 ? 0.25 : 0.19)], EW.brassI, 0.55) // prettier-ignore
  for (const s of [-1, 1]) k.rod([s * 0.17, 1.42, 0], [s * 0.17, 1.86, 0], 0.045, 6, { ...BRASS, w: 0.7 }) // prettier-ignore
  k.push().move(0, 1.84, 0).rx(-0.12) // prettier-ignore
  k.push().rx(Math.PI / 2)
  k.cyl(0, -0.46, 0, 0.1, 0.125, 0.62, 12, BRASS)
  k.cyl(0, 0.14, 0, 0.15, 0.16, 0.34, 12, { c: EW.brassL, tc: '#8fd0ea', ink: EW.brassI, w: 0.8 })
  k.cyl(0, -0.6, 0, 0.07, 0.07, 0.16, 10, { c: '#4a4650', ink: '#17151c', w: 0.8 })
  k.pop()
  k.push().move(0.24, 0, 0).ry(Math.PI / 2) // prettier-ignore
  const n = 18
  for (let i = 0; i < n; i++) {
    const at = (j, r) => [Math.cos((j / n) * 6.28319) * r, Math.sin((j / n) * 6.28319) * r]
    k.slab([at(i, 0.24), at(i, 0.3), at(i + 1, 0.3), at(i + 1, 0.24)], -0.02, 0.02, { c: EW.brassL, ink: EW.brassI, edge: 0, w: 0.6 }) // prettier-ignore
  }
  k.pop()
  k.pop()
  k.pop()
}
/** Red and white, each part as long as the next. */
function poles(k, x, z) {
  for (const [u, v, tilt] of [
    [-0.14, 0, 0.07],
    [0.1, 0.1, -0.05],
    [0.08, -0.16, -0.14],
  ]) {
    k.push().move(x + u, 0, z + v).rz(tilt) // prettier-ignore
    for (let i = 0; i < 5; i++) k.cyl(0, i * 0.38, 0, 0.05, 0.05, 0.38, 6, { c: i % 2 ? '#fffaf0' : EW.red, ink: EW.redI, w: 0.7, rim: 0 }) // prettier-ignore
    k.cyl(0, 1.9, 0, 0.05, 0.005, 0.14, 6, { c: '#d8dde0', ink: EW.ironI, w: 0.6, rim: 0 })
    k.pop()
  }
}
/** A chest with a map spread over it. */
function chest(k, x, z) {
  k.push().move(x, 0, z)
  k.box(0, 0, 0, 0.86, 0.6, 0.5, { c: C.wood, ink: C.woodI, tc: C.woodL })
  for (const s of [-1, 1]) k.box(s * 0.26, 0, 0, 0.1, 0.62, 0.53, { ...BRASS, edge: 0, w: 0.6 })
  k.push().move(-0.02, 0.63, 0).rx(-Math.PI / 2).rz(0.1) // prettier-ignore
  k.slab(rrect(0.78, 0.5, 0.02, 1), 0, 0.016, { c: '#fff6e0', ink: EW.honeyI, w: 0.7 })
  k.face([[-0.3, -0.18], [-0.02, -0.2], [0.05, 0.02], [-0.12, 0.18], [-0.3, 0.15]], 0.02, '#a5d48c') // prettier-ignore
  k.path([[-0.2, -0.12, 0.026], [0.02, 0.06, 0.026], [0.24, 0.12, 0.026]], EW.red, 0.9) // prettier-ignore
  k.pop()
  k.cyl(0.22, 0.66, 0.1, 0.08, 0.08, 0.05, 10, BRASS)
  k.pop()
}
/** The weathervane: four arms with the letters of a compass, and an arrow over them that the wind turns. What sits on it is a game's. */
function vane({ out, live, slim, paint }) {
  const { x, z, y } = SPOTS.vane
  slim.rod([x, PEAK, z], [x, y + 0.16, z], 0.05, 6, BRASS)
  slim.ball(x, y - 0.56, z, 0.13, BRASS)
  for (const [t, dx, dz] of [
    ['N', 0, -1],
    ['E', 1, 0],
    ['S', 0, 1],
    ['W', -1, 0],
  ]) {
    // prettier-ignore
    slim.rod([x, y - 0.28, z], [x + dx * 0.62, y - 0.28, z + dz * 0.62], 0.032, 5, { ...BRASS, w: 0.7 })
    slim.push().move(x + dx * 0.72, y - 0.24, z + dz * 0.72).ry(-Math.PI / 4) // prettier-ignore
    for (const a of [0, Math.PI]) {
      slim.push().ry(a)
      slim.slab(rrect(0.3, 0.32, 0.07, 2), 0, 0.03, { c: EW.cream, ink: EW.brassI, w: 0.6 })
      paint(slim, 0, 0, 0.036, 0.28, 0.3, (c, w, h) => {
        c.fillStyle = t === 'N' ? '#b5341f' : '#4a2318'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = `700 ${h * 0.94}px Fredoka, "Trebuchet MS", sans-serif`
        c.fillText(t, w / 2, h * 0.55)
      })
      slim.pop()
    }
    slim.pop()
  }
  const hold = live.hold(x, y, z),
    node = live.add((k) => {
      // it points along +x
      k.rod([-0.8, 0, 0], [0.8, 0, 0], 0.04, 6, { ...BRASS, w: 0.7 })
      k.slab([[0.72, -0.2], [1.1, 0], [0.72, 0.2]], -0.03, 0.03, { c: EW.coral, ink: EW.coralI, w: 0.8 }) // prettier-ignore
      k.slab([[-0.98, -0.2], [-0.56, -0.2], [-0.72, 0], [-0.56, 0.2], [-0.98, 0.2], [-0.84, 0]].map(([u, v]) => [u, v]).slice(0, 2).concat([[-0.66, 0], [-0.56, 0.2], [-0.98, 0.2]]), -0.03, 0.03, { c: EW.coral, ink: EW.coralI, edge: 0, w: 0.8 }) // prettier-ignore
      k.ball(0, 0.02, 0, 0.1, BRASS)
    }, hold)
  /** The arrow, and whether it goes with the wind by itself: a game may take it over. */
  out.vane = { node, free: true, x, y, z }
  live.moves((t) => {
    if (out.vane.free) node.rotation.y = -0.55 + Math.sin(t * 0.5) * 0.3 + Math.sin(t * 1.3) * 0.1
  })
}
/** What shows inside: rolled maps on a shelf, and a lamp. */
function shelf(k) {
  k.face(rrect(1.2, 0.1, 0.02, 1, 0.26, 0.9), 0.003, C.wood)
  for (let i = 0; i < 4; i++) k.face(rrect(0.16, 0.5, 0.05, 2, -0.1 + i * 0.22, 1.2), 0.004 + i * 0.0006, [EW.cream, '#f6d9a0', EW.cream, '#cfe6f2'][i]) // prettier-ignore
  for (let i = 0; i < 4; i++) k.face(rrect(0.16, 0.07, 0.01, 1, -0.1 + i * 0.22, 1.2), 0.008, [EW.red, EW.sea, EW.teal, EW.coral][i]) // prettier-ignore
}
