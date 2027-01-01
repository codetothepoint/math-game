import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { flag } from '../fairgrounds/live.js'
import { SHOP } from './land.js'
import { BRASS, EW, WHITE, chalk, cut, strip, sill } from './parts.js'
// The Skate Ramp (specs/design/world-04/compass-point/eulerwick.md §3): a half pipe of planks with coral ends, and a small booth in
// front of it where the tickets are, which has the door.

/** The pipe: where its middle is, how deep, and its shape: a flat floor, a quarter of a round up on each side, and a deck behind that. */
const PIPE = { u: 2.5, v0: -3.6, v1: -9.4, flat: 1.5, r: 2.35, deck: 1.3, base: 0.16 },
  HIGH = PIPE.base + PIPE.r,
  OUT = PIPE.flat + PIPE.r + PIPE.deck,
  LOOK = { rim: EW.coral, ink: EW.coralI, c: EW.cream, t: '#a53518' },
  CORAL = { c: EW.coral, ink: EW.coralI }
/** The line a wheel runs along, from one edge to the other: [u, y]. */
export const RUN = (() => {
  const { flat, r, base } = PIPE,
    n = 12,
    half = Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * (Math.PI / 2)
      return [flat + Math.sin(t) * r, base + r - Math.cos(t) * r]
    })
  return [...half.map(([u, y]) => [-u, y]).reverse(), ...half]
})()

export function buildRamp(town) {
  const { out, zone, put, spotFrame, stall, vol, solid, aboard, pot, doorway, board, rear, apart } = town, // prettier-ignore
    k = zone(),
    { x, z, a } = SHOP.ramp,
    f = spotFrame(x, z, a)
  put(f, () => {
    k.push().move(PIPE.u, 0, 0)
    pipe(k)
    k.pop()
    booth(k, doorway, board)
    rack(k, 2.35, -0.3)
    apart(() =>
      rear(k, -PIPE.v1, (k) => {
        k.push().move(-PIPE.u, 0, 0)
        board(k, 0, 1.2, 0.12, 4.4, 0.82, 'Skate Ramp', LOOK)
        // its other side, which the usual view sees, has stars on it
        k.push().move(0, 1.2, 0.11).ry(Math.PI) // prettier-ignore
        for (const u of [-1.4, 0, 1.4]) star(k, u, 0, 0.27)
        k.pop()
        for (const s of [-1, 1]) k.cyl(s * 1.8, 0, 0.1, 0.07, 0.07, 0.86, 7, WHITE)
        k.pop()
      }),
    )
  })
  aboard(k, ...f.w(-2.02, 0.55), f.a + 0.25, chalk(['25° + 45°', '= 70°']))
  pot(k, ...f.w(-1.98, -0.5), 'flowers')
  for (const [s, c, d] of [
    [-1, EW.coral, EW.cream],
    [1, EW.sea, EW.cream],
  ]) {
    // prettier-ignore
    const [u, v] = f.w(PIPE.u + s * (OUT - 0.25), PIPE.v1 + 0.3)
    flag(town, u, HIGH, v, { h: 2, long: 1.3, wide: 0.54, c, d, ink: s < 0 ? EW.coralI : EW.seaI, late: s }) // prettier-ignore
  }
  const [l, r] = [PIPE.u - OUT - 0.1, PIPE.u + OUT + 0.1]
  solid(f, -1.66, 1.66, -2.75, 0.12)
  solid(f, l, r, PIPE.v1 - 0.2, PIPE.v0 + 0.16)
  solid(f, 1.8, 2.9, -0.7, 0.1)
  vol(f, -1.5, 1.5, -2.6, 0, 0, 3.6)
  for (const s of [-1, 1]) vol(f, PIPE.u + s * (OUT - 1.2) - 1.1, PIPE.u + s * (OUT - 1.2) + 1.1, PIPE.v1, PIPE.v0, 0, HIGH - 0.3) // prettier-ignore
  stall('ramp', 'Skate Ramp', f, [0, 0.05], [0, 1.6], [-1.6, 1.6, -2.7, 0.2, 3.9], {
    over: [
      [l, r, PIPE.v1, PIPE.v0 + 0.2, 1.3, 0.01],
      [l, l + 2.6, PIPE.v1, PIPE.v0 + 0.2, HIGH + 0.5, 1.3],
      [r - 2.6, r, PIPE.v1, PIPE.v0 + 0.2, HIGH + 0.5, 1.3],
      [-1.9, 1.9, -0.4, 0.5, 4.9, 3.9],
      [1.75, 2.95, -0.75, 0.15, 1.5, 0.01],
      [-2.47, -1.57, 0.15, 0.95, 1.2, 0.01],
    ],
    ...{ dw: 1.9, dh: 2.3 },
  })
  out.keepers.ramp = f.w(1.8, 1.2)
  out.serve.ramp = f.w(1.8, 2.7)
}

function pipe(k) {
  const { v0, v1, deck, base } = PIPE,
    n = RUN.length,
    at = (i, v) => [RUN[i][0], RUN[i][1], v]
  // the run of planks, lighter the more it lies to the sun
  for (let i = 1; i < n; i++) {
    const t = (RUN[i][0] + RUN[i - 1][0]) / 2
    strip(k, [at(i - 1, v0), at(i, v0)], [at(i - 1, v1), at(i, v1)], [-Math.sign(t) * (Math.abs(t) > PIPE.flat ? 1 : 0), 0.4, 0], i % 2 ? '#edc88f' : '#e3b978') // prettier-ignore
    k.seg(at(i, v0), at(i, v1), '#b5824a', 0.55)
  }
  for (const v of [v0 - 1.9, v0 - 3.9]) k.path(RUN.map(([u, y]) => [u * 0.998, y + 0.012, v]), '#c99a5c', 0.5) // prettier-ignore
  // both ends: a coral board cut to its shape, with a pale line along the run and a fan of degrees on each side
  const shape = [[-OUT, 0], [OUT, 0], [OUT, HIGH], ...[...RUN].reverse(), [-OUT, HIGH]] // prettier-ignore
  for (const [v, s] of [
    [v0, 1],
    [v1, -1],
  ]) {
    k.push().move(0, 0, v)
    if (s < 0) k.ry(Math.PI)
    cut(k, shape, -0.02, 0.14, { c: EW.coral, sc: EW.coralD, ink: EW.coralI, w: 1 })
    k.path(RUN.map(([u, y]) => [u * 1.018 + Math.sign(u) * 0.06, y - 0.13 - (Math.abs(u) < PIPE.flat ? 0 : 0), 0.15]), EW.cream, 2) // prettier-ignore
    for (const e of [-1, 1]) {
      // nine steps of ten degrees round the corner that the curve is drawn from
      for (let i = 1; i < 9; i++) {
        const t = (i * Math.PI) / 18,
          p = (d) => [e * (PIPE.flat + Math.sin(t) * d), base + PIPE.r - Math.cos(t) * d, 0.15]
        k.seg(p(PIPE.r + 0.3), p(PIPE.r + (i % 3 ? 0.44 : 0.58)), EW.cream, i % 3 ? 0.8 : 1.3)
      }
      for (const [d, y] of [[OUT - 0.42, 0.5], [OUT - 0.42, 1.25]]) star(k, e * d, y, 0.2) // prettier-ignore
    }
    k.pop()
  }
  // the decks, each with a rail behind and a pipe of brass along its edge
  for (const s of [-1, 1]) {
    const u = s * (OUT - deck / 2)
    k.box(u, HIGH - 0.1, (v0 + v1) / 2, deck, 0.1, v0 - v1, {
      c: '#d9a566',
      tc: '#e6bd84',
      ink: C.woodI,
    })
    k.box(s * (OUT - 0.05), 0, (v0 + v1) / 2, 0.1, HIGH - 0.1, v0 - v1, {
      c: EW.coralD,
      ink: EW.coralI,
    })
    k.rod([s * (PIPE.flat + PIPE.r), HIGH + 0.02, v0], [s * (PIPE.flat + PIPE.r), HIGH + 0.02, v1], 0.06, 7, BRASS) // prettier-ignore
    for (let i = 0; i <= 4; i++) k.cyl(s * (OUT - 0.1), HIGH, v0 - 0.1 + ((v1 - v0 + 0.2) * i) / 4, 0.055, 0.055, 0.74, 6, { ...WHITE, w: 0.7, rim: 0 }) // prettier-ignore
    for (const y of [0.4, 0.74]) k.rod([s * (OUT - 0.1), HIGH + y, v0 - 0.1], [s * (OUT - 0.1), HIGH + y, v1 + 0.1], 0.045, 5, { ...WHITE, w: 0.7 }) // prettier-ignore
  }
}
function star(k, x, y, r) {
  const p = Array.from({ length: 10 }, (_, i) => {
    const t = (i * Math.PI) / 5,
      d = i % 2 ? r * 0.45 : r
    return [x + Math.sin(t) * d, y + Math.cos(t) * d]
  })
  for (let i = 0; i < 5; i++) k.face([p[(i * 2 + 9) % 10], p[i * 2], p[i * 2 + 1], [x, y]], 0.146, EW.yellow) // prettier-ignore
  k.path(p.map((q) => [...q, 0.152]), EW.coralI, 0.6, true) // prettier-ignore
}

/** Coral and cream, with a skateboard as long as itself on its roof. */
function booth(k, doorway, board) {
  const [w, d, h] = [3.1, 2.6, 2.85]
  k.box(0, 0, -d / 2, w, h, d, { c: EW.cream, ink: EW.coralI })
  for (let i = 0; i < 7; i++) {
    if (i % 2) continue
    const s = w / 7
    for (const v of [0.012, -d - 0.012]) {
      k.push().move(-w / 2 + (i + 0.5) * s, 0, v)
      k.slab([[-s / 2, 0], [s / 2, 0], [s / 2, h], [-s / 2, h]], -0.01, 0.01, { ...CORAL, edge: 0, w: 0.5 }) // prettier-ignore
      k.pop()
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(s * (w / 2 + 0.006), 0, -0.42 - i * 0.88, 0.02, h, 0.44, { ...CORAL, edge: 0, w: 0.5 }) // prettier-ignore
  k.box(0, h, -d / 2, w + 0.5, 0.2, d + 0.5, { c: EW.slate, tc: EW.slateL, ink: EW.slateI })
  sill(k, 2.7)
  doorway(k, 'ramp', 0, 1.9, 2.26, { step: 0, frame: '#f2ead6', c: EW.sea, cl: '#8fd0ea', cI: EW.seaI, trim: EW.yellow }) // prettier-ignore
  board(k, 0, 3.02, 0.24, 3.9, 0.8, 'Skate Ramp', LOOK)
  // the board on the roof, tipped up so that its wheels show
  k.push().move(0, 3.9, -0.9).rx(-0.5).rz(0.1) // prettier-ignore
  const deck = rrect(3.3, 0.84, 0.41, 7)
  k.slab(deck, 0, 0.12, { c: EW.yellow, sc: C.woodL, ink: EW.yellowI })
  k.path(rrect(3, 0.56, 0.27, 7).map((p) => [...p, 0.13]), EW.coral, 1.8, true) // prettier-ignore
  for (const s of [-1, 1]) {
    k.box(s * 0.98, -0.07, 0.2, 0.2, 0.16, 0.16, { c: '#c4ced5', ink: EW.ironI, w: 0.6 })
    for (const e of [-1, 1]) {
      k.push().move(s * 0.98, e * 0.3, 0.3).rz(Math.PI / 2) // prettier-ignore
      k.push().rz(Math.PI / 2)
      k.cyl(0, -0.1, 0, 0.19, 0.19, 0.2, 12, { c: EW.coral, tc: '#fffaf0', ink: EW.coralI, w: 0.8 })
      k.pop()
      k.pop()
    }
  }
  k.face(disc(0.16, 12), 0.13, EW.sea)
  k.pop()
  for (const s of [-1, 1])
    k.rod([s * 0.9, h + 0.2, -1.3], [s * 0.9, 3.9, -1.05], 0.06, 6, { ...BRASS })
}
/** Boards to lend, and helmets. */
function rack(k, x, z) {
  k.push().move(x, 0, z)
  for (const s of [-1, 1]) k.box(s * 0.5, 0, 0, 0.09, 1.3, 0.36, { c: C.wood, ink: C.woodI, edge: 0, w: 0.8 }) // prettier-ignore
  for (const y of [0.3, 1.22]) k.box(0, y, 0, 1.1, 0.07, 0.36, { c: C.woodL, ink: C.woodI, w: 0.7 })
  for (const [u, c, i] of [
    [-0.3, EW.teal, EW.tealI],
    [0, EW.yellow, EW.yellowI],
    [0.3, EW.red, EW.redI],
  ]) {
    k.push().move(u, 0.38, 0.14).rx(-0.14) // prettier-ignore
    k.slab(rrect(0.23, 0.82, 0.11, 5, 0, 0.42), 0, 0.05, { c, ink: i, w: 0.8 })
    for (const y of [0.2, 0.64]) k.rod([-0.12, y, 0.09], [0.12, y, 0.09], 0.05, 6, { c: '#fffaf0', ink: EW.ink, w: 0.6 }) // prettier-ignore
    k.pop()
  }
  for (const [u, c, i] of [
    [-0.24, EW.coral, EW.coralI],
    [0.24, EW.sea, EW.seaI],
  ]) {
    k.lathe(
      u,
      1.29,
      0,
      [
        [0.19, 0],
        [0.18, 0.1],
        [0.11, 0.19],
        [0.02, 0.22],
      ],
      12,
      { c, ink: i, w: 0.8 },
    )
    k.seg([u, 1.5, -0.12], [u, 1.5, 0.12], '#fffaf0', 1.2)
  }
  k.pop()
}
