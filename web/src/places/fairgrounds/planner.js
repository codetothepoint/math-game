import { TENT } from './land.js'
import { finial, front, guys, nameOn, ringOf, roof, valance, walls } from './canvas.js'
import { flag } from './live.js'
import { FAIR, chalk } from './parts.js'
// Festival Planner (specs/design/world-04/fairgrounds/fourfair.md §3): the tallest of the four, round, in butter yellow and cream, with a
// second roof on top of the first.

const LOOK = { rim: FAIR.yellowD, ink: FAIR.yellowI, c: FAIR.cream, t: '#7a3c05' },
  COLS = [FAIR.yellow, FAIR.cream],
  INK = FAIR.yellowI
/** How far its middle lies behind its front, and how wide its lower roof is. */
const MID = -4.85,
  R0 = 4.55,
  N = 14

export function buildPlanner(town, R) {
  const { out, zone, put, spotFrame, stall, vol, round, solid, aboard, rear, apart } = town,
    k = zone(),
    { x, z, a } = TENT.planner,
    f = spotFrame(x, z, a),
    eave = ringOf(R0, N, MID),
    [EAVE, RING, UPPER, TOP] = [2.95, 5.35, 6.1, 9.15]
  put(f, () => {
    const wall = ringOf(R0 - 0.28, N, MID)
    walls(k, { line: wall, y: EAVE, cols: COLS, ink: INK, skip: (i) => i === 0 })
    roof(k, { eave, y: EAVE, ridge: (i) => { const [u, v] = ringOf(1.5, N, MID)[i]; return [u, RING, v] }, cols: COLS, ink: INK, swoop: 1.5, dip: 0.1 }) // prettier-ignore
    valance(k, { eave, y: EAVE, cols: [FAIR.cream, FAIR.yellow], ink: INK, drop: 0.46 })
    // between the two roofs the light comes in
    const drum = ringOf(1.42, N, MID)
    walls(k, { line: drum.map(([u, v]) => [u, v]), y: UPPER, cols: ['#ffe9a0', '#fff6d6'], ink: INK, each: 1, out: 0 }) // prettier-ignore
    const top = ringOf(2.15, N, MID)
    roof(k, { eave: top, y: UPPER, ridge: () => [0, TOP, MID], cols: COLS, ink: INK, swoop: 1.75, dip: 0.06 }) // prettier-ignore
    valance(k, { eave: top, y: UPPER, cols: [FAIR.cream, FAIR.yellow], ink: INK, each: 1, drop: 0.36 }) // prettier-ignore
    finial(k, 0, TOP, MID, 1.1)
    front(town, k, R, 'planner', {
      ...{ W: 3.7, H: 2.86, w: 2.1, h: 2.4, deep: 0.85, cols: [FAIR.cream, FAIR.yellow], ink: INK },
      trim: FAIR.red,
      inside: clock,
    })
    nameOn(town, k, 'Festival Planner', { v: 0.34, u: 2.62, y: 3.2, w: 4.9, h: 0.86, look: LOOK, c: FAIR.yellow, ink: INK }) // prettier-ignore
    apart(() =>
      rear(
        k,
        -MID + R0 - 0.2,
        (k) =>
        nameOn(town, k, 'Festival Planner', { v: 0.5, u: 2.62, y: 1.9, w: 4.9, h: 0.86, look: LOOK, c: FAIR.yellow, ink: INK }), // prettier-ignore
      ),
    )
  })
  aboard(k, ...f.w(2.3, 0.96), f.a - 0.15, chalk(['25 min', '+ 35 min', '= 1 h']))
  drum(k, f.w(3.44, -0.12))
  out.solids.push({ x: f.w(3.44, -0.12)[0], z: f.w(3.44, -0.12)[1], r: 0.62, of: f })

  const pegs = ringOf(R0 + 0.9, N, MID).map((p, i) => [[eave[i][0], EAVE - 0.02, eave[i][1]], p])
  guys(town, f, pegs.filter((_, i) => i > 2 && i < N - 1 && i !== N / 2 && i !== N / 2 + 1)) // prettier-ignore
  round(f, 0, MID, R0 - 0.1)
  solid(f, -1.95, 1.95, -1.2, 0.12)
  for (const s of [-1, 1]) for (const v of [0.34, MID * 2 - 0.05]) round(f, s * 2.62, v, 0.16)
  vol(f, -3.9, 3.9, MID - 3.9, MID + 3.9, 0, EAVE + 0.4)
  vol(f, -2.6, 2.6, MID - 2.6, MID + 2.6, EAVE + 0.4, RING)
  vol(f, -1.7, 1.7, MID - 1.7, MID + 1.7, RING, UPPER + 0.8)
  stall('planner', 'Festival Planner', f, [0, 0.05], [0, 1.6], [-4.2, 4.2, MID - 4.2, 0.1, EAVE], {
    over: [
      [-3, 3, MID - 3, MID + 3, RING, EAVE],
      [-2.1, 2.1, MID - 2.1, MID + 2.1, UPPER + 0.7, RING],
      [-1, 1, MID - 1, MID + 1, TOP, UPPER + 0.7],
      [-2.6, 2.6, 0.1, 0.5, 3.7, 2.7],
    ],
    ...{ dw: 2, dh: 2.4 },
  })
  out.keepers.planner = f.w(-1.86, 0.62)
  out.serve.planner = f.w(-1.8, 2.25)
  const [u, v] = f.w(0, MID)
  flag(town, u, TOP + 0.3, v, { h: 1.7, long: 1.9, wide: 0.74, c: FAIR.red, d: FAIR.yellow, ink: FAIR.redI }) // prettier-ignore
}

/** What shows inside: a big clock, and a stage with its curtain. */
function clock(k) {
  const disc = (r, n = 18, x = 0.38, y = 1.5) =>
    Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r]) // prettier-ignore
  k.face(disc(0.4), 0.004, FAIR.brass)
  k.face(disc(0.33), 0.007, FAIR.cream)
  k.path(disc(0.4).map((p) => [...p, 0.009]), FAIR.brassI, 0.6, true) // prettier-ignore
  for (let i = 0; i < 12; i++) {
    const [c, s] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)]
    k.seg([0.38 + c * 0.26, 1.5 + s * 0.26, 0.01], [0.38 + c * 0.31, 1.5 + s * 0.31, 0.01], FAIR.brassI, 0.5) // prettier-ignore
  }
  k.seg([0.38, 1.5, 0.012], [0.38, 1.74, 0.012], FAIR.ink, 0.9)
  k.seg([0.38, 1.5, 0.012], [0.53, 1.42, 0.012], FAIR.red, 1.1)
}
/** A big drum on its side, that the parade begins with. */
function drum(k, [x, z]) {
  k.push().move(x, 0, z)
  k.cyl(0, 0, 0, 0.56, 0.56, 0.74, 18, { c: FAIR.red, ink: FAIR.redI, tc: '#fffaf0' })
  for (const y of [0, 0.66]) k.cyl(0, y, 0, 0.6, 0.6, 0.1, 18, { c: FAIR.yellow, ink: FAIR.yellowI, tc: '#fffaf0', w: 0.7 }) // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const at = (t, y) => [Math.sin(t) * 0.575, y, Math.cos(t) * 0.575],
      t = (i / 9) * 6.283
    k.seg(at(t, 0.1), at(t + 0.35, 0.66), '#fffaf0', 1)
    k.seg(at(t + 0.35, 0.66), at(t + 0.698, 0.1), '#fffaf0', 1)
  }
  k.rod([-0.34, 0.79, 0.1], [0.3, 0.79, -0.14], 0.03, 6, { c: C_WOOD, ink: FAIR.ink, w: 0.6 })
  k.ball(0.33, 0.83, -0.15, 0.09, { c: FAIR.cream, ink: FAIR.ink, n: 8, m: 5, w: 0.7 })
  k.pop()
}
const C_WOOD = '#d39351'
