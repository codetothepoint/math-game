import { ECHOES, loud, read } from '../../../town-games/echo-mouse/echo.ts'
import { arch, disc } from '../../../drawing/kit.js'
import { clamp, ease, put } from '../../town/copies.js'
import { C } from '../../world-09/look.js'
import { placeAt, TURN, wall } from '../land.js'
// The long wall of rock behind the glasshouse sends sounds back, and a mouse lives at the foot of it
// (specs/games/w09-growth.md GG-401 to GG-404).
export { read }
const X = -3
/** How far north the rock stands there. */
const Z = (() => {
  let z = -10
  while (Math.hypot(X, z) < wall(placeAt(X, z) + TURN)) z -= 0.01
  return z
})()
/** The way the rock faces, which is to the middle of the Hollow. */
const FACE = Math.atan2(-X, -Z)
/** In front of its door, which is this far back. */
const DOOR = 0.25
export const at = {
  x: X + Math.sin(FACE) * (0.1 + DOOR),
  z: Z + Math.cos(FACE) * (0.1 + DOOR),
}
/** Somewhere on the rock: u along it, y up it, out from it. */
const on = (u, y, out = 0) => [
  at.x + u * Math.cos(FACE) + (out - DOOR) * Math.sin(FACE),
  at.y + y,
  at.z - u * Math.sin(FACE) + (out - DOOR) * Math.cos(FACE),
]
export const box = { x: at.x, z: at.z, a: FACE, w: 1.5, d: 0.5, h: 2.2 }
/** Seconds from the beep to each echo, and from the last one to the mouse. */
const EVERY = 0.62,
  OUT = 0.9,
  STAY = 2.6,
  ALL = EVERY * ECHOES + OUT + STAY

export function still(k) {
  k.push().ry(FACE).move(0, 0, -DOOR)
  // its door: a worn arch in the rock, with a pebble step
  k.slab(arch(0.44, 0.5, 10, 0, 0), -0.12, 0.05, { c: C.stone3, ink: C.stoneI, w: 0.8 })
  k.face(arch(0.29, 0.39, 10, 0, 0), 0.055, '#3d2430')
  k.box(0, 0, 0.14, 0.34, 0.03, 0.16, { c: C.stone2, ink: C.stoneI, w: 0.6 })
  // a few crumbs
  for (const [u, v] of [
    [0.3, 0.2],
    [0.36, 0.13],
    [-0.27, 0.24],
  ])
    k.ball(u, 0.015, v, 0.022, { c: C.gold2, n: 5, m: 3, flat: 1 })
  k.pop()
}

function mouse(k) {
  const fur = { c: '#b8a9b4', ink: '#4a3a4e', w: 0.55 },
    pink = { c: '#eab3b0', ink: '#7a4452', w: 0.45 }
  k.soft(0, 0.085, -0.03, 0.075, 0.085, 0.1, 0.92, { ...fur, n: 10, m: 6 })
  k.ball(0, 0.165, 0.055, 0.062, { ...fur, n: 10, m: 6 })
  k.ball(0, 0.15, 0.12, 0.016, { ...pink, n: 6, m: 4 })
  for (const s of [-1, 1]) {
    k.push()
      .move(s * 0.055, 0.225, 0.03)
      .ry(s * 0.3)
    k.slab(disc(0.047, 10), -0.012, 0.012, { ...fur })
    k.face(disc(0.03, 9), 0.014, pink.c)
    k.pop()
    k.ball(s * 0.03, 0.178, 0.108, 0.011, { c: '#22202a', n: 5, m: 4, flat: 1 })
    k.ball(s * 0.035, 0.095, 0.065, 0.02, { ...pink, n: 6, m: 4 })
    k.ball(s * 0.045, 0.012, 0.04, 0.024, { ...pink, n: 6, m: 4 })
  }
}
/** A ring in the air, 1 from its middle, seen from both sides. */
function sound(k) {
  const rim = (r) =>
    Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * 2 * Math.PI
      return [Math.sin(a) * r, Math.cos(a) * r, 0]
    })
  k.solid(
    [...rim(1), ...rim(0.86)],
    Array.from({ length: 24 }, (_, i) => {
      const j = (i + 1) % 24
      return [i, j, 24 + j, 24 + i]
    }).flatMap((f) => [f, [...f].reverse()]),
    { c: '#fff6dd', flat: 1 },
  )
}

export function make({ add, many, calm, play, keep, player }) {
  const small = add(mouse),
    rings = many(sound, ECHOES + 1)
  let t = 99,
    said = 99,
    peek = 99
  small.rotation.y = FACE
  /** Where the nth echo comes off the rock: lower and nearer the door each time. */
  const from = (n) => on((n % 2 ? 1 : -1) * 1.5 * loud(n - 1), 0.35 + 1.5 * loud(n - 1), 0.12)
  return {
    touch() {
      // one tap while it goes on ends it (TG-26)
      if (t < ALL) {
        t = said = 99
        return ''
      }
      t = 0
      said = 0
      keep('1')
      play('beep', 0)
      player('curious', EVERY * ECHOES + OUT)
      return `AST-3R beeps. The rock beeps back ${String(ECHOES)} times, half as loud each time. Then a tiny mouse looks out of a hole and beeps too.`
    },
    stir() {
      if (t < ALL) return
      peek = 0
      play('squeak')
    },
    step(now, dt) {
      t += dt
      peek += dt
      while (said < ECHOES && t >= (said + 1) * EVERY) {
        said++
        play('beep', Math.min(4, said))
      }
      if (said === ECHOES && t >= EVERY * ECHOES + OUT && t < 90) {
        said++
        play('squeak')
        player('glad', 2.4)
      }
      for (let n = 1; n <= ECHOES + 1; n++) {
        const mine = n > ECHOES,
          start = mine ? EVERY * ECHOES + OUT : n * EVERY,
          v = (t - start) / 0.75,
          // the mouse's own is as small as the last of them
          size = 1.05 * loud(mine ? ECHOES : n)
        rings.put(
          n - 1,
          v > 0 && v < 1
            ? put(
                ...(mine ? on(0, 0.24, 0.2) : from(n)),
                FACE,
                size * (calm ? 1 : 0.35 + 0.65 * ease(v)),
              )
            : null,
        )
      }
      // it comes out, sits up to beep, and is gone again
      const s = t - EVERY * ECHOES - OUT + 0.3,
        came = Math.min(clamp(s / 0.3), clamp((STAY - s) / 0.25)),
        looks = calm ? 0 : Math.min(clamp(peek / 0.25), clamp((1.3 - peek) / 0.25)) * 0.45,
        far = Math.max(calm ? (s > 0 && s < STAY ? 1 : 0) : came, looks)
      small.visible = far > 0.01
      small.position.set(...on(0, 0.03, -0.16 + 0.32 * ease(far)))
      const sing = s > 0.3 && s < 0.7 && !calm ? Math.sin(((s - 0.3) / 0.4) * Math.PI) : 0
      small.rotation.x = -sing * 0.35
      small.scale.setScalar(1 + sing * 0.08)
    },
  }
}
