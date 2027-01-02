import { ALL, read, waves } from '../../../town-games/glowing-mushrooms/glow.ts'
import { clamp, ease, put } from '../../town/copies.js'
import { rnd } from '../../world-09/look.js'
import { GOLDEN } from '../culture.js'
import { height } from '../land.js'
// Sixteen mushrooms in the damp shade by the basin, under the channel (specs/games/w09-growth.md GG-701 to GG-704).
export { read }
export const at = { x: 22.2, z: -21.75 }
const WIDE = [1.15, 0.5],
  ALONG = 0.6, // they grow along the shadow of the channel
  EVERY = 1.15, // seconds from one lot going out to the next
  WINK = 1.5,
  DARK = 0.9,
  BACK = 1.6,
  STRETCH = 0.3 // how far up the last one stretches, over the heads of the others
/** Where each stands from the middle, how big it is, and how it leans. */
const EACH = (() => {
  const q = rnd(7)
  return Array.from({ length: ALL }, (_, i) => {
    const a = i * GOLDEN + 0.4,
      r = Math.sqrt((i + 0.5) / ALL),
      [u, v] = [Math.cos(a) * r * WIDE[0], Math.sin(a) * r * WIDE[1]]
    return {
      x: u * Math.cos(ALONG) + v * Math.sin(ALONG),
      z: -u * Math.sin(ALONG) + v * Math.cos(ALONG),
      size: 0.72 + q() * 0.55,
      lean: (q() - 0.5) * 0.22,
    }
  })
})()
export const solids = [{ x: at.x, z: at.z, a: ALONG, w: WIDE[0], d: WIDE[1] }]
export const box = { x: at.x, z: at.z, a: ALONG, w: WIDE[0] + 0.15, d: WIDE[1] + 0.15, h: 0.5 }
const ground = (m) => height(at.x + m.x, at.z + m.z)

export function still(k) {
  for (const m of EACH) {
    k.push()
      .move(m.x, ground(m) - at.y, m.z)
      .size(m.size)
    k.lathe(
      0,
      -0.02,
      0,
      [
        [0.055, 0],
        [0.04, 0.05],
        [0.036, 0.2],
      ],
      6,
      { c: '#efe6d6', ink: '#5c4a5e', w: 0.6 },
    )
    k.pop()
  }
}
const cap = (c, spots, ink) => (k) => {
  k.lathe(
    0,
    0,
    0,
    [
      [0.03, 0],
      [0.15, 0.01],
      [0.135, 0.065],
      [0.075, 0.125],
      [0.001, 0.14],
    ],
    7,
    { c, ink, w: 0.7 },
  )
  for (const [a, y, r] of [
    [0.4, 0.085, 0.024],
    [2.6, 0.07, 0.03],
  ])
    k.ball(Math.sin(a) * 0.112, y, Math.cos(a) * 0.112, r, { c: spots, n: 4, m: 2, flat: 1 })
}

export function make({ add, many, calm, play, keep, player }) {
  const lit = many(cap('#8ff5d2', '#f2fff9', '#2f7f74'), ALL),
    dull = many(cap('#8d86a3', '#a9a3ba', '#4a4260'), ALL),
    // light on the grass round those that glow
    glow = many(
      (k) =>
        k.floor(
          Array.from({ length: 14 }, (_, i) => [
            Math.cos((i / 14) * 2 * Math.PI) * 0.24,
            Math.sin((i / 14) * 2 * Math.PI) * 0.24,
          ]),
          0,
          '#c9f2cf',
        ),
      ALL,
    ),
    eyes = add((k) => {
      for (const s of [-1, 1]) {
        k.ball(s * 0.05, 0, 0, 0.026, { c: '#fffdf6', ink: '#2f7f74', n: 8, m: 5, w: 0.5 })
        k.ball(s * 0.05, 0, 0.018, 0.013, { c: '#22202a', n: 6, m: 4, flat: 1 })
      }
    }),
    wink = add((k) => {
      k.ball(-0.05, 0, 0, 0.026, { c: '#fffdf6', ink: '#2f7f74', n: 8, m: 5, w: 0.5 })
      k.ball(-0.05, 0, 0.018, 0.013, { c: '#22202a', n: 6, m: 4, flat: 1 })
      k.path(
        [
          [0.024, 0.004, 0.02],
          [0.05, -0.012, 0.03],
          [0.076, 0.004, 0.02],
        ],
        '#174b48',
        1.2,
      )
    })
  const neck = add((k) =>
    k.cyl(0, 0, 0, 0.038, 0.034, 1, 6, { c: '#efe6d6', ink: '#5c4a5e', w: 0.6 }),
  )
  let round = waves(Math.random),
    t = 99,
    out = 0, // how many lots have gone
    flick = 99,
    who = 0
  const LAST = round.length - 1,
    END = LAST * EVERY + WINK + DARK + BACK
  return {
    touch() {
      if (t < END) {
        t = 99
        return ''
      }
      round = waves(Math.random)
      t = 0
      out = 0
      keep('1')
      play('ding')
      player('curious', LAST * EVERY)
      return 'Half of the sixteen mushrooms go dark, then half of those left, until one still glows. It winks, and goes out too. Then they all light up again.'
    },
    stir() {
      if (t < END) return
      who = Math.floor(Math.random() * ALL)
      flick = 0
      play('drip')
    },
    step(now, dt) {
      t += dt
      flick += dt
      const busy = t < END
      if (busy)
        while (out < LAST && t >= (out + 1) * EVERY) {
          out++
          play('pop')
          if (out === LAST) player('glad', 2.5)
        }
      const winks = busy && t >= LAST * EVERY + 0.35 && t < LAST * EVERY + WINK
      const last = round[LAST][0],
        w = t - LAST * EVERY - 0.2,
        rises = busy ? Math.min(clamp(w / 0.3), clamp((WINK - 0.2 - w) / 0.2)) : 0,
        tall = STRETCH * (calm ? Math.ceil(rises) : ease(rises))
      EACH.forEach((m, i) => {
        // when this one goes, and when it comes back
        const lot = round.findIndex((w) => !w.includes(i)),
          goes = lot < 0 ? LAST * EVERY + WINK : lot * EVERY,
          back = END - BACK + (i / ALL) * (BACK - 0.3),
          on = !busy || t < goes || t >= back,
          since = Math.min(Math.abs(t - goes), Math.abs(t - back)),
          jump = calm || !busy ? 0 : Math.sin(clamp(since / 0.25) * Math.PI) * 0.03,
          y = ground(m) + 0.175 * m.size + jump + (i === last ? tall : 0),
          blink = i === who && flick < 0.5 && !calm && Math.floor(flick * 8) % 2 === 1,
          here = put(at.x + m.x, y, at.z + m.z, 0, m.size, 0, m.lean),
          shines = on && !blink
        lit.put(i, shines ? here : null)
        dull.put(i, shines ? null : here)
        const pulse = calm ? 1 : 1 + Math.sin(now * 1.6 + i) * 0.06
        glow.put(
          i,
          shines
            ? put(at.x + m.x, ground(m) + 0.025 + i * 0.0004, at.z + m.z, 0, m.size * pulse)
            : null,
        )
      })
      const m = EACH[last],
        closed = winks && t - LAST * EVERY > 0.75 && t - LAST * EVERY < 1.15
      neck.visible = tall > 0
      neck.position.set(at.x + m.x, ground(m), at.z + m.z)
      neck.scale.set(m.size, 0.18 * m.size + tall, m.size)
      for (const [g, show] of [
        [eyes, winks && !closed],
        [wink, closed],
      ]) {
        g.visible = Boolean(show)
        g.position.set(
          at.x + m.x,
          ground(m) + (0.175 + 0.06) * m.size + tall,
          at.z + m.z + 0.135 * m.size,
        )
        g.scale.setScalar(m.size * 1.15)
      }
    },
  }
}
