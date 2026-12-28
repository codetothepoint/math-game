import { BENCHES, LOOSE, ENDS, NEW, read, works } from '../../../town-games/cog-bench/cogs.ts'
import { disc } from '../../../drawing/kit.js'
import { C } from '../../town/parts.js'
import { put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
import { WHEEL, toothed } from '../parts.js'
// The brass model of the town's own cogs, in the middle of the ring (specs/games/w04-cogsworth.md CG-101, CG-105), with its loose cogs as
// the player left them: on their pegs, or on hooks along the front.
export const at = { x: SPOTS.middle.x, z: SPOTS.middle.z },
  stand = [0, 1.75]
const [HALF_W, HALF_D] = [0.98, 0.68],
  TOP = 0.7,
  UNIT = 0.022, // one tooth's length, on the benches that have the room
  THICK = 0.055
export const solids = [{ x: at.x, z: at.z, a: 0, w: HALF_W + 0.02, d: HALF_D + 0.06 }]
export const box = { x: at.x, z: at.z, a: 0, w: HALF_W + 0.05, d: HALF_D + 0.1, h: 1.35 }

export function still(k) {
  const wood = { c: '#b97a42', ink: C.woodI }
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      k.cyl(s * 0.78, 0, e * 0.5, 0.075, 0.055, TOP - 0.1, 8, { ...wood, c: '#a5672f' })
      k.ball(s * 0.78, 0.04, e * 0.5, 0.09, {
        c: WHEEL.brass,
        ink: WHEEL.brassI,
        n: 8,
        m: 5,
        w: 0.7,
      })
    }
  k.box(0, 0.2, 0, 1.5, 0.05, 0.94, { ...wood, c: '#c98d4c' })
  k.box(0, TOP - 0.2, 0, 2 * HALF_W - 0.1, 0.14, 2 * HALF_D - 0.1, wood)
  k.box(0, TOP - 0.07, 0, 2 * HALF_W, 0.07, 2 * HALF_D, { ...wood, c: '#c98d4c', tc: '#efcf9c' })
  // a brass edge round it, as on a good ship's table
  for (const s of [-1, 1]) {
    k.box(0, TOP, s * (HALF_D - 0.02), 2 * HALF_W, 0.03, 0.04, {
      c: WHEEL.brass,
      ink: WHEEL.brassI,
      w: 0.6,
      edge: 0,
    })
    k.box(s * (HALF_W - 0.02), TOP, 0, 0.04, 0.03, 2 * HALF_D - 0.08, {
      c: WHEEL.brass,
      ink: WHEEL.brassI,
      w: 0.6,
      edge: 0,
    })
  }
}

/** A cog lying down, its foot at 0, with thin lines, because it is small. */
const lying = (k, teeth, c, dark, spokes) => {
  const r = teeth * UNIT,
    ink = WHEEL.brassI
  k.push().rx(-Math.PI / 2)
  toothed(k, teeth, r, 0, THICK, { c, sc: dark, ink, w: 0.45, small: 1 })
  for (let i = 0; i < spokes; i++) {
    const a = ((i + 0.5) / spokes) * 2 * Math.PI,
      d = r * 0.56
    k.face(disc(r * (spokes > 3 ? 0.2 : 0.22), 8, Math.cos(a) * d, Math.sin(a) * d), THICK + 0.004, dark) // prettier-ignore
  }
  k.slab(disc(r * 0.2, 10), THICK, THICK + 0.02, { c, ink, edge: 0, w: 0.4 })
  k.pop()
}
/** The dancer on her cog: a painted doll, a little under half a unit high. */
function doll(k) {
  lying(k, ENDS, '#ff9dbd', '#c9527c', 4)
  k.push().size(1.3)
  const [skin, ink] = ['#a8643c', '#4a1f2c'],
    y = THICK
  for (const s of [-1, 1])
    k.rod([s * 0.022, y, 0], [s * 0.022, y + 0.16, 0], 0.014, 5, { c: '#fff4ee', ink, w: 0.4 })
  k.lathe(0, y + 0.12, 0, [[0.05, 0], [0.13, 0.015], [0.115, 0.04], [0.045, 0.12]], 12, { c: '#ff8fb3', ink, w: 0.6 }) // prettier-ignore
  k.cyl(0, y + 0.23, 0, 0.042, 0.05, 0.1, 8, { c: '#e85d8a', ink, w: 0.6, rim: 0 })
  k.ball(0, y + 0.41, 0, 0.072, { c: skin, ink, n: 10, m: 7, w: 0.6 })
  k.soft(0, y + 0.435, -0.02, 0.076, 0.062, 0.07, 0.9, { c: '#3b2430', ink, n: 10, m: 6, w: 0.5 })
  k.ball(0, y + 0.51, -0.02, 0.034, { c: '#3b2430', ink, n: 7, m: 5, w: 0.5 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.028, y + 0.41, 0.064, 0.011, { c: '#22202a', flat: 1, n: 5, m: 3 })
    k.tube([[s * 0.045, y + 0.31, 0], [s * 0.12, y + 0.25, 0.02], [s * 0.1, y + 0.18, 0.05]], 0.015, 5, { c: skin, ink, w: 0.4 }) // prettier-ignore
  }
  k.pop()
}
function crank(k) {
  lying(k, ENDS, '#8fb4cc', '#54788f', 4)
  k.rod([0, THICK + 0.03, 0], [0.15, THICK + 0.05, -0.05], 0.02, 6, {
    c: '#3f5f74',
    ink: '#1f3240',
    w: 0.5,
  })
  k.cyl(0.15, THICK + 0.03, -0.05, 0.022, 0.026, 0.09, 7, { c: WHEEL.red, ink: WHEEL.redI, w: 0.6 })
  k.ball(0.15, THICK + 0.14, -0.05, 0.045, { c: '#ef5f4c', ink: WHEEL.redI, n: 8, m: 6, w: 0.6 })
}
const PEGS = Math.max(...BENCHES.map((b) => b.pegs.length))
/** Four hooks along the front. */
const hook = (i) => [[-0.21, 0.21, -0.75, 0.75][i], TOP - 0.3, HALF_D - 0.03]

export function make({ add, many, calm, play }) {
  const [wheel, her] = [add(crank), add(doll)],
    pegs = many(
      (k) => k.cyl(0, 0, 0, 0.018, 0.016, 0.11, 6, { c: '#c9d3da', ink: '#44505a', w: 0.5 }),
      PEGS,
    ),
    loose = LOOSE.map((teeth, i) =>
      add((k) =>
        lying(
          k,
          teeth,
          i < 2 ? '#f0a05e' : '#f7c948',
          i < 2 ? '#a8571f' : '#a87410',
          i < 2 ? 3 : 5,
        ),
      ),
    )
  let now = NEW,
    how = works(now),
    t = 9,
    turn = 0
  function lay() {
    const b = BENCHES[now.bench],
      all = [...b.pegs, b.crank, b.dancer],
      ends = [0, 1].map((i) => [
        Math.min(...all.map((p) => p[i])),
        Math.max(...all.map((p) => p[i])),
      ]),
      mid = ends.map(([a, b]) => (a + b) / 2),
      // as big as this one's cogs can be on the table, with a large one's room round them
      unit = Math.min(...ends.map(([a, b], i) => (2 * [HALF_W, HALF_D][i] - 0.08) / (b - a + 29))),
      spot = ([x, y]) => [
        at.x + (x - mid[0]) * unit,
        at.y + TOP + 0.005,
        at.z + (y - mid[1]) * unit,
      ]
    how = works(now)
    wheel.position.set(...spot(b.crank))
    her.position.set(...spot(b.dancer))
    for (const g of [wheel, her]) g.scale.setScalar(unit / UNIT)
    for (let i = 0; i < PEGS; i++) pegs.put(i, b.pegs[i] ? put(...spot(b.pegs[i])) : null)
    loose.forEach((g, i) => {
      const peg = now.on.indexOf(i)
      g.scale.setScalar(peg < 0 ? 1 : unit / UNIT)
      g.rotation.set(peg < 0 ? Math.PI / 2 : 0, 0, 0)
      if (peg >= 0) g.position.set(...spot(b.pegs[peg]))
      else {
        const [x, y, z] = hook(i)
        g.position.set(at.x + x, at.y + y, at.z + z)
      }
    })
    spin()
  }
  /** On the table x goes right and y toward the player, so a turn the way clocks go is one less round y here. */
  function spin() {
    const set = (g, id) => {
      g.rotation.y = -((how.turn.get(id) ?? 0) + (how.speed.get(id) ?? 0) * turn)
    }
    set(wheel, 'crank')
    set(her, 'dancer')
    now.on.forEach((which, peg) => which !== null && set(loose[which], peg))
  }
  return {
    show(text) {
      now = (text && read(text)) || NEW
      lay()
    },
    stir() {
      t = 0
      play('cog')
    },
    // now and then the crank gives a tick, and what is joined to it goes along
    step(_, dt) {
      if (calm || t > 0.6 || how.stuck) return
      t += dt
      turn += Math.max(0, Math.sin((Math.min(t, 0.6) / 0.6) * Math.PI)) * dt * 2
      spin()
    },
  }
}
