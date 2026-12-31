import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { PADDOCK, TENT } from './land.js'
import { bare, goat } from './beasts.js'
import { nameOn, pole, roof, valance, walls, guys } from './canvas.js'
import { flag } from './live.js'
import { FAIR, bale, chalk, fence } from './parts.js'
// Paddock Builder (specs/design/world-04/fairgrounds/fourfair.md §3, §4): red and cream, wide and low, and open all along its front, with
// hay in it; and behind it a paddock of 6 squares by 4, with 20 yards of fence round it and six goats inside.

const LOOK = { rim: FAIR.red, ink: FAIR.redI, c: FAIR.cream, t: '#a52c18' },
  COLS = [FAIR.red, FAIR.cream],
  INK = FAIR.redI,
  W = 4.9, // half as wide
  D = 5.7, // from front to back
  EAVE = 2.5,
  RIDGE = 4.05,
  U = 2.6, // where the ridge ends
  MID = -D / 2 + 0.35

const outline = (w, z0, z1) => {
  const p = [],
    n = 7
  for (let i = 0; i < n; i++) p.push([-w + (2 * i * w) / n, z1])
  for (let i = 0; i < 4; i++) p.push([w, z1 + ((z0 - z1) * i) / 4])
  for (let i = 0; i < n; i++) p.push([w - (2 * i * w) / n, z0])
  for (let i = 0; i < 4; i++) p.push([-w, z0 + ((z1 - z0) * i) / 4])
  return p
}

export function buildPaddockBuilder(town) {
  const { out, zone, put, spotFrame, stall, vol, solid, round, aboard, rear, apart } = town,
    k = zone(),
    { x, z, a } = TENT.paddock,
    f = spotFrame(x, z, a),
    [Z0, Z1] = [-D + 0.35, 0.35],
    eave = outline(W, Z0, Z1),
    wall = outline(W - 0.25, Z0 + 0.25, -0.05),
    front = (i) => i < 7
  put(f, () => {
    inside(k, wall)
    walls(k, { line: wall, y: EAVE, cols: COLS, ink: INK, skip: front })
    roof(k, { eave, y: EAVE, ridge: (_, [u]) => { const v = Math.max(-U, Math.min(U, u)); return [v, RIDGE - 0.3 * (1 - (v / U) ** 2), MID] }, cols: COLS, ink: INK, swoop: 1.35, dip: 0.08 }) // prettier-ignore
    valance(k, { eave, y: EAVE, cols: [FAIR.cream, FAIR.red], ink: INK, drop: 0.42 })
    // it is held up along the front by poles
    for (const u of [-W + 0.3, W - 0.3]) pole(k, u, -0.02, EAVE - 0.05, { ball: null })
    nameOn(town, k, 'Paddock Builder', { v: 0.56, u: 2.5, y: 2.86, w: 4.7, h: 0.86, look: LOOK, c: FAIR.red, ink: INK }) // prettier-ignore
    // hay by the ton, on its right
    for (const [u, y, v, t] of [[3.5, 0, 0.62, 0.06], [4.5, 0, 0.6, -0.05], [3.98, 0.46, 0.6, 0.03]]) bale(k, u, y, v, t) // prettier-ignore
    posts(k, -4.05, 0.7)
    apart(() =>
      rear(
        k,
        -Z0,
        (k) =>
        nameOn(town, k, 'Paddock Builder', { v: 0.45, u: 2.5, y: 1.62, w: 4.7, h: 0.86, look: LOOK, c: FAIR.red, ink: INK }), // prettier-ignore
      ),
    )
  })
  aboard(k, ...f.w(-3, 1.3), f.a + 0.25, chalk(['6 × 4', '= 24']))

  const far = outline(W + 0.85, Z0 - 0.85, Z1 + 0.6)
  guys(town, f, far.map((p, i) => [[eave[i][0], EAVE - 0.02, eave[i][1]], p]).filter((_, i) => i > 7 && !(i > 12 && i < 17))) // prettier-ignore
  solid(f, -W + 0.15, W - 0.15, Z0 + 0.15, 0.1)
  solid(f, 2.95, 5, 0.3, 0.92)
  solid(f, -4.62, -3.48, 0.3, 1.1)
  for (const s of [-1, 1]) for (const v of [0.56, Z0 - 0.45]) round(f, s * 2.5, v, 0.16)
  vol(f, -W + 0.2, W - 0.2, Z0, 0, 0, EAVE + 0.2)
  vol(f, -W + 1.2, W - 1.2, Z0 + 1.2, -1, EAVE + 0.2, 3.3)
  vol(f, -U, U, MID - 0.8, MID + 0.8, 3.3, RIDGE)
  stall('paddock', 'Paddock Builder', f, [0, 0.1], [0, 1.75], [-W, W, Z0, 0.2, EAVE], {
    over: [
      [-W + 1, W - 1, MID - 1.7, MID + 1.7, 3.4, EAVE],
      [-U - 0.2, U + 0.2, MID - 0.8, MID + 0.8, RIDGE, 3.4],
      [-2.5, 2.5, 0.2, 0.7, 3.35, 2.4],
      // the hay, the tub of posts and the board before it are the tent's as well
      [2.95, 5, 0.3, 0.92, 0.94, 0.01],
      [-4.55, -3.55, 0.2, 1.15, 1.6, 0.01],
      [-3.45, -2.55, 0.9, 1.7, 1.2, 0.01],
    ],
    // it is open, and the work is done right at the front: nobody goes in further
  })
  out.keepers.paddock = f.w(1.95, 1.4)
  out.serve.paddock = f.w(1.95, 2.8)
  for (const s of [-1, 1]) {
    const [u, v] = f.w(s * U, MID)
    flag(town, u, RIDGE - 0.02, v, { h: 1.15, long: 1.15, wide: 0.48, c: s < 0 ? FAIR.yellow : FAIR.red, d: FAIR.cream, ink: s < 0 ? FAIR.yellowI : FAIR.redI, late: s * 2 }) // prettier-ignore
  }
  yard(town, k)
}

/** What can be seen from in front: straw on the ground, the inside of the canvas, hay, and lengths of fence that wait for a field. */
function inside(k, wall) {
  k.floor(
    [
      [-W + 0.3, -0.05],
      [W - 0.3, -0.05],
      [W - 0.3, -D + 0.6],
      [-W + 0.3, -D + 0.6],
    ],
    0.014,
    '#edcf8f',
  )
  const dark = ['#a83a26', '#d9c6a2']
  let n = 0
  wall.forEach((a, i) => {
    if (i < 7) return
    const b = wall[(i + 1) % wall.length]
    for (let j = 0; j < 2; j++, n++) {
      const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        [p, q] = [at(j / 2), at((j + 1) / 2)],
        pts = [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], EAVE, q[1]], [p[0], EAVE, p[1]]] // prettier-ignore
      k.solid(pts, [[3, 2, 1, 0]], { flat: 1, c: dark[n % 2] }) // prettier-ignore
    }
  })
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4 - j; i++)
      bale(k, -3.5 + (i + j / 2) * 0.96, j * 0.46, -2.0, (i % 2) * 0.05)
  for (let i = 0; i < 3; i++) hurdle(k, 1.5 + i * 0.22, -2.4 + i * 0.22, 1.9)
  // a roll of wire, and a mallet for the posts
  k.push().move(-1.0, 0, -1.3)
  k.cyl(0, 0, 0, 0.4, 0.4, 0.62, 16, { c: '#b9c3c9', ink: '#3b464d', tc: '#dfe6ea' })
  for (const y of [0.16, 0.31, 0.46]) k.path(Array.from({ length: 17 }, (_, i) => [Math.sin(i * 0.3927) * 0.405, y, Math.cos(i * 0.3927) * 0.405]), '#3b464d', 0.45) // prettier-ignore
  k.pop()
}
/** A length of fence that can be carried. */
function hurdle(k, x, z, w) {
  const o = { c: C.woodL, ink: C.woodI, w: 0.7 }
  k.push().move(x, 0, z).rx(-0.12) // prettier-ignore
  for (const s of [0, 0.5, 1]) k.box(s * w, 0, 0, 0.09, 1.15, 0.07, { ...o, edge: 0 })
  for (const y of [0.25, 0.55, 0.88]) k.box(w / 2, y, 0.05, w, 0.12, 0.05, { ...o, edge: 0 })
  k.pop()
}
/** Fence posts in a tub, sharp end up. */
function posts(k, x, z) {
  k.push().move(x, 0, z)
  k.lathe(0, 0, 0, [[0.36, 0], [0.42, 0.3], [0.44, 0.55]], 14, { c: C.wood, ink: C.woodI, bands: [C.wood, '#5f7480'] }) // prettier-ignore
  k.floor(Array.from({ length: 14 }, (_, i) => [Math.cos(i * 0.4488) * 0.38, Math.sin(i * 0.4488) * 0.38]), 0.56, '#5a3518') // prettier-ignore
  for (const [u, v, h, s] of [
    [0, 0, 1.5, 0.05],
    [0.2, 0.08, 1.35, 0.16],
    [-0.2, 0.06, 1.3, -0.16],
    [0.06, -0.2, 1.42, 0.08],
    [-0.1, 0.2, 1.2, -0.1],
  ]) {
    // prettier-ignore
    k.push().move(u, 0.4, v).rz(-s) // prettier-ignore
    k.cyl(0, 0, 0, 0.065, 0.065, h - 0.5, 7, { c: '#fffaf0', ink: C.woodI, w: 0.7, rim: 0 })
    k.cyl(0, h - 0.5, 0, 0.065, 0.005, 0.16, 7, { c: '#fffaf0', ink: C.woodI, w: 0.7, rim: 0 })
    k.pop()
  }
  k.pop()
}

/** The paddock: a square of grass to each yard, by turns lighter and darker, and a post at every one of its 20 yards. */
function yard(town, k) {
  const { x, z, nx, nz, size: s } = PADDOCK,
    { out } = town,
    [x0, z0] = [x - (nx * s) / 2, z - (nz * s) / 2]
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [u, v] = [x0 + i * s, z0 + j * s]
      k.floor([[u, v], [u + s, v], [u + s, v + s], [u, v + s]], -0.012, (i + j) % 2 ? '#b9e08f' : '#9fd07c') // prettier-ignore
    }
  bare(k, x0 + 1.2, z0 + 3.9, 0.9, 0.6)
  const corners = [[x0, z0], [x0 + nx * s, z0], [x0 + nx * s, z0 + nz * s], [x0, z0 + nz * s], [x0, z0]] // prettier-ignore
  fence(town, k, corners, { step: s, h: 0.78 })
  // a trough of water, and hay to pull at
  k.push().move(x0 + nx * s - 0.75, 0, z0 + 0.62)
  k.box(0, 0, 0, 1.1, 0.34, 0.5, { c: '#9fb0b8', ink: '#33424a', tc: '#7f929b' })
  k.floor(rrect(0.94, 0.36, 0.04, 2), 0.346, C.water)
  k.pop()
  bale(k, x0 + 0.85, 0, z0 + 3.95, 0.5)

  /* ---- six goats ---- */
  const goats = [],
    // what comes next is as good as chance, and the same every time
    some = (
      (n) => () =>
        (n = (n * 16807) % 2147483647) / 2147483647
    )(919)
  const things = [[x0 + nx * s - 0.75, z0 + 0.62, 0.75], [x0 + 0.85, z0 + 3.95, 0.6]] // prettier-ignore
  const free = (u, v, me) =>
    u > x0 + 0.65 &&
    u < x0 + nx * s - 0.65 &&
    v > z0 + 0.65 &&
    v < z0 + nz * s - 0.65 &&
    things.every(([p, q, r]) => Math.hypot(p - u, q - v) > r + me.r * 0.8) &&
    goats.every((g) => g === me || Math.hypot(g.x - u, g.z - v) > g.r + me.r + 0.12)
  out.kept = []
  const HAY = { x: x0 + 0.85, z: z0 + 3.95, a: 0.5, h: 0.46 }
  for (const [i, j, a, coat, kid] of [
    [1.3, 1, 0.6, 0],
    [3.1, 0.9, -0.8, 1],
    [4.9, 1.9, 2.4, 2],
    [2.4, 2.6, 1.2, 3],
    [3.9, 3.1, -1.9, 4],
    [3.2, 1.9, 0.2, 5, 0.72],
  ])
    goat(town, { x: x0 + i * s, z: z0 + j * s, a, coat, kid }, { some, free, goats })
  town.goats = goats
  // a tap on one of them, or on the hay: by turns one gets up on the hay, and they all look up and bleat
  let times = 0
  /** On the ground beside the hay, as near to somewhere as it can be. */
  const beside = (g, [u, v]) =>
    Array.from({ length: 24 }, (_, i) => (i / 24) * 2 * Math.PI)
      .map((t) => [HAY.x + Math.cos(t) * 1.16, HAY.z + Math.sin(t) * 1.16])
      .filter((p) => free(...p, g))
      .sort((p, q) => Math.hypot(p[0] - u, p[1] - v) - Math.hypot(q[0] - u, q[1] - v))[0]
  /** Whether it can get from one place to another with nobody in the way. */
  const open = (g, [u, v], [p, q]) =>
    goats.every((o) => {
      if (o === g) return true
      const [e, f] = [p - u, q - v],
        t = Math.max(0, Math.min(1, ((o.x - u) * e + (o.z - v) * f) / (e * e + f * f || 1)))
      return Math.hypot(u + e * t - o.x, v + f * t - o.z) > o.r + g.r - 0.12
    })
  function leap(calm) {
    const from = (g) => Math.hypot(g.x - HAY.x, g.z - HAY.z)
    for (const g of [...goats].sort((a, b) => from(a) - from(b))) {
      const foot = beside(g, [g.x, g.z])
      if (!foot || !open(g, [g.x, g.z], foot)) continue
      const far = Math.hypot(foot[0] - g.x, foot[1] - g.z),
        many = Math.ceil(far / 0.75),
        hops = Array.from({ length: many }, (_, i) => [g.x + ((foot[0] - g.x) * (i + 1)) / many, g.z + ((foot[1] - g.z) * (i + 1)) / many]) // prettier-ignore
      for (const o of goats) if (o !== g) o.look(many * 0.4 + 3.4, HAY.x, HAY.z)
      // along the bale, with its face to the fair
      g.leap([...hops, [HAY.x, HAY.z]], HAY.h, HAY.a + Math.PI / 2, 2.6, () => beside(g, foot), calm) // prettier-ignore
      return true
    }
    return false
  }
  out.answers.push({
    id: 'goats',
    at: { x: HAY.x, z: HAY.z },
    boxes: () => [
      ...goats.map((g) => ({ x: g.x, z: g.z, a: g.a, w: 0.3, d: 0.6, y: 0, h: 1.2 })),
      { x: HAY.x, z: HAY.z, a: HAY.a, w: 0.5, d: 0.3, y: 0, h: HAY.h },
    ],
    touch({ calm, play, me }) {
      const up = goats.find((g) => g.flying())
      if (up) {
        up.down()
        play('bleat')
        return ''
      }
      if (times++ % 2 === 0 && leap(calm)) {
        play('hop')
        play('bleat')
        return 'A goat jumps up on the hay, and looks round at everybody.'
      }
      for (const g of goats) g.look(2.4, me.x, me.z)
      play('bleat')
      return 'All six goats look up and bleat.'
    },
  })
}
