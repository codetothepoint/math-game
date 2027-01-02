import { CRATES, place, read, tap, write } from '../../../town-games/crate-octopus/octopus.ts'
import { C } from '../../town/parts.js'
import { WATER } from '../harbor.js'
import { YAW } from '../land.js'
import { clamp, ease, put, ripple, span, spare } from '../../town/copies.js'
// The octopus off the dock, and the eight crates it can't leave alone (specs/games/w04-port-ledger.md PG-401 to PG-405).
export { read }
/** The middle of the water it lives in. */
export const at = { x: -2.5, z: 21.4 }
const STACK = { x: 1.05, z: 21.4 },
  SIZE = 0.52,
  BEADS = 6, // pieces to an arm
  STEAL = 1.25, // seconds for one crate
  GRAB = 0.42, // of them until it has it
  RISE = 0.9,
  SHOWN = 0.6, // seconds it has been up before a tap can send it home
  HOME = 0.7,
  APART = 0.07, // seconds between one crate going home and the next
  RED = '#e2604d',
  INK = '#6b1a14'
export const solids = [{ x: STACK.x, z: STACK.z, a: 0, w: SIZE + 0.05, d: SIZE + 0.05 }]

export function still(k) {
  // the pallet they stand on, by the edge
  k.box(STACK.x - at.x, 0, STACK.z - at.z, 1.16, 0.08, 1.16, { c: '#a5743f', ink: C.woodI })
}
const stacked = (i) => {
  const [x, y, z] = place(i)
  return [STACK.x + x * SIZE, 0.08 + y * SIZE, STACK.z + z * SIZE]
}

function head(k) {
  const skin = { c: RED, ink: INK }
  k.soft(0, 0.62, -0.05, 0.62, 0.66, 0.6, 0.9, { ...skin, n: 16, m: 10 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.27, 0.56, 0.42, 0.19, { c: '#fffdf6', ink: INK, n: 11, m: 7 })
    k.ball(s * 0.25, 0.55, 0.58, 0.085, { c: '#22202a', n: 8, m: 6, flat: 1 })
    k.soft(s * 0.44, 0.33, 0.4, 0.09, 0.05, 0.04, 0.9, { c: '#f39a86', n: 8, m: 4, flat: 1 })
  }
  // a smile that goes round
  k.path(
    Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8 - 0.5) * 0.9
      return [Math.sin(a) * 0.6, 0.27 + Math.abs(Math.sin(a)) * 0.12, Math.cos(a) * 0.58]
    }),
    INK,
    1.1,
  )
  for (const [x, y, z] of [
    [0.2, 1.18, 0.1],
    [-0.12, 1.22, -0.12],
    [-0.3, 1.08, 0.12],
  ])
    k.ball(x, y - 0.03, z, 0.07, { c: '#f08a72', n: 7, m: 4, flat: 1 })
}

export function make({ add, many, calm, play, keep, player }) {
  const body = add(spare(head)),
    arms = many((k, n) => {
      const b = n % BEADS,
        r = 0.2 - b * 0.02
      k.cyl(0, -0.03, 0, r, r - 0.02, 1.06, 7, { c: RED, ink: INK, rim: 0, w: 0.7 })
    }, CRATES * BEADS),
    boxes3 = many((k, n) => {
      k.box(0, 0, 0, SIZE - 0.02, SIZE - 0.02, SIZE - 0.02, {
        c: '#e2ac6c',
        tc: '#efc286',
        ink: C.woodI,
      })
      for (const s of [-1, 1])
        k.seg(
          [-SIZE * 0.4, SIZE * 0.1, s * (SIZE / 2 - 0.005)],
          [SIZE * 0.4, SIZE * (n % 2 ? 0.86 : 0.8), s * (SIZE / 2 - 0.005)],
          C.woodI,
          0.5,
        )
    }, CRATES),
    rings = many(ripple, 4),
    // each crate: on the stack, being stolen, with the octopus, or on its way home
    crates = Array.from({ length: CRATES }, () => ({ is: 'stack', t: 0, from: null, wait: 0 })),
    waves = Array.from({ length: 4 }, () => ({ t: 9, x: 0, z: 0 }))
  let has = 0,
    up = 0, // how far out of the water it is, 0 to 1
    seen = 9, // seconds since it was all the way up
    bow = 9,
    peek = 9,
    turn = 0,
    ringTurn = 0
  body.rotation.order = 'YXZ'
  const splash = (x, z) => {
    Object.assign(waves[ringTurn++ % waves.length], { t: 0, x, z })
  }
  const around = (i, spin = 0) => {
    const a = YAW + ((i + 0.5) / CRATES) * 2 * Math.PI + spin // none right in front of its face
    return [Math.sin(a), Math.cos(a)]
  }
  /** Where a crate is while it is juggled. */
  const juggled = (i) => {
    const [s, c] = around(i, turn),
      hop = Math.abs(Math.sin((turn * CRATES) / 2))
    return [at.x + s * 1.5, WATER + 1.85 + (calm ? 0 : 0.42 * hop), at.z + c * 1.5]
  }
  /** An arm from under the water to a place, bending up on the way. */
  const reach = (i, from, to, high) => {
    const spot = (u) =>
      [0, 1, 2].map(
        (n) => from[n] + (to[n] - from[n]) * u + (n === 1 ? Math.sin(u * Math.PI) * high : 0),
      )
    for (let b = 0; b < BEADS; b++)
      arms.put(i * BEADS + b, span(spot(b / BEADS), spot((b + 1) / BEADS)))
  }
  const away = (i) => {
    for (let b = 0; b < BEADS; b++) arms.put(i * BEADS + b, null)
  }
  const sunk = () => crates.every((c) => c.is === 'held')
  function settle() {
    crates.forEach((c, i) => Object.assign(c, { is: i >= CRATES - has ? 'held' : 'stack', t: 0 }))
    up = has === CRATES ? 1 : 0
    seen = 9
  }
  return {
    show(text) {
      has = (text && read(text)) || 0
      settle()
    },
    boxes: () => [
      { x: STACK.x, z: STACK.z, a: 0, w: SIZE + 0.06, d: SIZE + 0.06, y: 0, h: 1.2 },
      {
        ...{ x: at.x, z: at.z, a: 0, y: WATER - 0.1 },
        ...(up > 0.3 ? { w: 1.4, d: 1.4, h: 2.4 } : { w: 1.5, d: 1.5, h: 0.2 }),
      },
    ],
    touch() {
      if (has === CRATES && up === 1 && seen < SHOWN) return '' // let it be looked at first
      if (has === CRATES && up < 1) {
        // it hasn't shown itself yet: the tap only hurries it (PG-403)
        for (const [i, c] of crates.entries())
          if (c.is === 'steal') {
            c.is = 'held'
            away(i)
          }
        up = 1
        seen = 0
        play('star')
        splash(at.x, at.z)
        return ''
      }
      has = tap(has)
      keep(write(has))
      if (!has) {
        play('splash')
        player('glad', 2)
        crates.forEach((c, i) => {
          const from = c.is === 'steal' ? stacked(i) : juggled(i)
          Object.assign(c, { is: 'home', t: 0, wait: i * APART, from })
        })
        bow = 0
        if (calm) settle()
        return 'The octopus puts every crate back where it was, takes a bow and is gone.'
      }
      const c = crates[CRATES - has]
      if (c.is === 'home') settle() // still on its way: it is there now
      Object.assign(c, { is: 'steal', t: 0 })
      play('splash')
      if (calm) {
        c.is = 'held'
        up = has === CRATES ? 1 : 0
        seen = 9
      }
      if (has < CRATES) {
        player('curious', 1.6)
        return `An arm comes up out of the water and takes a crate. ${String(CRATES - has)} ${CRATES - has === 1 ? 'is' : 'are'} left.`
      }
      player('glad', 3)
      return 'The last crate goes, and up comes a red octopus. It juggles all eight, one to an arm.'
    },
    stir() {
      if (has === CRATES || crates.some((c) => c.is === 'steal' || c.is === 'home')) return
      peek = 0
      play('drip')
      splash(at.x + 0.5, at.z)
    },
    step(now, dt) {
      if (!calm) turn += dt * 0.95
      bow += dt
      peek += dt
      const risen = sunk() ? 1 : 0
      if (risen && !up && !calm) {
        play('star')
        splash(at.x, at.z)
      }
      up = calm ? risen : clamp(up + (risen ? dt / RISE : bow > 0.7 ? -dt / 0.6 : 0))
      seen = up < 1 ? 0 : seen + dt
      const out = ease(up),
        tip = bow < 0.7 ? Math.sin((bow / 0.7) * Math.PI) * 0.6 : 0
      body.visible = up > 0.01
      body.position.set(
        at.x + Math.sin(YAW) * 0.42, // its face in front of its arms
        WATER - 1.5 + 1.6 * out + (calm ? 0 : Math.sin(now * 2) * 0.03),
        at.z + Math.cos(YAW) * 0.42,
      )
      body.rotation.set(tip, YAW, 0)
      crates.forEach((c, i) => {
        c.t += dt
        const base = stacked(i)
        let spot = base,
          spin = 0,
          shown = true
        if (c.is === 'steal') {
          const v = Math.min(1, c.t / STEAL),
            low = [at.x + 0.9, WATER - 0.7, at.z + ((i % 3) - 1) * 0.35],
            top = [base[0], base[1] + SIZE, base[2]]
          if (v < GRAB) {
            const u = ease(v / GRAB)
            reach(
              i,
              low,
              [0, 1, 2].map((n) => low[n] + (top[n] - low[n]) * u),
              1.5 * u,
            )
          } else {
            const u = ease((v - GRAB) / (1 - GRAB)),
              to = [low[0] - 0.3, WATER - 1.3, low[2]]
            spot = [0, 1, 2].map((n) => base[n] + (to[n] - base[n]) * u)
            spot[1] += Math.sin(u * Math.PI) * 1.1
            spin = u * 1.2
            reach(i, low, [spot[0], spot[1] + SIZE, spot[2]], 1.5 * (1 - u))
          }
          if (v >= 1) {
            c.is = 'held'
            play('gulp')
            splash(low[0] - 0.3, low[2])
            away(i)
          }
        } else if (c.is === 'held') {
          shown = up > 0.35
          spot = juggled(i)
          spot[1] -= (1 - out) * 2
          spin = turn
          if (up > 0.05) {
            const [s, co] = around(i),
              wave = calm ? 0 : Math.sin(now * 5 + i * 2.4) * 0.12
            reach(
              i,
              [at.x + s * 0.5, WATER - 1.4 + out * 1.25, at.z + co * 0.5],
              [at.x + s * 1.45, WATER - 1.2 + out * (2.65 + wave), at.z + co * 1.45],
              -0.35,
            )
          } else away(i)
        } else {
          away(i)
          if (c.is === 'home') {
            const v = (c.t - c.wait) / HOME,
              u = ease(clamp(v))
            spot = [0, 1, 2].map((n) => c.from[n] + (base[n] - c.from[n]) * u)
            spot[1] += Math.sin(u * Math.PI) * 1.2
            spin = (1 - u) * 3
            if (v >= 1) {
              c.is = 'stack'
              play('thump')
            }
          }
        }
        boxes3.put(i, shown ? put(spot[0], spot[1], spot[2], spin) : null)
      })
      // the tip of an arm, looking round
      if (peek < 1.8 && !calm && !up && crates[7].is !== 'steal') {
        const u = Math.sin((peek / 1.8) * Math.PI)
        reach(
          7,
          [at.x + 0.5, WATER - 0.8, at.z],
          [at.x + 0.5 + Math.sin(peek * 6) * 0.25, WATER - 0.6 + u * 1.2, at.z + 0.1],
          0,
        )
      }
      waves.forEach((w, i) => {
        w.t += dt
        const v = w.t / 1.3
        rings.put(i, v < 1 && !calm ? put(w.x, WATER + 0.02, w.z, 0, 0.3 + v * 1.1) : null)
      })
    },
  }
}
