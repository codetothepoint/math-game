import {
  BIGGEST,
  CATS,
  CHAIRS,
  isRead,
  leftOver,
  seats,
} from '../../../town-games/musical-cats/cats.ts'
import { C } from '../../town/parts.js'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
import { WHEEL } from '../parts.js'
// Six cats and five chairs beside the Hall, round the gramophone for the festival's dances (specs/games/w04-cogsworth.md CG-701 to CG-703).
export const at = { x: SPOTS.cats.x, z: SPOTS.cats.z }
export const read = (text) => (isRead(text) ? text : null)
const RING = 0.74, // the chairs, their backs to the middle
  RUN = 1.24,
  SEAT = 0.43,
  PACE = 3.3, // how far round they trot in a second
  SPEED = PACE / RUN,
  SLOW = 0.25, // what they lose as they set off, in seconds
  JUMP = 0.45
export const solids = [{ x: at.x, z: at.z, r: 1.5 }]
export const box = { x: at.x, z: at.z, a: 0, w: 1.15, d: 1.15, h: 1.15 }
/** A few bars that never get to their end: which stone of the scale, or a rest. */
const TUNE = [5, 7, 8, 7, 5, 7, 4, null, 5, 7, 8, 9, 8, 7, 5, null],
  BEAT = 0.19

const COATS = [
    { c: '#f0953f', dark: '#c96a22', ink: '#5e2f10', pale: '#ffe9cf', size: 1.42 }, // the biggest
    { c: '#4a4c5e', dark: '#34354a', ink: '#1d1d2b', pale: '#fffaf2', size: 0.92 },
    { c: '#fbf4e8', dark: '#d9b98c', ink: '#6e5a44', pale: '#ffffff', size: 1 },
    { c: '#a9b0c4', dark: '#7f879e', ink: '#3a4054', pale: '#eef1f7', size: 0.96 },
    { c: '#8a5a3c', dark: '#5f3a24', ink: '#2e1a10', pale: '#f0d8bd', size: 1.04 },
    { c: '#e8c26a', dark: '#c0913a', ink: '#5a3f10', pale: '#fff3d6', size: 0.88 },
  ],
  /** Before the first time: three on the chairs, one under one and two beside them, all asleep. */
  ASLEEP = [
    { r: RING, turn: 0, y: SEAT, face: 0.4 },
    { r: RING, turn: 1, y: SEAT, face: -0.5 },
    { r: RING + 0.2, turn: 0.02, y: 0, face: 0.1 },
    { r: RING, turn: 4, y: SEAT, face: 0.4 },
    { r: RUN - 0.04, turn: 4.45, y: 0, face: -0.6 },
    { r: RUN - 0.06, turn: 0.52, y: 0, face: 0.6 },
  ]

export function still(k) {
  for (let i = 0; i < CHAIRS; i++) {
    const a = around(i)
    k.push()
      .move(Math.sin(a) * RING, 0, Math.cos(a) * RING)
      .ry(a)
    const wood = { c: [WHEEL.red, '#3e8e7a', '#e8b23c', '#5b7fd0', '#e85d8a'][i], ink: C.woodI, w: 0.7, edge: 0.4 } // prettier-ignore
    for (const u of [-0.17, 0.17]) {
      k.box(u, 0, 0.16, 0.06, 0.38, 0.06, { ...wood, edge: 0 })
      k.box(u, 0, -0.18, 0.06, 0.9, 0.06, { ...wood, edge: 0 })
    }
    k.box(0, 0.36, 0, 0.46, 0.06, 0.44, wood)
    k.box(0, 0.62, -0.18, 0.38, 0.22, 0.05, wood)
    k.pop()
  }
  // the gramophone on its little table
  k.cyl(0, 0, 0, 0.2, 0.16, 0.05, 10, { c: C.wood, ink: C.woodI })
  k.cyl(0, 0.05, 0, 0.05, 0.05, 0.42, 7, { c: C.wood, ink: C.woodI })
  k.cyl(0, 0.46, 0, 0.28, 0.28, 0.04, 14, { c: C.woodL, ink: C.woodI })
  k.box(0, 0.5, 0, 0.34, 0.15, 0.34, { c: '#8a4a2c', ink: C.woodI })
}
/** Which way out from the middle the ith place is. */
function around(i) {
  return Math.PI / 4 + (i / CHAIRS) * 2 * Math.PI
}
const horn = (k) => {
  const brass = { c: WHEEL.brass, ink: WHEEL.brassI }
  k.tube(
    [
      [0, 0, 0],
      [0, 0.16, -0.05],
      [0, 0.28, 0],
    ],
    0.025,
    6,
    { ...brass, w: 0.6 },
  )
  k.push().move(0, 0.28, 0).rx(0.85).size(1.35)
  k.lathe(0, 0, 0, [[0.028, 0], [0.05, 0.12], [0.1, 0.24], [0.2, 0.33], [0.24, 0.35], [0.17, 0.31], [0.05, 0.2]], 12, { ...brass, bands: [WHEEL.brass, WHEEL.brass, WHEEL.brassL, WHEEL.brassL, '#ffe9a8', '#b87a1a'] }) // prettier-ignore
  k.pop()
}
/** Its face, round the middle of its head; shut: with its eyes closed. */
function face(k, x, y, z, { c, dark, ink, pale }, shut) {
  const fur = { c, ink, w: 0.7 }
  k.soft(x, y, z, 0.12, 0.095, 0.1, 0.86, { ...fur, n: 7, m: 4 })
  for (const s of [-1, 1]) {
    k.cyl(x + s * 0.077, y + 0.06, z, 0.042, 0, 0.085, 4, { ...fur, c: dark })
    if (shut)
      k.path([[x + s * 0.03, y + 0.02, z + 0.1], [x + s * 0.05, y + 0.006, z + 0.099], [x + s * 0.072, y + 0.02, z + 0.09]], ink, 0.9) // prettier-ignore
    else k.ball(x + s * 0.048, y + 0.017, z + 0.092, 0.018, { c: '#22202a', n: 5, m: 3, flat: 1 })
  }
  k.ball(x, y - 0.03, z + 0.08, 0.035, { c: pale, n: 6, m: 3, sy: 0.7, sx: 1.2, flat: 1 })
  k.ball(x, y - 0.012, z + 0.108, 0.013, { c: '#f08a95', n: 5, m: 3, flat: 1 })
}
/** One sitting up. */
function sitting(k, coat) {
  const { c, dark, ink, pale } = coat,
    fur = { c, ink, w: 0.7 }
  k.soft(0, 0.13, -0.02, 0.115, 0.13, 0.13, 0.85, { ...fur, n: 7, m: 4 })
  k.ball(0, 0.12, 0.05, 0.075, { c: pale, n: 7, m: 4, flat: 1 })
  for (const s of [-1, 1])
    k.ball(s * 0.05, 0.028, 0.11, 0.038, { ...fur, c: pale, n: 5, m: 3, w: 0.5 })
  face(k, 0, 0.32, 0.03, coat)
  k.tube([[0.09, 0.05, -0.08], [0.19, 0.06, -0.02], [0.17, 0.11, 0.09]], 0.028, 4, { ...fur, c: dark }) // prettier-ignore
}
/** One on the trot, along z. */
function trotting(k, coat) {
  const { c, dark, ink, pale } = coat,
    fur = { c, ink, w: 0.7 }
  k.soft(0, 0.22, -0.02, 0.095, 0.1, 0.2, 0.88, { ...fur, n: 7, m: 4 })
  for (const [x, z, d] of [
    [-0.055, 0.12, 0.08],
    [0.055, 0.12, -0.03],
    [-0.055, -0.14, -0.09],
    [0.055, -0.14, 0.03],
  ]) {
    k.rod([x, 0.17, z], [x, 0.05, z + d], 0.034, 5, { ...fur, r1: 0.028 })
    k.rod([x, 0.05, z + d], [x, 0, z + d + 0.01], 0.032, 5, { ...fur, c: pale, w: 0.5 })
  }
  face(k, 0, 0.36, 0.2, coat)
  k.tube([[0, 0.27, -0.2], [0, 0.41, -0.29], [0.02, 0.6, -0.23]], 0.028, 4, { ...fur, c: dark }) // prettier-ignore
}
/** One curled up asleep. */
function curled(k, coat) {
  const { c, dark, ink } = coat,
    fur = { c, ink, w: 0.7 }
  k.soft(0, 0.09, 0, 0.19, 0.1, 0.165, 0.9, { ...fur, n: 8, m: 4 })
  face(k, 0.09, 0.125, 0.09, coat, true)
  k.tube([[-0.17, 0.06, -0.04], [-0.18, 0.05, 0.1], [-0.02, 0.04, 0.2]], 0.032, 4, { ...fur, c: dark }) // prettier-ignore
}

export function make({ add, many, calm, play, keep, player }) {
  const [sits, trots, sleeps] = [sitting, trotting, curled].map((f) =>
      many((k, i) => {
        k.size(COATS[i].size)
        f(k, COATS[i])
      }, CATS),
    ),
    pipe = add(horn),
    notes = many((k, i) => {
      const o = { c: ['#e85d8a', '#5b7fd0', '#3e8e7a'][i % 3], flat: 1 }
      k.ball(0, 0, 0, 0.05, { ...o, n: 6, m: 4, sy: 0.75 })
      k.box(0.043, 0.01, 0, 0.018, 0.19, 0.018, { ...o, edge: 0 })
      k.box(0.075, 0.15, 0, 0.08, 0.05, 0.018, { ...o, edge: 0 })
    }, 5)
  pipe.position.set(at.x, at.y + 0.65, at.z)
  pipe.rotation.y = Math.PI / 4
  let is = 'asleep', // then they run, jump, and sit
    t = 0,
    long = 3, // seconds of music this time
    beat = 0,
    out = null,
    who = [],
    from = [],
    drawn = [], // where each is as it was last drawn, and which way it faces
    stir = 9,
    dozer = 0,
    turned = 0
  const lie = (i) => {
    const { r, turn, y, face } = ASLEEP[i],
      a = around(turn)
    return [at.x + Math.sin(a) * r, at.y + y, at.z + Math.cos(a) * r, a + face]
  }
  /** Where the ith trots, all of them the same way round. */
  const runs = (i) => {
    const a = around(((i + 0.5) / CATS) * CHAIRS) + turned
    return [at.x + Math.sin(a) * RUN, at.y, at.z + Math.cos(a) * RUN, a + Math.PI / 2]
  }
  const seat = (i) => {
    if (who[i] === null) {
      // on the biggest one's lap
      const [x, y, z, a] = seat(BIGGEST)
      return [x + Math.sin(a) * 0.17, y + 0.2, z + Math.cos(a) * 0.17, a]
    }
    const a = around(who[i])
    return [at.x + Math.sin(a) * RING, at.y + SEAT, at.z + Math.cos(a) * RING, a]
  }
  function stop() {
    out = leftOver(Math.random, out)
    // whoever is nearest to a chair takes it: round the ring in the order they run
    const step = (2 * Math.PI) / CHAIRS
    who = seats(out, turned / step + 0.5)
    from = COATS.map((_, i) => drawn[i] ?? runs(i))
    is = 'jump'
    t = calm ? 9 : 0
    play('thump')
    play('meow')
    player('glad', 2.5)
  }
  return {
    show() {},
    touch() {
      if (is === 'run') {
        long = t // that stops the music at once (CG-702)
        return ''
      }
      if (is === 'jump' && t < JUMP * 4) {
        t = 9
        return ''
      }
      keep('1')
      // it stops where the biggest will have one of the three chairs that face the usual view, so that the lap is seen
      const front = [0, 1, 4][Math.floor(Math.random() * 3)],
        step = (2 * Math.PI) / CHAIRS,
        once = (2 * Math.PI) / SPEED
      long = SLOW + ((front - 0.5) * step - (turned % (2 * Math.PI))) / SPEED
      while (long < 2.4) long += once
      from = COATS.map((_, i) => (is === 'asleep' ? lie(i) : seat(i)))
      drawn = [...from]
      is = 'run'
      t = 0
      beat = 0
      play('windup')
      player('glad', 3)
      if (calm) stop()
      return 'The gramophone plays, and six cats trot round five chairs. The music stops, five of them sit down, and the sixth sits in the lap of the biggest.'
    },
    stir() {
      if (is === 'run' || is === 'jump') return
      stir = 0
      dozer = Math.floor(Math.random() * CATS)
      play(is === 'asleep' ? 'purr' : 'meow')
    },
    step(now, dt) {
      t += dt
      stir += dt
      if (is === 'run') {
        while (beat * BEAT < t && beat * BEAT < long) {
          const note = TUNE[beat++ % TUNE.length]
          if (note !== null) play('stone', note)
        }
        turned += dt * SPEED * clamp(t / (2 * SLOW))
        if (t >= long) stop()
      } else if (is === 'jump' && t > JUMP * 4) is = 'sit'
      pipe.scale.setScalar(is === 'run' && !calm ? 1 + Math.sin((t / BEAT) * Math.PI) * 0.06 : 1)
      const twitch = stir < 0.8 && !calm ? Math.sin((stir / 0.8) * Math.PI) : 0
      for (let i = 0; i < CATS; i++) {
        let [a, b, c] = [null, null, null]
        if (is === 'asleep') {
          const [x, y, z, face] = lie(i),
            up = i === dozer ? twitch : 0
          c = put(
            x,
            y,
            z,
            face + up * 0.3,
            1 + up * 0.08 + (calm ? 0 : Math.sin(now * 1.5 + i) * 0.015),
          )
        } else if (is === 'run') {
          const p = runs(i),
            u = ease(clamp((t - i * 0.05) / 0.4)),
            f = from[i],
            bob = Math.abs(Math.sin(now * 15 + i * 1.1)) * 0.06
          // up they get, and into line
          drawn[i] = [f[0] + (p[0] - f[0]) * u, f[1] + (p[1] - f[1]) * u + bob + Math.sin(u * Math.PI) * 0.25, f[2] + (p[2] - f[2]) * u, p[3]] // prettier-ignore
          b = put(...drawn[i], 1, Math.sin(now * 15 + i * 1.1) * 0.09)
        } else {
          // the five jump up, and the one left over looks about first
          const late = i === out ? JUMP * 2.4 : i * 0.05,
            v = is === 'sit' ? 1 : clamp((t - late) / JUMP),
            p = seat(i),
            u = ease(v),
            // one that was still on its way to its place in the ring goes on to it until its turn comes
            into = is === 'sit' ? 1 : ease(clamp(Math.min(t, late) / 0.45)),
            f = (from[i] ?? p).map((c, k) => (k < 3 ? c + (runs(i)[k] - c) * into : c))
          if (v <= 0) {
            const look = i === out ? Math.sin(t * 6) * 1.1 : 0
            a = put(f[0], f[1], f[2], f[3] - Math.PI / 2 + look)
          } else
            a = put(f[0] + (p[0] - f[0]) * u, f[1] + (p[1] - f[1]) * u + Math.sin(u * Math.PI) * 0.5, f[2] + (p[2] - f[2]) * u, p[3] + (v < 1 ? (1 - u) * 1.5 : calm ? 0 : Math.sin(now * 0.7 + i * 2) * 0.2), 1, 0, i === dozer ? twitch * 0.14 : 0) // prettier-ignore
        }
        sits.put(i, a)
        trots.put(i, b)
        sleeps.put(i, c)
      }
      for (let i = 0; i < 5; i++) {
        const v = (now * 0.75 + i / 5) % 1,
          a = Math.PI / 4 + Math.sin(i * 3) * 0.7
        notes.put(
          i,
          is === 'run' && t > 0.2 && !calm
            ? put(at.x + Math.sin(a) * (0.2 + v * 0.6), at.y + 1.1 + v * 1.1, at.z + Math.cos(a) * (0.2 + v * 0.6), Math.PI / 4, Math.min(1.3, v * 5) * Math.min(1, (1 - v) * 4), 0, Math.sin(v * 8 + i) * 0.3) // prettier-ignore
            : null,
        )
      }
    },
  }
}
