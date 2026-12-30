import { SCARVES } from '../../../town-games/dove-rows/dove.ts'
import { NEW, read, sleeper } from '../../../town-games/dove-rows/rows.ts'
import { C } from '../../town/parts.js'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { WHEEL } from '../parts.js'
// The barn's dovecote on its post (specs/games/w04-cogsworth.md CG-301, CG-306): long and flat, with three rows of eight holes on both
// sides. Whoever sleeps in the holes up close sleeps in these, as far as there are so many here; the others wait on the roof.
export const at = { x: SPOTS.doves.x, z: SPOTS.doves.z },
  stand = [-12.6, 13.1]
const [LONG, DEEP] = [2.56, 0.7], // the house
  FOOT = 1.16,
  [ROWS, COLS] = [3, 8],
  [STEP, UP] = [0.305, 0.4],
  HIGH = ROWS * UP + 0.12,
  TOP = FOOT + HIGH,
  RIDGE = TOP + 0.62
export const solids = [{ x: at.x, z: at.z, a: YAW, w: LONG / 2 + 0.06, d: DEEP / 2 + 0.06 }]
export const box = { x: at.x, z: at.z, a: YAW, w: LONG / 2 + 0.1, d: DEEP / 2 + 0.1, h: RIDGE }
/** The foot of a hole, on the front. */
const hole = (row, col) => [(col - (COLS - 1) / 2) * STEP, FOOT + 0.08 + (ROWS - 1 - row) * UP]
const way = (w, h, x, y) => [
  [x - w / 2, y],
  [x + w / 2, y],
  ...Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI
    return [x + (Math.cos(a) * w) / 2, y + h - w / 2 + (Math.sin(a) * w) / 2]
  }),
]

export function still(k) {
  const post = { c: '#a5743f', ink: C.woodI },
    board = { c: '#c98d4c', ink: C.woodI }
  k.push().ry(YAW)
  k.cyl(0, 0, 0, 0.4, 0.34, 0.12, 12, { c: C.stone, ink: C.stoneL })
  k.box(0, 0.1, 0, 0.26, FOOT - 0.16, 0.26, post)
  for (const s of [-1, 1]) k.rod([s * 0.1, FOOT - 0.5, 0], [s * 0.75, FOOT - 0.06, 0], 0.055, 5, post) // prettier-ignore
  k.box(0, FOOT - 0.08, 0, LONG + 0.16, 0.08, DEEP + 0.34, board)
  k.box(0, FOOT, 0, LONG, HIGH, DEEP, { c: '#fffaf0', ink: '#8a7a66' })
  for (const turn of [0, Math.PI]) {
    k.push().ry(turn)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const [x, y] = hole(r, c)
        k.face(way(0.225, 0.31, x, y), DEEP / 2 + 0.004, '#4a2f24')
        // a line round those that face the usual view
        if (!turn)
          k.path(
            way(0.225, 0.31, x, y).map((p) => [...p, DEEP / 2 + 0.007]),
            '#8a6a4c',
            0.6,
            true,
          )
      }
      // a ledge along each row
      const y = hole(r, 0)[1]
      if (r < ROWS - 1) k.box(0, y - 0.04, DEEP / 2 + 0.03, LONG - 0.06, 0.035, 0.07, { ...board, w: 0.5, edge: 0 }) // prettier-ignore
    }
    k.pop()
  }
  // the roof: little over the front, or it would hide the top row from the usual view
  const [a, d, r] = [LONG / 2 + 0.2, DEEP / 2 + 0.08, LONG / 2 - 0.42]
  k.solid(
    [[-a, TOP, d], [a, TOP, d], [a, TOP, -d], [-a, TOP, -d], [-r, RIDGE, 0], [r, RIDGE, 0]], // prettier-ignore
    [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4], [3, 2, 1, 0]], // prettier-ignore
    { c: WHEEL.redL, ink: WHEEL.redI },
  )
  for (const s of [-1, 1]) k.ball(s * r, RIDGE + 0.05, 0, 0.07, { c: WHEEL.brass, ink: WHEEL.brassI, n: 8, m: 5, w: 0.6 }) // prettier-ignore
  k.pop()
}
/** One that sits, looking along z; and the scarf that goes with it. */
function dove(k) {
  const white = { c: '#ffffff', ink: '#5b6677', w: 0.6 }
  k.soft(0, 0.1, -0.01, 0.09, 0.1, 0.108, 0.9, { ...white, n: 6, m: 3 })
  k.ball(0, 0.228, 0.04, 0.074, { ...white, n: 6, m: 3 })
  for (const s of [-1, 1]) {
    k.push()
      .move(s * 0.034, 0.246, 0.096)
      .ry(s * 0.4)
    k.face([[-0.012, 0], [0, -0.016], [0.012, 0], [0, 0.016]], 0.004, '#22202a') // prettier-ignore
    k.pop()
    k.push()
      .move(s * 0.09, 0.1, -0.015)
      .ry((s * Math.PI) / 2)
    k.face([[-0.08, 0.02], [0, -0.05], [0.08, 0.01], [0, 0.055]], 0.004, '#b9cbe2') // prettier-ignore
    k.pop()
  }
  k.solid([[-0.024, 0.222, 0.098], [0.024, 0.222, 0.098], [0, 0.206, 0.145], [0, 0.24, 0.1]], [[0, 2, 1], [1, 2, 3], [2, 0, 3]], { c: '#ffb23d', flat: 1 }) // prettier-ignore
}
const scarf = (k, c) => {
  const ring = (y, r) =>
    Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * 2 * Math.PI
      return [Math.sin(a) * r, y, 0.02 + Math.cos(a) * r]
    })
  k.solid(
    [...ring(0.135, 0.085), ...ring(0.185, 0.066)],
    Array.from({ length: 7 }, (_, i) => [i, (i + 1) % 7, 7 + ((i + 1) % 7), 7 + i]),
    { c, flat: 1 },
  )
  k.solid([[0.02, 0.15, 0.108], [0.03, 0.06, 0.122], [0.065, 0.07, 0.115], [0.05, 0.155, 0.1]], [[0, 1, 2, 3]], { c, flat: 1 }) // prettier-ignore
}
/** As many as there are holes here, and on the ridge, of those who still wait, two of each of the first three flocks. */
const MOST = ROWS * COLS + 6
/** So many scarves of each color: what the biggest flock needs. */
const EACH = 6

export function make({ many, calm, play }) {
  const doves = many(dove, MOST),
    scarves = many((k, i) => {
      scarf(k, SCARVES[Math.floor(i / EACH)][0])
    }, SCARVES.length * EACH),
    [cos, sin] = [Math.cos(YAW), Math.sin(YAW)],
    /** Somewhere on the house, from its middle, looking out in front. */
    spot = (x, y, z, turn = 0) =>
      put(at.x + x * cos + z * sin, at.y + y, at.z - x * sin + z * cos, YAW + turn)
  let now = NEW,
    t = 9,
    /** The hole that one looks out of. */
    peek = [0, 0]
  const holeOf = (row, col) => row * now.house.cols + col
  /** Every hole that is here and up close as well. */
  const here = () =>
    Array.from({ length: ROWS * COLS }, (_, i) => [Math.floor(i / COLS), i % COLS]).filter(
      ([r]) => r < now.house.rows,
    )
  return {
    show(text) {
      now = (text && read(text)) || NEW
    },
    // one looks out of a hole, this way and that, and is gone again
    stir() {
      const free = here().filter(
        ([r, c]) => sleeper(now, holeOf(r, c)) < 0 && !now.house.owls.includes(holeOf(r, c)),
      )
      peek = free[Math.floor(Math.random() * free.length)] ?? null
      t = 0
      play('coo')
    },
    step(time, dt) {
      t += dt
      let n = 0
      const used = SCARVES.map(() => 0),
        /** A dove, in the scarf of its flock. */
        sit = (flock, m) => {
          doves.put(n++, m)
          if (flock >= 0) scarves.put(flock * EACH + used[flock]++, m)
        }
      for (const [r, c] of here()) {
        const flock = sleeper(now, holeOf(r, c)),
          [x, y] = hole(r, c)
        if (flock >= 0) sit(flock, spot(x, y, DEEP / 2 + 0.01))
      }
      now.at
        .flatMap((a, i) => (a === null ? [i] : []))
        .slice(0, 3)
        .forEach((flock, i) => {
          for (const j of [0, 1]) {
            const turn = calm ? 0 : Math.sin(time * 0.6 + i * 2.1 + j) * 0.5
            sit(flock, spot((i * 2 + j - 2.5) * 0.29, RIDGE - 0.02, 0, turn))
          }
        })
      if (t < 2.6 && peek && n < MOST) {
        const [x, y] = hole(...peek),
          out = ease(clamp(Math.min(t, 2.6 - t) * 3))
        sit(-1, spot(x, y, DEEP / 2 - 0.2 + out * 0.24, Math.sin(t * 5) * 0.6 * out))
      }
      for (; n < MOST; n++) doves.put(n, null)
      used.forEach((k, flock) => {
        for (; k < EACH; k++) scarves.put(flock * EACH + k, null)
      })
    },
  }
}
