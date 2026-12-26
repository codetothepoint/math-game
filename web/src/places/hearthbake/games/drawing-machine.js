import { middleOf, onSlate, spin } from '../../../town-games/drawing-machine/machine.ts'
import { disc } from '../../../drawing/kit.js'
// The drawing machine: a slate lying in a toothed ring, with a small cog that rolls round it (HG-801).
export const at = { x: -13.2, z: -11.7 },
  stand = [-12.4, -10.3]
const HIGH = 0.72,
  R = 0.5, // the slate, out to the ring's teeth
  RING = 24,
  COG = 9

export const solids = [{ x: at.x, z: at.z, r: 0.72 }]
export const box = { x: at.x, z: at.z, a: 0, w: 0.72, d: 0.72, h: 1.05 }

/** A cog's outline: n teeth of depth d round a wheel of radius r. */
const wheel = (n, r, d) =>
  Array.from({ length: n * 4 }, (_, i) => {
    const a = (((i >> 2) + [0.05, 0.32, 0.5, 0.77][i & 3]) / n) * Math.PI * 2,
      far = r + ((i & 3) < 2 ? d : -d)
    return [Math.sin(a) * far, Math.cos(a) * far]
  })
const brass = { c: '#e8b23c', ink: '#6d4108' }
export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' }
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4
    k.rod(
      [Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52],
      [Math.sin(a) * 0.3, HIGH, Math.cos(a) * 0.3],
      0.055,
      6,
      wood,
    )
  }
  k.cyl(0, 0.28, 0, 0.3, 0.3, 0.05, 12, wood)
  k.cyl(0, HIGH - 0.03, 0, 0.62, 0.66, 0.09, 18, { c: '#d39351', tc: '#d39351', ink: '#5e3112' })
  // the ring: teeth all the way round its outside too, so it reads as a cog from any side
  k.cyl(0, HIGH + 0.05, 0, 0.6, 0.6, 0.05, 18, { ...brass, w: 0.7 })
  k.floor(wheel(RING, 0.655, 0.045), HIGH + 0.103, brass.ink)
  k.floor(wheel(RING, 0.64, 0.045), HIGH + 0.108, brass.c)
  k.lathe(
    0,
    HIGH + 0.1,
    0,
    [
      [0.6, 0],
      [0.59, 0.05],
      [R + 0.03, 0.05],
      [R + 0.02, 0.01],
    ],
    20,
    { c: '#f7cb5a', ink: '#6d4108', w: 0.7 },
  )
  k.floor(disc(R + 0.03, 24), HIGH + 0.113, '#33454f')
  const star = Array.from({ length: 73 }, (_, i) => {
    const [x, y] = onSlate(RING, COG, (i / 72) * 3)
    return [x * R * 0.92, HIGH + 0.118, y * R * 0.92]
  })
  k.path(star, '#fff6d8', 0.5, false)
  // the crank
  k.rod([0.6, HIGH - 0.06, 0.2], [0.78, HIGH - 0.06, 0.26], 0.03, 6, brass)
  k.rod([0.78, HIGH - 0.06, 0.26], [0.72, HIGH + 0.16, 0.44], 0.026, 6, brass)
  k.rod([0.72, HIGH + 0.16, 0.44], [0.84, HIGH + 0.16, 0.48], 0.045, 7, {
    c: '#e0564a',
    ink: '#6b1a14',
  })
}

export function make({ add, calm, play }) {
  const r = (R * COG) / RING,
    small = add((k) => {
      k.cyl(0, 0, 0, r * 0.88, r * 0.88, 0.045, 12, { c: brass.ink, flat: 1 })
      k.floor(wheel(COG, r + 0.014, 0.035), 0.046, brass.ink)
      k.floor(wheel(COG, r, 0.035), 0.05, brass.c)
      k.cyl(0, 0.05, 0, 0.05, 0.05, 0.09, 8, { c: '#e0564a', ink: '#6b1a14', w: 0.6 })
      k.floor(disc(0.035, 8, 0, r * 0.62), 0.054, '#33454f')
    })
  let lap = 0.12,
    to = lap
  const put = () => {
    const [x, y] = middleOf(RING, COG, lap)
    small.position.set(at.x + x * R, at.y + HIGH + 0.125, at.z + y * R)
    small.rotation.y = -spin(RING, COG, lap)
  }
  put()
  return {
    stir() {
      to = lap + 2 / RING
      play('tick')
    },
    step(now, dt) {
      if (calm || lap >= to) return
      lap = Math.min(to, lap + dt * 0.12)
      if (lap === to && to > 9) lap = to -= 9
      put()
    },
  }
}
