import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { PLAY, SHOP, arcOf } from './land.js'
import { Y } from './ground.js'
import { BRASS, EW, WHITE, fill, rule, strip } from './parts.js'
// Slide Repair (specs/design/world-04/compass-point/eulerwick.md §3): the playground. A round of sand with a tall blue slide that has a
// piece missing, a pair of swings, a gull to rock on, and the repair cart, whose counter is the stall's.

const LOOK = { rim: EW.blue, ink: EW.blueI, c: EW.cream, t: EW.blueI }
/** Where things stand on the sand, from the middle of the cart's front: [to the right, back]. */
const AT = { slide: [-2.95, -8], swings: [3.6, -7.3], gull: [3.9, -2.9] }

export function buildSlide(town) {
  const { out, zone, put, spotFrame, stall, solid, round, vol, aboard } = town,
    k = zone(),
    { x, z, a } = SHOP.slide,
    f = spotFrame(x, z, a)
  sandpit(k, town)
  put(f, () => {
    cart(k, town)
    k.push().move(AT.slide[0], 0, AT.slide[1])
    slide(k)
    k.pop()
  })
  swings(town, k, f)
  gull(town, f)
  aboard(k, ...f.w(-2.75, 0.5), f.a + 0.25, angle)
  solid(f, -1.95, 1.95, -1.15, 0.28)
  // the slide: its tower, its foot and the post between
  const [u, v] = AT.slide
  solid(f, u - 0.95, u + 0.95, v - 2.6, v + 0.95)
  solid(f, u - 0.75, u + 0.75, v + 0.9, v + 6.1)
  for (const s of [-1, 1]) round(f, AT.swings[0] + s * 2.25, AT.swings[1], 0.95)
  solid(f, AT.swings[0] - 2, AT.swings[0] + 2, AT.swings[1] - 1.1, AT.swings[1] + 1.1)
  round(f, AT.gull[0], AT.gull[1], 0.85)
  vol(f, -1.8, 1.8, -1.1, 0.5, 2.3, 2.9)
  vol(f, u - 0.8, u + 0.8, v - 0.8, v + 0.8, 3.1, 5.6)
  stall('slide', 'Slide Repair', f, [0, 0.35], [0, 1.9], [-1.95, 1.95, -1.1, 0.5, 1.2], {
    over: [
      [-1.95, 1.95, -1.1, 0.8, 3.7, 1.2],
      // the slide and the board are its as well
      [u - 0.9, u + 0.9, v - 0.9, v + 0.9, 5.7, 0.01],
      [u - 0.7, u + 0.7, v + 0.9, v + 3.4, 3.6, 0.01],
      [u - 0.7, u + 0.7, v + 3.4, v + 6.1, 1.5, 0.01],
      [-3.2, -2.3, 0.1, 0.9, 1.2, 0.01],
    ],
  })
  out.keepers.slide = f.w(1.05, 0.95)
  out.serve.slide = f.w(0.8, 2.4)
}

/** The sand, with logs on end round it, but for a wide way in at the front. */
function sandpit(k, { out }) {
  const { x, z, r } = PLAY,
    y = Y.line
  fill(k, arcOf(x, z, r, 0, Math.PI * 2, 64).slice(1), y + 0.002, '#f6dfa6')
  for (const d of [0.4, 0.72]) rule(k, arcOf(x, z, r * d, 0.4, 2.2, 20), y + 0.008, '#e3c58a', 0.5)
  rule(k, arcOf(x, z, r, 0, Math.PI * 2, 64).slice(1), y + 0.006, '#bd9f72', 0.85, true)
  const n = 62,
    front = Math.atan2(Math.cos(SHOP.slide.a), Math.sin(SHOP.slide.a))
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2,
      away = Math.abs(Math.atan2(Math.sin(t - front), Math.cos(t - front)))
    if (away < 0.62) continue
    const [u, v] = [x + Math.cos(t) * r, z + Math.sin(t) * r]
    k.cyl(u, 0, v, 0.3, 0.29, 0.26 + (i % 3) * 0.06, 8, { c: C.wood, tc: '#f0cf9a', ink: C.woodI, w: 0.8 }) // prettier-ignore
    out.solids.push({ x: u, z: v, r: 0.32, log: true })
  }
}

/** A cart on two wheels with an awning, a counter with a vice on it, and planks and a tin of blue. */
function cart(k, { board, awning, rear, apart }) {
  const wood = { c: EW.blue, ink: EW.blueI }
  k.box(0, 0.34, -0.5, 3.4, 0.56, 1.1, wood)
  for (const s of [-1.1, 0, 1.1]) k.slab(rrect(0.9, 0.36, 0.06, 2, s, 0.62), 0.05, 0.08, { c: '#7fb0e8', ink: EW.blueI, w: 0.7 }) // prettier-ignore
  k.box(0, 0.9, -0.42, 3.7, 0.1, 1.5, { c: C.woodL, ink: C.woodI })
  for (const s of [-1, 1]) {
    k.push().move(s * 1.78, 0.42, -0.5).ry(Math.PI / 2) // prettier-ignore
    const n = 14,
      at = (j, d) => [Math.cos((j / n) * 6.28319) * d, Math.sin((j / n) * 6.28319) * d]
    for (let i = 0; i < n; i++) k.slab([at(i, 0.33), at(i, 0.42), at(i + 1, 0.42), at(i + 1, 0.33)], -0.05, 0.05, { c: EW.coral, ink: EW.coralI, edge: 0, w: 0.7 }) // prettier-ignore
    for (let i = 0; i < 8; i++) k.rod([0, 0, 0], [...at(i * 1.75, 0.34), 0], 0.026, 4, { c: EW.cream, ink: EW.coralI, w: 0.5 }) // prettier-ignore
    k.ball(0, 0, s * 0.03, 0.08, BRASS)
    k.pop()
    for (const v of [-1, 0.16]) k.rod([s * 1.66, 0.9, v], [s * 1.66, v > 0 ? 2.5 : 3, v], 0.05, 6, { ...WHITE, w: 0.8 }) // prettier-ignore
  }
  awning(k, 0, 3.05, 3.9, 1.7, 0.66, [EW.blue, EW.cream], { ink: EW.blueI })
  k.push().move(0, 0, -0.8)
  k.slab(
    [
      [-1.95, 3.1],
      [1.95, 3.1],
      [1.75, 3.4],
      [-1.75, 3.4],
    ],
    -0.05,
    0.05,
    wood,
  )
  k.pop()
  board(k, 0, 3.55, -0.66, 3.9, 0.84, 'Slide Repair', LOOK)
  apart(() => rear(k, 0.92, (k) => board(k, 0, 3.55, 0, 3.9, 0.84, 'Slide Repair', LOOK)))
  // on the counter: a vice, tins of paint, a saw
  k.box(-1.25, 1, 0, 0.24, 0.16, 0.3, { c: EW.iron, ink: EW.ironI })
  k.box(-1.25, 1.16, 0.12, 0.34, 0.2, 0.08, { c: EW.iron, ink: EW.ironI, w: 0.8 })
  k.box(-1.25, 1.16, -0.08, 0.34, 0.2, 0.08, { c: EW.iron, ink: EW.ironI, w: 0.8 })
  k.rod([-1.25, 1.2, 0.14], [-1.25, 1.2, 0.4], 0.03, 5, { ...BRASS, w: 0.5 })
  for (const [u, v, c] of [
    [1.3, -0.3, EW.blue],
    [1.62, -0.1, EW.yellow],
  ]) {
    k.cyl(u, 1, v, 0.14, 0.14, 0.28, 11, { c: '#d8dde0', ink: EW.ironI, w: 0.8 })
    k.floor(disc(0.115, 10, u, v), 1.284, c)
  }
  k.push().move(0.1, 1.02, -0.55).rx(-0.15) // prettier-ignore
  k.slab([[-0.5, 0], [0.34, 0], [0.34, 0.24], [-0.5, 0.1]], 0, 0.02, { c: '#c4ced5', ink: EW.ironI, w: 0.7 }) // prettier-ignore
  k.slab(rrect(0.24, 0.28, 0.07, 2, 0.44, 0.14), -0.02, 0.05, { c: C.wood, ink: C.woodI, w: 0.7 })
  k.pop()
  // and the piece that is to go in: bent like the gap, leaning on the end of the cart
  k.push().move(2.15, 0, -0.1).ry(-0.5).rx(-0.2) // prettier-ignore
  k.slab(rrect(0.92, 1.4, 0.08, 2, 0, 0.72), 0, 0.07, { c: '#8fd0ea', ink: EW.blueI })
  for (const s of [-1, 1]) k.box(s * 0.43, 0.04, 0.1, 0.1, 1.36, 0.14, { c: EW.yellow, ink: EW.yellowI, w: 0.7, edge: 0 }) // prettier-ignore
  k.pop()
}

/** How high the slide is, so far along it: steep, then flat, then steep again, and level at its foot. */
const CHUTE = [[0.55, 4.05], [1, 3.86], [1.5, 3.4], [2, 2.86], [2.5, 2.44], [3, 2.2], [3.5, 1.98], [4, 1.62], [4.5, 1.14], [5, 0.72], [5.5, 0.48], [6.05, 0.4]], // prettier-ignore
  /** The piece that is gone: from one of those places to another. */
  GAP = [3, 6]
function slide(k) {
  const post = { c: EW.yellow, ink: EW.yellowI },
    top = 4.05
  // a tower of four posts with a roof like a shell
  for (const s of [-1, 1]) for (const v of [-0.62, 0.62]) k.cyl(s * 0.68, 0, v, 0.1, 0.1, top + 1.3, 8, { ...post, rim: 0 }) // prettier-ignore
  k.box(0, top - 0.12, 0, 1.56, 0.14, 1.44, { c: '#d9a566', tc: '#e6bd84', ink: C.woodI })
  for (const s of [-1, 1]) for (const y of [0.34, 0.7]) k.rod([s * 0.68, top + y, -0.62], [s * 0.68, top + y, 0.62], 0.05, 6, { ...post, w: 0.8 }) // prettier-ignore
  for (const s of [-1, 1]) for (const [a, b] of [[0.4, 2.2], [2.2, 3.8]]) k.rod([s * 0.68, a, -0.62], [s * 0.68, b, 0.62], 0.045, 5, { ...post, w: 0.7 }) // prettier-ignore
  const eave = top + 1.28
  for (let i = 0; i < 8; i++) {
    const [p, q] = [i, i + 1].map((j) => [Math.sin((j / 8) * 6.28319 + 0.39) * 1.12, Math.cos((j / 8) * 6.28319 + 0.39) * 1.12]) // prettier-ignore
    k.solid([[p[0], eave, p[1]], [q[0], eave, q[1]], [0, eave + 1, 0], [0, eave - 0.05, 0]], [[0, 1, 2], [1, 0, 3]], { c: i % 2 ? EW.cream : EW.coral, ink: EW.coralI, w: 0.8 }) // prettier-ignore
  }
  k.ball(0, eave + 1.02, 0, 0.14, BRASS)
  // a sloping wall of boards up its back, with a rope to hold
  k.solid([[-0.62, 0, -2.5], [0.62, 0, -2.5], [0.62, top - 0.05, -0.66], [-0.62, top - 0.05, -0.66], [-0.62, 0, -2.3], [0.62, 0, -2.3], [0.62, top - 0.2, -0.6], [-0.62, top - 0.2, -0.6]], [[3, 2, 1, 0], [4, 5, 6, 7], [0, 4, 7, 3].reverse(), [1, 2, 6, 5].reverse()], { c: EW.blue, ink: EW.blueI }) // prettier-ignore
  for (let i = 1; i < 11; i++) k.rod([-0.6, (top * i) / 11, -2.5 + (1.84 * i) / 11 - 0.05], [0.6, (top * i) / 11, -2.5 + (1.84 * i) / 11 - 0.05], 0.05, 5, { c: C.woodL, ink: C.woodI, w: 0.7 }) // prettier-ignore
  // the chute, and where a piece of it is gone
  const W = 0.56
  const piece = (from, to) => {
    const p = CHUTE.slice(from, to + 1),
      at = (s, d) => p.map(([v, y]) => [s, y + d, v])
    strip(k, at(-W, 0), at(W, 0), [0, 1, 0.5], '#5fb4e6')
    strip(k, at(-W * 0.4, 0.008), at(W * 0.4, 0.008), [0, 1, 0.5], '#8fd0ea')
    strip(k, at(-W, -0.1), at(W, -0.1), [0, -1, -0.5], EW.blueD)
    for (const s of [-1, 1]) {
      const rim = p.map(([v, y]) => [s * W, y + 0.2, v])
      strip(k, at(s * W, -0.1), rim, [s, 0, 0], EW.blue)
      strip(k, at(s * W, 0), rim, [-s, 0, 0], '#3f8fd0')
      k.tube(rim, 0.055, 6, { ...post, w: 0.7 })
      k.path(at(s * (W + 0.005), -0.1), EW.blueI, 0.9)
    }
    for (const [i, o] of [
      [0, -1],
      [p.length - 1, 1],
    ]) {
      const [v, y] = p[i]
      k.path([[-W, y + 0.2, v + o * 0.01], [-W, y, v + o * 0.01], [W, y, v + o * 0.01], [W, y + 0.2, v + o * 0.01]], EW.blueI, 1) // prettier-ignore
    }
  }
  piece(0, GAP[0])
  piece(GAP[1], CHUTE.length - 1)
  // where it broke, a dashed line says what belongs there
  for (const s of [-1, 1]) for (let i = GAP[0]; i < GAP[1]; i++) {
      const [[v, y], [v2, y2]] = [CHUTE[i], CHUTE[i + 1]]
      for (const [a, b] of [[0.12, 0.42], [0.62, 0.92]]) k.seg([s * W, y + (y2 - y) * a + 0.1, v + (v2 - v) * a], [s * W, y + (y2 - y) * b + 0.1, v + (v2 - v) * b], '#fffaf0', 1.5) // prettier-ignore
    } // prettier-ignore
  for (const [v, y] of [[1.5, 3.3], [4.2, 1.34], [5.7, 0.36]]) for (const s of [-1, 1]) k.cyl(s * 0.44, 0, v, 0.065, 0.065, y, 6, { ...post, w: 0.8, rim: 0 }) // prettier-ignore
}

/** Two seats on ropes. One of them always moves a little; tapped, it swings high and squeaks. */
function swings({ live, out }, k, f) {
  const [u, v] = AT.swings,
    H = 2.9,
    post = { c: EW.coral, ink: EW.coralI }
  k.push().move(f.x, 0, f.z).ry(f.a).move(u, 0, v) // prettier-ignore
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.rod([s * 2.25, 0, e * 0.85], [s * 1.95, H, 0], 0.09, 7, post) // prettier-ignore
  for (const s of [-1, 1]) k.rod([s * 2.15, 1, -0.56], [s * 2.15, 1, 0.56], 0.06, 6, { ...post, w: 0.8 }) // prettier-ignore
  k.rod([-2.1, H, 0], [2.1, H, 0], 0.1, 8, { c: EW.cream, ink: EW.coralI })
  for (const s of [-1, 1]) k.ball(s * 2.1, H, 0, 0.16, BRASS)
  k.pop()
  const seats = [-0.95, 0.95].map((s, i) => {
    const [x, z] = f.w(u + s, v),
      hold = live.hold(x, H - 0.06, z, f.a)
    return live.add((k) => {
      for (const e of [-1, 1]) {
        k.rod([e * 0.33, 0, 0], [e * 0.33, -2.2, 0], 0.022, 4, {
          c: EW.rope,
          ink: EW.ropeI,
          w: 0.6,
        })
        k.ball(e * 0.33, 0, 0, 0.06, { ...BRASS, n: 6, m: 4 })
      }
      k.box(0, -2.28, 0, 0.84, 0.08, 0.34, { c: i ? EW.yellow : EW.sea, ink: i ? EW.yellowI : EW.seaI, w: 0.9 }) // prettier-ignore
    }, hold)
  })
  let t0 = 99,
    calm = false,
    sang = 0,
    how = null
  live.moves((t, dt) => {
    t0 += dt
    const go = t0 < 7 ? (calm ? 0.35 : 0.85 * Math.min(1, t0 * 2) * (1 - t0 / 7)) : 0
    seats[1].rotation.x = Math.sin(t * 2.1) * (0.1 + go)
    seats[0].rotation.x = Math.sin(t * 2.1 + 2.2) * go * 0.75
    if (how && !calm && t0 < 6 && t0 > sang * 1.5) {
      how.play('squeak', sang % 2)
      sang++
    }
  })
  out.answers.push({
    id: 'swings',
    at: { x: f.w(u, v)[0], z: f.w(u, v)[1] },
    boxes: () => [{ x: f.w(u, v)[0], z: f.w(u, v)[1], a: f.a, w: 2, d: 0.7, y: 0.2, h: 2.8 }],
    touch(to) {
      how = to
      calm = to.calm
      t0 = 0
      sang = calm ? 9 : 0
      if (calm) to.play('squeak')
      return 'The swings swing high, and one of them squeaks.'
    },
  })
}

/** A gull as big as a pony, on two rockers, with a saddle. */
function gull({ live, out }, f) {
  const [u, v] = AT.gull,
    [x, z] = f.w(u, v),
    hold = live.hold(x, 0, z, f.a - 0.75),
    ink = '#4c5666',
    node = live.add((k) => {
      for (const s of [-1, 1]) {
        k.tube(Array.from({ length: 9 }, (_, i) => { const t = -0.62 + i * 0.155; return [s * 0.34, 2 - Math.cos(t) * 1.96, Math.sin(t) * 1.5] }), 0.055, 6, { c: EW.coral, ink: EW.coralI, w: 0.8 }) // prettier-ignore
        for (const v of [-0.3, 0.34]) k.rod([s * 0.34, 0.1, v], [s * 0.16, 0.56, v * 0.7], 0.045, 6, { c: EW.yellow, ink: EW.yellowI, w: 0.7 }) // prettier-ignore
      }
      k.rod([-0.34, 0.14, 0.62], [0.34, 0.14, 0.62], 0.045, 6, {
        c: EW.coral,
        ink: EW.coralI,
        w: 0.7,
      })
      k.soft(0, 0.84, 0, 0.36, 0.36, 0.66, 0.9, { c: '#fffdf6', ink, n: 14, m: 9 })
      // wings folded back, grey with dark tips
      for (const s of [-1, 1]) {
        k.push().move(s * 0.33, 0.92, -0.12).ry(s * 0.1).rx(0.12) // prettier-ignore
        k.soft(0, 0, 0, 0.09, 0.23, 0.56, 0.9, { c: '#b8c4d2', ink, n: 10, m: 7, at: (_, __, w) => (w < -0.62 ? '#4c5666' : '#b8c4d2') }) // prettier-ignore
        k.pop()
      }
      k.push().move(0, 0.9, -0.62).rx(1.25) // prettier-ignore
      k.slab([[-0.17, 0], [0.17, 0], [0.26, -0.42], [-0.26, -0.42]], -0.04, 0.04, { c: '#fffdf6', ink, w: 0.8 }) // prettier-ignore
      k.pop()
      // head, bill and eyes
      k.rod([0, 0.98, 0.42], [0, 1.42, 0.62], 0.2, 10, { c: '#fffdf6', ink })
      k.ball(0, 1.5, 0.66, 0.27, { c: '#fffdf6', ink, n: 12, m: 8 })
      k.push().move(0, 1.46, 0.88).rx(Math.PI / 2 + 0.12) // prettier-ignore
      k.cyl(0, 0, 0, 0.11, 0.02, 0.44, 8, { c: EW.orange, ink: EW.orangeI, w: 0.8, rim: 0 })
      k.pop()
      for (const s of [-1, 1]) {
        k.ball(s * 0.17, 1.57, 0.83, 0.052, { c: '#231512', ink: '#120a08', n: 7, m: 5, w: 0.3 })
        k.ball(s * 0.175, 1.59, 0.875, 0.017, { c: '#ffffff', ink: '#ffffff', n: 5, m: 3, w: 0 })
      }
      k.soft(0, 1.17, -0.06, 0.24, 0.07, 0.3, 0.7, {
        c: EW.coral,
        ink: EW.coralI,
        n: 12,
        m: 6,
        w: 0.8,
      })
      k.rod([-0.3, 1.24, 0.46], [0.3, 1.24, 0.46], 0.035, 6, {
        c: EW.yellow,
        ink: EW.yellowI,
        w: 0.7,
      })
    }, hold)
  let t = 99,
    calm = false
  live.moves((now, dt) => {
    t += dt
    const go = t < 5 ? (calm ? 0.5 : Math.min(1, t * 3) * (1 - t / 5)) : 0,
      a = Math.sin(t < 5 ? t * 4.6 : 0) * 0.34 * go + Math.sin(now * 1.1) * 0.015
    node.rotation.x = a
    node.position.z = -a * 0.5
  })
  out.answers.push({
    id: 'rocking gull',
    at: { x, z },
    boxes: () => [{ x, z, a: f.a - 0.75, w: 0.5, d: 0.95, y: 0, h: 1.8 }],
    touch(how) {
      t = 0
      calm = how.calm
      how.play('gull')
      return 'The rocking gull rocks back and forth, and cries like a real one.'
    },
  })
}

/** A protractor with an angle of 140 degrees open on it. */
function angle(c, w, h) {
  const [x, y, r] = [w / 2, h * 0.56, w * 0.36]
  c.strokeStyle = '#fffaf0'
  c.lineWidth = w * 0.035
  c.lineCap = 'round'
  c.beginPath()
  c.arc(x, y, r, Math.PI, 0)
  c.closePath()
  c.stroke()
  for (let i = 1; i < 9; i++) {
    const t = (i * Math.PI) / 9
    c.beginPath()
    c.moveTo(x - Math.cos(t) * r, y - Math.sin(t) * r)
    c.lineTo(x - Math.cos(t) * r * 0.84, y - Math.sin(t) * r * 0.84)
    c.stroke()
  }
  c.strokeStyle = '#ffd06a'
  c.lineWidth = w * 0.05
  const t = (140 * Math.PI) / 180
  c.beginPath()
  c.moveTo(x + r * 1.1, y)
  c.lineTo(x, y)
  c.lineTo(x + Math.cos(t) * r * 1.15, y - Math.sin(t) * r * 1.15)
  c.stroke()
  c.fillStyle = '#fffaf0'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = `700 ${h * 0.24}px Kalam, "Comic Sans MS", cursive`
  c.fillText('140°', x, h * 0.82)
}
