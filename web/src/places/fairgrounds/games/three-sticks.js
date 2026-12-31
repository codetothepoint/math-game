import { isDone, NEW, read } from '../../../town-games/three-sticks/sticks.ts'
import { SPOTS } from '../land.js'
import { rosette, spotAt } from './spot.js'
// Three measuring sticks leaning on the giant vegetables' table (specs/games/w04-fairgrounds.md FF-201, FF-206): one foot, three and
// nine. When what the player has laid comes out at the tip, the carrot wears its ribbon here as well.
const S = SPOTS.vegetables,
  F = spotAt(S),
  FRONT = S.d / 2,
  FOOT = 0.29,
  [X, Z] = F.w(-1.2, FRONT + 0.2)
export const at = { x: X, z: Z },
  stand = F.w(-1.2, FRONT + 1.55)
const [LX, LZ] = F.w(-1.05, FRONT + 0.16)
export const solids = [{ x: LX, z: LZ, a: S.a, w: 1.65, d: 0.16 }]
export const box = { ...solids[0], d: 0.3, h: S.top + 0.35 }
/** The table with the vegetables on it is the puzzle's as well. */
const TABLE = { x: S.x, z: S.z, a: S.a, w: S.w / 2, d: S.d / 2, h: S.top + 0.55 }
const LOOKS = [
  ['#e4573d', '#641709'],
  ['#2f9c93', '#0d403c'],
  ['#fbc231', '#7a4c05'],
]
/** A stick from one place to another, both as from the middle of the table: flat, and broad side out. */
function stick(k, a, b, [c, ink]) {
  const d = b.map((v, i) => v - a[i]),
    long = Math.hypot(...d)
  k.push().move(...a)
  k.ry(Math.atan2(-d[2], d[0])).rz(Math.asin(d[1] / long))
  k.box(long / 2, -0.075, 0, long, 0.15, 0.05, { c, ink, w: 0.75, edge: 0.5 })
  for (const u of [0.07, long - 0.07]) k.box(u, -0.055, 0.001, 0.03, 0.11, 0.058, { c: '#fffaf0', ink, w: 0.4, edge: 0 }) // prettier-ignore
  k.pop()
}

export function still(k) {
  k.move(S.x - X, 0, S.z - Z).ry(S.a)
  // nine feet, with one end on the ground; three feet, on its end against the cloth
  stick(k, [-2.62, 0.06, FRONT + 0.26], [-0.12, 0.86, FRONT + 0.1], LOOKS[0])
  stick(k, [0.2, 0.02, FRONT + 0.3], [0.3, 0.87, FRONT + 0.07], LOOKS[1])
}
export function make({ add, calm, play }) {
  const small = add((k) => {
      k.push().rz(Math.PI / 2)
      k.box(FOOT / 2, -0.075, 0, FOOT, 0.15, 0.05, { c: LOOKS[2][0], ink: LOOKS[2][1], w: 0.75, edge: 0.5 }) // prettier-ignore
      k.pop()
    }),
    prize = add((k) => rosette(k, 0.17))
  small.rotation.order = 'YXZ'
  const [sx, sz] = F.w(0.52, FRONT + 0.16),
    [px, pz] = F.w(-0.1, 0.72)
  prize.rotation.set(-0.2, S.a, 0, 'YXZ')
  let now = NEW,
    stir = 9
  return {
    boxes: () => [box, TABLE].map((b) => ({ ...b, y: at.y })),
    show(text) {
      now = (text && read(text)) || NEW
    },
    // the short one tips over a little, and back
    stir() {
      stir = 0
      play('tick')
    },
    step(_, dt) {
      stir += dt
      const tip = stir < 1 && !calm ? Math.sin(stir * 12) * (1 - stir) * 0.3 : 0
      small.position.set(sx, at.y, sz)
      small.rotation.set(-0.16, S.a, tip)
      prize.visible = isDone(now)
      prize.position.set(px, at.y + S.top + 0.36, pz)
    },
  }
}
