import { another, pigsOf, rail, read, RING, ROPES, waiting } from '../../../town-games/pig-pens/pens.ts' // prettier-ignore
import { put, span } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
// The show ring's pigs and its three ropes, as the player left them (specs/games/w04-fairgrounds.md FF-301, FF-305). The ring is round
// here: every pig is as far from the middle, for its size, as it is up close, and the posts are on the rail.
const S = SPOTS.ring,
  [fx, fz] = S.from,
  far = Math.hypot(fx - S.x, fz - S.z),
  IN = S.r - 0.55,
  RAIL = S.r + 0.14,
  ASIDE = 0.45,
  MOST = 7
export const at = { x: S.x + ((fx - S.x) / far) * RAIL, z: S.z + ((fz - S.z) / far) * RAIL },
  stand = [at.x + ((fx - S.x) / far) * 1.15, at.z + ((fz - S.z) / far) * 1.15],
  near = 11
export const box = { x: S.x, z: S.z, a: 0, w: S.r + 0.2, d: S.r + 0.2, h: 0.75 }
const COLORS = [
  ['#e4573d', '#641709'],
  ['#3f7fcb', '#12305a'],
  ['#fbc231', '#7a4c05'],
]
/** From the ring up close to this one: what is right there is to the right in the usual view, and the near side is near. */
const lies = ([x, y], r) => {
  const [u, v] = [(x / RING.w - 0.5) * 2 * r, (y / RING.h - 0.5) * 2 * r],
    [c, s] = [Math.cos(YAW), Math.sin(YAW)]
  return [S.x + u * c + v * s, S.z - u * s + v * c]
}
const post = (d) => {
  const [x, z] = lies(rail(d), 1),
    l = Math.hypot(x - S.x, z - S.z)
  return [S.x + ((x - S.x) / l) * RAIL, S.z + ((z - S.z) / l) * RAIL]
}

/** A pig, looking along +z, about 0.95 long. */
function pig(k, i) {
  const c = ['#f7a8b6', '#fbb9c4', '#f7a8b6', '#e8909f', '#fbb9c4', '#eda46c', '#f7a8b6'][i],
    ink = '#6e2a38',
    skin = { c, ink, w: 0.8 },
    dark = '#5e4046'
  k.soft(0, 0.4, -0.04, 0.25, 0.235, 0.38, 0.88, {
    ...skin,
    ...{ n: 14, m: 8 },
    at:
      i % 7 === 1
        ? (x, y, z) => (Math.sin(x * 5 + z * 7 + 1) * Math.cos(y * 4 - z * 5) > 0.5 ? '#b06a78' : c)
        : i % 7 === 2
          ? (_, __, z) => (z > -0.05 && z < 0.4 ? dark : c)
          : i % 7 === 4
            ? (_, y) => (y < -0.35 ? '#9a6b48' : c)
            : i % 7 === 6
              ? (x, y, z) => (Math.sin(x * 4 + 2) * Math.cos(z * 6) > 0.6 ? dark : c)
              : undefined,
  })
  for (const [x, z] of [[-0.13, 0.17], [0.13, 0.17], [-0.13, -0.24], [0.13, -0.24]]) k.cyl(x, 0, z, 0.05, 0.065, 0.2, 7, { ...skin, rim: 0, w: 0.6 }) // prettier-ignore
  k.ball(0, 0.5, 0.36, 0.205, { ...skin, n: 12, m: 8 })
  k.push().move(0, 0.455, 0.53).rx(Math.PI / 2) // prettier-ignore
  k.cyl(0, 0, 0, 0.085, 0.08, 0.075, 9, { c: '#ee8b9d', ink, w: 0.6 })
  for (const s of [-1, 1]) k.ball(s * 0.03, 0.078, 0, 0.014, { c: ink, n: 5, m: 3, flat: 1 })
  k.pop()
  for (const s of [-1, 1]) {
    k.ball(s * 0.085, 0.56, 0.535, 0.022, { c: '#231512', n: 6, m: 4, flat: 1 })
    k.push().move(s * 0.12, 0.66, 0.34).rz(s * -0.35).rx(0.5) // prettier-ignore
    k.cyl(0, 0, 0, 0.07, 0, 0.15, 4, { ...skin, c: '#ee8b9d', w: 0.6 })
    k.pop()
  }
  k.tube([[0, 0.5, -0.4], [0.05, 0.57, -0.46], [-0.02, 0.6, -0.47], [0.01, 0.53, -0.5]], 0.018, 5, { ...skin, w: 0.5 }) // prettier-ignore
}

/** A little to the side, where a rope would go through a pig: whoever is under one up close stands beside it here. */
function clear([x, z], ropes) {
  for (let n = 0; n < 24; n++) {
    const [d, dx, dz] = ropes
      .map((r) => {
        const [a, b] = r.map(post),
          [u, v] = [b[0] - a[0], b[1] - a[1]],
          l = Math.hypot(u, v) || 1
        return [((x - a[0]) * v - (z - a[1]) * u) / l, v / l, -u / l]
      })
      .sort((p, q) => Math.abs(p[0]) - Math.abs(q[0]))[0]
    if (Math.abs(d) >= ASIDE) break
    const by = (d < 0 ? -1 : 1) * (ASIDE - Math.abs(d) + 0.01)
    x += dx * by
    z += dz * by
  }
  return [x, z]
}

export function make({ many, calm, play }) {
  const pigs = many(pig, MOST),
    ropes = many((k, i) => {
      const [c, ink] = COLORS[i]
      k.cyl(0, 0, 0, 0.035, 0.035, 1, 6, { c, ink, w: 0.6, rim: 0 })
    }, ROPES),
    knobs = many((k, i) => {
      const [c, ink] = COLORS[Math.floor(i / 2)]
      k.ball(0, 0, 0, 0.13, { c, ink, n: 10, m: 7, w: 0.75 })
    }, ROPES * 2)
  // each time the town is set out other pigs wait for whoever has kept none, here and up close
  another()
  let now = waiting(),
    stir = 9,
    who = 0
  return {
    show(text) {
      now = (text && read(text)) || waiting()
    },
    // one of them hops
    stir() {
      stir = 0
      who = Math.floor(Math.random() * pigsOf(now).length)
      play('squeak')
    },
    step(time, dt) {
      stir += dt
      now.ropes.forEach((r, i) => {
        const [a, b] = r.map(post)
        ropes.put(i, span([a[0], at.y + 0.6, a[1]], [b[0], at.y + 0.6, b[1]]))
        knobs.put(i * 2, put(a[0], at.y + 0.68, a[1]))
        knobs.put(i * 2 + 1, put(b[0], at.y + 0.68, b[1]))
      })
      const all = pigsOf(now)
      for (let i = 0; i < MOST; i++) {
        if (!all[i]) {
          pigs.put(i, null)
          continue
        }
        const [x, z] = clear(lies(all[i], IN), now.ropes)
        const hop = i === who && stir < 0.7 && !calm ? Math.sin((stir / 0.7) * Math.PI) * 0.24 : 0,
          sway = calm ? 0 : Math.sin(time * 0.7 + i * 1.9) * 0.22
        pigs.put(i, put(x, at.y + 0.012 + hop, z, YAW + (i % 2 ? -0.7 : 0.55) + sway, 1.2))
      }
    },
  }
}
