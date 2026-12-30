import { cell, MOST, place, read, SIDE, tap, write } from '../../../town-games/pump/pump.ts'
import { C } from '../../town/parts.js'
import { clamp, ease, put, ripple, span } from '../../town/copies.js'
import { COG, RIM, SPOTS, YAW } from '../land.js'
import { WHEEL } from '../parts.js'
// The pool in the exact middle of the barn's cog, the pump beside it, and the ducklings (specs/games/w04-cogsworth.md CG-901 to CG-903).
export { read }
export const at = { x: SPOTS.pump.x, z: SPOTS.pump.z }
/** The pool: how far out its stone goes, and its water, and how high each is. */
export const POOL = { r: 0.98, water: 0.83, rim: 0.27, y: 0.215 }
/** Where the pump stands: behind the pool, for the usual view, and a little to the left. */
const AWAY = (200 * Math.PI) / 180,
  FAR = 1.36
export const PUMP = { x: at.x + Math.cos(AWAY) * FAR, z: at.z + Math.sin(AWAY) * FAR }
export const solids = [
  { x: at.x, z: at.z, r: POOL.r },
  { x: PUMP.x, z: PUMP.z, r: 0.28 },
]
const [TALL, SPOUT, HANDLE] = [1.3, 0.92, 1.12],
  /** The end of the spout, over the water. */
  TIP = [at.x + Math.cos(AWAY) * 0.68, SPOUT - 0.16, at.z + Math.sin(AWAY) * 0.68],
  TO_POOL = Math.atan2(at.x - PUMP.x, at.z - PUMP.z)

/** From one duckling to the next in their square, whose sides lie along the screen and across it in the usual view. */
export const APART = 0.315
const [cos, sin] = [Math.cos(YAW), Math.sin(YAW)]
const inPool = (i, side) => {
  const [u, v] = place(i, side)
  return [at.x + (u * cos + v * sin) * APART, at.z + (v * cos - u * sin) * APART]
}
/** They come along the spoke to the south-west, from the grass past the teeth and between two of the beds. */
const WAY = COG.barn.turn + (2 * Math.PI) / 3,
  OUT = [Math.cos(WAY), Math.sin(WAY)],
  GRASS = COG.barn.r + RIM + 0.75,
  EDGE = 1.24 // where they hop
const [PACE, GAP, HOP, FIRST, HURRY] = [2.5, 0.32, 0.55, 0.45, 0.24],
  WALK = (GRASS - EDGE) / PACE,
  /** So wide a berth they give whoever is in their way, and how long before and after. */
  BERTH = 0.72,
  LONG = 1.7

const STONE = { c: C.stone, ink: C.stoneL }
export function still(k) {
  const n = 22,
    { r, water, rim, y } = POOL
  k.lathe(0, 0, 0, [[r, 0], [r, rim - 0.05], [r - 0.04, rim], [water + 0.03, rim], [water, rim - 0.04], [water, y - 0.02]], n, { ...STONE, tc: '#fff4dc' }) // prettier-ignore
  k.cyl(0, y - 0.03, 0, water, water, 0.03, n, { c: '#7ccaec', ink: '#2f6f96', w: 0.6 })
  for (const [a, d] of [
    [0.4, 0.71],
    [2.5, 0.72],
    [4.4, 0.71],
  ])
    // prettier-ignore
    k.path(
      [-1, 0, 1].map((e) => [Math.cos(a + e * 0.16) * d, y + 0.006, Math.sin(a + e * 0.16) * d]),
      '#e4f7ff',
      0.8,
    )
  // the pump, and its spout over the rim
  const iron = { c: WHEEL.green, ink: WHEEL.greenI },
    brass = { c: WHEEL.brass, ink: WHEEL.brassI }
  k.push()
    .move(PUMP.x - at.x, 0, PUMP.z - at.z)
    .ry(TO_POOL)
  k.cyl(0, 0, 0, 0.27, 0.27, 0.09, 14, STONE)
  k.lathe(0, 0.09, 0, [[0.19, 0], [0.13, 0.1], [0.115, 0.86], [0.17, 0.93], [0.17, 1.04], [0.1, 1.16], [0.03, TALL - 0.06]], 10, iron) // prettier-ignore
  k.ball(0, TALL + 0.02, 0, 0.055, { ...brass, n: 8, m: 5, w: 0.6 })
  k.tube([[0, SPOUT, 0.06], [0, SPOUT + 0.03, 0.42], [0, SPOUT, 0.62], [0, SPOUT - 0.14, FAR - 0.68]], 0.058, 6, iron) // prettier-ignore
  k.pop()
}

function duckling(k) {
  const yellow = { c: '#ffd84d', ink: '#7a4a0c', w: 0.7 }
  k.ball(0, 0.055, -0.01, 0.092, { ...yellow, n: 6, m: 3, sx: 0.92, sy: 0.82, sz: 1.32 })
  k.ball(0, 0.165, 0.062, 0.071, { ...yellow, n: 6, m: 3 })
  k.solid([[-0.035, 0.07, -0.1], [0.035, 0.07, -0.1], [0, 0.03, -0.1], [0, 0.13, -0.175]], [[0, 3, 1], [1, 3, 2], [2, 3, 0]], yellow) // prettier-ignore
  k.solid([[-0.034, 0.155, 0.115], [0.034, 0.155, 0.115], [0, 0.145, 0.186], [0, 0.184, 0.115]], [[0, 2, 1], [1, 2, 3], [2, 0, 3]], { c: '#f58a2c', ink: '#7a360b', w: 0.5 }) // prettier-ignore
  for (const s of [-1, 1]) {
    k.push()
      .move(s * 0.036, 0.186, 0.118)
      .ry(s * 0.45)
    k.face(diamond(0.014, 0.018), 0.004, '#1d1413')
    k.pop()
    // a folded wing
    k.push()
      .move(s * 0.083, 0.066, -0.02)
      .ry((s * Math.PI) / 2)
    k.face(diamond(0.055, 0.032), 0.004, '#f2b21f')
    k.pop()
  }
}
const diamond = (w, h) => [[-w, 0], [0, -h], [w, 0], [0, h]] // prettier-ignore

export function make({ add, many, calm, play, keep, player, town }) {
  const handle = add((k) => {
      const brass = { c: WHEEL.brass, ink: WHEEL.brassI }
      k.rod([-0.16, -0.02, 0], [0.62, 0.05, 0], 0.036, 7, brass)
      k.ball(0.64, 0.052, 0, 0.075, { c: WHEEL.red, ink: WHEEL.redI, n: 9, m: 6, w: 0.7 })
      k.cyl(0, -0.04, -0.06, 0.05, 0.05, 0.08, 8, { ...brass, w: 0.5 })
    }),
    water = many((k) => k.cyl(0, 0, 0, 0.05, 0.04, 1, 8, { c: '#bfeaff', ink: '#2f7ea6', w: 0.6 }), 1), // prettier-ignore
    rings = many(ripple, 3),
    ducks = many(duckling, MOST),
    waves = [0, 1, 2].map(() => ({ t: 9, x: at.x, z: at.z }))
  handle.rotation.order = 'YXZ'
  // out to the right, in the usual view
  handle.position.set(PUMP.x, at.y + HANDLE, PUMP.z)
  let side = 0, // as kept
    t = 99, // since the last tap
    drip = 9,
    turn = 0,
    heard = 0,
    agents = []
  town.moving.push((_, __, all) => {
    agents = all ?? []
  })
  /** On which side of somebody each duckling goes round them, while it does. */
  const goes = Array.from({ length: MOST }, () => ({ round: 0, by: 0 }))
  const leaves = () => side === 0
  const fresh = () => (leaves() ? MOST : 2 * side - 1)
  const total = () => FIRST + fresh() * (leaves() ? HURRY : GAP) + HOP + WALK
  const busy = () => t < total()
  const splash = (x, z) => Object.assign(waves[turn++ % waves.length], { t: 0, x, z })
  /** Out of the pool: the one nearest to the way out first. */
  const line = Array.from({ length: MOST }, (_, i) => i).sort((a, b) => {
    const far = (i) => {
      const [x, z] = inPool(i, SIDE)
      return (x - at.x) * OUT[0] + (z - at.z) * OUT[1]
    }
    return far(b) - far(a)
  })

  /** So far out along their way, and round whoever stands in it. */
  function onWay(i, d, me, dt) {
    const g = goes[i]
    let want = 0,
      met = false
    for (const p of [me, ...agents]) {
      const [x, z] = [p.x - at.x, p.z - at.z],
        a = x * OUT[0] + z * OUT[1],
        b = z * OUT[0] - x * OUT[1],
        wide = BERTH * Math.sqrt(Math.max(0, 1 - ((a - d) / (BERTH * LONG)) ** 2))
      if (Math.abs(b) >= wide) continue
      g.round ||= b > 0 ? -1 : 1
      met = true
      want = b + g.round * wide
    }
    if (!met) g.round = 0
    g.by += (want - g.by) * Math.min(1, dt * 14)
    return [at.x + OUT[0] * d - OUT[1] * g.by, at.z + OUT[1] * d + OUT[0] * g.by]
  }
  /** Where a duckling is, so long after it set out, or before that null. */
  function coming(i, u, me, dt) {
    if (u < 0) return null
    if (u < WALK) {
      const d = GRASS - u * PACE,
        [x, z] = onWay(i, d, me, dt)
      return { x, z, y: Math.abs(Math.sin(u * 13)) * 0.06, face: Math.atan2(-OUT[0], -OUT[1]), roll: Math.sin(u * 13) * 0.16, size: clamp(u * 5) } // prettier-ignore
    }
    const v = (u - WALK) / HOP
    if (v >= 1) return undefined
    const [x0, z0] = onWay(i, EDGE, me, dt),
      [x1, z1] = inPool(i, side)
    return { x: x0 + (x1 - x0) * v, z: z0 + (z1 - z0) * v, y: POOL.y * v + Math.sin(v * Math.PI) * 0.62, face: Math.atan2(-OUT[0], -OUT[1]), roll: 0, size: 1 } // prettier-ignore
  }
  function going(i, u, me, dt) {
    if (u < 0) return undefined
    const out = Math.atan2(OUT[0], OUT[1])
    if (u < HOP) {
      const v = u / HOP,
        [x0, z0] = inPool(i, SIDE),
        [x1, z1] = onWay(i, EDGE, me, dt)
      return { x: x0 + (x1 - x0) * v, z: z0 + (z1 - z0) * v, y: POOL.y * (1 - v) + Math.sin(v * Math.PI) * 0.62, face: out, roll: 0, size: 1 } // prettier-ignore
    }
    const w = u - HOP
    if (w >= WALK) return null
    const [x, z] = onWay(i, EDGE + w * PACE, me, dt)
    return { x, z, y: Math.abs(Math.sin(u * 13)) * 0.06, face: out, roll: Math.sin(u * 13) * 0.16, size: clamp((WALK - w) * 5) } // prettier-ignore
  }
  return {
    show(text) {
      side = (text && read(text)) || 0
      t = 99
    },
    boxes: () => [
      { x: at.x, z: at.z, a: YAW, w: 0.95, d: 0.95, y: 0, h: 0.5 },
      { x: PUMP.x, z: PUMP.z, a: YAW, w: 0.4, d: 0.3, y: 0, h: TALL },
      { x: PUMP.x + cos * 0.4, z: PUMP.z - sin * 0.4, a: YAW, w: 0.4, d: 0.2, y: 0.8, h: 0.7 },
    ],
    touch() {
      if (busy()) {
        // they have come already: the tap only hurries them (TG-26)
        t = 99
        return ''
      }
      side = tap(side)
      keep(write(side))
      t = calm ? 99 : 0
      heard = 0
      play('creak')
      play('pour')
      player(leaves() ? 'glad' : 'curious', 3)
      if (leaves()) return 'All sixteen ducklings hop out of the pool and waddle off into the grass in one line.' // prettier-ignore
      return side === 1
        ? 'Water runs into the pool, and a duckling comes hopping and jumps in.'
        : `${2 * side - 1} more ducklings come and jump in. Now ${side * side} swim there in a square, ${side} by ${side}.`
    },
    stir() {
      if (busy()) return
      drip = 0
      play(side ? 'quack' : 'drip', side ? 2 : undefined)
    },
    step(now, dt, me) {
      t += dt
      drip += dt
      const pull = busy() ? Math.sin(clamp(t / 0.9) * Math.PI) : 0,
        nod = drip < 0.8 && !calm ? Math.sin((drip / 0.8) * Math.PI) * 0.25 : 0
      handle.rotation.set(0, YAW, 0.42 - pull * 0.85 - nod)
      // the water runs as long as they come, or as they get out
      const runs = busy() && t > 0.3 ? clamp((t - 0.3) * 5) : 0,
        dry = clamp((t - 1.9) * 4)
      water.put(0, runs && dry < 1 ? span([TIP[0], at.y + TIP[1] - dry * 0.5, TIP[2]], [TIP[0], at.y + Math.max(POOL.y, TIP[1] - runs * 0.6), TIP[2]], 1 - dry * 0.6) : null) // prettier-ignore
      if (runs && dry < 1 && Math.floor((t - dt) * 4) < Math.floor(t * 4)) splash(TIP[0], TIP[2])

      const old = leaves() ? 0 : (side - 1) ** 2,
        shift = busy() && !leaves() ? ease(clamp((t - FIRST) / 1.2)) : 1
      for (let i = 0; i < MOST; i++) {
        let p
        if (busy() && leaves()) p = going(i, t - FIRST - line.indexOf(i) * HURRY, me, dt)
        else if (i >= side * side) p = null
        else if (busy() && i >= old) p = coming(i, t - FIRST - (i - old) * GAP, me, dt)
        if (p === null) {
          ducks.put(i, null)
          goes[i].by = goes[i].round = 0
        } else if (p) ducks.put(i, put(p.x, at.y + p.y, p.z, p.face, p.size, 0, p.roll))
        else {
          // afloat, moving over a little to make room for the next
          const [a, b] = cell(i),
            [x1, z1] = inPool(i, leaves() ? SIDE : side),
            [x0, z0] = i < old ? inPool(i, side - 1) : [x1, z1],
            bob = calm ? 0 : Math.sin(now * 2.2 + a * 1.3 + b * 2.1)
          ducks.put(i, put(x0 + (x1 - x0) * shift, at.y + POOL.y + bob * 0.012, z0 + (z1 - z0) * shift, YAW + 0.95 + (calm ? 0 : Math.sin(now * 0.7 + i) * 0.12), 1, 0, bob * 0.05)) // prettier-ignore
        }
      }
      if (busy()) {
        // a quack as one sets out, and a splash as it lands
        const each = leaves() ? HURRY : GAP
        while (heard < fresh() && t > FIRST + heard * each + (leaves() ? 0 : WALK + HOP * 0.9)) {
          if (heard % 3 === 0) play('quack', 2)
          if (!leaves()) {
            play(heard % 2 ? 'pop' : 'splash')
            splash(...inPool(old + heard, side))
          }
          heard++
        }
      }
      waves.forEach((w, i) => {
        w.t += dt
        const u = w.t / 1.1,
          far = Math.hypot(w.x - at.x, w.z - at.z),
          size = Math.min(0.08 + ease(clamp(u)) * 0.26, POOL.water - far - 0.02)
        rings.put(i, u < 1 && size > 0.02 && !calm ? put(w.x, at.y + POOL.y + 0.01, w.z, 0, size) : null) // prettier-ignore
      })
    },
  }
}
