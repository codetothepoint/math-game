import { disc } from '../../../drawing/kit.js'
import { NEW, read, TEN } from '../../../town-games/penny-frog/frog.ts'
// The wind-up frog on the fountain's edge, its purse and its dish on the ledge in front (specs/games/w04-hearthbake.md HG-901).
// Its belly, the dish and the dollar's place hold what the player left in them.
export const at = { x: 0, z: 2.42 },
  stand = [0, 3.65]
const RIM = 0.56,
  FRONT = 0.16, // where the ledge's middle is
  BELLY = { y: 0.2, z: 0.17 },
  DISH = { x: 0.43, z: 0.2 }
const GREEN = '#7cc05a',
  DARK = '#5da244',
  INK = '#2f4a22'
const row = (i, wide, high) => [((i % 5) - 2) * wide, (0.5 - Math.floor(i / 5)) * high]

export const solids = [{ x: at.x, z: at.z + FRONT + 0.03, a: 0, w: 0.74, d: 0.2 }]
export const box = { x: at.x, z: at.z + 0.1, a: 0, w: 0.78, d: 0.34, h: 1.25 }

export function still(k) {
  const stone = { c: '#e9d6b4', tc: '#fbf0d8', ink: '#a08a62' }
  k.box(0, 0, FRONT, 1.36, RIM - 0.08, 0.34, stone)
  k.box(0, RIM - 0.08, FRONT, 1.48, 0.08, 0.46, stone)
  k.push().move(DISH.x, RIM, DISH.z)
  k.lathe(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.2, 0.025],
      [0.215, 0.04],
      [0.17, 0.03],
    ],
    14,
    { c: '#fdfdfb', ink: '#5f7f9c', w: 0.6 },
  )
  k.floor(disc(0.18, 18), 0.033, '#dbe9f4')
  k.pop()
  // the purse, open, with pennies at the top
  k.push().move(-0.45, RIM, 0.2)
  k.soft(0, 0.1, 0, 0.15, 0.1, 0.1, 0.8, { c: '#d6485c', ink: '#6b1624', n: 11, m: 6, w: 0.7 })
  k.cyl(0, 0.17, 0, 0.1, 0.105, 0.035, 14, { c: '#fbc84a', ink: '#7d4a0c', w: 0.6 })
  for (const [x, z, a] of [
    [-0.035, 0.01, 0.4],
    [0.04, -0.01, -0.3],
  ]) {
    k.push().move(x, 0.2, z).rz(a)
    k.push().rx(Math.PI / 2)
    k.cyl(0, -0.008, 0, 0.055, 0.055, 0.016, 12, { c: '#d98046', ink: '#6b3412', w: 0.5 })
    k.pop().pop()
  }
  k.pop()
}

function frog(k) {
  const skin = { c: GREEN, ink: INK, w: 0.8 }
  for (const s of [-1, 1]) {
    k.soft(s * 0.2, 0.09, -0.02, 0.07, 0.09, 0.13, 0.85, { c: DARK, ink: INK, n: 9, m: 6, w: 0.7 })
    k.soft(s * 0.17, 0.02, 0.14, 0.085, 0.02, 0.055, 0.8, { ...skin, n: 9, m: 4, w: 0.6 })
  }
  k.soft(0, 0.24, 0, 0.2, 0.24, 0.17, 0.85, { ...skin, n: 14, m: 8 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.105, 0.47, 0.03, 0.075, { ...skin, n: 9, m: 6, w: 0.7 })
    k.ball(s * 0.105, 0.48, 0.067, 0.052, { c: '#ffffff', ink: INK, n: 9, m: 6, w: 0.5 })
    k.ball(s * 0.1, 0.48, 0.105, 0.022, { c: '#2b2230', n: 8, m: 5, flat: 1 })
  }
  // a smile that goes well round, so it shows from the side as well
  k.path(
    Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8 - 0.5) * 1.5
      return [Math.sin(a) * 0.182, 0.365 + Math.abs(Math.sin(a)) * 0.03, Math.cos(a) * 0.162]
    }),
    INK,
    0.8,
  )
  // the glass
  k.soft(0, BELLY.y, 0.06, 0.158, 0.135, 0.128, 0.75, {
    c: '#e6f6fa',
    ink: '#5b93a5',
    n: 12,
    m: 7,
    w: 0.6,
  })
}
const coin = (k, r, look) => {
  k.push().rx(Math.PI / 2)
  k.cyl(0, 0, 0, r, r, 0.014, 9, look)
  k.pop()
}
// so small that a line all round would be most of them
const COPPER = { c: '#a5532a', tc: '#d98046', flat: 1, rim: 0 },
  SILVER = { c: '#66758a', tc: '#b9c6d4', flat: 1, rim: 0 }

export function make({ add, calm, play }) {
  const body = add(frog),
    wind = add((k) => {
      k.rod([0, 0, 0], [0, 0, -0.1], 0.014, 6, { c: '#a87a1c', flat: 1 })
      for (const s of [-1, 1])
        k.soft(s * 0.045, 0, -0.12, 0.045, 0.03, 0.012, 0.9, {
          c: '#fbc84a',
          ink: '#7d4a0c',
          n: 7,
          m: 4,
          w: 0.6,
        })
    }),
    pennies = Array.from({ length: TEN }, () => add((k) => coin(k, 0.027, COPPER))),
    dimes = Array.from({ length: TEN }, () =>
      add((k) => k.cyl(0, 0, 0, 0.024, 0.024, 0.014, 8, SILVER)),
    ),
    dollar = add((k) => {
      coin(k, 0.085, { c: '#dfe6ee', ink: '#5a6675', w: 0.45 })
      for (const z of [-0.001, 0.0155])
        k.face(
          Array.from({ length: 10 }, (_, i) => {
            const a = (i * Math.PI) / 5,
              r = i % 2 ? 0.021 : 0.05
            return [Math.sin(a) * r, Math.cos(a) * r]
          }),
          z,
          '#ffffff',
        )
    })
  body.position.set(at.x, at.y + RIM, at.z - 0.05)
  wind.position.set(0, 0.22, -0.15)
  body.add(wind)
  pennies.forEach((g, i) => {
    const [x, y] = row(i, 0.058, 0.078)
    // they lie against the glass, which is round
    g.position.set(x, BELLY.y + y, 0.187 - x * x * 2.6 - 0.007)
    g.rotation.y = x * 3.2
    body.add(g)
  })
  dimes.forEach((g, i) => {
    const [x, y] = row(i, 0.06, 0.07)
    g.position.set(at.x + DISH.x + x, at.y + RIM + 0.034, at.z + DISH.z + 0.045 - y)
  })
  dollar.position.set(at.x + DISH.x, at.y + RIM + 0.115, at.z + DISH.z - 0.1)
  let t = 9
  return {
    show(text) {
      const has = (text && read(text)) || NEW
      pennies.forEach((g, i) => {
        g.visible = i < has.pennies
      })
      dimes.forEach((g, i) => {
        g.visible = i < has.dimes
      })
      dollar.visible = has.dollar
    },
    stir() {
      t = 0
      play('ribbit')
    },
    step(now, dt) {
      if (calm) return
      wind.rotation.z = now * (t < 1 ? 7 : 0.6)
      if (t > 1) return
      t = Math.min(1.01, t + dt * 1.4)
      const u = Math.min(1, t)
      body.position.y = at.y + RIM + Math.abs(Math.sin(u * Math.PI * 2)) * 0.12 * (1 - u * 0.5)
      if (t > 1) body.position.y = at.y + RIM
    },
  }
}
