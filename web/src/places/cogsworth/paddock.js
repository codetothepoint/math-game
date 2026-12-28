import * as THREE from 'three'
import { C } from '../town/parts.js'
import { COG, PADDOCK } from './land.js'
import { bale } from './barn.js'
import { WHEEL, fence, fill } from './parts.js'
// Behind the Feed Barn: a paddock with a pony and a horse in it, whose trough is three of the pony's, and the pump and trough in the
// middle of the barn's cog (specs/design/world-04/cogsworth/evenwheel.md §3, §4).

/** Each trough: its middle, and how long it is. The horse's is three of the pony's. */
export const TROUGHS = {
  pony: { x: -33.4, z: 18.6, long: 0.8 },
  horse: { x: -33.4, z: 21.4, long: 2.4 },
}

export function buildPaddock(town) {
  const { zone, out } = town
  const k = zone(),
    { x0, x1, z0, z1, across, stile } = PADDOCK,
    r = 1.6
  // a softer green inside, and bare earth where hooves have been
  const round = [[x0 + r, z0], [x1 - r, z0], [x1, z0 + r], [x1, z1 - r], [x1 - r, z1], [x0 + r, z1], [x0, z1 - r], [x0, z0 + r]] // prettier-ignore
  fill(k, round, -0.012, '#b3d98f')
  const patch = (x, z, a, b) => {
    const p = Array.from({ length: 20 }, (_, i) => {
      const t = (i / 20) * Math.PI * 2,
        e = 1 + 0.1 * Math.sin(t * 3 + x)
      return [x + Math.cos(t) * a * e, z + Math.sin(t) * b * e]
    })
    fill(k, p, -0.006, '#d9bd85')
  }
  patch(-32.6, 20.2, 1.5, 3)
  patch(across, stile, 1.5, 1.1)
  fence(town, k, [...round, round[0]]) // prettier-ignore
  // across it, with a gap where the stile goes
  fence(town, k, [[across, z0], [across, stile - 0.8]]) // prettier-ignore
  fence(town, k, [[across, stile + 0.8], [across, z1]]) // prettier-ignore
  for (const { x, z, long } of Object.values(TROUGHS)) trough(k, x, z, long, Math.PI / 2, HAYBOX)
  bale(k, -31.6, 0, 23.5, 0.3)
  bale(k, -26.2, 0, 16.6, -0.5)

  /* ---- the pony and the horse ---- */
  animal(town, { x: -29.6, z: 21.2, a: 0.5, size: 1.12, coat: '#a5643a', mane: '#4a2a1c', ink: '#3a1a0c', nose: '#c98a5c' }, 0) // prettier-ignore
  animal(town, { x: -27, z: 18.2, a: -0.9, size: 0.72, coat: '#f3e6cf', mane: '#c99a5c', ink: '#6e5030', nose: '#e6c9a4' }, 2.1) // prettier-ignore

  /* ---- the pump and its trough, on the barn's cog ---- */
  const c = COG.barn
  k.push().move(c.x, 0, c.z).ry(0.35)
  k.cyl(0, 0, -0.42, 0.3, 0.3, 0.1, 14, { c: C.stone, ink: C.stoneL })
  const iron = { c: WHEEL.green, ink: WHEEL.greenI }
  k.lathe(0, 0.1, -0.42, [[0.17, 0], [0.12, 0.12], [0.11, 0.85], [0.16, 0.92], [0.16, 1.02], [0.09, 1.16], [0.03, 1.26]], 12, iron) // prettier-ignore
  k.tube(
    [
      [0, 0.78, -0.36],
      [0, 0.82, -0.06],
      [0, 0.7, 0.04],
    ],
    0.05,
    7,
    iron,
  )
  k.tube([[0, 1.04, -0.5], [0, 1.2, -0.82], [0, 0.62, -1.02]], 0.035, 6, { ...iron, c: WHEEL.brass, ink: WHEEL.brassI }) // prettier-ignore
  k.pop()
  const [s, n] = [Math.sin(0.35), Math.cos(0.35)]
  trough(k, c.x + s * 0.28, c.z + n * 0.28, 1.5, 0.35, WATER)
  out.solids.push({ x: c.x, z: c.z, r: 0.98 })
}
const HAYBOX = { fill: '#e8bf5e', line: '#8a5c17' },
  WATER = { fill: '#7ccaec', line: '#2f6f96' }
/** A trough of planks, so long; full of something. */
function trough(k, x, z, long, a, { fill: c, line }) {
  k.push().move(x, 0, z).ry(a)
  const wood = { c: C.wood, ink: C.woodI, w: 0.85 }
  for (const s of [-1, 1]) k.box(s * (long / 2 - 0.14), 0, 0, 0.12, 0.2, 0.5, wood)
  k.box(0, 0.14, 0, long, 0.34, 0.52, { ...wood, tc: C.woodL })
  k.floor([[0.09 - long / 2, -0.17], [long / 2 - 0.09, -0.17], [long / 2 - 0.09, 0.17], [0.09 - long / 2, 0.17]], 0.484, c) // prettier-ignore
  k.path([[0.09 - long / 2, 0.487, -0.17], [long / 2 - 0.09, 0.487, -0.17], [long / 2 - 0.09, 0.487, 0.17], [0.09 - long / 2, 0.487, 0.17]], line, 0.6, true) // prettier-ignore
  k.pop()
}

/** A horse, looking along +z with its feet on the ground: its head and neck lift and go down to the grass, and its tail swings. */
function animal({ add, out }, { x, z, a, size, coat, mane, ink, nose }, late) {
  const all = new THREE.Group(),
    body = { c: coat, ink, w: 0.95 },
    hair = { c: mane, ink, w: 0.8 },
    part = (f, cast) => {
      const g = add(f, 0, 0, 0, cast)
      out.root.remove(g)
      return g
    }
  const trunk = part((k) => {
    for (const [u, v] of [
      [-0.2, 0.5],
      [0.2, 0.5],
      [-0.2, -0.52],
      [0.2, -0.52],
    ]) {
      // prettier-ignore
      k.cyl(u, 0.12, v, 0.075, 0.11, 0.75, 8, { ...body, rim: 0 })
      k.cyl(u, 0, v, 0.1, 0.085, 0.15, 8, { ...hair, rim: 0 })
    }
    k.soft(0, 1.02, 0, 0.33, 0.33, 0.8, 0.82, { ...body, n: 16, m: 9 })
    k.soft(0, 1.1, -0.5, 0.34, 0.33, 0.36, 0.9, { ...body, n: 14, m: 8 })
  }, true)
  const head = part((k) => {
    // the neck rises forward from where it is joined on
    k.rod([0, -0.05, -0.05], [0, 0.62, 0.38], 0.21, 10, { ...body, r1: 0.15 })
    k.push().move(0, 0.68, 0.44).rx(0.72)
    k.soft(0, 0, 0.16, 0.155, 0.16, 0.34, 0.8, { ...body, n: 14, m: 8 })
    k.soft(0, -0.015, 0.44, 0.13, 0.12, 0.15, 0.85, { c: nose, ink, n: 12, m: 7, w: 0.8 })
    for (const s of [-1, 1]) {
      k.ball(s * 0.145, 0.05, 0.12, 0.042, { c: '#231512', ink, n: 7, m: 5, w: 0.4 })
      k.ball(s * 0.07, 0.03, 0.57, 0.02, { c: '#5a3424', ink, n: 5, m: 3, w: 0.2 })
      k.cyl(s * 0.09, 0.12, -0.08, 0.055, 0.01, 0.2, 6, { ...body, w: 0.8, rim: 0 })
    }
    k.ball(0, 0.15, 0.06, 0.09, { ...hair, n: 7, m: 5, sz: 1.6 })
    k.pop()
    for (let i = 0; i < 5; i++) k.ball(0, 0.18 + i * 0.13, -0.12 + i * 0.09, 0.12, { ...hair, n: 7, m: 5, sx: 0.7 }) // prettier-ignore
  }, true)
  const tail = part((k) => {
    k.rod([0, 0, 0], [0, -0.3, -0.16], 0.06, 7, { ...hair, r1: 0.1 })
    k.rod([0, -0.28, -0.15], [0, -0.75, -0.2], 0.1, 7, { ...hair, r1: 0.03 })
  })
  head.position.set(0, 1.12, 0.62)
  tail.position.set(0, 1.22, -0.84)
  all.add(trunk, head, tail)
  all.position.set(x, 0, z)
  all.rotation.y = a
  all.scale.setScalar(size)
  out.root.add(all)
  out.solids.push({ x, z, r: 0.95 * size })
  out.shades.push({ x, y: 1 * size, z, r: 0.7 * size })
  // it eats for a while, looks up, and eats again
  out.moving.push((t) => {
    const w = Math.sin(t * 0.32 + late),
      down = Math.min(1, Math.max(0, w * 3 + 0.8))
    head.rotation.x = 1.42 * down * down * (3 - 2 * down) + Math.sin(t * 5) * 0.03 * down
    head.rotation.y = (1 - down) * Math.sin(t * 0.7 + late) * 0.3
    tail.rotation.z = Math.sin(t * 1.9 + late) * 0.28 * (0.6 + 0.4 * Math.sin(t * 0.37))
  })
}
