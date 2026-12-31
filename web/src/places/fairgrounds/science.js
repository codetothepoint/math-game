import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { TENT } from './land.js'
import { finial, front, guys, nameOn, roof, valance, walls } from './canvas.js'
import { flag } from './live.js'
import { FAIR, chalk } from './parts.js'
// Science Fair (specs/design/world-04/fairgrounds/fourfair.md §3): long, in ribbon blue and cream, with glass all along its ridge, a row
// of seedlings outside, and a wooden ruler as tall as the tent beside its flap.

const LOOK = { rim: FAIR.blue, ink: FAIR.blueI, c: FAIR.cream, t: FAIR.blueI },
  COLS = [FAIR.blue, FAIR.cream],
  INK = FAIR.blueI,
  GLASS = '#c9edfb'
/** Its middle behind its front; half the length of its straight part; how far its round ends and its sides go out from there. */
const MID = -3.45,
  L = 2.95,
  R0 = 3.1,
  EAVE = 2.8,
  RIDGE = 4.65
/** The ruler: how high it stands, and how many numbers it has, each in eight parts. */
export const RULER = { u: -3.25, v: 0.32, high: 5.6, n: 7, w: 0.56 }
/** The seedlings, by how tall each one is. */
export const SEEDLINGS = [0.34, 0.52, 0.44, 0.7, 0.58, 0.86, 0.66]

/** The outline of a long tent with round ends, r out from its middle line: four panels along each side and five round each end. */
const outline = (r) => {
  const p = []
  for (const s of [1, -1]) {
    for (let i = 0; i <= 4; i++) p.push([s * (-L + (i * L) / 2), MID + s * r])
    for (let i = 1; i < 5; i++) {
      const t = (i * Math.PI) / 5
      p.push([s * (L + Math.sin(t) * r), MID + s * Math.cos(t) * r])
    }
  }
  return p
}

export function buildScience(town, R) {
  const { out, zone, put, spotFrame, stall, vol, solid, round, aboard, rear, apart } = town,
    k = zone(),
    { x, z, a } = TENT.science,
    f = spotFrame(x, z, a),
    eave = outline(R0),
    top = outline(0.62)
  put(f, () => {
    walls(k, { line: outline(R0 - 0.26), y: EAVE, cols: COLS, ink: INK })
    roof(k, { eave, y: EAVE, ridge: (i) => [top[i][0], RIDGE, top[i][1]], cols: COLS, ink: INK, swoop: 1.45, dip: 0.09 }) // prettier-ignore
    valance(k, { eave, y: EAVE, cols: [FAIR.cream, FAIR.blue], ink: INK, drop: 0.44 })
    glass(k)
    front(town, k, R, 'science', {
      ...{ W: 3.5, H: 2.74, w: 2, h: 2.3, deep: 0.8, cols: [FAIR.cream, FAIR.blue], ink: INK },
      trim: FAIR.yellow,
      inside: bench,
    })
    nameOn(town, k, 'Science Fair', { v: 0.34, u: 2.2, y: 3.06, w: 4.1, look: LOOK, c: FAIR.blue, ink: INK }) // prettier-ignore
    ruler(k, town)
    seedlings(k)
    apart(() =>
      rear(
        k,
        -MID + R0 - 0.2,
        (k) =>
        nameOn(town, k, 'Science Fair', { v: 0.5, u: 2.2, y: 1.85, w: 4.1, look: LOOK, c: FAIR.blue, ink: INK }), // prettier-ignore
      ),
    )
  })
  aboard(k, ...f.w(2.6, 1), f.a - 0.25, chalk(['5/8', '> 1/2'])) // prettier-ignore

  const far = outline(R0 + 0.95)
  guys(town, f, far.map((p, i) => [[eave[i][0], EAVE - 0.02, eave[i][1]], p]).filter((_, i) => (i > 4 && i < 9) || i > 13)) // prettier-ignore
  solid(f, -L, L, MID - R0, MID + R0 - 0.1)
  for (const s of [-1, 1]) round(f, s * L, MID, R0 - 0.1)
  solid(f, -1.8, 1.8, -0.6, 0.12)
  solid(f, 2.86, 5.9, -0.24, 0.5)
  solid(f, RULER.u - 0.32, RULER.u + 0.32, 0.12, 0.5)
  for (const s of [-1, 1]) for (const v of [0.34, MID * 2 - 0.05]) round(f, s * 2.2, v, 0.16)
  vol(f, -L - 2.6, L + 2.6, MID - R0, MID + R0, 0, EAVE + 0.3)
  vol(f, -L - 1.6, L + 1.6, MID - 1.7, MID + 1.7, EAVE + 0.3, RIDGE)
  vol(f, -L, L, MID - 0.6, MID + 0.6, RIDGE, RIDGE + 0.9)
  stall(
    'science',
    'Science Fair',
    f,
    [0, 0.05],
    [0, 1.6],
    [-L - 2.6, L + 2.6, MID - R0, 0.1, EAVE],
    {
      over: [
        [-L - 1.7, L + 1.7, MID - 1.8, MID + 1.8, RIDGE, EAVE],
        [-L, L, MID - 0.7, MID + 0.7, RIDGE + 1.1, RIDGE],
        [-2.2, 2.2, 0.1, 0.5, 3.5, 2.6],
        // the ruler, the seedlings and the board are the tent's as well
        [RULER.u - 0.43, RULER.u + 0.43, 0.08, 0.56, RULER.high, 0.01],
        [2.86, 5.9, -0.14, 0.42, 1.6, 0.01],
        [2.15, 3.05, 0.6, 1.4, 1.2, 0.01],
      ],
      ...{ dw: 1.9, dh: 2.3 },
    },
  )
  out.keepers.science = f.w(-1.75, 1.35)
  out.serve.science = f.w(-1.8, 2.75)
  for (const [s, c] of [
    [-1, FAIR.blue],
    [1, FAIR.red],
  ]) {
    const [u, v] = f.w(s * (L + 0.05), MID)
    flag(town, u, RIDGE + 0.5, v, { h: 1.5, long: 1.35, wide: 0.56, c, d: FAIR.cream, ink: c === FAIR.blue ? FAIR.blueI : FAIR.redI, late: s }) // prettier-ignore
  }
}

/** The glass along the ridge: upright panes on both sides, and a roof of them. */
function glass(k) {
  const w = 0.62,
    y0 = RIDGE - 0.16,
    y1 = RIDGE + 0.42,
    y2 = RIDGE + 0.86,
    frame = { c: '#fffaf0', ink: INK, w: 0.75 },
    n = 7,
    x0 = -L + 0.12,
    s = (-2 * x0) / n
  k.push().move(0, 0, MID)
  k.box(0, y0, 0, -2 * x0 + 0.1, 0.16, w * 2 + 0.1, frame)
  k.push().ry(Math.PI / 2) // prettier-ignore
  k.slab([[-w, y0 + 0.1], [w, y0 + 0.1], [w, y1], [0, y2], [-w, y1]], x0, -x0, { c: GLASS, ink: INK, edge: 0.6 }) // prettier-ignore
  k.pop()
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * s
    for (const e of [-1, 1]) {
      k.box(x, y0 + 0.1, e * w, 0.07, y1 - y0 - 0.1, 0.07, { ...frame, edge: 0, w: 0.5 })
      k.rod([x, y1, e * w], [x, y2, 0], 0.035, 4, { ...frame, w: 0.5 })
      if (i === n) continue
      // where the sky shows in it
      k.solid([[x + s * 0.2, y1 + 0.05, e * (w - 0.05)], [x + s * 0.42, y1 + 0.05, e * (w - 0.05)], [x + s * 0.8, y2 - 0.08, e * 0.1], [x + s * 0.58, y2 - 0.08, e * 0.1]].map(([u, v, t]) => [u, v + 0.02, t + e * 0.02]), [e > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]], { flat: 1, c: '#ffffff' }) // prettier-ignore
    }
  }
  for (const e of [-1, 1]) k.box(0, y1 - 0.03, e * w, -2 * x0 + 0.14, 0.08, 0.1, { ...frame, edge: 0, w: 0.6 }) // prettier-ignore
  k.box(0, y2 - 0.05, 0, -2 * x0 + 0.2, 0.1, 0.12, { ...frame, edge: 0, w: 0.6 })
  k.pop()
  for (const e of [-1, 1]) k.cyl(e * L, RIDGE - 0.1, MID, 0.74, 0.5, 0.18, 14, { ...frame, tc: '#e6f4fa' }) // prettier-ignore
  for (const e of [-1, 1]) finial(k, e * (L + 0.05), RIDGE + 0.16, MID, 0.85)
}

/** Its marks are true: seven numbers, and eight equal parts to each. */
function ruler(k, { paint }) {
  const { u, v, high, n, w } = RULER,
    one = (high - 0.3) / n
  k.push().move(u, 0, v)
  k.box(0, 0, 0, w + 0.3, 0.2, 0.46, { c: C.woodD, ink: C.woodI })
  k.box(0, 0.12, 0, w, high - 0.12, 0.13, { c: '#f0c070', ink: C.woodI, tc: '#f8dca0' })
  for (const e of [-1, 1]) {
    k.push()
    if (e < 0) k.ry(Math.PI)
    for (let i = 0; i <= n * 8; i++) {
      const y = 0.2 + (i * one) / 8,
        d = i % 8 === 0 ? 0.3 : i % 4 === 0 ? 0.21 : i % 2 === 0 ? 0.15 : 0.1
      k.seg([w / 2 - 0.02, y, 0.07], [w / 2 - d, y, 0.07], C.woodI, i % 8 ? 0.45 : 0.9)
    }
    for (let i = 1; i <= n; i++)
      paint(k, -0.1, 0.2 + i * one - 0.02, 0.074, 0.3, 0.36, (c, w, h) => {
        c.fillStyle = FAIR.redI
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = `700 ${h * 0.9}px Fredoka, "Trebuchet MS", sans-serif`
        c.fillText(String(i), w / 2, h * 0.54)
      })
    k.pop()
  }
  k.box(0, high, 0, w + 0.08, 0.1, 0.2, { c: FAIR.brass, ink: FAIR.brassI, w: 0.8 })
  k.pop()
}

/** Seven pots on a low bench, each with a seedling of its own height, and the ribbon on the tallest. */
function seedlings(k) {
  k.push().move(4.38, 0, 0.14)
  const wood = { c: C.woodL, ink: C.woodI, w: 0.8 },
    best = SEEDLINGS.indexOf(Math.max(...SEEDLINGS))
  k.box(0, 0.36, 0, 2.96, 0.09, 0.5, wood)
  for (const s of [-1.3, 0, 1.3]) k.box(s, 0, 0, 0.12, 0.36, 0.42, { ...wood, edge: 0 })
  SEEDLINGS.forEach((h, i) => {
    k.push().move(-1.23 + i * 0.41, 0.45, 0)
    k.lathe(0, 0, 0, [[0.1, 0], [0.145, 0.2], [0.17, 0.2], [0.17, 0.27], [0.12, 0.27]], 10, { c: C.brickL, ink: C.brickI, w: 0.75 }) // prettier-ignore
    k.rod([0, 0.25, 0], [0.01, 0.27 + h, 0], 0.022, 5, { c: '#4f9f57', ink: C.leafI, w: 0.55 })
    const pairs = Math.round(h / 0.17)
    for (let j = 0; j < pairs; j++) {
      const y = 0.27 + (h * (j + 1)) / pairs,
        w = 0.15 - 0.012 * j
      for (const s of [-1, 1]) {
        k.push().move(0, y, 0).ry(j % 2 ? 0.8 : 0).rz(s * 0.45) // prettier-ignore
        k.ball(s * w * 0.75, 0, 0, w * 0.62, { c: j % 2 ? C.leaf : C.leafL, ink: C.leafI, n: 7, m: 4, sy: 0.36, sz: 0.62, w: 0.55 }) // prettier-ignore
        k.pop()
      }
    }
    if (i === best) ribbon(k, 0, 0.1, 0.17)
    k.pop()
  })
  k.pop()
}
/** A blue ribbon: a rosette with two tails. */
export function ribbon(k, x, y, z, s = 1) {
  k.push().move(x, y, z).size(s)
  for (const e of [-1, 1]) k.slab([[e * 0.01, 0], [e * 0.07, 0], [e * 0.1, -0.2], [e * 0.055, -0.17], [e * 0.02, -0.21]], 0, 0.012, { c: FAIR.blueD, ink: INK, edge: 0, w: 0.5 }) // prettier-ignore
  k.push().rx(Math.PI / 2)
  k.cyl(0, 0.012, 0, 0.115, 0.115, 0.03, 10, { c: FAIR.blue, ink: INK, w: 0.6 })
  k.cyl(0, 0.04, 0, 0.055, 0.055, 0.012, 8, { c: FAIR.cream, ink: INK, w: 0.4 })
  k.pop()
  k.pop()
}

/** What shows inside: a bench with a pot on it, and a tape on the wall. */
function bench(k) {
  k.face(rrect(1.2, 0.12, 0.02, 1, 0.3, 0.86), 0.003, '#d39351')
  k.path(rrect(1.2, 0.12, 0.02, 1, 0.3, 0.86).map((p) => [...p, 0.005]), C.woodI, 0.5, true) // prettier-ignore
  k.face(
    [
      [0.12, 0.93],
      [0.4, 0.93],
      [0.46, 1.2],
      [0.06, 1.2],
    ],
    0.004,
    '#dd7a59',
  )
  k.seg([0.26, 1.2, 0.006], [0.26, 1.62, 0.006], '#6fbb63', 1.6)
  for (const [y, s] of [[1.38, 1], [1.5, -1], [1.62, 1]]) k.face([[0.26, y], [0.26 + s * 0.12, y + 0.12], [0.26 + s * 0.26, y + 0.12], [0.26 + s * 0.15, y]], 0.005, '#8fd077') // prettier-ignore
}
