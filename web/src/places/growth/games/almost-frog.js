import { HOPS, left, NEW, read, turn } from '../../../town-games/almost-frog/frog.ts'
import { disc } from '../../../drawing/kit.js'
import { clamp, ease } from '../../town/copies.js'
import { C } from '../../world-09/look.js'
import { POND } from '../garden.js'
import { height } from '../land.js'
import { at as pond, out } from './doubling-pond.js'
// A frog in the grass beside the pond, and the lily pad it never quite reaches (specs/games/w09-growth.md GG-501 to GG-504).
export { read }
/** Where it starts, and the middle of its pad, which floats at the pond's east end. */
const FROM = [-3.6, -19.75],
  PAD = 0.3,
  FLOATS = out(2.02, 0.1),
  // from its middle to the tip of its nose: that is what never quite gets to the pad
  NOSE = 0.2,
  ALL = Math.hypot(FLOATS[0] - FROM[0], FLOATS[1] - FROM[1]),
  LONG = ALL - PAD - NOSE,
  WAY = [(FLOATS[0] - FROM[0]) / ALL, (FLOATS[1] - FROM[1]) / ALL],
  FACE = Math.atan2(WAY[0], WAY[1]),
  HIGH = 0.17 // how high the pad floats over the pond's own ground
/** Where its middle is with its nose so far short of the pad; on the pad that is less than nothing. */
const ON = -NOSE - PAD,
  short = (d) => [FROM[0] + WAY[0] * (LONG - d), FROM[1] + WAY[1] * (LONG - d)]
export const at = { x: (FROM[0] + FLOATS[0]) / 2, z: (FROM[1] + FLOATS[1]) / 2 }
export const solids = [{ x: FROM[0], z: FROM[1], a: 0, w: 0.2, d: 0.2 }]
/** For the tests: the pad. */
export const pad = { x: FLOATS[0], z: FLOATS[1], r: PAD, nose: NOSE }
const HOP = 0.46, // seconds in the air
  REST = 0.14,
  START = 0.25,
  LOOK = START + HOPS * (HOP + REST) + 0.5,
  SIGH = LOOK + 1.1,
  STEP = SIGH + 0.55,
  BACK = 0.9
/** What it lands on: grass, and in the end the stone round the pond. */
const ground = (x, z) => {
  const [dx, dz] = [x - pond.x, z - pond.z],
    [s, c] = [Math.sin(POND.turn), Math.cos(POND.turn)],
    [u, v] = [dx * c - dz * s, dx * s + dz * c],
    edge = Math.hypot(u / (POND.a + 0.24), v / (POND.b + 0.24)),
    // it goes up to the stone over the last stretch, since a frog's front is ahead of its middle
    up = ease(clamp((1.1 - edge) / 0.08))
  return height(x, z) + (pond.y + 0.12 - height(x, z)) * up
}

export function still(k) {
  // a flat stone where each hop lands, half as far from the pad each time
  for (let n = 0; n <= HOPS; n++) {
    const [x, z] = short(LONG * left(n)),
      r = Math.min(0.21 * 0.78 ** n, LONG * left(n) * 0.24)
    k.push().move(x - at.x, ground(x, z) - at.y, z - at.z)
    // those by the pond stand up out of the grass
    k.cyl(0, n > 2 ? -0.13 : -0.02, 0, r, r * 0.92, n > 2 ? 0.16 : 0.05, 11, {
      ...{ c: C.stone2, tc: C.stone, ink: C.stoneI },
      w: Math.min(0.8, 0.3 + r * 2.5),
    })
    k.pop()
  }
  // the pad: round, with a slice out of it, and a flower on the far side
  const [x, z] = FLOATS,
    y = pond.y + HIGH - at.y
  k.push().move(x - at.x, y, z - at.z)
  k.plate([[0, 0], ...disc(PAD, 18).filter((_, i) => i !== 4)], -0.02, 0.015, {
    c: '#5f9e5c',
    ink: C.treeI,
    w: 0.7,
  })
  for (let i = 0; i < 5; i++) {
    const a = 2 + i * 1.26
    k.seg([0, 0.02, 0], [Math.cos(a) * PAD * 0.75, 0.02, Math.sin(a) * PAD * 0.75], '#7db974', 0.6)
  }
  k.pop()
}

function frog(k) {
  k.push().size(1.35)
  const skin = { c: '#7dbb5a', ink: '#2b4a24' }
  k.soft(0, 0.105, 0, 0.115, 0.09, 0.14, 0.92, {
    ...{ ...skin, n: 12, m: 7, w: 0.7 },
    at: (_, y, z) => (y < -0.1 && z > 0 ? '#e6efc0' : '#7dbb5a'),
  })
  for (const s of [-1, 1]) {
    // eyes on top, back legs folded, and small front feet
    k.ball(s * 0.06, 0.2, 0.06, 0.036, { ...skin, n: 8, m: 5, w: 0.6 })
    k.ball(s * 0.066, 0.206, 0.086, 0.022, { c: '#fffdf0', n: 7, m: 5, flat: 1 })
    k.ball(s * 0.068, 0.207, 0.102, 0.012, { c: '#22202a', n: 6, m: 4, flat: 1 })
    k.soft(s * 0.12, 0.06, -0.06, 0.04, 0.055, 0.085, 0.92, { ...skin, n: 8, m: 5, w: 0.6 })
    k.soft(s * 0.135, 0.015, 0.02, 0.035, 0.014, 0.05, 0.9, { ...skin, n: 7, m: 4, w: 0.5 })
    k.soft(s * 0.07, 0.03, 0.11, 0.022, 0.032, 0.03, 0.9, { ...skin, n: 7, m: 4, w: 0.5 })
  }
  // not quite a smile
  k.path(
    Array.from({ length: 7 }, (_, i) => {
      const a = (i / 6 - 0.5) * 1.5
      return [Math.sin(a) * 0.1, 0.112 + Math.abs(Math.sin(a)) * 0.012, 0.012 + Math.cos(a) * 0.122]
    }),
    skin.ink,
    0.7,
  )
  k.pop()
}

export function make({ add, calm, play, keep, player }) {
  const me = add(frog)
  let side = NEW,
    t = 99, // seconds since it was sent off
    back = 99, // and since it leapt home
    heard = 0,
    croak = 99
  me.rotation.order = 'YXZ'
  const put = (d, up, face, tip = 0, size = 1) => {
      const [x, z] = short(d),
        onPad = d < -NOSE,
        floor = onPad ? pond.y + HIGH + 0.015 : ground(x, z) + 0.03
      me.position.set(x, floor + up, z)
      me.rotation.set(tip, face, 0)
      me.scale.setScalar(size)
    },
    busy = () => t < STEP + 0.6 || back < BACK
  /** The moments that make a sound, once each. */
  const once = (n, sound) => {
    if (heard >= n) return
    heard = n
    play(sound)
  }
  return {
    boxes: () => [
      { x: at.x, z: at.z, a: FACE + Math.PI / 2, w: ALL / 2 + 0.15, d: 0.3, h: 0.4, y: at.y },
      { x: me.position.x, z: me.position.z, a: 0, w: 0.4, d: 0.4, h: 0.6, y: me.position.y - 0.1 },
    ],
    show(text) {
      side = (text && read(text)) || NEW
      t = back = 99
    },
    touch() {
      if (busy()) {
        t = back = 99
        return ''
      }
      side = turn(side)
      keep(side)
      heard = 0
      if (side === 'grass') {
        back = 0
        play('ribbit')
        return 'In one great leap, the frog is back where it began.'
      }
      t = 0
      play('ribbit')
      player('curious', STEP)
      return `The frog hops half of the way to its lily pad, then half of what is left, and so on, ${String(HOPS)} times. It never quite gets there. It sighs, and steps over.`
    },
    stir() {
      if (busy()) return
      croak = 0
      play('ribbit')
    },
    step(_, dt) {
      t += dt
      back += dt
      croak += dt
      const swell = croak < 0.5 && !calm ? 1 + Math.sin((croak / 0.5) * Math.PI) * 0.12 : 1
      if (back < BACK) {
        if (back > BACK * 0.95) once(9, 'thump')
        if (calm) return put(LONG, 0, FACE)
        const u = back / BACK,
          d = ON + (LONG - ON) * ease(u)
        put(d, Math.sin(u * Math.PI) * 1.5, FACE + Math.PI, Math.cos(u * Math.PI) * -0.6)
        return
      }
      if (side === 'grass') return put(LONG, 0, FACE, 0, swell)
      if (t >= STEP + 0.6) return put(ON, 0, FACE + 1.2, 0, swell) // turned round to look at you
      const n = Math.floor((t - START) / (HOP + REST))
      if (t < START)
        return put(LONG, 0, FACE, 0, calm ? 1 : 1 - 0.08 * Math.sin((t / START) * Math.PI))
      if (n < HOPS) {
        // under reduce motion it is on one stone, and then on the next (TG-50)
        const u = calm ? 1 : clamp((t - START - n * (HOP + REST)) / HOP),
          [a, b] = [LONG * left(n), LONG * left(n + 1)],
          high = 0.9 * left(n)
        once(n + 1, 'hop')
        put(
          a + (b - a) * u,
          Math.sin(u * Math.PI) * high,
          FACE,
          -Math.cos(u * Math.PI) * 0.35 * (u < 1 ? 1 : 0),
        )
        return
      }
      const last = LONG * left(HOPS)
      if (t < SIGH) {
        // it looks at the gap, and at you, and at the gap
        const s = clamp((t - LOOK + 0.4) / 1.2)
        put(last, 0, FACE + (calm ? 0 : Math.sin(s * Math.PI * 2) * 0.5), 0.12)
        if (t > LOOK + 0.5) once(HOPS + 1, 'sigh')
        return
      }
      const v = clamp((t - SIGH - 0.3) / (STEP - SIGH - 0.1)),
        u = calm ? Math.round(v) : v
      if (u > 0.5) once(HOPS + 2, 'pop')
      put(
        last - (last - ON) * ease(u),
        Math.sin(u * Math.PI) * 0.06,
        FACE + (calm ? 0 : 1.2 * clamp((t - STEP) / 0.6)),
      )
    },
  }
}
