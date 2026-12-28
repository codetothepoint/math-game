import { clap, GULLS, read, ROWS, spots, write } from '../../../town-games/fussy-gulls/gulls.ts'
import { WEST } from '../land.js'
import { clamp, ease, put } from '../../town/copies.js'
import { gull } from './animals.js'
// Thirteen gulls at the north corner of the dock, and the bollard one of them always ends up on
// (specs/games/w04-port-ledger.md PG-701 to PG-704).
export { read }
export const at = { x: 2.75, z: -34.1 }
const APART = 0.42,
  FLY = 1.05,
  LATE = 0.05, // each a little after the one before
  POST = [0.62, 0.6, -34],
  // before anyone has clapped: anyhow
  ANYHOW = [
    [-0.9, -0.7, 0.5],
    [-0.35, -1, 2.2],
    [0.5, -0.8, -1.4],
    [1.05, -0.35, 0.2],
    [-1.05, 0.1, -2.6],
    [-0.5, -0.25, 1.1],
    [0.1, -0.35, -0.6],
    [0.6, 0.15, 3],
    [-0.75, 0.75, -1],
    [-0.1, 0.45, 2.6],
    [0.45, 0.85, 0.9],
    [1.1, 0.6, -2],
    [-0.15, 1.05, -0.3],
  ]
export const solids = [{ x: at.x, z: at.z, r: 1.3 }]
export const box = { x: at.x, z: at.z, a: 0, w: 1.3, d: 1.3, h: 0.4 }

export function make({ many, calm, play, keep, player }) {
  const [stand, fly] = [many((k) => gull(k, false), GULLS), many((k) => gull(k, true), GULLS)],
    anyhow = (i) => [at.x + ANYHOW[i][0], at.y, at.z + ANYHOW[i][1], ANYHOW[i][2]]
  let how = null,
    from = [],
    to = [],
    t = 9,
    who = 0,
    hop = 9
  /** Where everyone stands, a different one left over every time. */
  function rows(n) {
    const odd = (n * 5 + 3) % GULLS,
      list = spots(n)
    let next = 0
    return Array.from({ length: GULLS }, (_, i) => {
      if (i === odd) return [...POST, WEST + Math.PI * 0.75]
      const [across, down] = list[next++]
      return [at.x + down * APART, at.y, at.z + across * APART, WEST]
    })
  }
  const odd = () => (how === null ? -1 : (how * 5 + 3) % GULLS)
  return {
    show(text) {
      how = text ? read(text) : null
      to = how === null ? Array.from({ length: GULLS }, (_, i) => anyhow(i)) : rows(how)
      from = to
      t = 9
    },
    touch() {
      // one tap while they fly has them down at once, and is no clap (TG-26)
      if (t < FLY + (GULLS - 1) * LATE) {
        t = 9
        return ''
      }
      how = clap(how)
      keep(write(how))
      play('clap')
      play('flap')
      player('glad', 1.8)
      from = to
      to = rows(how)
      t = calm ? 9 : 0
      const [deep, long] = ROWS[how]
      return `AST-3R claps. The gulls fly up and land in ${deep} rows of ${long}, and the one left over sulks on a post.`
    },
    stir() {
      if (t < FLY + 1) return
      who = Math.floor(Math.random() * GULLS)
      hop = 0
      play('gull')
    },
    step(now, dt) {
      const before = t
      t += dt
      hop += dt
      if (before < FLY && t >= FLY) play('gull')
      for (let i = 0; i < GULLS; i++) {
        const v = clamp((t - i * LATE) / FLY),
          air = v > 0 && v < 1,
          [a, b] = [from[i], to[i]]
        if (air) {
          const u = ease(v),
            [dx, dz] = [b[0] - a[0], b[2] - a[2]],
            way = Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, dz) : b[3]
          fly.put(
            i,
            put(
              a[0] + dx * u,
              a[1] + (b[1] - a[1]) * u + Math.sin(v * Math.PI) * (1.3 + (i % 4) * 0.22),
              a[2] + dz * u,
              way,
              1,
              0,
              Math.sin(now * 16 + i) * 0.35,
            ),
          )
          stand.put(i, null)
          continue
        }
        const p = v >= 1 ? b : a,
          sad = i === odd() && v >= 1,
          up = hop < 0.5 && i === who && !calm ? Math.sin((hop / 0.5) * Math.PI) * 0.16 : 0
        fly.put(i, null)
        // whoever is left over hangs its head
        stand.put(i, put(p[0], p[1] + up, p[2], p[3], 1, sad ? 0.42 : 0))
      }
    },
  }
}
