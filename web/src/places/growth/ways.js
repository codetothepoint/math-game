// The ways of Halflife Hollow, as plain numbers: how each leaves the road, runs in one smooth curve and comes to its door
// (specs/design/world-09/growth/halflife-hollow.md §3).
import { apart, curve, rounding, sides } from '../town/curves.js'
import {
  GLASS,
  JOIN,
  LAST,
  RAMP,
  STALLS,
  STOP,
  TURN,
  WALK,
  beside,
  half,
  placeAt,
  reach,
  rim,
  wall,
} from './land.js'

/** A way's sides are this many pieces apart, and it opens onto a road in so many rows. */
const ACROSS = 4,
  ROWS = 20
/** The curb along the walk under the rim. */
export const CURB = 0.26

/** A point as it is seen from a frame: how far along its x and its z. */
export const within = (f, [x, z]) => {
  const [c, s] = [Math.cos(f.a), Math.sin(f.a)],
    [dx, dz] = [x - f.x, z - f.z]
  return [dx * c - dz * s, dx * s + dz * c]
}
/** The edge of the road at a place: its outer one (side 1) or its inner one (-1). */
export const edge = (i, side) => beside(i, side * half(i))
/** Which way that edge runs as the places go up, and how long it is for each. */
const run = (i, side) => {
  const [a, b] = [edge(i - 0.005, side), edge(i + 0.005, side)],
    l = apart(a, b)
  return { d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l: l / 0.01 }
}
/** Right into the road from that edge. */
const into = (i, side) => {
  const [x, z] = run(i, side).d
  return [z * side, -x * side]
}
/** The same place, of the turn of the road that is meant. */
const near = (p, i) => {
  const j = placeAt(...p)
  return j + TURN * Math.round((i - j) / TURN)
}
/** Where a straight line from p along d comes over the edge of the road, near a place: that place. */
const meets = (p, d, i, side) => {
  let [a, b] = [-2, 2]
  const at = (t) => [p[0] + d[0] * t, p[1] + d[1] * t],
    past = (t) => {
      const q = at(t),
        j = near(q, i)
      return (Math.hypot(...q) - reach(j)) * side < half(j)
    }
  for (let n = 0; n < 30; n++) {
    const m = (a + b) / 2
    if (past(m)) b = m
    else a = m
  }
  return near(at(b), i)
}

/**
 * A way: a curve through `points`, w to each side, in rows of points from its left side to its right one. An end that is on the edge of
 * the road ({ i, side, round }) opens out into it: both sides turn along that edge, `round` further along it than the way is wide,
 * and its last row is that edge. Two numbers are for its left side and its right one. An end that is `to` two points comes in just there.
 * under: what is under the platform or the doorstep it comes from. Its paving goes in under that, and its lines stop before it.
 */
function way({ id, points, w, start = null, end = null, road = false, under = () => false }) {
  const mouths = []
  /** The rows from a row on to the end of the way, where it comes to something. */
  const finish = (line, both, to) => {
    const n = line.length - 1
    if (to?.to) {
      const off = to.to.map((p, k) => p.map((v, c) => v - both[k][n][c]))
      return line.map((_, i) => {
        const t = Math.max(0, (i / n - 0.5) * 2),
          s = t * t * (3 - 2 * t)
        return both.map((b, k) => b[i].map((v, c) => v + off[k][c] * s))
      })
    }
    if (!to) return line.map((_, i) => both.map((b) => b[i]))
    let [m, l] = [n, 0]
    const round = [to.round].flat()
    while (m > 1 && l < Math.max(...round)) l += apart(line[m].p, line[--m].p)
    const { i, side } = to,
      corners = both.map((b, k) => {
        const j = meets(b[n], line[n].d, i, side),
          s = Math.sign(j - i)
        return j + (s * (round[k] ?? round[0])) / run(j, side).l
      }),
      turns = both.map((b, k) => {
        const s = Math.sign(corners[k] - i),
          { d } = run(corners[k], side)
        return rounding(b[m], line[m].d, edge(corners[k], side), [d[0] * s, d[1] * s])
      })
    mouths.push({ i, side, i0: Math.min(...corners), i1: Math.max(...corners) })
    return [
      ...line.slice(0, m + 1).map((_, i) => both.map((b) => b[i])),
      ...Array.from({ length: ROWS }, (_, r) => {
        const t = (r + 1) / ROWS
        // how far each point of the row is moved for the last row to lie along the edge
        return Object.assign(
          turns.map((at) => at(t).p),
          {
            bow: (u) => {
              const p = edge(corners[0] + (corners[1] - corners[0]) * u, side),
                [a, b] = turns.map((at) => at(1).p)
              return p.map((v, c) => (v - a[c] - (b[c] - a[c]) * u) * t * t)
            },
          },
        )
      }),
    ]
  }
  const back = (line) => line.map(({ p, d }) => ({ p, d: [-d[0], -d[1]] })).reverse(),
    line = curve(points),
    both = sides(line, w),
    middle = line.length >> 1
  // each half of it, from its middle on: the first one is looked at from the other end
  const far = finish(
      line.slice(middle),
      both.map((b) => b.slice(middle)),
      end,
    ),
    close = finish(
      back(line.slice(0, middle + 1)),
      both.map((b) => b.slice(0, middle + 1).reverse()).reverse(),
      start?.to ? { to: [...start.to].reverse() } : start,
    )
  const across = (row) =>
    Array.from({ length: ACROSS + 1 }, (_, n) => {
      const u = n / ACROSS,
        bow = row.bow?.(u) ?? [0, 0]
      return row[0].map((v, c) => v + (row[1][c] - v) * u + bow[c])
    })
  const rows = [
    ...close
      .map(across)
      .map((row) => row.reverse())
      .reverse()
      .slice(0, -1),
    ...far.map(across),
  ]
  // its paving goes on a little past where it ends, so that no gap can show there
  const lip = (row, before, to) =>
    !to || road
      ? []
      : [
          row.map((p, n) => {
            const l = apart(p, before[n]),
              d = to.side ? into(near(p, to.i), to.side) : p.map((v, c) => (v - before[n][c]) / l)
            return p.map((v, c) => v + d[c] * 0.05)
          }),
        ]
  /** What there is to see of a line along it. */
  const seen = (line) => {
    const out = line.filter((p) => !under(p)),
      n = out.length && line.indexOf(out[0]),
      m = line.indexOf(out.at(-1)),
      meet = (a, b) => {
        for (let k = 0; k < 12; k++) {
          const mid = a.map((v, c) => (v + b[c]) / 2)
          if (under(mid)) a = mid
          else b = mid
        }
        return b
      }
    return [
      ...(n ? [meet(line[n - 1], line[n])] : []),
      ...out,
      ...(m >= 0 && m < line.length - 1 ? [meet(line[m + 1], line[m])] : []),
    ]
  }
  return {
    ...{ id, road, mouths, rows, seen },
    paving: [...lip(rows[0], rows[1], start), ...rows, ...lip(rows.at(-1), rows.at(-2), end)],
    line: line.map(({ p }) => p),
    w: typeof w === 'function' ? Math.max(w(0), w(1)) : w,
    sides: [0, ACROSS].map((n) => rows.map((row) => row[n])),
  }
}

/** On the edge of the road: a point of a way that comes to it there, or leaves it. */
const onto = (i, side, bend) => ({ p: edge(i, side), d: into(i, side), bend })
const from = (i, side, bend) => {
  const { p, d } = onto(i, side)
  return { p, d: [-d[0], -d[1]], bend }
}
/** Along the road at a place. */
const along = (i, bend) => {
  const [a, b] = [beside(i - 0.005), beside(i + 0.005)],
    l = apart(a, b)
  return { p: beside(i), d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], bend }
}

/**
 * The way to each door: where the door is in its front, how far before that the way starts, and the place where it meets the road.
 * step: how far its doorstep reaches, to each side and forward. `straight`: so near the road that there is no room for a curve.
 */
export const DOORS = {
  luthier: { u: -1.25, v: 0.5, i: -0.01, side: -1, round: [0.25, 0.8], step: [1.05, 0.63] },
  print: { u: 1.45, v: 0.5, i: 0.77, side: -1, step: [1.05, 0.63] },
  savings: { u: 0, v: 0.15, i: 1.96, side: 1 },
  timber: { u: -1.35, v: 0.5, i: 4.08, side: 1, step: [1.075, 0.63] },
  rumor: {
    u: -1.2,
    v: 0.25,
    i: 5.1,
    side: -1,
    round: [0.12, 0.5],
    step: [1.025, 0.63],
    straight: true,
  },
  seeds: {
    u: 0,
    v: 0.15,
    i: 6.06,
    side: -1,
    w: 0.95,
    round: [0.4, 0.3],
    step: [0.95, 0.36],
    straight: true,
  },
  studio: { u: 1.35, v: 0.5, i: 6.88, side: 1, step: [1.025, 0.63] },
}
/** Where the walk along the rim leaves the road, and where the way across does and comes back to it. */
export const FORK = -0.87,
  ACROSS_AT = [5.65, 6.6]

/** The middle of the way across: no nearer than 6, so that it is no steeper than 1 in 12, and between the curb and the
 * Seed Bank's back door. */
const CREST = (() => {
  const [i, r] = [6.1, 6.04],
    [a, b] = [-0.01, 0.01].map((n) => beside(i + n, r - reach(i + n))),
    l = apart(a, b)
  return { p: beside(i, r - reach(i)), d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], bend: 0.3 }
})()

/** All ways that leave the road, and the two pieces of the road itself that are no spiral: its first yards and its last. */
export const WAYS = (() => {
  const all = []
  for (const [id, door] of Object.entries(DOORS)) {
    const { u, v, side, w = 0.75, round = 0.9, step = [0, 0] } = door,
      { f } = STALLS[id],
      [a, b] = [f.w(u, v), f.w(u, v + 1)],
      d = [b[0] - a[0], b[1] - a[1]],
      i = door.straight ? meets(a, d, door.i, side) : door.i
    all.push(
      way({
        ...{ id, w, end: { i, side, round } },
        under: (p) => {
          const [x, z] = within(f, p)
          return Math.abs(x - u) < step[0] + 0.02 && z < step[1] + 0.02
        },
        points: [{ p: a, d }, door.straight ? { p: edge(i, side), d } : onto(i, side)],
      }),
    )
  }
  // the ramp to the terrace, down to the road
  {
    const { f } = STALLS.culture,
      mid = (RAMP.x0 + RAMP.x1) / 2,
      p = f.w(mid, RAMP.z0),
      q = f.w(mid, RAMP.z0 + 1),
      d = [q[0] - p[0], q[1] - p[1]],
      i = meets(f.w(mid, RAMP.z1), d, STALLS.culture.i, 1)
    all.push(
      way({
        ...{ id: 'ramp', w: (RAMP.x1 - RAMP.x0) / 2, end: { i, side: 1, round: 0.5 } },
        points: [
          { p, d },
          { p: edge(i, 1), d },
        ],
      }),
    )
  }
  // from the road to the walk along the rim
  {
    const [a, b] = [0.01, -0.01].map((n) => {
        const i = WALK.i1 + n
        return beside(i, (rim(i) + wall(i) + CURB) / 2 - reach(i))
      }),
      l = apart(a, b),
      i = WALK.i1,
      to = [rim(i), wall(i) + CURB].map((r) => beside(i, r - reach(i)))
    all.push(
      way({
        ...{ id: 'walk', w: (t) => 1.15 + 0.02 * t, start: { i: FORK, side: -1, round: 1.3 } },
        points: [
          from(FORK, -1, 0.5),
          {
            p: beside(i, (rim(i) + wall(i) + CURB) / 2 - reach(i)),
            d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
            bend: 0.5,
          },
        ],
        end: { to },
      }),
    )
  }
  // straight across, behind the Seed Bank: from the Rumor Mill to the Glass Studio
  all.push(
    way({
      ...{ id: 'across', w: 0.62 },
      start: { i: ACROSS_AT[0], side: -1, round: 1 },
      points: [from(ACROSS_AT[0], -1), CREST, onto(ACROSS_AT[1], -1)],
      end: { i: ACROSS_AT[1], side: -1, round: 1 },
    }),
  )
  // the road's first yards, from the cable car's platform, and its last, round to the glasshouse's door
  const { f } = STOP,
    [a, b] = [f.w(-4.65, 0.3), f.w(-5.65, 0.3)],
    ends = (i) => [edge(i, -1), edge(i, 1)]
  all.push(
    way({
      ...{ id: 'first', road: true, w: half(JOIN), end: { to: ends(JOIN) } },
      under: (p) => within(f, p)[0] > -4.74,
      points: [{ p: a, d: [b[0] - a[0], b[1] - a[1]] }, along(JOIN)],
    }),
    way({
      ...{ id: 'last', road: true, w: half(LAST), start: { to: ends(LAST) } },
      under: ([, z]) => z < GLASS.z + GLASS.r + 1.84 && z > GLASS.z,
      points: [along(LAST), { p: [GLASS.x, GLASS.z + GLASS.r + 1.8], d: [0, -1] }],
    }),
  )
  return all
})()
/** Where the edging of the road is open, for a way to go through: which side, and from which place to which. */
export const MOUTHS = WAYS.flatMap((w) => w.mouths)
