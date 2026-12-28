// The ways of Evenwheel, as plain numbers: each leaves a cog between two of its teeth, opens out along the edge of its paving, and runs
// in smooth curves to a door, to the landing or out of town (TS-56; specs/design/world-04/cogsworth/evenwheel.md §3).
import { apart, crossing, curve, onward, rounding, sides } from '../town/curves.js'
import { BARN, COG, HALL, LANDING, RIM, SHED, TOWER, bank, gapAt } from './land.js'

const front = ({ x, z, a }, u, v) => ({
  p: [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)],
  d: [-Math.sin(a), -Math.cos(a)],
})
/** On the edge of a cog's paving, going out from between two teeth, the nearest to that way. */
const leave = (cog, a, bend) => {
  const t = gapAt(cog, a),
    d = [Math.cos(t), Math.sin(t)],
    r = cog.r + RIM
  return { cog, p: [cog.x + d[0] * r, cog.z + d[1] * r], d, bend }
}
/** The edge of a cog's paving on both sides of a way there. */
const edge = ({ cog, d }) => {
  const t = Math.atan2(d[1], d[0]),
    r = cog.r + RIM
  return Array.from({ length: 161 }, (_, i) => {
    const a = t + (i / 80 - 1) * 1.1
    return [cog.x + Math.cos(a) * r, cog.z + Math.sin(a) * r]
  })
}

/**
 * w: half its width. round: how far along the cog's edge it opens out. outline: all round it; lines: its two sides, which are all there
 * is to draw of its edge; mouth: which part of the cog's own edge it takes away, as two ways out from the cog's middle.
 */
function way({ id, points, w, round = 1.5 }) {
  const [start] = points,
    line = curve(points),
    rim = edge(start),
    // from a little inside the cog, so that both sides cross its edge
    into = [
      { p: [start.p[0] - start.d[0] * 0.8, start.p[1] - start.d[1] * 0.8], d: start.d },
      ...line,
    ],
    lines = sides(into, w).map((side) => {
      const back = [...side].reverse(),
        [i, j] = crossing(back, rim),
        out = Math.sign(j - 80),
        from = onward(back, i, -round),
        to = onward(rim, j, out * round),
        at = rounding(from.p, from.d, to.p, [to.d[0] * out, to.d[1] * out])
      // as far as where it begins to turn, and round
      let n = back.length - 1 - Math.floor(i),
        l = 0
      while (n < side.length - 2 && l < round) l += apart(side[n], side[++n])
      return [
        ...Array.from({ length: 15 }, (_, k) => at(1 - k / 14).p),
        ...side.slice(n + 1),
      ]
    }),
    mouth = lines
      .map(([p]) => Math.atan2(p[1] - start.cog.z, p[0] - start.cog.x))
      .sort((a, b) => a - b)
  const [a, b] = mouth,
    wraps = b - a > Math.PI,
    [from, to] = wraps ? [b, a + 2 * Math.PI] : [a, b],
    r = start.cog.r + RIM - 0.04,
    foot = Array.from({ length: 13 }, (_, k) => {
      const t = from + ((to - from) * k) / 12
      return [start.cog.x + Math.cos(t) * r, start.cog.z + Math.sin(t) * r]
    })
  if (apart(foot[0], lines[0][0]) < apart(foot[0], lines[1][0])) foot.reverse()
  return {
    ...{ id, w, lines, line: line.map(({ p }) => p), cog: start.cog.id, mouth: [from, to] },
    outline: [...lines[0].toReversed(), ...foot.toReversed(), ...lines[1]],
  }
}

/** The road's bridge over the river, north of the town: where its middle line is, and half its width. */
export const BRIDGE = { z: -41, w: 2, x0: bank(-41) - 1.2, x1: bank(-41) + 10.4 }
const deg = Math.PI / 180,
  door = (at, u, v, bend) => {
    const { p, d } = front(at, u, v)
    return { p, d, bend }
  }

export const WAYS = [
  way({ id: 'clock', w: 1.05, points: [leave(COG.clock, -118 * deg), door(TOWER, -0.9, 0.1)] }),
  way({ id: 'hall', w: 1.3, points: [leave(COG.hall, -75 * deg), door(HALL, 0, HALL.porch)] }),
  way({ id: 'barn', w: 1.4, points: [leave(COG.barn, 178 * deg), door(BARN, 0, 0.1)] }),
  way({
    ...{ id: 'garden', w: 1.05 },
    points: [leave(COG.garden, 5 * deg, 0.55), door(SHED, -1.4, 0.1, 0.62)],
  }),
  way({
    ...{ id: 'landing', w: 1.35 },
    points: [
      leave(COG.garden, 52 * deg),
      { p: [16.5, 15.4], d: [0.99, 0.12] },
      { p: [bank(LANDING.z) + 0.1, LANDING.z], d: [1, 0] },
    ],
  }),
  way({
    ...{ id: 'west', w: 1.6, round: 1.9 },
    points: [
      leave(COG.clock, 176 * deg),
      { p: [-29, -5.4], d: [-0.98, -0.2] },
      { p: [-46, -12.4], d: [-0.93, -0.36] },
      { p: [-66, -14], d: [-0.97, 0.22] },
      { p: [-96, -8], d: [-0.99, 0.1] },
      { p: [-150, -12], d: [-1, 0] },
    ],
  }),
  way({
    ...{ id: 'north', w: 1.6, round: 1.9 },
    points: [
      leave(COG.hall, -16 * deg, 0.5),
      { p: [20.9, -17.5], d: [0.18, -0.98] },
      { p: [22.6, -31], d: [0.24, -0.97] },
      { p: [BRIDGE.x0, BRIDGE.z], d: [1, 0], bend: 0.5 },
    ],
  }),
]
/** On from the bridge, on the other side of the river. */
export const BEYOND = curve([
  { p: [BRIDGE.x1, BRIDGE.z], d: [1, 0] },
  { p: [62, -46], d: [0.9, -0.42] },
  { p: [84, -50], d: [0.96, 0.26] },
  { p: [150, -44], d: [1, 0] },
])
/** Whether a place is on a way, or nearer than m to one. */
export const onWay = (x, z, m = 0) =>
  WAYS.some(({ line, w }) => line.some((p) => apart(p, [x, z]) < w + m + 0.1)) ||
  BEYOND.some(({ p }) => apart(p, [x, z]) < 1.7 + m)
