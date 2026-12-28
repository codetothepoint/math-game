import { NEW, open, read } from '../../../town-games/ring-of-pots/pots.ts'
import { disc } from '../../../drawing/kit.js'
import { C } from '../../town/parts.js'
import { put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
import { digits } from './digits.js'
// The pots round the bed in the garden's cog (specs/games/w04-cogsworth.md CG-201, CG-205), in the order the player left them, with what
// flowers between them.
export const at = { x: SPOTS.pots.x, z: SPOTS.pots.z },
  stand = [SPOTS.pots.x, SPOTS.pots.z + 1.95]
const ROUND = 0.9,
  MOST = 8
export const solids = [{ x: at.x, z: at.z, r: 1.16 }]
export const box = { x: at.x, z: at.z, a: 0, w: 1.1, d: 1.1, h: 0.75 }

/** The stone bath in the middle. */
export function still(k) {
  const stone = { c: '#efe8d9', ink: '#7d6f58', w: 0.8 }
  k.lathe(0, 0, 0, [[0.17, 0.03], [0.09, 0.1], [0.07, 0.34], [0.13, 0.4], [0.3, 0.5], [0.31, 0.54], [0.25, 0.5]], 14, stone) // prettier-ignore
  k.cyl(0, 0.49, 0, 0.26, 0.26, 0.012, 14, { c: '#8fd0ea', ink: '#4f93b8', w: 0.5 })
}
function pot(k, i) {
  const clay = { c: '#dd7a52', ink: C.brickI, w: 0.8 }
  k.size(1.28)
  k.lathe(
    0,
    0.02,
    0,
    [
      [0.12, 0],
      [0.155, 0.22],
      [0.185, 0.22],
      [0.185, 0.29],
      [0.14, 0.29],
    ],
    9,
    clay,
  )
  k.cyl(0, 0.3, 0, 0.145, 0.145, 0.01, 8, { c: '#6b4526', flat: 1 })
  // its number, on the outside and the inside, so that it can be read from any way round
  for (const turn of [0, Math.PI]) {
    k.push().ry(turn)
    k.slab(disc(0.1, 9, 0, 0.115), 0.12, 0.17, { c: '#fffaf0', ink: C.brickI, edge: 0, w: 0.5 })
    digits(k, i + 1, 0, 0.115, 0.18, 0.135, '#4a2318', 0.85)
    k.pop()
  }
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI * 2 + i
    k.rod([0, 0.3, 0], [Math.sin(a) * 0.13, 0.47 + (j % 2) * 0.05, Math.cos(a) * 0.13], 0.018, 4, { r1: 0.055, c: j % 2 ? C.leafL : C.leaf, ink: C.leafI, w: 0.6 }) // prettier-ignore
  }
}
const PETALS = [
  '#ff7f9f',
  '#ffb347',
  '#b58cf0',
  '#ff8f6b',
  '#6fb1f2',
  '#f7c62f',
  '#f58ad0',
  '#7fd0c4',
]
const stem = (k, h) => {
  k.rod([0, 0, 0], [0.01, h, 0], 0.018, 4, { c: '#5aa84e', ink: C.leafI, w: 0.5 })
  for (const s of [-1, 1]) k.rod([0, 0.06, 0], [s * 0.12, 0.15, 0.03], 0.012, 4, { r1: 0.04, c: C.leafL, ink: C.leafI, w: 0.5 }) // prettier-ignore
}
function bud(k, i) {
  stem(k, 0.24)
  k.lathe(0.01, 0.22, 0, [[0.02, 0], [0.05, 0.05], [0.035, 0.11], [0.004, 0.16]], 6, { c: '#8fd07c', ink: C.leafI, w: 0.6 }) // prettier-ignore
  k.ball(0.01, 0.37, 0, 0.022, { c: PETALS[i % 8], ink: C.leafI, n: 5, m: 3, w: 0.4 })
}
function flower(k, i) {
  stem(k, 0.36)
  k.push().move(0.01, 0.38, 0).rx(0.5)
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * Math.PI * 2
    k.ball(Math.sin(a) * 0.092, 0, Math.cos(a) * 0.09, 0.068, {
      c: PETALS[i % 8],
      ink: '#5a2a3a',
      n: 6,
      m: 3,
      sy: 0.5,
      w: 0.6,
    })
  }
  k.ball(0, 0.03, 0, 0.055, { c: '#ffe07a', ink: '#7d4a0c', n: 7, m: 4, w: 0.5 })
  k.pop()
}

export function make({ many, calm, play }) {
  const pots = many(pot, MOST),
    buds = many(bud, MOST),
    flowers = many(flower, MOST)
  let ring = NEW,
    t = 9,
    who = 0
  const spot = (i) => {
    const a = ((i + (ring.length > 6 ? 0.5 : 0)) / ring.length) * Math.PI * 2
    // as whoever stands south of the bed sees it: the first is furthest off, and they go round the way clocks do
    return [Math.sin(a), -Math.cos(a), Math.atan2(Math.sin(a), -Math.cos(a))]
  }
  return {
    show(text) {
      ring = (text && read(text)) || NEW
    },
    stir() {
      t = 0
      who = Math.floor(Math.random() * ring.length)
      play('hop')
    },
    step(now, dt) {
      t += dt
      const hop = t < 0.5 && !calm ? Math.sin((t / 0.5) * Math.PI) * 0.12 : 0,
        out = open(ring)
      for (let n = 0; n < MOST; n++) {
        const i = ring.indexOf(n + 1)
        if (i < 0) pots.put(n, null)
        else {
          const [x, z, a] = spot(i)
          pots.put(n, put(at.x + x * ROUND, at.y + 0.02 + (i === who ? hop : 0), at.z + z * ROUND, a)) // prettier-ignore
        }
        if (n >= ring.length) {
          buds.put(n, null)
          flowers.put(n, null)
          continue
        }
        const [x, z] = spot(n + 0.5),
          m = put(at.x + x * ROUND * 0.94, at.y + 0.03, at.z + z * ROUND * 0.94, Math.PI / 4, ring.length > 6 ? 0.85 : 1, 0, calm ? 0 : Math.sin(now * 1.3 + n * 2) * 0.05) // prettier-ignore
        buds.put(n, out[n] ? null : m)
        flowers.put(n, out[n] ? m : null)
      }
    },
  }
}
