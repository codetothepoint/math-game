import { C } from '../town/parts.js'
import { sides } from '../town/curves.js'
import {
  APRONS,
  BEYOND,
  FLOOR,
  LANDING,
  LANES,
  SPOTS,
  TENT,
  THRESHOLDS,
  WAYS,
  arcOf,
  bank,
  farBank,
} from './land.js'
import { makeNet } from './lay.js'
import { FAIR, fill, rule, tileRound } from './parts.js'
// The ground of Fourfair: mown grass in two greens on both sides of the river, the six lanes with a measure along their edges, the other
// ways, and the round floor in the middle (specs/design/world-04/fairgrounds/fourfair.md §3). It is level: one thing lies on another only
// in the drawing.
const TAU = Math.PI * 2
/** Flat things lie in this order, a hair apart. */
export const Y = { grass: -0.03, mown: -0.024, sand: -0.006, tape: 0.002, floor: 0.008 }

/** What is laid on the net: what lies past it runs on in straight pieces. */
const NET = { x0: -46, z0: -40, x1: 46, z1: 40 }
/** The measure along the lanes: a mark at every step, a longer one at every third, and how wide the band is that they are on. */
export const TAPE = { step: 0.5, long: 3, wide: 0.36 }

/** All the ways as they lie: the outlines, and for each its band with its marks. Worked out once, however often the town is opened. */
let laid
export const lay = () => (laid ??= layAll())
function layAll() {
  const net = makeNet(NET)
  for (const { x, z, r } of Object.values(APRONS)) net.disc(x, z, r)
  net.disc(0, 0, FLOOR.ring)
  for (const { line, w } of LANES) net.way(line, w)
  const lanes = net.copy()
  for (const { line, w } of [...WAYS, ...THRESHOLDS]) net.way(line, w)
  net.disc(SPOTS.ring.x, SPOTS.ring.z, SPOTS.ring.r + 0.55)
  return net.edges().map((line) => {
    // on the lanes' own edge the band is as wide as it gets, and where another way comes in it runs out to nothing
    const wide = line.map((p) => {
      const t = Math.max(0, Math.min(1, (0.75 - lanes.at(...p)) / 0.6))
      return TAPE.wide * t * t * (3 - 2 * t)
    })
    const inward = line.map((p, i) => {
      const [a, b] = [line.at(i - 1), line[(i + 1) % line.length]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        s = net.at(p[0] + n[0] * 0.2, p[1] + n[1] * 0.2) < 0 ? 1 : -1
      return [n[0] * s, n[1] * s]
    })
    return { line, wide, inward, marks: measure(line, wide, inward) }
  })
}
/** Where the marks go: evenly along the true length of the line, and once round comes out at a third one. */
function measure(line, wide, inward) {
  const n = line.length,
    first = wide.every((w) => w > TAPE.wide * 0.98) ? 0 : wide.findIndex((w, i) => w > 0.2 && wide.at(i - 1) <= 0.2), // prettier-ignore
    far = [0]
  for (let i = 0; i < n; i++) {
    const [a, b] = [line[(first + i) % n], line[(first + i + 1) % n]]
    far.push(far[i] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  if (first < 0) return []
  const long = far.at(-1),
    m = Math.round(long / TAPE.step / TAPE.long) * TAPE.long,
    marks = []
  for (let k = 0, i = 0; k < m; k++) {
    const d = (long * k) / m
    while (far[i + 1] < d) i++
    const t = (d - far[i]) / (far[i + 1] - far[i]),
      [a, b] = [(first + i) % n, (first + i + 1) % n],
      mix = (p) => [0, 1].map((e) => p[a][e] * (1 - t) + p[b][e] * t)
    if (Math.min(wide[a], wide[b]) < TAPE.wide * 0.9) continue
    marks.push({ p: mix(line), in: mix(inward), long: k % TAPE.long === 0 })
  }
  return marks
}

export function buildGround(town) {
  const k = town.zone()
  green(k)
  mown(k)
  ways(k, town.q)
  floor(k)
}

function green(k) {
  const edge = (u, v, z, face) => {
    k.solid(
      [
        [u, Y.grass, z],
        [u, -1.1, z],
        [v, -1.1, z + 1.5],
        [v, Y.grass, z + 1.5],
      ],
      [face],
      { flat: 1, c: '#c7a06a' },
    )
    // under the landing stage there is no edge to see
    if (u !== bank(z) || Math.abs(z + 0.75 - LANDING.z) > LANDING.w + 0.7)
      k.seg([u, 0, z], [v, 0, z + 1.5], '#5f7f4a', 0.9)
  }
  for (let z = -151.5; z < 151; z += 1.5) {
    const [a, b, f, g] = [bank(z), bank(z + 1.5), farBank(z), farBank(z + 1.5)]
    k.floor([[a, z], [180, z], [180, z + 1.5], [b, z + 1.5]], Y.grass, C.grass) // prettier-ignore
    k.floor([[-180, z], [f, z], [g, z + 1.5], [-180, z + 1.5]], Y.grass, C.grass) // prettier-ignore
    edge(f, g, z, [3, 2, 1, 0])
    edge(a, b, z, [0, 1, 2, 3])
  }
}
/** How far the grass is mown, that way from the middle of the fair. */
const field = (t) => 34 + 0.9 * Math.sin(t * 2 + 1) + 0.5 * Math.sin(t * 3)
export const MOWN = { x: -1, z: -1.5, a: -0.42, wide: 2.4 }
/** How far a place is from where the mown grass ends: less than 0 on it. */
export function farMown(x, z) {
  const [c, s] = [Math.cos(MOWN.a), Math.sin(MOWN.a)],
    [dx, dz] = [x - MOWN.x, z - MOWN.z],
    [u, v] = [(dx * c - dz * s) / 1.06, (dx * s + dz * c) / 0.86]
  return Math.hypot(u, v) - field(Math.atan2(v, u))
}
/** The fair's own grass, mown up and down in stripes. */
function mown(k) {
  const { x, z, a, wide } = MOWN,
    [c, s] = [Math.cos(a), Math.sin(a)],
    out = Array.from({ length: 240 }, (_, i) => {
      const t = (i / 240) * TAU,
        r = field(t)
      return [Math.cos(t) * r * 1.06, Math.sin(t) * r * 0.86]
    }),
    /** How far up and down a stripe goes, at so far across. */
    ends = (u) => {
      let [lo, hi] = [0, 0]
      out.forEach((p, i) => {
        const q = out[(i + 1) % out.length]
        if (p[0] < u === q[0] < u) return
        const v = p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0])
        lo = Math.min(lo, v)
        hi = Math.max(hi, v)
      })
      return [lo, hi]
    },
    put = (u, v) => [x + u * c + v * s, z - u * s + v * c]
  for (let i = -15; i <= 15; i++) {
    const [top, bottom] = [[], []]
    for (let j = 0; j <= 6; j++) {
      const u = (i + j / 6) * wide,
        [lo, hi] = ends(u)
      if (hi - lo < 0.5) continue
      top.push(put(u, lo))
      bottom.push(put(u, hi))
    }
    if (top.length > 2) fill(k, [...top, ...bottom.reverse()], Y.mown, i % 2 ? '#9dd084' : '#afdc95') // prettier-ignore
  }
}

function ways(k, q) {
  const all = lay(),
    inside = (p, [x, z]) => {
      let n = false
      p.forEach(([a, b], i) => {
        const [c, d] = p.at(i - 1)
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) n = !n
      })
      return n
    },
    size = (p) => Math.abs(p.reduce((s, [a, b], i) => s + a * p.at(i - 1)[1] - p.at(i - 1)[0] * b, 0)), // prettier-ignore
    [outer, ...rest] = [...all].sort((a, b) => size(b.line) - size(a.line)),
    holes = rest.filter((o) => inside(outer.line, o.line[0]))
  fill(k, outer.line, Y.sand, FAIR.sand, holes.map((o) => o.line)) // prettier-ignore
  // no line is drawn along the border of the net, nor under the landing stage or a tent
  const onRim = ([x, z]) =>
    x < bank(z) + 0.5 ||
    Object.values(TENT).some((t) => {
      const [u, v] = [x - t.x, z - t.z]
      return (
        u * Math.sin(t.a) + v * Math.cos(t.a) < -0.05 &&
        Math.abs(u * Math.cos(t.a) - v * Math.sin(t.a)) < 4 &&
        Math.hypot(u, v) < 5
      )
    }) ||
    x > NET.x1 - 0.6 ||
    z < NET.z0 + 0.6 ||
    z > NET.z1 - 0.6
  for (const { line, wide, inward, marks } of all) {
    const at = (i, d) => [line[i][0] + inward[i][0] * d, line[i][1] + inward[i][1] * d]
    line.forEach((p, i) => {
      const j = (i + 1) % line.length
      if (onRim(p) || onRim(line[j])) return
      if (wide[i] > 0.01 || wide[j] > 0.01) {
        k.floor([p, line[j], at(j, wide[j]), at(i, wide[i])], Y.tape, FAIR.cream)
        rule(k, [at(i, wide[i]), at(j, wide[j])], Y.tape + 0.003, FAIR.sandL, 0.55)
      }
      rule(k, [p, line[j]], Y.tape + 0.004, wide[i] > 0.1 ? '#a57c48' : FAIR.sandL, 0.75)
    })
    for (const { p, in: n, long } of marks) {
      const d = long ? TAPE.wide - 0.03 : TAPE.wide * 0.5
      rule(k, [p, [p[0] + n[0] * d, p[1] + n[1] * d]], Y.tape + 0.005, long ? FAIR.red : '#7a4a2c', long ? 1.5 : 0.9) // prettier-ignore
    }
  }
  // past the net, the roads run on
  const on = [...WAYS.map(({ line, w }) => ({ w, line: line.filter(({ p }) => p[0] > NET.x1 - 1.2) })), BEYOND] // prettier-ignore
  for (const { line, w } of on) {
    if (line.length < 3) continue
    const [a, b] = sides(line, w)
    fill(k, [...a, ...b.toReversed()], Y.sand, FAIR.sand)
    for (const s of [a, b]) rule(k, s, Y.tape + 0.004, FAIR.sandL, 0.75)
  }
  // a little of what feet and wheels leave in it
  for (const { line, w } of [...LANES, ...WAYS, BEYOND])
    line.forEach(({ p: [x, z] }, i) => {
      if (i % 5 || Math.abs(x) > 60 || Math.hypot(x, z) < FLOOR.ring) return
      const [u, v] = [x + (q() - 0.5) * w * 1.1, z + (q() - 0.5) * w * 1.1],
        s = 0.13 + q() * 0.06
      k.floor([[u - s, v - 0.05], [u + s, v - 0.05], [u + s * 0.8, v + 0.06], [u - s * 0.8, v + 0.06]], Y.sand + 0.003, C.path2) // prettier-ignore
    })
}

/** A yard, laid in the round: 36 stones for its inches, twelve to each of its three feet. */
function floor(k) {
  const { r, stones } = FLOOR,
    joint = '#cf9f62',
    at = (t, d) => [Math.cos(t) * d, Math.sin(t) * d],
    a0 = Math.PI / 2,
    step = TAU / stones,
    // each foot has two tones of its own, by turns
    tones = [['#ffe2b0', '#fbd092'], ['#ffd6b4', '#f7c297'], ['#fdebc0', '#f3dba0']], // prettier-ignore
    y = Y.floor
  tileRound(k, 0, 0, r, y - 0.004)
  for (const d of [0, 0.31]) rule(k, arcOf(0, 0, r + d, 0, TAU, 72).slice(1), y + 0.006, FAIR.ink, 0.6, true) // prettier-ignore
  const [inner, core] = [r * 0.66, r * 0.27]
  const wedge = (a, b, d0, d1, c) => {
    const n = 4,
      p = []
    for (let i = 0; i <= n; i++) p.push(at(a + ((b - a) * i) / n, d1))
    for (let i = n; i >= 0; i--) p.push(at(a + ((b - a) * i) / n, d0))
    fill(k, p, y + 0.003, c)
  }
  for (let i = 0; i < stones; i++) {
    const t = a0 + i * step,
      foot = Math.floor(i / 12)
    wedge(t, t + step, inner, r, tones[foot][i % 2])
    rule(k, [at(t, inner), at(t, r)], y + 0.007, joint, i % 12 ? 0.5 : 1.1)
  }
  for (let i = 0; i < 12; i++) {
    const t = a0 + i * step * 3
    wedge(t, t + step * 3, core, inner, tones[Math.floor(i / 4)][(i + 1) % 2])
    rule(k, [at(t, core), at(t, inner)], y + 0.007, joint, i % 4 ? 0.5 : 1.1)
  }
  for (const d of [inner, core]) rule(k, arcOf(0, 0, d, 0, TAU, 60).slice(1), y + 0.007, joint, 0.8, true) // prettier-ignore
  // and its three feet in the middle
  for (let i = 0; i < 3; i++) {
    const t = a0 + (i * TAU) / 3
    const p = [[0, 0], ...arcOf(0, 0, core * 0.92, t, t + TAU / 3, 12)]
    fill(k, p, y + 0.006, [FAIR.red, FAIR.yellow, FAIR.teal][i])
  }
  rule(k, arcOf(0, 0, core * 0.92, 0, TAU, 40).slice(1), y + 0.012, FAIR.ink, 0.6, true)
  for (let i = 0; i < 3; i++) rule(k, [[0, 0], at(a0 + (i * TAU) / 3, core * 0.92)], y + 0.012, FAIR.ink, 0.6) // prettier-ignore
}
