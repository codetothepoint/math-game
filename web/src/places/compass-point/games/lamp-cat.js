import { isRead, places, POUNCES } from '../../../town-games/lamp-cat/cat.ts'
import { clamp, ease } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { makeClock } from './moment.js'
// Cat and the light (specs/games/w04-compass-point.md CO-401 to CO-403): the spot of light that the lighthouse throws on its lawn goes
// from place to place, and a cat is always one pounce late. In the end it sits down on it.
export const read = (text) => (isRead(text) ? text : null)
const S = SPOTS.cat,
  HOME = [-0.5, 0.35] // from the middle of the lawn
export const at = { x: S.x, z: S.z }
export const solids = [{ x: S.x + HOME[0], z: S.z + HOME[1], r: 0.4 }]
const FUR = { c: '#7d7488', ink: '#2f2838', w: 0.8 },
  PALE = { c: '#fffaf0', ink: '#2f2838', w: 0.6 }
/** How long the light takes to go on, the cat to gather itself, to leap, and to be puzzled. */
const AWAY = 0.34,
  GATHER = 0.5,
  LEAP = 0.42,
  PUZZLED = 0.24,
  EACH = AWAY + GATHER + LEAP + PUZZLED,
  SIT = 1.5

/** Its body, looking along +z, its middle at 0. */
function body(k) {
  k.ball(0, 0, 0, 0.17, { ...FUR, n: 12, m: 8, sz: 1.72, sx: 0.96 })
  k.ball(0, -0.05, 0.1, 0.13, { c: PALE.c, n: 10, m: 6, sz: 1.1, sx: 0.8, flat: 1 })
  for (let i = 0; i < 3; i++) k.path([[-0.13, 0.11, -0.16 + i * 0.1], [0, 0.175, -0.16 + i * 0.1], [0.13, 0.11, -0.16 + i * 0.1]], '#564c63', 1.3) // prettier-ignore
}
function head(k) {
  k.ball(0, 0, 0, 0.165, { ...FUR, n: 12, m: 8, sx: 1.12, sz: 0.92 })
  for (const s of [-1, 1]) {
    k.solid([[s * 0.05, 0.11, 0.05], [s * 0.17, 0.08, 0.03], [s * 0.11, 0.1, -0.06], [s * 0.135, 0.28, 0]], [[0, 1, 3], [1, 2, 3], [2, 0, 3], [1, 0, 3], [2, 1, 3], [0, 2, 3]], FUR) // prettier-ignore
    k.ball(s * 0.07, 0.03, 0.13, 0.042, { c: '#ffe27a', ink: '#2f2838', n: 8, m: 6, sz: 0.6, w: 0.5 }) // prettier-ignore
    k.ball(s * 0.07, 0.03, 0.155, 0.02, { c: '#17121f', n: 6, m: 4, sy: 1.5, flat: 1 })
    for (const y of [-0.05, -0.02]) k.seg([s * 0.06, -0.045, 0.14], [s * 0.24, y - 0.01, 0.12], '#fffaf0', 0.5) // prettier-ignore
  }
  k.ball(0, -0.05, 0.125, 0.06, { ...PALE, n: 8, m: 5, sy: 0.75, w: 0.4 })
  k.ball(0, -0.022, 0.18, 0.02, { c: '#f5a3b3', n: 6, m: 4, flat: 1 })
  // its collar, with a bell
  k.cyl(0, -0.15, -0.02, 0.12, 0.13, 0.04, 12, { c: '#f0785a', ink: '#6b2212', w: 0.6 })
  k.ball(0, -0.15, 0.11, 0.03, { c: '#fbc231', ink: '#7a4c05', n: 6, m: 5, w: 0.5 })
}
/** A pair of legs, down from 0. */
const legs = (k) => {
  for (const s of [-1, 1]) {
    k.rod([s * 0.09, 0.02, 0], [s * 0.09, -0.2, 0], 0.046, 7, FUR)
    k.ball(s * 0.09, -0.21, 0.02, 0.055, { ...PALE, n: 8, m: 5, sy: 0.7, sz: 1.25 })
  }
}
/** It is a big cat. */
const SIZE = 1.55
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function make({ add, calm, play, keep, player }) {
  const spot = add((k) => {
      const ring = (r, y, c) => k.floor(Array.from({ length: 26 }, (_, i) => [Math.sin((i / 26) * 6.28319) * r, Math.cos((i / 26) * 6.28319) * r]), y, c) // prettier-ignore
      ring(0.8, 0, '#e3ee9a')
      ring(0.69, 0.006, '#fff2a0')
      ring(0.48, 0.012, '#fffbd8')
    }),
    cat = add(body),
    face = add(head),
    fore = add(legs),
    hind = add(legs),
    tail = [0, 1, 2].map((i) => add((k) => {
      k.rod([0, 0, 0], [0, 0, -0.17], 0.042 - i * 0.006, 7, i === 2 ? { ...PALE, w: 0.8 } : FUR)
    })) // prettier-ignore
  cat.add(face, fore, hind, tail[0])
  tail[0].add(tail[1])
  tail[1].add(tail[2])
  for (const o of [cat, face, fore, hind, ...tail]) o.rotation.order = 'YXZ'
  const clock = makeClock(calm)
  let way = null,
    begins = 0,
    stir = 9,
    heard = -1,
    turn = YAW + 0.3
  const lasts = () => POUNCES * EACH + SIT
  const busy = () => way !== null && clock.t < lasts()
  /** Every joint for how it holds itself: sitting, low before a leap, or stretched out in the air. */
  function hold({
    x,
    z,
    y = 0,
    sits = 0,
    low = 0,
    air = 0,
    wag = 0,
    nod = 0,
    look = 0,
    wiggle = 0,
  }) {
    cat.position.set(x, at.y + y + (0.3 - 0.06 * sits - 0.11 * low + 0.02 * air) * SIZE, z)
    cat.scale.setScalar(SIZE)
    cat.rotation.set(-0.72 * sits + 0.16 * low - 0.1 * air, turn + wiggle, 0)
    face.position.set(0, 0.13 + 0.07 * sits - 0.05 * low, 0.28 - 0.04 * sits + 0.04 * air)
    face.rotation.set(0.72 * sits - 0.1 * low + nod, look, 0)
    fore.position.set(0, -0.04 + 0.03 * sits, 0.19)
    fore.rotation.set(0.72 * sits - 0.95 * low - 1.25 * air, 0, 0)
    hind.position.set(0, -0.04 + 0.06 * sits, -0.17)
    hind.rotation.set(-0.62 * sits + 0.9 * low + 1.25 * air, 0, 0)
    tail[0].position.set(0, 0.05, -0.27)
    tail[0].rotation.set((sits ? 0.5 : 0.35) - 0.25 * low, wag * 0.5, 0)
    tail[1].position.set(0, 0, -0.16)
    tail[1].rotation.set(0.45 - 0.5 * air, wag * 0.7, 0)
    tail[2].position.set(0, 0, -0.16)
    tail[2].rotation.set(0.5 - 0.5 * air, wag * 0.9, 0)
  }
  const to = (p) => [S.x + p[0], S.z + p[1]]
  const bright = (p, size = 1) => {
    const [x, z] = to(p)
    spot.position.set(x, at.y + 0.035, z)
    spot.scale.setScalar(size)
  }
  return {
    boxes: () => [
      { x: cat.position.x, z: cat.position.z, a: turn, w: 0.4, d: 0.55, y: at.y, h: 1.1 },
      { x: spot.position.x, z: spot.position.z, a: 0, w: 0.55, d: 0.55, y: at.y, h: 0.08 },
    ],
    show() {},
    touch(me) {
      if (busy()) {
        clock.end()
        return ''
      }
      keep('1')
      way = [HOME, ...places(HOME, [me.x - S.x, me.z - S.z], begins)]
      begins = (begins + 0.29) % 1
      // or still: low before a leap, and the light somewhere else
      clock.start(2 * EACH + AWAY + GATHER * 0.7)
      heard = -1
      play('meow')
      player('curious', 3)
      return 'The lighthouse’s spot of light goes round its lawn. The cat pounces on it five times, and every time it has just gone. In the end the cat sits down on it.'
    },
    // its tail goes, and it looks up at the lighthouse
    stir() {
      if (busy()) return
      stir = 0
      play('purr')
    },
    step(now, dt) {
      clock.step(dt)
      const { t } = clock
      stir += dt
      const slow = calm ? 0 : Math.sin(now * 1.4) * 0.5
      if (!busy()) {
        // it sits on the light, very pleased; or, before anybody has come by, beside it
        const up = stir < 2.2 && !calm ? Math.sin((stir / 2.2) * Math.PI) : 0
        turn += near(YAW + 0.3 - turn) * (calm ? 1 : Math.min(1, dt * 5))
        const [x, z] = to(HOME)
        bright([HOME[0], HOME[1]], 1)
        hold({ x, z, sits: 1, wag: slow * 0.5 + up * Math.sin(stir * 9) * 0.8, nod: -0.25 * up, look: 0.35 * up }) // prettier-ignore
        return
      }
      const n = Math.min(POUNCES, Math.floor(t / EACH)),
        u = t - n * EACH
      if (n === POUNCES) {
        // it has it: twice round, and down
        const s = clamp(u / SIT),
          [x, z] = to(HOME)
        bright(HOME)
        turn += s < 0.62 ? dt * 7.2 : near(YAW + 0.3 - turn) * Math.min(1, dt * 9)
        hold({ x, z, sits: ease(clamp((s - 0.6) / 0.3)), y: s < 0.6 ? Math.abs(Math.sin(s * 30)) * 0.03 : 0, wag: Math.sin(s * 20) * 0.5 }) // prettier-ignore
        return
      }
      const a = way[n], // where the light was, and the cat is
        b = way[n + 1],
        go = ease(clamp(u / AWAY)),
        leap = clamp((u - AWAY - GATHER) / LEAP),
        last = n === POUNCES - 1,
        // it comes down just short of where the light is by now; only the last time the light stays
        on = ease(leap),
        [ax, az] = to(a),
        [bx, bz] = to(b),
        gather = clamp((u - AWAY) / 0.16) * (1 - clamp((leap - 0.02) * 9)),
        want = Math.atan2(bx - ax, bz - az)
      bright([a[0] + (b[0] - a[0]) * go, a[1] + (b[1] - a[1]) * go], 1 + Math.sin(go * Math.PI) * 0.25) // prettier-ignore
      turn += near(want - turn) * (calm ? 1 : Math.min(1, dt * 16))
      if (leap > 0 && heard < n) {
        heard = n
        play(last ? 'purr' : 'hop')
      }
      const late = clamp((u - AWAY - GATHER - LEAP) / PUZZLED)
      hold({
        ...{ x: ax + (bx - ax) * on, z: az + (bz - az) * on },
        y: Math.sin(leap * Math.PI) * 0.62,
        low: Math.max(gather, leap > 0.9 ? (1 - late) * 0.5 : 0),
        air: leap > 0 && leap < 1 ? Math.sin(leap * Math.PI) : 0,
        wag: gather * Math.sin(u * 30) * 0.5,
        wiggle: gather * Math.sin(u * 34) * 0.13,
        nod: gather * -0.1,
        look: late && !last ? Math.sin(late * 9) * 0.5 : 0,
      })
    },
  }
}
