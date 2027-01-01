import * as THREE from 'three'
import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { SHOP } from './land.js'
import { BRASS, EW, PALE, chalk, cut, sill } from './parts.js'
// The Kite Shop (specs/design/world-04/compass-point/eulerwick.md §3, §4): a narrow house of three floors, teal, with a door high up and
// a beam over it to let kites out by, and over its roof one kite of every shape, on the wind.

const W = 5,
  D = 4.6,
  EACH = 2.2, // a floor
  H = EACH * 3,
  RISE = 1.75,
  LOOK = { rim: EW.teal, ink: EW.tealI, c: EW.cream, t: EW.tealI },
  TRIM = { c: '#fff3d9', ink: EW.tealI }
/** The six over the roof: their outlines, round where the string is tied. Their sides and corners are what their names say. */
export const KITES = [
  { name: 'square', c: EW.coral, d: '#ffc2ae', p: [[-0.72, 0], [0, -0.72], [0.72, 0], [0, 0.72]] }, // prettier-ignore
  { name: 'rhombus', c: EW.yellow, d: '#fff0bd', p: [[-0.58, 0], [0, -0.95], [0.58, 0], [0, 0.95]] }, // prettier-ignore
  { name: 'kite', c: EW.blue, d: '#a9c8f0', p: [[-0.72, 0.28], [0, -1.02], [0.72, 0.28], [0, 0.78]] }, // prettier-ignore
  { name: 'trapezoid', c: EW.violet, d: '#d3bdf0', p: [[-0.95, -0.42], [0.95, -0.42], [0.5, 0.56], [-0.5, 0.56]] }, // prettier-ignore
  { name: 'right triangle', c: '#5fb56a', d: '#c4ecc0', p: [[-0.55, -0.55], [0.95, -0.55], [-0.55, 0.95]] }, // prettier-ignore
  { name: 'isosceles triangle', c: EW.pink, d: '#ffd3df', p: [[-0.72, -0.46], [0.72, -0.46], [0, 1.06]] }, // prettier-ignore
]
/** Where each flies: so far to the right of the roof as the usual view shows it, so far before its middle, and so high over the ground: all
 * of them down the wind, and none before the compass. */
const FLY = [[5, 2, 9.2], [7.7, 0, 10.7], [8.9, 3.6, 8.9], [11, 0.8, 11.2], [12.2, 4.2, 9.7], [14.2, 0.4, 12]] // prettier-ignore

export function buildKites(town) {
  const { out, zone, put, spotFrame, stall, vol, solid, aboard, pot, doorway, board, win, rear, apart, backDoor, left, side } = town, // prettier-ignore
    k = zone(),
    { x, z, a } = SHOP.kites,
    f = spotFrame(x, z, a)
  put(f, () => {
    k.box(0, 0, -D / 2, W + 0.14, 0.36, D + 0.14, { c: '#e9e2d0', ink: '#8a7d63' })
    for (let i = 0; i < 3; i++) {
      // each floor is a hand wider than the one under it
      const e = i * 0.16
      k.box(0, i * EACH, -D / 2, W + e, EACH, D + e, { c: ['#2f9c93', '#3dada3', '#4fbcb1'][i], ink: EW.tealI }) // prettier-ignore
      for (let y = 0.32; y < EACH - 0.1; y += 0.32) for (const s of [-1, 1]) {
          k.seg([(-W - e) / 2, i * EACH + y, e / 2 + 0.006], [(W + e) / 2, i * EACH + y, e / 2 + 0.006], '#1f7a73', 0.4) // prettier-ignore
          k.seg([(s * (W + e)) / 2 + s * 0.006, i * EACH + y, e / 2], [(s * (W + e)) / 2 + s * 0.006, i * EACH + y, -D - e / 2], '#1f7a73', 0.4) // prettier-ignore
        } // prettier-ignore
      if (i) k.box(0, i * EACH - 0.09, -D / 2, W + e + 0.16, 0.2, D + e + 0.16, { ...TRIM, w: 0.8 })
      for (const s of [-1, 1]) k.box((s * (W + e)) / 2 - s * 0.12, i * EACH, e / 2 + 0.02, 0.26, EACH, 0.08, { ...TRIM, w: 0.6, edge: 0 }) // prettier-ignore
    }
    roof(k)
    k.push().move(0, 0, 0.02)
    sill(k, 2.7)
    doorway(k, 'kites', 0, 1.9, 2.02, { step: 0, frame: '#fff3d9', ink: EW.tealI, c: EW.coral, cl: '#ffb39c', cI: EW.coralI, trim: EW.yellow }) // prettier-ignore
    k.pop()
    // two shop windows with kites in them
    for (const s of [-1, 1]) {
      k.push().move(s * 1.78, 0.62, 0.02)
      k.slab(rrect(1, 1.16, 0.06, 2, 0, 0.58), -0.02, 0.09, TRIM)
      k.face(rrect(0.82, 0.98, 0.04, 1, 0, 0.58), 0.094, '#d8f1f6')
      const { p, c } = KITES[s < 0 ? 2 : 1]
      k.face(p.map(([u, v]) => [u * 0.42, v * 0.42 + 0.6]), 0.098, c) // prettier-ignore
      k.path(p.map(([u, v]) => [u * 0.42, v * 0.42 + 0.6, 0.104]), EW.ink, 0.6, true) // prettier-ignore
      k.pop()
    }
    board(k, 0, 2.62, 0.17, 4, 0.78, 'Kite Shop', LOOK)
    const pane = { f: '#fff3d9', ink: EW.tealI, shut: EW.coral, shutI: EW.coralI }
    k.push().move(0, 0, 0.1)
    for (const s of [-1, 1]) win(k, s * 1.35, EACH + 1, 0.78, 0.86, pane)
    k.pop()
    loft(k)
    k.push().move(0, 0, 0.08)
    for (const s of [-1, 1]) win(k, s * 1.75, EACH * 2 + 0.62, 0.66, 0.84, { f: '#fff3d9', ink: EW.tealI, box: EW.yellow }) // prettier-ignore
    k.pop()
    const flank = (k, m) => {
      for (const i of [0, 1, 2]) for (const u of [1.25, 3.35]) win(k, m * u, EACH * i + 0.8, 0.72, 0.84, { f: '#fff3d9', ink: EW.tealI }) // prettier-ignore
    }
    side(k, W / 2 + 0.16, (k) => flank(k, 1))
    apart(() => {
      left(k, W / 2 + 0.16, (k) => flank(k, -1))
      rear(k, D, (k) => {
        k.push().move(0, 0, 0.17)
        board(k, 0, 2.52, 0, 3.8, 0.7, 'Kite Shop', LOOK)
        for (const s of [-1, 1]) for (const i of [1, 2]) win(k, s * 1.3, EACH * i + 1.06, 0.8, 0.78, { f: '#fff3d9', ink: EW.tealI }) // prettier-ignore
        k.pop()
        backDoor(k, 0, 1, 1.75, EW.coral, EW.coralI)
      })
    })
    reels(k, -1.84, 0.32)
  })
  aboard(k, ...f.w(2.02, 0.72), f.a - 0.2, chalk(['4 sides,', '2 parallel']))
  pot(k, ...f.w(3.1, 0), 'flowers')
  solid(f, -W / 2 - 0.1, W / 2 + 0.1, -D - 0.1, 0.12)
  solid(f, -2.28, -1.36, 0.1, 0.58)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -1.5, 1.5, -D + 1, -1, H, H + 1.3)
  stall(
    'kites',
    'Kite Shop',
    f,
    [0, 0.05],
    [0, 1.6],
    [-W / 2 - 0.1, W / 2 + 0.1, -D - 0.1, 0.3, H],
    {
      over: [
        [-1.9, 1.9, -D + 0.5, -0.5, H + 1.6, H],
        [-2.5, -1.3, 0.1, 0.9, 0.9, 0.01],
        [1.57, 2.47, 0.3, 1.15, 1.2, 0.01],
      ],
      ...{ dw: 1.9, dh: 2.02 },
    },
  )
  out.keepers.kites = f.w(-1.5, 1.3)
  out.serve.kites = f.w(-1.3, 3.6)
  flying(town, f)
}

/** Four slopes of slate that meet in a short ridge. */
function roof(k) {
  const e = 0.5,
    [w, d] = [W / 2 + 0.16 + e, D / 2 + 0.16 + e],
    r = 0.85,
    y = H - 0.02,
    p = [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], [-r, y + RISE, 0], [r, y + RISE, 0]], // prettier-ignore
    low = p.slice(0, 4).map(([a, b, c]) => [a, b - 0.16, c])
  k.push().move(0, 0, -D / 2)
  k.solid([...p, ...low], [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4], [6, 7, 1, 0], [7, 8, 2, 1], [8, 9, 3, 2], [9, 6, 0, 3], [9, 8, 7, 6]], { c: (i) => (i < 4 ? EW.slateL : EW.slateD), ink: EW.slateI, edge: 0.8 }) // prettier-ignore
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  for (const [a, b, c, e2] of [
    [p[0], p[1], p[4], p[5]],
    [p[1], p[2], p[5], p[5]],
    [p[3], p[0], p[4], p[4]],
    [p[2], p[3], p[5], p[4]],
  ])
    // prettier-ignore
    for (let j = 1; j < 5; j++) {
      const [u, v] = [mix(a, c, j / 5), mix(b, e2, j / 5)],
        n = Math.max(2, Math.round(Math.hypot(v[0] - u[0], v[2] - u[2]) / 0.5)),
        line = []
      for (let i = 0; i <= n * 2; i++) {
        const q = mix(u, v, i / (n * 2))
        line.push([q[0], q[1] + 0.02 - (i % 2 ? 0.05 : 0), q[2]])
      }
      k.path(line, EW.slateI, 0.42)
    }
  for (const s of [-1, 1]) k.ball(s * r, y + RISE + 0.06, 0, 0.14, BRASS)
  k.rod([0, y + RISE - 0.05, 0], [0, y + RISE + 0.66, 0], 0.05, 6, BRASS)
  k.ball(0, y + RISE + 0.7, 0, 0.1, BRASS)
  k.pop()
}
/** The door on the top floor, and the beam over it with a kite just let out. */
function loft(k) {
  const y = EACH * 2 + 0.12
  k.push().move(0, y, 0.16)
  k.slab(rrect(1.26, 1.8, 0.06, 2, 0, 0.88), -0.02, 0.06, TRIM)
  k.face(rrect(1.04, 1.6, 0.03, 1, 0, 0.82), 0.064, '#5b2f1e')
  for (const s of [-1, 1]) {
    // both halves stand open
    k.push().move(s * 0.52, 0, 0.07).ry(s * 0.95) // prettier-ignore
    k.slab([[0, 0.03], [s * 0.5, 0.03], [s * 0.5, 1.6], [0, 1.6]], 0, 0.05, { c: EW.coral, ink: EW.coralI, w: 0.8 }) // prettier-ignore
    k.pop()
  }
  k.box(0, 1.84, 0.5, 0.16, 0.18, 1.5, { ...PALE, w: 0.9 })
  k.seg([0, 1.86, 1.14], [0, 1.3, 1.14], EW.ropeI, 1)
  k.push().move(0, 0.72, 1.14).ry(0.35) // prettier-ignore
  cut(k, KITES[2].p.map(([u, v]) => [u * 0.62, v * 0.62]), -0.02, 0.02, { c: EW.red, ink: EW.redI, w: 0.8 }) // prettier-ignore
  k.seg([0, -0.62, 0.03], [0, 0.48, 0.03], EW.cream, 0.9)
  k.seg([-0.44, 0.17, 0.03], [0.44, 0.17, 0.03], EW.cream, 0.9)
  k.pop()
  k.pop()
}
/** String by the mile. */
function reels(k, x, z) {
  for (const [u, v, y, r, c, i] of [
    [-0.2, 0, 0, 0.24, EW.yellow, EW.yellowI],
    [0.26, 0.02, 0, 0.22, EW.sea, EW.seaI],
    [0, 0, 0.5, 0.2, EW.coral, EW.coralI],
  ]) {
    // prettier-ignore
    k.push().move(x + u, y, z + v)
    for (const e of [0, 0.4]) k.cyl(0, e, 0, r, r, 0.08, 12, { c: C.woodL, ink: C.woodI, w: 0.8 })
    k.cyl(0, 0.08, 0, r * 0.74, r * 0.74, 0.32, 12, { c, ink: i, w: 0.7, rim: 0 })
    for (const y2 of [0.16, 0.24, 0.32]) k.path(disc(r * 0.75, 12).map(([a, b]) => [a, y2, b]), i, 0.4, true) // prettier-ignore
    k.pop()
  }
}

/** They ride the wind from the sea: each sways on its string, and its tail after it. */
function flying({ live }, f) {
  const [px, pz] = f.w(0, -D / 2),
    from = new THREE.Vector3(px, H + RISE + 0.6, pz),
    up = new THREE.Vector3(0, 1, 0),
    way = new THREE.Vector3(),
    dash = (k) => k.rod([0, 0, 0], [0, 1, 0], 0.016, 3, { c: '#fffaf0', ink: '#6b5a4a', w: 0.42 }) // prettier-ignore
  KITES.forEach(({ p, c, d }, i) => {
    const [r, b, y] = FLY[i],
      [x, z] = f.w(r, b - D / 2),
      hold = live.hold(x, y, z, f.a),
      node = live.add((k) => {
        k.push().rx(-0.42)
        cut(k, p, -0.025, 0.025, { c, ink: EW.ink, w: 1 })
        for (const s of [1, -1]) {
          k.push()
          if (s < 0) k.ry(Math.PI)
          const q = p.map(([u, v]) => [u * 0.55 * s, v * 0.55])
          k.face(q, 0.03, d)
          const [lo, hi] = [Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))]
          k.seg([0, lo * 0.96, 0.036], [0, hi * (i === 4 ? 0.4 : 0.96), 0.036], EW.ink, 0.55)
          k.pop()
        }
        k.pop()
      }, hold),
      foot = Math.min(...p.map((v) => v[1])),
      // three bows on a tail, each hung from the last
      tail = []
    for (let j = 0; j < 3; j++) {
      const t = live.add((k) => {
        k.seg([0, 0, 0], [0, -0.46, 0], EW.ink, 0.6)
        for (const s of [-1, 1]) k.slab([[0, -0.46], [s * 0.2, -0.36], [s * 0.2, -0.57]], -0.012, 0.012, { c: j % 2 ? d : c, ink: EW.ink, edge: 0, w: 0.5 }) // prettier-ignore
      }, tail[j - 1] ?? node) // prettier-ignore
      t.position.set(0, j ? -0.46 : foot * 0.91, j ? 0 : -foot * 0.4)
      tail.push(t)
    }
    const string = live.add(dash)
    live.moves((t) => {
      const u = t * 0.8 + i * 1.9
      hold.position.set(x + Math.sin(u) * 0.34, y + Math.sin(u * 1.7) * 0.26, z + Math.cos(u * 0.8) * 0.34) // prettier-ignore
      node.rotation.z = Math.sin(u * 1.3 + 0.5) * 0.2
      node.rotation.y = Math.sin(u * 0.9) * 0.25
      tail.forEach((o, j) => {
        o.rotation.z = Math.sin(t * 2.6 + i - j * 0.9) * 0.34
      })
      way.copy(hold.position).sub(from)
      const long = way.length()
      string.position.copy(from)
      string.quaternion.setFromUnitVectors(up, way.divideScalar(long))
      string.scale.set(1, long - 0.05, 1)
    })
  })
}
