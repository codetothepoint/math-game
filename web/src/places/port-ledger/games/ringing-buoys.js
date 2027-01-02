import { read, rings as ringsOn, TOGETHER } from '../../../town-games/ringing-buoys/buoys.ts'
import { WATER } from '../harbor.js'
import { clamp, ease, put, ripple, spare } from '../../town/copies.js'
// Two bell buoys out past the dock, and who answers them (specs/games/w04-port-ledger.md PG-501 to PG-504).
export { read }
const BUOYS = [
  { x: -7.4, z: 12.4, bands: 3, c: '#d95b45', ink: '#6b1a14' },
  { x: -9.8, z: 15.6, bands: 4, c: '#2f9c93', ink: '#174b48' },
]
export const at = { x: -8.6, z: 14 }
/** They are seen, and heard, from the dock. */
export const near = 13
const WHALE = { x: -14, z: 10.8, a: 0.35 },
  BEAT = 0.42,
  UP = 1.5,
  STAY = 5.2,
  DOWN = 1.5,
  CLEAR = 1.6 // how far down it is when it can't be seen

function buoy(k, { bands, c, ink }) {
  // as many white bands as beats between its rings
  const high = 0.62,
    n = bands * 2 + 1,
    wide = (t) => 0.5 - 0.24 * t
  k.cyl(0, -0.28, 0, 0.42, 0.56, 0.28, 11, { c, ink })
  for (let i = 0; i < n; i++)
    k.cyl(0, (high * i) / n, 0, wide(i / n), wide((i + 1) / n), high / n, 11, {
      c: i % 2 ? '#fff8ea' : c,
      ink,
      rim: 0,
      w: 0.8,
    })
  for (const s of [-1, 1]) {
    k.rod([s * 0.2, high, 0], [s * 0.15, 1.2, 0], 0.028, 6, {
      c: '#5b6b7a',
      ink: '#2b3640',
      w: 0.6,
    })
    k.rod([0, high, s * 0.2], [0, 1.2, s * 0.15], 0.028, 6, {
      c: '#5b6b7a',
      ink: '#2b3640',
      w: 0.6,
    })
  }
  k.cyl(0, 1.2, 0, 0.23, 0.1, 0.1, 12, { c, ink, w: 0.8 })
  k.ball(0, 1.36, 0, 0.075, { c: '#fbc84a', ink: '#7d4a0c', n: 8, m: 5, w: 0.7 })
}
const bell = (k) =>
  k.lathe(
    0,
    -0.3,
    0,
    [
      [0.16, 0],
      [0.13, 0.05],
      [0.105, 0.15],
      [0.05, 0.22],
      [0.02, 0.27],
    ],
    12,
    { c: '#fbc84a', ink: '#7d4a0c', w: 0.8 },
  )
function whale(k) {
  const skin = { c: '#5d86ab', ink: '#1f3650' }
  k.soft(0, 0, 0, 1.15, 0.95, 2.1, 0.92, {
    ...skin,
    n: 16,
    m: 9,
    at: (x, y) => (y < -0.05 ? '#dbe8f0' : '#5d86ab'),
  })
  for (const s of [-1, 1]) {
    k.ball(s * 0.98, 0.2, 1.05, 0.13, { c: '#ffffff', ink: skin.ink, n: 9, m: 6 })
    k.ball(s * 1.05, 0.21, 1.1, 0.075, { c: '#22202a', n: 7, m: 5, flat: 1 })
    k.soft(s * 1.25, -0.25, 0.3, 0.42, 0.08, 0.28, 0.9, { ...skin, n: 10, m: 5 })
  }
  k.path(
    Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10 - 0.5) * 2.2
      return [Math.sin(a) * 1.17, -0.02 + Math.abs(Math.sin(a)) * 0.05, Math.cos(a) * 2.1]
    }),
    skin.ink,
    1,
  )
  k.soft(0, 0.93, 0.5, 0.12, 0.03, 0.08, 0.9, { c: '#2b4560', n: 8, m: 4, flat: 1 })
}
function fluke(k) {
  const skin = { c: '#5d86ab', ink: '#1f3650' }
  k.rod([0, -0.9, 0], [0, 0.15, 0], 0.2, 8, { ...skin, r1: 0.13 })
  for (const s of [-1, 1])
    k.solid(
      [
        [0, 0.05, 0.08],
        [s * 0.45, 0.3, 0.08],
        [s * 0.95, 0.62, 0],
        [s * 0.5, 0.52, -0.06],
        [0, 0.28, -0.06],
      ],
      [
        [0, 1, 2, 3, 4],
        [4, 3, 2, 1, 0],
      ],
      { ...skin, w: 0.8 },
    )
}

export function make({ add, many, calm, play, keep, player }) {
  const floats = BUOYS.map((b) => {
      const g = add(spare((k) => buoy(k, b)))
      return Object.assign(g, { bell: add(bell) })
    }),
    [whole, tail] = [add(spare(whale)), add(fluke)],
    spray = many(
      (k) => k.ball(0, 0, 0, 0.09, { c: '#eefaff', ink: '#6fb2d3', n: 6, m: 4, w: 0.5 }),
      14,
    ),
    rings = many(ripple, 6),
    waves = Array.from({ length: 6 }, () => ({ t: 9, x: 0, z: 0, s: 1 })),
    rung = [9, 9],
    knock = [9, 9]
  let beat = 99, // seconds since they were set going
    said = -1, // the last beat heard
    seen = 99, // seconds since the whale began to come up
    next = 0
  floats.forEach((g, i) => {
    g.bell.position.y = 1.18
    g.add(g.bell)
    g.position.set(BUOYS[i].x, WATER, BUOYS[i].z)
    g.rotation.order = 'YXZ'
  })
  whole.rotation.y = WHALE.a
  tail.rotation.y = WHALE.a
  const wave = (x, z, s = 1) => Object.assign(waves[next++ % waves.length], { t: 0, x, z, s })
  const busy = () => said < TOGETHER && beat < 90
  return {
    boxes: () => BUOYS.map(({ x, z }) => ({ x, z, a: 0, w: 0.6, d: 0.6, y: WATER - 0.1, h: 1.6 })),
    touch() {
      if (busy() || seen < UP + STAY + DOWN) {
        knock[0] = knock[1] = 0
        play('drip')
        for (const { x, z } of BUOYS) wave(x, z)
        return 'They bob, and carry on.'
      }
      beat = 0
      said = 0
      knock[0] = knock[1] = 0
      play('splash')
      keep('1')
      player('curious', TOGETHER * BEAT)
      return 'The buoys rock and their bells begin, one every third beat and the other every fourth. When both ring at once, a whale comes up.'
    },
    stir() {
      if (busy()) return
      const i = Math.floor(Math.random() * 2)
      knock[i] = 0
      rung[i] = 0
      play('buoy', i)
      wave(BUOYS[i].x, BUOYS[i].z)
    },
    step(now, dt) {
      beat += dt
      seen += dt
      while (busy() && beat >= (said + 1) * BEAT) {
        said++
        ringsOn(said).forEach((on, i) => {
          if (!on) return
          rung[i] = 0
          play('buoy', i)
          wave(BUOYS[i].x, BUOYS[i].z)
        })
        if (said === TOGETHER) {
          seen = -0.4
          player('glad', 5)
        }
      }
      floats.forEach((g, i) => {
        rung[i] += dt
        knock[i] += dt
        if (calm) return
        const sway =
          Math.exp(-knock[i] * 1.2) * Math.sin(knock[i] * 6) * 0.28 +
          Math.exp(-rung[i] * 2.2) * Math.sin(rung[i] * 7) * 0.2
        g.position.y = WATER + Math.sin(now * 1.3 + i * 2) * 0.04
        g.rotation.set(
          Math.sin(now * 0.9 + i) * 0.05 + sway,
          i * 0.7,
          Math.sin(now * 1.1 + i * 3) * 0.05,
        )
        g.bell.rotation.z = Math.exp(-rung[i] * 2.5) * Math.sin(rung[i] * 14) * 0.7
      })
      const was = seen - dt,
        total = UP + STAY + DOWN,
        here = seen > 0 && seen < total
      let k = here ? clamp(Math.min(seen / UP, (total - seen) / DOWN)) : 0
      if (calm && here) k = 1
      if (was <= 0 && seen > 0) {
        play('whale')
        wave(WHALE.x, WHALE.z, 3)
      }
      const u = ease(k),
        y = WATER + 0.18 - CLEAR * (1 - u) + (calm ? 0 : Math.sin(now * 1.4) * 0.05 * u)
      whole.visible = tail.visible = here
      whole.position.set(WHALE.x, y, WHALE.z)
      whole.rotation.x = calm ? 0 : -0.12 * (1 - u)
      const back = 2.75
      tail.position.set(
        WHALE.x - Math.sin(WHALE.a) * back,
        WATER - 0.1 - 1.1 * (1 - ease(clamp(k * 1.3 - 0.3))),
        WHALE.z - Math.cos(WHALE.a) * back,
      )
      tail.rotation.x = calm ? 0 : Math.sin(now * 2.2) * 0.14
      // its breath
      const blow = seen - UP * 0.6
      for (let i = 0; i < 14; i++) {
        const t = blow - (i % 7) * 0.12,
          v = t / 1.5,
          a = i * 2.4,
          far = 0.15 + (i % 4) * 0.13
        const shown = here && (calm ? i < 7 : v > 0 && v < 1)
        const w = calm ? 0.35 : v
        spray.put(
          i,
          shown
            ? put(
                WHALE.x + Math.sin(WHALE.a) * 0.5 + Math.sin(a) * far * w * 3,
                y + 0.95 + (1.9 + (i % 3) * 0.3) * 4 * w * (1 - w) * 0.75,
                WHALE.z + Math.cos(WHALE.a) * 0.5 + Math.cos(a) * far * w * 3,
                0,
                0.8 + w,
              )
            : null,
        )
      }
      waves.forEach((w, i) => {
        w.t += dt
        const v = w.t / 1.5
        rings.put(i, v < 1 && !calm ? put(w.x, WATER + 0.02, w.z, 0, (0.5 + v * 0.9) * w.s) : null)
      })
    },
  }
}
