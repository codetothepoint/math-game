import { spotAt } from '../../fairgrounds/games/spot.js'
import { clamp, ease } from '../../town/copies.js'
import { C } from '../../town/parts.js'
import { SPOTS, YAW } from '../land.js'
import { BRASS, EW, PALE, WOOD } from '../parts.js'
// Margherita's paper table under its parasol (specs/games/w04-compass-point.md CO-301). One of her butterflies is so well folded that it
// goes for a little flight.
const S = SPOTS.paper,
  A = YAW + 0.1,
  F = spotAt({ x: S.x, z: S.z, a: A }),
  R = 0.86,
  TOP = 0.78,
  POLE = 2.66
export const at = { x: S.x, z: S.z },
  stand = S.from
const STOOL = F.w(-1.16, -0.42)
export const solids = [
  { x: S.x, z: S.z, r: R + 0.04 },
  { x: STOOL[0], z: STOOL[1], r: 0.24 },
]
export const box = { x: S.x, z: S.z, a: A, w: R, d: R, h: TOP + 0.5 }
const round = (r, n = 20) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * 2 * Math.PI) * r, Math.cos((i / n) * 2 * Math.PI) * r]) // prettier-ignore

export function still(k) {
  const PINK = { c: EW.pink, ink: EW.pinkI }
  k.push().ry(A)
  k.cyl(0, 0, 0, 0.34, 0.3, 0.07, 16, WOOD)
  k.cyl(0, 0.07, 0, 0.09, 0.07, TOP - 0.12, 10, WOOD)
  k.cyl(0, TOP - 0.06, 0, R, R, 0.06, 28, { ...WOOD, c: C.woodL, tc: '#f0c890' })
  // the parasol: eight panels of canvas, and a hem
  k.rod([0, TOP, 0], [0, POLE, 0], 0.035, 8, { c: EW.cream, ink: EW.pinkI, w: 0.8 })
  const rim = round(1.34, 16).map(([x, z], i) => [x, i % 2 ? 2.13 : 2.1, z]),
    low = round(1.35, 16).map(([x, z], i) => [x, i % 2 ? 1.95 : 1.99, z])
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16,
      look = Math.floor(i / 2) % 2 ? { c: EW.cream, ink: EW.pinkI, w: 0.7 } : { ...PINK, w: 0.7 },
      mid = [rim[i], rim[j]].map(([x, y, z]) => [x * 0.55, y + 0.36, z * 0.55])
    k.solid([rim[i], rim[j], mid[1], mid[0], [0, POLE, 0], [0, 2.2, 0]], [[0, 1, 2, 3], [3, 2, 4], [1, 0, 5], [0, 3, 4, 5], [1, 5, 4, 2]], { ...look, edge: 0 }) // prettier-ignore
    k.solid([low[i], low[j], rim[j], rim[i]], [[0, 1, 2, 3], [3, 2, 1, 0]], { c: look.c, flat: 1 }) // prettier-ignore
    k.path([low[i], low[j]], EW.pinkI, 0.9)
  }
  k.ball(0, POLE + 0.04, 0, 0.07, BRASS)
  // on the table: paper in a pile, a cat and a star of it, scissors, a jar of brushes
  const sheet = (x, z, a, c, y = 0, w = 0.3) => {
    k.push().move(x, TOP + y, z).ry(a) // prettier-ignore
    k.box(0, 0, 0, w, 0.018, w, { c, ink: '#7a3f5c', w: 0.55, edge: 0 })
    k.pop()
  }
  ;['#8fd3c8', '#ffd45e', '#f58e74', '#9fd0f5'].forEach((c, i) => sheet(-0.45, -0.2, 0.2 + i * 0.14, c, i * 0.018, 0.34)) // prettier-ignore
  k.push().move(0.06, TOP + 0.012, 0.44).rx(-Math.PI / 2).rz(0.16) // prettier-ignore
  const cat = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [0.1, 0.2], [0.05, 0.12], [-0.05, 0.12], [-0.1, 0.2], [-0.2, 0.2]] // prettier-ignore
  k.slab(cat, 0, 0.014, { c: '#c9b8dc', ink: '#6b3550', w: 0.7 })
  for (const s of [-1, 1]) k.face([[s * 0.085 - 0.025, 0.02], [s * 0.085 + 0.025, 0.02], [s * 0.085 + 0.025, 0.07], [s * 0.085 - 0.025, 0.07]], 0.017, '#6b3550') // prettier-ignore
  k.face(
    [
      [-0.04, -0.07],
      [0.04, -0.07],
      [0.04, -0.03],
      [-0.04, -0.03],
    ],
    0.017,
    '#6b3550',
  )
  k.pop()
  k.push().move(0.52, TOP + 0.012, 0.14).rx(-Math.PI / 2).rz(-0.3) // prettier-ignore
  const star = Array.from({ length: 16 }, (_, i) => [Math.sin((-i * Math.PI) / 8) * (i % 2 ? 0.09 : 0.18), Math.cos((i * Math.PI) / 8) * (i % 2 ? 0.09 : 0.18)]) // prettier-ignore
  k.face(star, 0.004, '#ffd45e')
  k.path(
    star.map(([x, y]) => [x, y, 0.008]),
    '#8a5a0c',
    0.45,
    true,
  )
  k.pop()
  k.push().move(-0.2, TOP + 0.014, 0.5).ry(0.7) // prettier-ignore
  for (const s of [-1, 1]) {
    k.rod([s * 0.02, 0.012, -0.02], [-s * 0.035, 0.012, 0.2], 0.016, 5, { c: '#dfe7ee', ink: EW.ironI, w: 0.6 }) // prettier-ignore
    k.cyl(s * 0.05, 0, -0.08, 0.052, 0.052, 0.022, 10, { c: EW.red, ink: EW.redI, w: 0.6 })
    k.cyl(s * 0.05, 0.006, -0.08, 0.028, 0.028, 0.02, 8, { c: '#f0c890', ink: EW.redI, w: 0.5 })
  }
  k.pop()
  k.cyl(0.3, TOP, -0.42, 0.085, 0.1, 0.19, 10, { c: EW.sea, ink: EW.seaI, w: 0.8 })
  for (const [u, v, c] of [
    [-0.03, 0, EW.yellow],
    [0.03, 0.02, EW.coral],
    [0, -0.03, EW.violet],
  ]) {
    // prettier-ignore
    k.rod([0.3 + u, TOP + 0.14, -0.42 + v], [0.3 + u * 3.4, TOP + 0.42, -0.42 + v * 3], 0.012, 5, { c: EW.green, ink: EW.greenI, w: 0.5 }) // prettier-ignore
    k.ball(0.3 + u * 3.4, TOP + 0.44, -0.42 + v * 3, 0.06, { c, ink: EW.pinkI, n: 7, m: 5, sy: 0.7, w: 0.55 }) // prettier-ignore
  }
  // her stool
  k.cyl(-1.16, 0.4, -0.42, 0.22, 0.24, 0.07, 14, PINK)
  for (let i = 0; i < 3; i++) k.rod([-1.16 + Math.sin(i * 2.1) * 0.14, 0.4, -0.42 + Math.cos(i * 2.1) * 0.14], [-1.16 + Math.sin(i * 2.1) * 0.21, 0, -0.42 + Math.cos(i * 2.1) * 0.21], 0.03, 5, PALE) // prettier-ignore
  k.pop()
}
const FLIGHT = 5.2

export function make({ add, calm, play }) {
  const body = add((k) => {
      k.ball(0, 0, 0, 0.03, { c: '#6b3550', n: 6, m: 5, sz: 3, w: 0.4 })
    }),
    wings = [1, -1].map((s) => {
      const w = add((k) => {
        const p = [[0, -0.15], [0.1, -0.17], [0.2, -0.12], [0.16, -0.02], [0.24, 0.06], [0.2, 0.18], [0.08, 0.17], [0, 0.1]].map(([x, z]) => [x * s, 0, z]) // prettier-ignore
        k.solid(p, [p.map((_, i) => i), p.map((_, i) => p.length - 1 - i)], {
          c: '#f9a8c4',
          flat: 1,
        })
        k.path(p, '#8a2f57', 0.9, true)
        for (const [x, z] of [[0.11, 0.08], [0.1, -0.09]]) k.ball(x * s, 0, z, 0.03, { c: '#fff6e0', n: 6, m: 4, sy: 0.3, flat: 1 }) // prettier-ignore
      })
      body.add(w)
      return w
    })
  let stir = 99
  const [hx, hz] = F.w(-0.5, 0.26)
  return {
    // it takes off, goes once round the parasol, and is back on the table
    stir() {
      stir = 0
      play('flap')
    },
    step(t, dt) {
      stir += dt
      const u = calm ? 1 : clamp(stir / FLIGHT),
        fly = u < 1,
        out = Math.sin(u * Math.PI),
        a = A - 1.3 + ease(u) * 2 * Math.PI,
        far = 2.15 * Math.min(1, out * 1.6),
        mix = Math.min(1, out * 2.2),
        x = hx + (S.x + Math.sin(a) * far - hx) * mix,
        z = hz + (S.z + Math.cos(a) * far - hz) * mix
      body.position.set(x, at.y + TOP + 0.05 + out * 1.5 + (fly ? Math.sin(t * 9) * 0.05 : 0), z)
      body.scale.setScalar(1.35)
      body.rotation.set(fly ? -0.3 : 0, fly ? a + Math.PI / 2 : A + 0.5, 0, 'YXZ')
      const beat = fly
        ? 0.15 + Math.sin(t * 24) * 0.85
        : calm
          ? 0.5
          : 0.55 + Math.sin(t * 1.7) * 0.25
      wings[0].rotation.z = beat
      wings[1].rotation.z = -beat
    },
  }
}
