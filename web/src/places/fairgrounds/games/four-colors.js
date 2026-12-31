import { FIELDS, NEW, read, roofs } from '../../../town-games/four-colors/field.ts'
import { put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
import { FAIR } from '../parts.js'
import { spotAt } from './spot.js'
// Garrett's model of the fair on his trestle, with four pots of paint (specs/games/w04-fairgrounds.md FF-101, FF-106). Its six tents are
// those of the first field; the first six of whatever field the player has are painted here as they are there.
const S = SPOTS.colors,
  F = spotAt(S)
export const at = { x: S.x, z: S.z },
  stand = S.from
export const box = { x: S.x, z: S.z, a: S.a, w: S.w / 2 + 0.05, d: S.d / 2 + 0.1, h: S.top + 0.45 }
const PAINT = [FAIR.red, FAIR.blue, FAIR.yellow, '#3f9b57', '#fffaf0'],
  DARK = [FAIR.redD, FAIR.blueD, FAIR.yellowD, '#2f7a43', '#e6dac0'],
  INKS = [FAIR.redI, FAIR.blueI, FAIR.yellowI, '#123f20', '#6e6049'],
  BARE = 4,
  WIDE = 1.36, // the board that the model stands on
  K = WIDE / 100,
  DEEP = 60 * K,
  X = -0.18
const field = FIELDS[0],
  shapes = roofs(field.poles)

export function still(k) {
  k.push().ry(S.a)
  k.box(X, S.top, -0.02, WIDE + 0.08, 0.05, DEEP + 0.08, { c: '#a5692f', tc: '#7fbf62', ink: '#5a3518', w: 0.7 }) // prettier-ignore
  // the pots along the right-hand end, one behind another
  PAINT.slice(0, 4).forEach((c, i) => {
    const z = -0.34 + i * 0.225,
      x = 0.735 - (i % 2) * 0.03
    k.cyl(x, S.top, z, 0.075, 0.095, 0.16, 10, { c: '#cfd8df', ink: '#3b4652', w: 0.6 })
    k.cyl(x, S.top + 0.158, z, 0.08, 0.08, 0.012, 10, { c, ink: INKS[i], w: 0.4 })
  })
  k.pop()
}
/** One of the tents: its canvas in panels, light and dark by turns, up to the pole. */
function tent(k, i, color) {
  const [px, py] = field.poles[i],
    // a little in from its neighbors
    p = shapes[i].map(([x, y]) => {
      const d = Math.hypot(x - px, y - py)
      return [((x - px) * (d - 1.6)) / d, ((y - py) * (d - 1.6)) / d]
    }),
    q = p.flatMap((a, j) => {
      const b = p[(j + 1) % p.length]
      return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]
    }),
    n = q.length,
    round = (y) => q.map(([x, z]) => [x * K, y, z * K])
  k.solid(
    [...round(0), ...round(0.07), [0, 0.27, 0]],
    [
      ...q.map((_, j) => [n + ((j + 1) % n), n + j, 2 * n]),
      ...q.map((_, j) => [(j + 1) % n, j, n + j, n + ((j + 1) % n)]),
    ],
    { c: (j) => (j % 2 ? DARK : PAINT)[color], ink: INKS[color], w: 0.6 },
  )
  k.ball(0, 0.28, 0, 0.022, { c: FAIR.brass, ink: FAIR.brassI, n: 6, m: 4, w: 0.4 })
}

export function make({ many, add, calm, play }) {
  const looks = field.poles.flatMap((_, i) => PAINT.map((__, color) => [i, color])),
    tents = many((k, j) => tent(k, ...looks[j]), looks.length),
    brush = add((k) => {
      k.rod([0, 0, 0], [0.02, 0.26, 0], 0.013, 5, { c: '#e6a65c', ink: '#5a3518', w: 0.5 })
      k.cyl(0, -0.07, 0, 0.012, 0.024, 0.08, 6, { c: FAIR.red, ink: FAIR.redI, w: 0.5 })
    })
  brush.rotation.order = 'YXZ'
  let now = NEW,
    stir = 9
  const [bx, bz] = F.w(0.735, -0.34)
  return {
    show(text) {
      now = (text && read(text)) || NEW
    },
    // the brush in the red pot goes round by itself
    stir() {
      stir = 0
      play('mix')
    },
    step(_, dt) {
      stir += dt
      looks.forEach(([i, color], j) => {
        if ((now.paint[i] ?? BARE) !== color) return tents.put(j, null)
        const [x, z] = F.w(X + (field.poles[i][0] - 50) * K, (field.poles[i][1] - 30) * K - 0.02)
        tents.put(j, put(x, at.y + S.top + 0.052, z, S.a))
      })
      const u = stir < 1.6 && !calm ? stir * 8 : 0
      brush.position.set(bx, at.y + S.top + 0.2, bz)
      brush.rotation.set(0.28 * Math.cos(u), S.a, -0.28 * Math.sin(u + 1.2))
    },
  }
}
