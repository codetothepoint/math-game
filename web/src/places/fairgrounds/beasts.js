import { FAIR, fill } from './parts.js'
// The animals of the fair: goats who live in the paddock, two who play on the bandstand, and horses out at grass
// (specs/design/world-04/fairgrounds/fourfair.md §3).

/** The coats of the six goats: body, patches, horns, and the line round them. */
const COATS = [
  { c: '#fffaf0', d: '#e2d3bd', ink: '#5a4636' },
  { c: '#a8693f', d: '#fff3df', ink: '#46240f' },
  { c: '#fffaf0', d: '#4a4048', ink: '#40302c' },
  { c: '#6d5a57', d: '#e9dccb', ink: '#2c2020' },
  { c: '#e0b27a', d: '#fff6e6', ink: '#5e3a16' },
  { c: '#fffaf0', d: '#c98a55', ink: '#5a4636' },
]
const near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/** Where a goat's legs are, from the middle of it: they begin 0.46 up. */
export const HIPS = [
  [-0.13, 0.26],
  [0.13, 0.26],
  [-0.13, -0.27],
  [0.13, -0.27],
]
const round = (n, m, few) => ({ n: Math.max(5, Math.round(n * few)), m: Math.max(3, Math.round(m * few)) }) // prettier-ignore
/** A goat's body, in one of the coats, looking along +z with its feet at 0; a leg from its hip down; and its head, whose neck begins
 *  at 0, 0.66, 0.34. few: with so much of the corners its round parts have, for one that is small. */
export function goatTrunk(k, coat, few = 1) {
  const { c, d, ink } = COATS[coat],
    body = { c, ink, w: 0.8 }
  k.soft(0, 0.56, 0, 0.23, 0.22, 0.42, 0.85, { ...body, ...round(14, 8, few), at: coat % 2 ? undefined : (_, y, v) => (v < -0.15 && y > -0.3 ? d : c) }) // prettier-ignore
  k.ball(0, 0.74, -0.42, 0.085, { ...body, ...round(7, 5, few), sy: 1.5, w: 0.6 })
}
export function goatLeg(k, coat) {
  const { c, ink } = COATS[coat],
    body = { c, ink, w: 0.8 }
  k.cyl(0, -0.36, 0, 0.05, 0.065, 0.34, 7, { ...body, rim: 0, w: 0.7 })
  k.cyl(0, -0.46, 0, 0.062, 0.055, 0.11, 7, { c: '#4a3a34', ink, rim: 0, w: 0.6 })
}
export function goatHead(k, coat, kid = 1, few = 1) {
  const { c, d, ink } = COATS[coat],
    body = { c, ink, w: 0.8 }
  k.rod([0, -0.08, -0.08], [0, 0.26, 0.12], 0.13, Math.round(9 * few), { ...body, r1: 0.1 })
  k.push().move(0, 0.33, 0.16)
  k.soft(0, 0, 0.05, 0.13, 0.13, 0.17, 0.85, { ...body, ...round(12, 8, few) })
  k.soft(0, -0.05, 0.2, 0.09, 0.08, 0.1, 0.85, { c: d, ink, ...round(10, 6, few), w: 0.6 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.118, 0.035, 0.09, 0.034, { c: '#231512', ink, ...round(7, 5, few), w: 0.3 })
    k.ball(s * 0.128, 0.048, 0.105, 0.011, {
      c: '#ffffff',
      ink: '#ffffff',
      ...round(5, 3, few),
      w: 0,
    })
    k.ball(s * 0.035, -0.02, 0.29, 0.013, { c: '#7a4a3c', ink, ...round(5, 3, few), w: 0.2 })
    // ears out to the sides, and small horns that go back
    k.push().move(s * 0.13, 0.07, -0.02).rz(s * -0.45) // prettier-ignore
    k.ball(s * 0.09, 0, 0, 0.09, { c: d, ink, ...round(8, 5, few), sy: 0.5, sz: 0.55, w: 0.6 })
    k.pop()
    if (kid > 0.8) k.tube([[s * 0.05, 0.11, 0.01], [s * 0.07, 0.24, -0.05], [s * 0.09, 0.3, -0.15]], 0.026, 6, { c: '#d8c8a8', ink, w: 0.5 }) // prettier-ignore
  }
  if (kid > 0.8) k.cyl(0, -0.27, 0.19, 0.008, 0.045, 0.16, 6, { c: d, ink, rim: 0, w: 0.5 })
  k.pop()
}

/**
 * A goat that potters about by itself in a yard. It eats, looks up, chews, and now and then walks a few steps to somewhere else in
 * there. free(x, z, goats): whether it can be there. What the others see of it has look(seconds, x, z), which has it look up at
 * something, and leap(hops, y, a, stay): from place to place and up there, y high, to stand so long looking that way, and down again
 * to where down() says.
 */
export function goat(town, { x, z, a, coat, kid = 1 }, { some, free, goats }) {
  const { live, out } = town,
    all = live.hold(x, 0, z, a),
    late = coat * 1.9
  all.scale.setScalar(kid)
  const me = { x, z, a, to: null, rest: 2 + coat * 1.7, step: 0, r: 0.5 * kid }
  let y = 0,
    looks = 0, // for how long it still looks up, how far it has, and at what
    lifted = 0,
    at = [x, z],
    fly = null
  me.look = (secs, u, v) => {
    looks = secs
    at = [u, v]
    me.to = null
  }
  me.leap = (hops, high, face, stay, down, calm) => {
    fly = { hops, high, face, stay, down, calm, i: 0, t: 0, from: [me.x, me.z], y: 0 }
    me.to = null
  }
  me.flying = () => !!fly
  /** It comes down now, if it is up there already. */
  me.down = () => {
    if (fly && fly.i === fly.hops.length) fly.stay = 0
  }
  /** In the air, from hop to hop; true while it is on its way or up there. */
  const HOP = 0.4
  function flight(dt) {
    if (!fly) return false
    if (fly.calm && fly.i < fly.hops.length) {
      fly.i = fly.hops.length
      fly.t = 0
      ;[me.x, me.z] = fly.hops.at(-1)
      y = fly.high
      me.a = fly.face
    }
    fly.t += dt
    if (fly.i === fly.hops.length) {
      // up there: it turns to be seen
      me.a += near0(fly.face - me.a) * Math.min(1, dt * 7)
      if (fly.t < fly.stay) return true
      const to = fly.down()
      if (!to) return true
      if (fly.calm) {
        ;[me.x, me.z] = to
        y = 0
        fly = null
        me.rest = 3
        return false
      }
      Object.assign(fly, { hops: [to], i: 0, t: 0, from: [me.x, me.z], y, high: 0, last: true })
    }
    const [u, v] = fly.hops[fly.i],
      last = fly.i === fly.hops.length - 1,
      end = last ? fly.high : 0,
      k = Math.min(1, fly.t / HOP),
      way = Math.atan2(u - fly.from[0], v - fly.from[1])
    me.a += near0(way - me.a) * Math.min(1, dt * 14)
    me.x = fly.from[0] + (u - fly.from[0]) * k
    me.z = fly.from[1] + (v - fly.from[1]) * k
    y = fly.y + (end - fly.y) * k + Math.sin(k * Math.PI) * (last ? 0.34 : 0.2)
    if (k < 1) return true
    y = end
    Object.assign(fly, { i: fly.i + 1, t: 0, from: [u, v], y: end })
    if (fly.last) {
      fly = null
      me.rest = 3
    }
    return true
  }
  goats.push(me)
  const trunk = live.add((k) => goatTrunk(k, coat), all)
  const legs = HIPS.map(([u, v]) => {
    const leg = live.add((k) => goatLeg(k, coat), all)
    leg.position.set(u, 0.46, v)
    return leg
  })
  const head = live.add((k) => goatHead(k, coat, kid), all)
  head.position.set(0, 0.66, 0.34)
  live.moves((t, dt) => {
    const up = flight(dt)
    looks -= dt
    lifted += ((up || looks > 0 ? 1 : 0) - lifted) * Math.min(1, dt * 9)
    // on its way, or thinking of it
    if (up || looks > 0) me.rest = Math.max(me.rest, 1)
    else if (me.to) {
      const [u, v] = [me.to[0] - me.x, me.to[1] - me.z],
        l = Math.hypot(u, v),
        want = Math.atan2(u, v),
        next = [me.x + (u / l) * dt * 0.55, me.z + (v / l) * dt * 0.55]
      me.a += near0(want - me.a) * Math.min(1, dt * 4)
      if (l < 0.06) me.to = null
      else if (!free(...next, me)) me.to = null
      else if (Math.abs(near0(want - me.a)) < 0.5) {
        ;[me.x, me.z] = next
        me.step += dt * 7
      }
      if (!me.to) me.rest = 4 + some() * 9
    } else if ((me.rest -= dt) < 0) {
      me.rest = 1.5
      const at = [me.x + (some() - 0.5) * 3, me.z + (some() - 0.5) * 3]
      if (free(...at, me)) me.to = at
    }
    all.position.set(me.x, y, me.z)
    all.rotation.y = me.a
    const air = fly && !fly.calm && fly.i < fly.hops.length ? Math.sin(Math.min(1, fly.t / HOP) * Math.PI) : 0 // prettier-ignore
    legs.forEach((leg, i) => {
      // in the air its front legs go out before it and its back ones behind
      leg.rotation.x = me.to ? Math.sin(me.step + (i % 3 ? Math.PI : 0)) * 0.45 : air * (i < 2 ? -0.7 : 0.7) // prettier-ignore
    })
    trunk.position.y = me.to ? Math.abs(Math.sin(me.step)) * 0.02 : 0
    const w = Math.sin(t * 0.37 + late),
      down = me.to ? 0 : Math.min(1, Math.max(0, w * 3 + 0.3)),
      s = down * down * (3 - 2 * down)
    const [low, side] = [1.5 * s + Math.sin(t * 6 + late) * 0.05 * s, (1 - s) * Math.sin(t * 0.8 + late) * 0.55], // prettier-ignore
      see = up ? 0 : Math.max(-1.1, Math.min(1.1, near0(Math.atan2(at[0] - me.x, at[1] - me.z) - me.a))) // prettier-ignore
    head.rotation.x = low + (-0.32 - low) * lifted
    head.rotation.y = side + (see - side) * lifted
  })
  // it moves too little for its shadow to be worth more than this
  out.kept.push(me)
}

/**
 * A horse, looking along +z with its feet on the ground, for a field to have copies of. eats: with its head down in the grass.
 */
export function horse(k, { coat, mane, nose, ink }, eats) {
  const body = { c: coat, ink, w: 0.95 },
    hair = { c: mane, ink, w: 0.8 }
  for (const [u, v] of [
    [-0.2, 0.5],
    [0.2, 0.55],
    [-0.2, -0.46],
    [0.2, -0.56],
  ]) {
    // prettier-ignore
    k.cyl(u, 0.12, v, 0.075, 0.11, 0.75, 7, { ...body, rim: 0 })
    k.cyl(u, 0, v, 0.1, 0.085, 0.15, 7, { ...hair, rim: 0 })
  }
  k.soft(0, 1.02, 0, 0.33, 0.33, 0.8, 0.82, { ...body, n: 12, m: 7 })
  k.soft(0, 1.1, -0.5, 0.34, 0.33, 0.36, 0.9, { ...body, n: 10, m: 6 })
  k.rod([0, 1.22, -0.84], [0, 0.55, -1.02], 0.07, 6, { ...hair, r1: 0.12 })
  k.push().move(0, 1.12, 0.62).rx(eats ? 1.42 : 0.1) // prettier-ignore
  k.rod([0, -0.05, -0.05], [0, 0.62, 0.38], 0.21, 8, { ...body, r1: 0.15 })
  k.push().move(0, 0.68, 0.44).rx(0.72) // prettier-ignore
  k.soft(0, 0, 0.16, 0.155, 0.16, 0.34, 0.8, { ...body, n: 10, m: 6 })
  k.soft(0, -0.015, 0.44, 0.13, 0.12, 0.15, 0.85, { c: nose, ink, n: 8, m: 5, w: 0.8 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.145, 0.05, 0.12, 0.042, { c: '#231512', ink, n: 6, m: 4, w: 0.4 })
    k.cyl(s * 0.09, 0.12, -0.08, 0.055, 0.01, 0.2, 5, { ...body, w: 0.8, rim: 0 })
  }
  k.pop()
  for (let i = 0; i < 5; i++) k.ball(0, 0.18 + i * 0.13, -0.12 + i * 0.09, 0.12, { ...hair, n: 6, m: 4, sx: 0.7 }) // prettier-ignore
  k.pop()
}
/** Trodden earth. */
export function bare(k, x, z, a, b, y = -0.004) {
  const p = Array.from({ length: 22 }, (_, i) => {
    const t = (i / 22) * Math.PI * 2,
      e = 1 + 0.12 * Math.sin(t * 3 + x)
    return [x + Math.cos(t) * a * e, z + Math.sin(t) * b * e]
  })
  fill(k, p, y, '#dcc08a')
}
export const HAY = { c: FAIR.hay, ink: FAIR.hayI }
