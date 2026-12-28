import {
  FULL,
  NEW,
  ORDER,
  patch,
  read,
  SHAPE,
  tomorrow,
  write,
} from '../../../town-games/doubling-pond/pond.ts'
import { disc } from '../../../drawing/kit.js'
import { clamp, ease, put, ripple } from '../../town/copies.js'
import { duck } from '../../town/duck.js'
import { rnd } from '../../world-09/look.js'
import { POND } from '../garden.js'
import { beside } from '../land.js'
// The weed on the pond by the Timber Lab, and the ducks that eat it back (specs/games/w09-growth.md GG-301 to GG-305). The pond is
// the town's own (../garden.js).
export { read }
const [X, Z] = beside(POND.i, POND.dr),
  TURN = POND.turn,
  WATER = 0.13,
  GROW = 0.7,
  /** Seconds from the ducks coming down to the weed being gone, and to them being gone too. */
  EATEN = 3.4,
  GONE = 4.8,
  LAND = 0.8,
  DUCKS = [
    { size: 0.62, c: '#fbf6ec', ink: '#5c4a5e' },
    { size: 0.54, c: '#b98a62', ink: '#4d2f38', neck: '#4f8272' },
    { size: 0.42, c: '#f4c75e', ink: '#7a4a18' },
  ]
export const at = { x: X, z: Z }
export const box = { x: X, z: Z, a: TURN, w: SHAPE.a, d: SHAPE.b, h: 0.2 }
/** From the pond's own ground to the town's. */
export const out = (u, v) => [
  X + u * Math.cos(TURN) + v * Math.sin(TURN),
  Z - u * Math.sin(TURN) + v * Math.cos(TURN),
]
const middle = (i) => {
  const p = patch(i),
    sum = p.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0])
  return sum.map((v) => v / p.length)
}

export function make({ many, add, calm, play, keep, player }) {
  const q = rnd(91),
    centers = Array.from({ length: FULL }, (_, i) => middle(i)),
    weed = many((k, i) => {
      const [u, v] = centers[i]
      k.floor(
        patch(i).map(([x, z]) => [x - u, z - v]),
        0,
        '#8fb56a',
      )
      for (const s of [-1, 1])
        k.floor(
          disc(0.07 + q() * 0.05, 7, s * (0.08 + q() * 0.07), (q() - 0.5) * 0.3),
          0.005,
          s > 0 ? '#a7c77d' : '#7da65e',
        )
    }, FULL),
    rings = many(ripple, 4),
    waves = Array.from({ length: 4 }, () => ({ t: 9, x: X, z: Z })),
    birds = DUCKS.map((d) => add((k) => duck(k, d)))
  let n = NEW, // as kept
    from = NEW, // as it was before the last day
    t = 99,
    turn = 0
  const place = ORDER.reduce((all, i, k) => Object.assign(all, { [i]: k }), [])
  const eating = () => from === FULL && n === 1 && t < GONE
  const ring = (x, z) => Object.assign(waves[turn++ % waves.length], { t: 0, x, z })
  return {
    show(text) {
      n = (text && read(text)) || NEW
      from = n
      t = 99
    },
    touch() {
      from = n
      n = tomorrow(n)
      keep(write(n))
      t = calm ? 99 : 0
      if (from === FULL) {
        play('splash')
        play('quack', 0)
        player('glad', 3)
        return 'Three ducks come down and eat the weed. One patch is left.'
      }
      play('bloom', Math.min(4, Math.log2(n) - 1))
      player('curious', 1.4)
      return n === FULL
        ? 'A day goes by, and the weed doubles. The pond is full.'
        : `A day goes by, and the weed doubles. Now ${String(n)} of 32 patches are green.`
    },
    stir() {
      if (t < GONE) return
      play('drip')
      ring(...out(0.9, 0.1))
    },
    step(now, dt) {
      const before = t
      t += dt
      const ducks = eating()
      for (let i = 0; i < FULL; i++) {
        const k = place[i], // the kth to grow
          [u, v] = centers[i],
          [x, z] = out(u, v)
        let size = 0
        if (ducks)
          size =
            k === 0 ? 1 : 1 - clamp((t - LAND - ((FULL - k) / FULL) * (EATEN - LAND - 0.3)) / 0.3)
        else if (k < n)
          size =
            k < from || from > n ? 1 : ease(clamp((t - ((k - from) / n) * 0.35) / (GROW - 0.35)))
        const sway = calm ? 0 : Math.sin(now * 0.8 + u * 2) * 0.004
        weed.put(i, size > 0.01 ? put(x, at.y + WATER + 0.004 + sway * size, z, TURN, size) : null)
      }
      birds.forEach((g, i) => {
        const here = ducks && t > i * 0.15
        g.visible = here
        if (!here) return
        const s = t - i * 0.15,
          down = clamp(s / LAND),
          off = clamp((t - EATEN - i * 0.12) / (GONE - EATEN - 0.24)),
          // round and round, over all of it
          a = 0.6 + i * 2.1 - s * 1.5,
          r = 0.35 + 0.42 * Math.abs(Math.sin(s * 0.8 + i)),
          // but not over the frog's pad, at the east end
          east = Math.cos(a) > 0 ? 0.7 : 1,
          [x, z] = out(
            Math.cos(a) * r * SHAPE.a * east + off * 3,
            Math.sin(a) * r * SHAPE.b - off * 3,
          )
        g.position.set(x, at.y + WATER + 0.02 + (1 - ease(down)) * 3 + off * off * 5, z)
        g.rotation.y = TURN + (off > 0 ? 2.4 : Math.PI - a)
        g.rotation.x = off > 0 ? -0.3 : Math.max(0, Math.sin(s * 5 + i)) * 0.5 * down
        if (down === 1 && (before - i * 0.15) / LAND < 1) {
          ring(x, z)
          play('quack', i)
        }
      })
      if (ducks && Math.floor(before / 0.5) !== Math.floor(t / 0.5) && t > LAND && t < EATEN)
        play('gulp')
      waves.forEach((w, i) => {
        w.t += dt
        const v = w.t / 1.4
        rings.put(i, v < 1 && !calm ? put(w.x, at.y + WATER + 0.012, w.z, 0, 0.1 + v * 0.35) : null)
      })
    },
  }
}
