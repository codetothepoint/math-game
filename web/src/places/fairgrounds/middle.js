import { disc } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { BAND_STAND, RAMP_ENDS } from './land.js'
import { finial, ringOf, roof, valance } from './canvas.js'
import { flag } from './live.js'
import { FAIR } from './parts.js'
import { band } from './answers.js'
// The bandstand on the round floor (specs/design/world-04/fairgrounds/fourfair.md §3): eight posts, a roof of red and cream, a ramp of
// 1 in 12 as wide as a cart needs, and a hare and a badger who play on it.

const N = 8,
  { x: X, z: Z, r: R0, up: UP, ramp } = BAND_STAND,
  /** How far it is turned, so that the ramp comes up through the middle of one side. */
  TURN = Math.PI / 2 - ramp.way,
  EAVE = UP + 3.3,
  TOP = UP + 4.95

export function buildMiddle(town) {
  const { zone, out, slim } = town,
    k = zone(),
    white = { c: '#fffaf0', ink: FAIR.redI },
    // its corners, going round from the side the ramp is on
    corner = (r) => ringOf(r, N)
  k.push().move(X, 0, Z).ry(TURN)
  const edge = (r) => corner(r).map(([u, v]) => [u, v])
  k.plate(edge(R0 / Math.cos(Math.PI / N) - 0.02), 0, UP - 0.07, { c: FAIR.red, ink: FAIR.redI })
  k.plate(edge(R0 / Math.cos(Math.PI / N) + 0.06), UP - 0.07, UP, { c: '#e6bd84', sc: '#fffaf0', ink: C.woodI }) // prettier-ignore
  for (let i = -5; i <= 5; i++) {
    const u = i * 0.34,
      v = Math.sqrt(Math.max(0, (R0 + 0.02) ** 2 - u * u))
    k.seg([u, UP + 0.006, -v], [u, UP + 0.006, v], '#b5824a', 0.5)
  }
  // posts at the corners, and a low rail between them but not at the ramp
  const at = corner(R0 + 0.02)
  at.forEach(([u, v], i) => {
    slim.push().move(X, 0, Z).ry(TURN) // prettier-ignore
    slim.cyl(u, UP, v, 0.085, 0.07, EAVE - UP, 8, { c: i % 2 ? '#fffaf0' : FAIR.teal, ink: i % 2 ? FAIR.redI : FAIR.tealI, rim: 0, w: 0.8 }) // prettier-ignore
    slim.cyl(u, UP, v, 0.12, 0.12, 0.12, 8, { ...white, w: 0.7 })
    slim.pop()
    const [p, q] = at[(i + 1) % N]
    if (i === 0) return
    for (const y of [0.2, 0.62]) k.rod([u, UP + y, v], [p, UP + y, q], 0.04, 5, { ...white, w: 0.65 }) // prettier-ignore
    for (let j = 1; j < 5; j++) {
      const t = j / 5
      k.cyl(u + (p - u) * t, UP + 0.2, v + (q - v) * t, 0.026, 0.026, 0.42, 5, { ...white, w: 0.5, rim: 0 }) // prettier-ignore
    }
  })
  const eave = corner(R0 + 0.38)
  roof(k, { eave, y: EAVE, ridge: () => [0, TOP, 0], cols: [FAIR.red, FAIR.cream], ink: FAIR.redI, swoop: 1.45, dip: 0.07 }) // prettier-ignore
  valance(k, { eave, y: EAVE, cols: [FAIR.cream, FAIR.red], ink: FAIR.redI, each: 3, drop: 0.3 })
  finial(k, 0, TOP, 0, 0.9)
  k.pop()
  slope(k)
  flag(town, X, TOP + 0.28, Z, { h: 0.9, long: 0.95, wide: 0.42, c: FAIR.teal, d: FAIR.yellow, ink: FAIR.tealI, late: 1 }) // prettier-ignore

  /* ---- solid: the rail all round, and the edges of the ramp ---- */
  const turned = ([u, v]) => [
    X + u * Math.cos(TURN) + v * Math.sin(TURN),
    Z - u * Math.sin(TURN) + v * Math.cos(TURN),
  ]
  for (let i = 1; i < N; i++) {
    const [a, b] = [turned(at[i]), turned(at[(i + 1) % N])]
    out.solids.push({
      ...{
        x: (a[0] + b[0]) / 2,
        z: (a[1] + b[1]) / 2,
        w: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
      },
      ...{ d: 0.07, a: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), of: BAND_STAND },
    })
  }
  const [a, b] = RAMP_ENDS,
    way = ramp.way,
    long = Math.hypot(b[0] - a[0], b[1] - a[1])
  for (const s of [-1, 1])
    out.solids.push({
      x: (a[0] + b[0]) / 2 - Math.sin(way) * s * (ramp.w + 0.04),
      z: (a[1] + b[1]) / 2 + Math.cos(way) * s * (ramp.w + 0.04),
      ...{ w: long / 2, d: 0.05, a: -way, of: BAND_STAND },
    })
  out.shades.push({ x: X, z: Z, w: R0, d: R0, a: TURN, y0: EAVE, y1: EAVE + 0.8 })
  players(town)
}

/** The ramp: boards, a low edge on each side that a wheel can't go over, and a mark along both. */
function slope(k) {
  const { w, long, way } = ramp,
    [[x0, z0]] = RAMP_ENDS
  // here x runs down the ramp, from the boards' edge to the ground
  k.push().move(x0, 0, z0).ry(-way) // prettier-ignore
  const p = [[0, 0, -w], [long, 0.014, -w], [0, UP + 0.005, -w], [0, 0, w], [long, 0.014, w], [0, UP + 0.005, w]] // prettier-ignore
  k.solid(p, [[0, 2, 1], [3, 4, 5], [2, 5, 4, 1], [0, 3, 5, 2]], { c: (i) => (i === 2 ? '#e6bd84' : FAIR.red), ink: C.woodI, w: 0.7 }) // prettier-ignore
  const y = (u) => UP * (1 - u / long)
  for (let u = 0.3; u < long - 0.1; u += 0.3) k.seg([u, y(u) + 0.02, -w], [u, y(u) + 0.02, w], '#b5824a', 0.5) // prettier-ignore
  for (const s of [-1, 1]) {
    const [i, o] = [s * (w - 0.02), s * (w + 0.1)],
      lift = 0.13
    k.solid(
      [[-0.05, 0, i], [long + 0.12, 0, i], [long + 0.12, lift, i], [-0.05, UP + lift, i], [-0.05, 0, o], [long + 0.12, 0, o], [long + 0.12, lift, o], [-0.05, UP + lift, o]], // prettier-ignore
      s > 0 ? [[3, 2, 1, 0], [4, 5, 6, 7], [3, 7, 6, 2], [1, 2, 6, 5], [0, 4, 7, 3]] : [[0, 1, 2, 3], [7, 6, 5, 4], [2, 6, 7, 3], [5, 6, 2, 1], [3, 7, 4, 0]], // prettier-ignore
      { c: '#fffaf0', ink: FAIR.redI, edge: 0.4, w: 0.75 },
    )
  }
  k.pop()
}

/** A hare with a fiddle and a badger with a horn as big as itself. Whoever comes up has the rest of the boards. */
function players(town) {
  const { live, out } = town,
    // they sit along the east side, half turned to the floor, clear of whoever comes up the ramp
    spots = [
      { x: X + 0.99, z: Z + 0.64, a: 0.8 },
      { x: X + 1.13, z: Z - 0.62, a: 0.9 },
    ]
  for (const { x, z } of spots) out.solids.push({ x, z, r: 0.4, of: BAND_STAND })
  const joy = band(town, spots, UP)
  hare(live, spots[0], joy)
  badger(live, spots[1], joy)
}
const eyes = (k, x, y, z, ink) => {
  for (const s of [-1, 1]) {
    k.ball(s * x, y, z, 0.034, { c: '#231512', ink, n: 7, m: 5, w: 0.3 })
    k.ball(s * x + 0.01, y + 0.013, z + 0.026, 0.01, { c: '#ffffff', ink: '#ffffff', n: 5, m: 3, w: 0 }) // prettier-ignore
  }
}
const stool = (k) => {
  k.cyl(0, 0.24, 0, 0.2, 0.2, 0.06, 12, { c: FAIR.yellow, ink: FAIR.yellowI, w: 0.7 })
  for (let i = 0; i < 3; i++) k.rod([Math.sin(i * 2.094) * 0.17, 0, Math.cos(i * 2.094) * 0.17], [Math.sin(i * 2.094) * 0.11, 0.25, Math.cos(i * 2.094) * 0.11], 0.025, 5, { c: C.wood, ink: C.woodI, w: 0.6 }) // prettier-ignore
}
/** They are as big as a child. */
const BIG = 1.3
function hare(live, { x, z, a }, joy) {
  const fur = { c: '#c98f5c', ink: '#4f2a12', w: 0.8 },
    pale = { c: '#fff0dc', ink: '#4f2a12', w: 0.6 },
    all = live.hold(x, UP, z, a)
  all.scale.setScalar(BIG)
  live.add((k) => {
    stool(k)
    // its feet, and a red waistcoat
    for (const s of [-1, 1]) {
      k.rod([s * 0.1, 0.36, 0.06], [s * 0.13, 0.3, 0.26], 0.075, 7, fur)
      k.rod([s * 0.13, 0.3, 0.26], [s * 0.13, 0.06, 0.27], 0.055, 7, fur)
      k.ball(s * 0.13, 0.05, 0.34, 0.075, { ...fur, n: 8, m: 5, sz: 1.7, sy: 0.7 })
    }
  }, all)
  const body = live.add((k) => {
    k.soft(0, 0.2, 0, 0.18, 0.25, 0.15, 0.85, { ...fur, n: 12, m: 8, at: (_, y, v) => (v > 0.45 && y < 0.7 ? '#fff0dc' : y > -0.5 && y < 0.75 ? FAIR.red : '#c98f5c') }) // prettier-ignore
    k.push().move(0, 0.56, 0.02)
    k.soft(0, 0, 0, 0.15, 0.14, 0.15, 0.9, { ...fur, n: 12, m: 8 })
    k.soft(0, -0.05, 0.12, 0.08, 0.06, 0.07, 0.9, { ...pale, n: 8, m: 6 })
    k.ball(0, -0.02, 0.19, 0.022, { c: '#e08a8a', ink: '#4f2a12', n: 6, m: 4, w: 0.4 })
    eyes(k, 0.085, 0.03, 0.12, '#4f2a12')
    k.pop()
    // the fiddle under its chin
    k.push().move(0.12, 0.42, 0.16).ry(0.85).rz(-0.15) // prettier-ignore
    k.push().rx(-1.25)
    k.slab(disc(0.085, 12, 0.06, 0), 0, 0.05, { c: '#a8502a', ink: '#3f1a0a', edge: 0, w: 0.6 })
    k.slab(disc(0.068, 12, 0.19, 0), 0, 0.05, { c: '#a8502a', ink: '#3f1a0a', edge: 0, w: 0.6 })
    k.box(0.36, -0.018, 0.03, 0.24, 0.036, 0.03, { c: '#4a2318', ink: '#2a120a', w: 0.4, edge: 0 })
    k.pop()
    k.pop()
    k.tube([[0.16, 0.34, 0.02], [0.28, 0.24, 0.16], [0.34, 0.36, 0.34]], 0.045, 6, { ...fur, w: 0.6 }) // prettier-ignore
  }, all)
  body.position.y = 0.3
  const ears = [-1, 1].map((s) => {
    const e = live.add((k) => {
      k.ball(0, 0.19, 0, 0.055, { ...fur, n: 8, m: 7, sy: 3.7, sz: 0.55 })
      k.ball(0, 0.19, 0.018, 0.034, { c: '#f2b8a8', ink: '#4f2a12', n: 7, m: 6, sy: 3.9, sz: 0.4, w: 0 }) // prettier-ignore
    }, body)
    e.position.set(s * 0.07, 0.67, -0.01)
    return e
  })
  const bow = live.add((k) => {
    k.tube([[0, 0, 0], [-0.08, -0.1, 0.12], [0.02, -0.02, 0.24]], 0.045, 6, { ...fur, w: 0.6 }) // prettier-ignore
    k.rod([-0.12, 0.02, 0.22], [0.5, 0.06, 0.26], 0.012, 4, { c: '#5a3018', ink: '#2a120a', w: 0.45 }) // prettier-ignore
    k.seg([-0.12, -0.02, 0.23], [0.5, 0.025, 0.27], '#fff6e0', 0.7)
  }, body)
  bow.position.set(-0.15, 0.36, 0.02)
  let fast = 0
  live.moves((t, dt) => {
    // in a flourish it bows twice as fast, leans back and all but leaves its stool
    const j = joy(),
      b = Math.sin((t + (fast += j * dt * 1.4)) * 5.2)
    bow.position.x = -0.15 + b * (0.07 + j * 0.05)
    bow.rotation.z = b * 0.1
    body.rotation.z = Math.sin(t * 2.6) * 0.07
    body.rotation.y = Math.sin(t * 1.3) * 0.12
    body.rotation.x = -j * 0.22
    body.position.y = 0.3 + Math.abs(b) * (0.012 + j * 0.05) + j * 0.05
    ears.forEach((e, i) => {
      e.rotation.z = (i ? -1 : 1) * 0.13 - Math.sin(t * 2.6 - 0.6) * 0.16
      e.rotation.x = -0.12 + Math.sin(t * 5.2 - 0.8) * 0.07
    })
  })
}
function badger(live, { x, z, a }, joy) {
  const fur = { c: '#7d7a86', ink: '#2a2630', w: 0.8 },
    dark = { c: '#3c3844', ink: '#17141c', w: 0.7 },
    gold = { c: FAIR.brass, ink: FAIR.brassI, w: 0.75 },
    all = live.hold(x, UP, z, a)
  all.scale.setScalar(BIG)
  live.add((k) => {
    stool(k)
    for (const s of [-1, 1]) {
      k.rod([s * 0.12, 0.36, 0.05], [s * 0.17, 0.28, 0.25], 0.09, 7, dark)
      k.rod([s * 0.17, 0.28, 0.25], [s * 0.17, 0.07, 0.26], 0.07, 7, dark)
      k.ball(s * 0.17, 0.06, 0.31, 0.08, { ...dark, n: 8, m: 5, sz: 1.35, sy: 0.75 })
    }
  }, all)
  const body = live.add((k) => {
    k.soft(0, 0.2, 0, 0.235, 0.26, 0.19, 0.85, { ...fur, n: 12, m: 8, at: (_, y, v) => (y > -0.55 && y < 0.7 ? (v > 0.55 && y < 0.6 ? '#fffaf0' : FAIR.teal) : '#7d7a86') }) // prettier-ignore
    k.push().move(0, 0.56, 0.02)
    // white, with two dark stripes over its eyes
    k.soft(0, 0, 0, 0.17, 0.15, 0.17, 0.88, { c: '#fffaf0', ink: '#2a2630', w: 0.8, n: 14, m: 8, at: (u) => (Math.abs(u) > 0.28 && Math.abs(u) < 0.72 ? '#3c3844' : '#fffaf0') }) // prettier-ignore
    k.soft(0, -0.05, 0.15, 0.085, 0.07, 0.1, 0.9, {
      c: '#fffaf0',
      ink: '#2a2630',
      n: 9,
      m: 6,
      w: 0.6,
    })
    k.ball(0, -0.03, 0.25, 0.032, { c: '#231512', ink: '#120a08', n: 6, m: 4, w: 0.4 })
    eyes(k, 0.085, 0.045, 0.15, '#17141c')
    for (const s of [-1, 1]) k.ball(s * 0.14, 0.12, -0.03, 0.05, { ...dark, n: 8, m: 5 })
    k.pop()
    for (const s of [-1, 1]) k.tube([[s * 0.2, 0.36, 0], [s * 0.29, 0.2, 0.14], [s * 0.12, 0.24, 0.29]], 0.06, 6, { ...fur, w: 0.6 }) // prettier-ignore
  }, all)
  body.position.y = 0.3
  // the horn goes round in front of it, up past its ear, and opens over its head
  const horn = live.add((k) => {
    const loop = Array.from({ length: 13 }, (_, i) => {
      const t = -1.9 + (i / 12) * 5.6
      return [0.05 + Math.cos(t) * 0.17, 0.12 + Math.sin(t) * 0.2, 0.3]
    })
    k.tube(loop, 0.035, 6, { ...gold, w: 0.6 })
    k.tube([[0.05, 0.3, 0.32], [0.02, 0.42, 0.3], [0, 0.49, 0.26]], 0.022, 5, { ...gold, w: 0.5 }) // prettier-ignore
    k.push().move(-0.13, 0.12, 0.3).rz(0.16).rx(0.1) // prettier-ignore
    k.lathe(0, 0, 0, [[0.05, 0], [0.065, 0.3], [0.1, 0.52], [0.19, 0.68], [0.32, 0.76]], 16, gold) // prettier-ignore
    k.push().move(0, 0.762, 0)
    k.floor(disc(0.27, 16), 0.004, '#a8761c')
    k.floor(disc(0.13, 12), 0.008, '#6e4606')
    k.pop()
    k.pop()
  }, body)
  live.moves((t) => {
    const b = Math.max(0, Math.sin(t * 2.6))
    body.rotation.z = Math.sin(t * 1.3 + 0.5) * 0.06
    // and the horn goes up in the air
    const j = joy()
    body.rotation.x = -b * 0.05 - j * 0.3
    body.position.y = 0.3 + j * 0.06
    horn.scale.setScalar(1 + b * 0.04 + j * 0.12)
    horn.rotation.z = Math.sin(t * 2.6) * 0.03
  })
}
