import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { TENT } from './land.js'
import { front, guys, nameOn, pole, roof, valance, walls } from './canvas.js'
import { FAIR, chalk, cut } from './parts.js'
// Rope and Tailor (specs/design/world-04/fairgrounds/fourfair.md §3): teal and cream, with two tent poles that stick out of its two
// points, a rope between them with washing on it, and a spool as tall as a person on each side of the flap.

const LOOK = { rim: FAIR.teal, ink: FAIR.tealI, c: FAIR.cream, t: FAIR.tealI },
  COLS = [FAIR.teal, FAIR.cream],
  INK = FAIR.tealI,
  W = 4.2, // half as wide, and half as deep
  D = 2.8,
  MID = -3.15,
  EAVE = 2.75,
  PEAK = 5.5,
  POLE = 7.2,
  U = 2.05 // where its two poles are
/** How high the spools are, and where: to each side of the flap. */
export const SPOOL = { h: 1.75, r: 0.8, u: 3.15, v: 0.75 }

const outline = (w, d) => {
  const p = []
  for (let i = 0; i < 6; i++) p.push([-w + (i * w) / 3, MID + d])
  for (let i = 0; i < 4; i++) p.push([w, MID + d - (i * d) / 2])
  for (let i = 0; i < 6; i++) p.push([w - (i * w) / 3, MID - d])
  for (let i = 0; i < 4; i++) p.push([-w, MID - d + (i * d) / 2])
  return p
}
/** The ridge hangs between the two poles. */
const ridge = (x) => PEAK - 1.15 * (1 - (x / U) ** 2)

export function buildTailor(town, R) {
  const { out, zone, put, spotFrame, stall, vol, solid, round, aboard, rear, apart, slim } = town,
    k = zone(),
    { x, z, a } = TENT.rope,
    f = spotFrame(x, z, a),
    eave = outline(W, D)
  put(f, () => {
    walls(k, { line: outline(W - 0.25, D - 0.25), y: EAVE, cols: COLS, ink: INK })
    roof(k, { eave, y: EAVE, ridge: (_, [u]) => { const v = Math.max(-U, Math.min(U, u)); return [v, ridge(v), MID] }, cols: COLS, ink: INK, swoop: 1.7, dip: 0.08, rows: 7 }) // prettier-ignore
    valance(k, { eave, y: EAVE, cols: [FAIR.cream, FAIR.teal], ink: INK, drop: 0.42 })
    for (const s of [-1, 1]) {
      k.cyl(s * U, PEAK - 0.12, MID, 0.24, 0.13, 0.2, 10, { c: FAIR.brass, ink: FAIR.brassI, w: 0.8 }) // prettier-ignore
      k.push().move(s * U, 0, MID)
      pole(k, 0, 0, POLE - PEAK, { y: PEAK, r: 0.1, d: FAIR.teal, ink: INK })
      k.pop()
    }
    front(town, k, R, 'rope', {
      ...{ W: 3.4, H: 2.7, w: 2, h: 2.28, deep: 0.6, cols: [FAIR.cream, FAIR.teal], ink: INK },
      trim: FAIR.red,
      inside: shelves,
    })
    nameOn(town, k, 'Rope and Tailor', { v: 0.34, u: 2.4, y: 3.02, w: 4.5, look: LOOK, c: FAIR.teal, ink: INK }) // prettier-ignore
    spool(k, -SPOOL.u, SPOOL.v, FAIR.rope, '#b07f45', FAIR.ropeI, FAIR.red, FAIR.redI)
    spool(k, SPOOL.u, SPOOL.v, '#e8705a', FAIR.redD, FAIR.redI, FAIR.yellow, FAIR.yellowI)
    apart(() =>
      rear(
        k,
        -MID + D,
        (k) =>
        nameOn(town, k, 'Rope and Tailor', { v: 0.5, u: 2.4, y: 1.8, w: 4.5, look: LOOK, c: FAIR.teal, ink: INK }), // prettier-ignore
      ),
    )
  })
  aboard(k, ...f.w(-2.05, 1.55), f.a + 0.25, chalk(['3 ft', '= 36 in']))
  washing(town, slim, f)

  const pegs = outline(W + 0.85, D + 0.85)
  guys(town, f, pegs.map((p, i) => [[eave[i][0], EAVE - 0.02, eave[i][1]], p]).filter((_, i) => i > 6 && i !== 12 && i !== 13 && i !== 14)) // prettier-ignore
  solid(f, -W + 0.1, W - 0.1, MID - D + 0.1, MID + D - 0.1)
  solid(f, -1.75, 1.75, -0.5, 0.12)
  for (const s of [-1, 1]) round(f, s * SPOOL.u, SPOOL.v, SPOOL.r + 0.06)
  for (const s of [-1, 1]) for (const v of [0.34, MID - D - 0.5]) round(f, s * 2.4, v, 0.16)
  vol(f, -W + 0.2, W - 0.2, MID - D, MID + D, 0, EAVE + 0.2)
  vol(f, -3, 3, MID - 1.6, MID + 1.6, EAVE + 0.2, 4)
  for (const s of [-1, 1]) vol(f, s * U - 0.8, s * U + 0.8, MID - 0.8, MID + 0.8, 4, PEAK)
  stall('rope', 'Rope and Tailor', f, [0, 0.05], [0, 1.6], [-W, W, MID - D, 0.1, EAVE], {
    over: [
      [-3.2, 3.2, MID - 1.8, MID + 1.8, 4.1, EAVE],
      [-3, -1.1, MID - 0.9, MID + 0.9, PEAK, 4.1],
      [1.1, 3, MID - 0.9, MID + 0.9, PEAK, 4.1],
      [-2.4, 2.4, 0.1, 0.5, 3.5, 2.6],
      [-U, U, MID - 0.15, MID + 0.15, POLE, 5.6],
      // the spools and the board are the tent's as well
      ...[-1, 1].map((s) => [s * SPOOL.u - SPOOL.r, s * SPOOL.u + SPOOL.r, SPOOL.v - SPOOL.r, SPOOL.v + SPOOL.r, SPOOL.h, 0.01]), // prettier-ignore
      [-2.5, -1.6, 1.15, 1.95, 1.2, 0.01],
    ],
    ...{ dw: 1.9, dh: 2.28 },
  })
  out.keepers.rope = f.w(1.75, 1.75)
  out.serve.rope = f.w(1.8, 3.15)
}

/** A spool as tall as a person, standing on its end, wound full. */
function spool(k, x, z, c, dark, ink, end, endI) {
  const { h, r } = SPOOL
  k.push().move(x, 0, z)
  for (const y of [0, h - 0.17]) k.cyl(0, y, 0, r, r, 0.17, 22, { c: end, ink: endI })
  const n = 9,
    y0 = 0.17,
    s = (h - 0.34) / n
  for (let i = 0; i < n; i++)
    k.lathe(0, y0 + i * s, 0, [[r * 0.76, 0], [r * 0.83, s * 0.3], [r * 0.83, s * 0.7], [r * 0.76, s]], 20, { c: i % 2 ? c : dark, ink, w: 0.7 }) // prettier-ignore
  // the hole in the middle, and the round of the wood
  k.floor(disc(0.2, 14), h + 0.004, FAIR.ink)
  k.path(disc(r * 0.66, 22).map(([u, v]) => [u, h + 0.006, v]), endI, 0.5, true) // prettier-ignore
  // a loose end
  k.tube([[r * 0.76, 0.5, 0.25], [r * 0.98, 0.3, 0.42], [r * 1.02, 0.06, 0.55], [r * 0.8, 0.05, 0.86], [r * 0.3, 0.05, 0.98]], 0.045, 6, { c, ink, w: 0.6 }) // prettier-ignore
  k.pop()
}

/** Five things on the rope between the two poles, each pinned at its corners. They swing. */
const WASHING = [
  { u: -1.42, w: 0.62, c: FAIR.red, ink: FAIR.redI, p: 'shirt' },
  { u: -0.68, w: 0.56, c: FAIR.cream, ink: '#7a5a34', p: 'cloth' },
  { u: 0.02, w: 0.5, c: FAIR.yellow, ink: FAIR.yellowI, p: 'trousers' },
  { u: 0.7, w: 0.56, c: FAIR.blue, ink: FAIR.blueI, p: 'cloth' },
  { u: 1.42, w: 0.62, c: FAIR.cream, ink: '#7a5a34', p: 'shirt' },
]
const CUTS = {
  cloth: (w) => [[-w / 2, 0], [w / 2, 0], [w * 0.46, -0.66], [0, -0.7], [-w * 0.46, -0.66]], // prettier-ignore
  shirt: (w) => [[-0.12, 0.02], [0.12, 0.02], [w / 2, -0.06], [w * 0.62, -0.36], [w * 0.42, -0.42], [w * 0.36, -0.22], [w * 0.36, -0.74], [-w * 0.36, -0.74], [-w * 0.36, -0.22], [-w * 0.42, -0.42], [-w * 0.62, -0.36], [-w / 2, -0.06]], // prettier-ignore
  trousers: (w) => [[-w * 0.42, 0.02], [w * 0.42, 0.02], [w * 0.5, -0.78], [w * 0.1, -0.78], [0, -0.26], [-w * 0.1, -0.78], [-w * 0.5, -0.78]], // prettier-ignore
}
function washing({ live }, slim, f) {
  const Y = POLE - 0.22,
    sag = (u) => Y - 0.2 * (1 - (u / U) ** 2),
    at = (u) => {
      const [x, z] = f.w(u, MID)
      return [x, sag(u), z]
    }
  for (let i = 0; i < 12; i++) slim.seg(at(-U + (i * U) / 6), at(-U + ((i + 1) * U) / 6), FAIR.ropeI, 1) // prettier-ignore
  WASHING.forEach(({ u, w, c, ink, p }, i) => {
    const o = live.hold(...at(u), f.a),
      node = live.add((k) => {
        cut(k, CUTS[p](w), -0.02, 0.02, { c, ink, w: 0.8 })
        if (p === 'cloth')
          for (const s of [-1, 1]) {
            k.push()
            if (s < 0) k.ry(Math.PI)
            for (const y of [-0.5, -0.58]) k.seg([-w * 0.45, y, 0.024], [w * 0.45, y, 0.024], c === FAIR.cream ? FAIR.red : FAIR.cream, 0.8) // prettier-ignore
            k.pop()
          }
        for (const s of [-1, 1]) k.box(s * w * 0.3, -0.07, 0, 0.05, 0.14, 0.07, { c: C.woodL, ink: C.woodI, w: 0.45, edge: 0 }) // prettier-ignore
      }, o)
    live.moves((t) => {
      node.rotation.x = Math.sin(t * 1.9 + i * 0.8) * 0.2 + 0.06
      node.rotation.y = Math.sin(t * 1.1 + i * 1.7) * 0.06
    })
  })
}

/** What shows inside: rolls of cloth on shelves. */
function shelves(k) {
  const cols = [FAIR.red, FAIR.yellow, FAIR.blue, FAIR.purple, '#f27fa0', FAIR.teal]
  for (const [j, y] of [0.72, 1.22].entries()) {
    k.face(rrect(1.3, 0.08, 0.01, 1, 0.22, y), 0.003, '#a5642f')
    for (let i = 0; i < 4; i++) {
      const p = disc(0.13, 12, -0.25 + i * 0.3, y + 0.17)
      k.face(p, 0.004 + i * 0.0005, cols[(i + j * 3) % 6])
      k.path(p.map((v) => [...v, 0.007]), FAIR.ink, 0.45, true) // prettier-ignore
      k.face(disc(0.05, 8, -0.25 + i * 0.3, y + 0.17), 0.008, FAIR.cream)
    }
  }
}
