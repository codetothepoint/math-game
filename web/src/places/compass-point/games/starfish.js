import { ARMS, isRead, R, roll, STEP, STEPS } from '../../../town-games/starfish/star.ts'
import { clamp, ease, put, ripple } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { makeClock } from './moment.js'
// The cartwheeling starfish (specs/games/w04-compass-point.md CO-601 to CO-603): out of its pool with a splash, along the sand a fifth of a
// turn at a time till its freckled arm is up again, a bow, and back.
export const read = (text) => (isRead(text) ? text : null)
const S = SPOTS.pool,
  // it goes along the beach, as the usual view sees it to the right and a little down, and its face is to whoever looks
  A = YAW - 0.3,
  on = [Math.cos(A), -Math.sin(A)],
  OUT = 2.4, // from the middle of the pool to where it comes down
  REST = -0.05, // where it sits in the pool
  FULL = STEPS * STEP
export const at = { x: S.x, z: S.z }
const STRIP = [S.x + on[0] * (OUT + FULL / 2 + 0.3), S.z + on[1] * (OUT + FULL / 2 + 0.3)]
/** The strip of sand that it rolls along, between two rows of shells. */
export const solids = [{ x: STRIP[0], z: STRIP[1], a: A, w: FULL / 2 + 0.55, d: 0.36 }]
const SKIN = { c: '#f59a3c', ink: '#7a3a0c', w: 0.9 },
  JUMP = 0.62,
  BEAT = 0.44,
  BOW = 1.1

export function still(k) {
  k.push().ry(A)
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = OUT - 0.1 + i * (FULL / 5 + 0.1),
        c = ['#f7c9b4', '#fffaf0', '#cfe6f2'][(i + (s > 0 ? 1 : 0)) % 3]
      k.ball(x, town(k, x, s * 0.5), s * 0.5, 0.075, { c, ink: '#8a6a50', n: 8, m: 4, sy: 0.5, sz: 1.2, w: 0.6 }) // prettier-ignore
    }
  k.pop()
}
/** How high the sand is at a place beside the pool, from the pool's own ground. */
const town = (k, u, v) =>
  (k.ground?.(S.x + u * Math.cos(A) + v * Math.sin(A), S.z - u * Math.sin(A) + v * Math.cos(A)) ?? 0) - (at.y ?? 0) + 0.015 // prettier-ignore

/** Five fat arms, a face in front, freckles on the arm that is up. */
function star(k) {
  const n = ARMS * 6,
    rim = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI,
        u = Math.abs(((i % 6) - 3) / 3), // 1 at the tip of an arm, 0 between two
        r = R * (0.44 + 0.56 * u ** 1.5) - (i % 6 === 0 ? 0.012 : 0)
      return [Math.sin(a) * r, Math.cos(a) * r]
    }),
    ring = (s, z) => rim.map(([x, y]) => [x * s, y * s, z])
  const faces = []
  for (const j of [0, 1]) for (let i = 0; i < n; i++) faces.push([j * n + i, (j + 1) * n + i, (j + 1) * n + ((i + 1) % n), j * n + ((i + 1) % n)]) // prettier-ignore
  // both faces go out from their middle, because an arm is no part of the next one's
  for (let i = 0; i < n; i++) faces.push([2 * n + i, 3 * n, 2 * n + ((i + 1) % n)], [i, (i + 1) % n, 3 * n + 1]) // prettier-ignore
  k.solid(
    [...ring(0.86, -0.1), ...ring(1, 0), ...ring(0.86, 0.1), [0, 0, 0.11], [0, 0, -0.11]],
    faces,
    SKIN,
  )
  // pale dots along every arm, and three freckles on the one that is up
  for (let a = 0; a < ARMS; a++)
    for (const d of [0.52, 0.68, 0.82]) {
      const t = (a / ARMS) * 2 * Math.PI
      k.ball(Math.sin(t) * R * d, Math.cos(t) * R * d, 0.1, a ? 0.016 : 0.03, { c: a ? '#ffd79a' : '#b4511a', n: 6, m: 4, sz: 0.5, flat: 1 }) // prettier-ignore
    }
}
/** Its face, which stays upright however it turns. */
function face(k) {
  for (const s of [-1, 1]) {
    k.ball(s * 0.07, 0.03, 0, 0.042, { c: '#ffffff', ink: '#7a3a0c', n: 9, m: 6, sz: 0.5, w: 0.5 })
    k.ball(s * 0.072, 0.032, 0.02, 0.022, { c: '#17121f', n: 6, m: 4, sz: 0.5, flat: 1 })
    k.ball(s * 0.125, -0.03, 0, 0.02, { c: '#f5734f', n: 6, m: 4, sz: 0.4, sy: 0.7, flat: 1 })
  }
  k.path([[-0.065, -0.03, 0.012], [-0.04, -0.06, 0.014], [0, -0.072, 0.014], [0.04, -0.06, 0.014], [0.065, -0.03, 0.012]], '#7a3a0c', 0.75) // prettier-ignore
}

export function make({ add, many, calm, play, keep, player, town }) {
  const body = add(star),
    eyes = add(face),
    drops = many((k) => {
      k.ball(0, 0, 0, 0.05, { c: '#bfe9f8', ink: '#3b87ab', n: 6, m: 5, w: 0.4 })
    }, 9),
    rings = many(ripple, 2)
  const clock = makeClock(calm)
  let stir = 9,
    wet = 99, // since the last splash
    heard = -1
  const lasts = 2 * (JUMP + STEPS * BEAT) + BOW
  const busy = () => clock.t < lasts
  /** So far along its strip, so high, so far turned; tip: how it leans toward whoever looks. */
  function show(far, high, turn, tip = 0) {
    const [x, z] = [S.x + on[0] * far, S.z + on[1] * far],
      y = town.height(x, z) + high
    for (const o of [body, eyes]) o.rotation.set(-tip, A, 0, 'YXZ')
    body.position.set(x, y, z)
    body.rotateZ(-turn)
    eyes.position.set(x + Math.sin(A) * 0.105, y + 0.105 * Math.sin(tip), z + Math.cos(A) * 0.105)
  }
  // how high the pool's water stands over the sand in its middle: as high as the highest sand within it (landing.js)
  const WATER = Math.max(...Array.from({ length: 16 }, (_, i) => town.height(S.x + Math.cos(i * 0.3927) * 1.4, S.z + Math.sin(i * 0.3927) * 1.3))) + 0.045 - at.y, // prettier-ignore
    low = roll(0).high,
    FLOAT = WATER + low - 0.14 // it sits in the water to its waist
  return {
    boxes: () => [
      { x: body.position.x, z: body.position.z, a: A, w: 0.5, d: 0.3, y: body.position.y - R, h: 2 * R + 0.1 }, // prettier-ignore
      ...(busy() ? [] : [{ x: S.x, z: S.z, a: A, w: 0.9, d: 0.7, y: at.y, h: 0.3 }]),
    ],
    show() {},
    touch() {
      if (busy()) {
        clock.end()
        return ''
      }
      keep('1')
      // or still: at the end of its strip, in the middle of its bow
      clock.start(JUMP + STEPS * BEAT + BOW / 2)
      heard = -1
      play('splash')
      player('curious', 3)
      return 'A starfish jumps out of the rock pool and cartwheels along the sand, a fifth of a turn at a time. When its freckled arm is up again it bows, and cartwheels back.'
    },
    // it waves an arm, and the water rings
    stir() {
      if (busy()) return
      stir = 0
      play('drip')
    },
    step(now, dt) {
      clock.step(dt)
      const { t } = clock
      stir += dt
      wet += dt
      const there = JUMP + STEPS * BEAT,
        beats = (s) => {
          // each fifth starts slowly, falls, and is still for a moment
          const n = Math.min(STEPS - 1e-6, Math.max(0, s / BEAT)),
            i = Math.floor(n)
          return i + clamp((n - i) * 1.18) ** 2
        }
      if (!busy()) {
        const sway = calm ? 0 : Math.sin(now * 0.9) * 0.05,
          wave = stir < 1.5 && !calm ? Math.sin(stir * 12) * 0.22 * (1 - stir / 1.5) : 0
        show(REST, FLOAT + (calm ? 0 : Math.sin(now * 1.3) * 0.015), sway + wave, 0.28)
      } else {
        const back = t > there + BOW,
          s = back ? lasts - t : Math.min(t, there), // it goes back the way it came
          n = Math.floor((back ? t - there - BOW : t - JUMP) / BEAT) + (back ? 20 : 0)
        if (s > JUMP && n !== heard && t < lasts - JUMP) {
          heard = n
          play(t > there && !back ? 'ding' : 'bounce')
        }
        if (s < JUMP) {
          const u = s / JUMP,
            from = REST,
            to = OUT
          if (wet > 0.9 && (back ? u < 0.25 : u < 0.2)) {
            wet = 0
            if (back) play('splash')
          }
          show(from + (to - from) * u, FLOAT + (low - FLOAT) * u + Math.sin(u * Math.PI) * 0.8, 0, 0.28 * (1 - u)) // prettier-ignore
        } else {
          const { far, high, turn } = roll(beats(s - JUMP)),
            bow = t > there && !back ? Math.sin(clamp((t - there) / BOW) * Math.PI) : 0
          show(OUT + far, high - bow * 0.03, turn, bow * 0.65)
        }
      }
      // the splash, and the rings that go over the pool
      for (let i = 0; i < 9; i++) {
        const u = wet / 0.7,
          a = (i / 9) * 2 * Math.PI
        drops.put(i, u < 1 && !calm ? put(S.x + Math.cos(a) * (0.15 + u * 0.6), at.y + WATER + 0.03 + (1.5 + (i % 3) * 0.5) * u - (2.1 + (i % 3) * 0.4) * u * u, S.z + Math.sin(a) * (0.15 + u * 0.6), 0, 1 - u * 0.5) : null) // prettier-ignore
      }
      for (let i = 0; i < 2; i++) {
        const u = Math.min(wet, stir) / 1.6 - i * 0.22
        rings.put(i, u > 0 && u < 1 && !calm ? put(S.x, at.y + WATER + 0.006 + i * 0.004, S.z, 0, 0.2 + ease(u) * 0.72) : null) // prettier-ignore
      }
    },
  }
}
