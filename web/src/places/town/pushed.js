import * as THREE from 'three'
import { Kit, disc } from '../../drawing/kit.js'
// what people push about town, made like AST-3R and the buildings, out of solid shapes. kit: a new kit in the world's own line
// and ink
const pushed = (R, kit, f) => {
    const g = new THREE.Group(),
      b = kit()
    f(b)
    g.add(R.build(b, { cast: false }))
    g.wheels = []
    return g
  },
  wheel = (R, kit, g, x, y, z, r, c, ink) => {
    const k = kit()
    k.push().ry(Math.PI / 2)
    k.slab(disc(r, 16), -0.035, 0.035, { c, ink, edge: 0, w: 0.8 })
    k.slab(disc(r * 0.62, 14), -0.045, 0.045, { c: '#fffaf0', ink, edge: 0, flat: 1 })
    for (let i = 0; i < 3; i++) {
      k.push().rz((i * Math.PI) / 3)
      k.box(0, -r * 0.7, 0, 0.035, r * 1.4, 0.1, { c, ink, flat: 1 })
      k.pop()
    }
    k.pop()
    const m = R.build(k, { cast: false })
    m.position.set(x, y, z)
    m.r = r
    g.add(m)
    g.wheels.push(m)
  }
const KIT = () => new Kit()
export const PUSH = {
  pram(R, kit = KIT) {
    const T = '#7cc7e8',
      D = '#4e9cc4',
      I = '#16335c',
      g = pushed(R, kit, (k) => {
        for (const s of [-1, 1]) {
          k.rod([s * 0.2, 0.2, -0.24], [s * 0.17, 0.62, 0.16], 0.026, 5, {
            c: '#6d8490',
            ink: '#13212c',
            w: 0.6,
          })
          k.rod([s * 0.2, 0.2, 0.3], [s * 0.17, 0.62, -0.12], 0.026, 5, {
            c: '#6d8490',
            ink: '#13212c',
            w: 0.6,
          })
          k.rod([s * 0.2, 0.62, -0.3], [s * 0.2, 1.02, -0.62], 0.026, 5, {
            c: '#6d8490',
            ink: '#13212c',
            w: 0.6,
          })
        }
        k.rod([-0.22, 1.02, -0.62], [0.22, 1.02, -0.62], 0.036, 6, {
          c: '#a5642f',
          ink: '#5e3112',
          w: 0.7,
        })
        k.soft(0, 0.72, 0.02, 0.25, 0.2, 0.42, 0.55, {
          c: T,
          ink: I,
          n: 16,
          m: 8,
          at: (x, y) => (y > 0.45 ? '#fff6ee' : y < -0.5 ? D : T),
        })
        k.push().move(0, 0.84, 0.2).rx(0.25)
        k.soft(0, 0.08, 0, 0.265, 0.27, 0.25, 0.8, { c: D, ink: I, n: 14, m: 8 })
        k.pop()
        k.ball(0, 0.94, -0.06, 0.12, { c: '#c98a5e', ink: '#532a15', n: 10, m: 6, w: 0.7 })
        k.ball(0, 0.99, -0.03, 0.115, { c: '#fbd05a', ink: '#7d4a0c', n: 10, m: 6, w: 0.6 })
        k.soft(0, 0.88, -0.24, 0.2, 0.07, 0.17, 0.6, {
          c: '#fbd05a',
          ink: '#7d4a0c',
          n: 12,
          m: 6,
          w: 0.7,
        })
      })
    for (const s of [-1, 1]) {
      wheel(R, kit, g, s * 0.235, 0.17, -0.26, 0.17, '#2c3a44', '#13212c')
      wheel(R, kit, g, s * 0.235, 0.17, 0.3, 0.17, '#2c3a44', '#13212c')
    }
    return g
  },
  cart(R, kit = KIT) {
    const g = pushed(R, kit, (k) => {
      k.box(0, 0.34, 0.02, 0.62, 0.3, 0.86, { c: '#4fb0a6', ink: '#174b48', tc: '#a5642f' })
      for (const s of [-1, 1])
        k.rod([s * 0.22, 0.5, -0.38], [s * 0.22, 0.98, -0.8], 0.032, 6, {
          c: '#a5642f',
          ink: '#5e3112',
          w: 0.7,
        })
      k.rod([-0.24, 0.98, -0.8], [0.24, 0.98, -0.8], 0.036, 6, {
        c: '#a5642f',
        ink: '#5e3112',
        w: 0.7,
      })
      k.box(0, 0, -0.3, 0.08, 0.34, 0.08, { c: '#a5642f', ink: '#5e3112', w: 0.7 })
      for (const [x, y, z, s] of [
        [-0.13, 0.6, 0.2, 0.62],
        [0.15, 0.6, 0.1, 0.6],
        [-0.02, 0.6, -0.2, 0.62],
      ]) {
        k.push().move(x, y, z).size(s)
        k.lathe(
          0,
          0,
          0,
          [
            [0.3, 0],
            [0.36, 0.12],
            [0.34, 0.36],
            [0.22, 0.5],
            [0.27, 0.6],
          ],
          11,
          { c: '#e8ccb0', ink: '#4a2114', w: 0.8 },
        )
        k.pop()
      }
    })
    for (const s of [-1, 1]) wheel(R, kit, g, s * 0.37, 0.27, 0.14, 0.27, '#d39351', '#5e3112')
    return g
  },
  /** A flat cart for crates. load: what is on it. */
  crates(R, kit = KIT) {
    const wood = { c: '#a5642f', ink: '#5e3112', w: 0.7 },
      g = pushed(R, kit, (k) => {
        k.box(0, 0.34, 0.02, 0.72, 0.1, 1, { c: '#2f9c93', ink: '#174b48', tc: '#d9a566' })
        for (const s of [-1, 1])
          k.rod([s * 0.26, 0.44, -0.42], [s * 0.26, 0.98, -0.8], 0.032, 6, wood)
        k.rod([-0.28, 0.98, -0.8], [0.28, 0.98, -0.8], 0.036, 6, wood)
        k.box(0, 0, -0.34, 0.08, 0.34, 0.08, wood)
      }),
      crates = kit()
    for (const [x, y, z] of [
      [-0.17, 0.44, 0.24],
      [0.17, 0.44, 0.24],
      [-0.17, 0.44, -0.14],
      [0.17, 0.44, -0.14],
      [0, 0.78, 0.06],
    ])
      crates.box(x, y, z, 0.33, 0.33, 0.36, { c: '#e2ac6c', tc: '#efc286', ink: '#5e3112', w: 0.8 })
    g.load = R.build(crates, { cast: false })
    g.add(g.load)
    for (const s of [-1, 1]) wheel(R, kit, g, s * 0.42, 0.27, 0.14, 0.27, '#fbc84a', '#7d4a0c')
    return g
  },
}
