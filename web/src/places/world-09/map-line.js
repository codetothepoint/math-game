// The line of the cable cars on World 9's map (specs/design/world-09/places.md §2): one rope round the lake that runs either way with
// all its cars, and one from the spaceport's platform out to Outlier Butte with a single car.
import { CAR, DECK, STOPS, atStop, ground } from './map-land.js'
import { lerp } from './look.js'

/** From a stop's middle to the wheel at each end of it: that far a car goes straight and level. */
export const WHEEL = 1.16
/** The same at Outlier Butte, where the line ends. */
export const LAST = 0.75
const CUT = 0.42 // how much of a bend is rounded off
const SAG = 0.013 // how far a rope hangs down in the middle, for its length squared

/**
 * A line over some supports, [x, z, how high the rope is there, anything]. at(s): the rope there, [x, y, z], and `yaw`, the way
 * along it. marks: how far along each support is.
 */
export function rope(points, closed) {
  const n = points.length,
    wrap = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]),
    way = [],
    marks = []
  let far = 0
  const go = (x, z) => {
    const last = way.at(-1)
    if (last) far += Math.hypot(x - last[0], z - last[1])
    if (!last || far > last[2]) way.push([x, z, far])
  }
  for (let i = 0; i < n + (closed ? 1 : 0); i++) {
    const [a, b, c] = [wrap(i - 1), wrap(i), wrap(i + 1)],
      cut = (p) => {
        const d = Math.hypot(p[0] - b[0], p[1] - b[1]) || 1,
          k = Math.min(CUT, d / 2) / d
        return [lerp(b[0], p[0], k), lerp(b[1], p[1], k)]
      }
    if (!closed && (i === 0 || i === n - 1)) {
      go(b[0], b[1])
      marks.push(far)
      continue
    }
    const [p, q] = [cut(a), cut(c)]
    if (closed && i === 0) {
      // begins in the middle of the first bend
      for (let j = 4; j <= 8; j++) go(...bend(p, b, q, j / 8))
      marks.push(0)
    } else {
      const last = closed && i === n
      for (let j = 0; j <= (last ? 4 : 8); j++) {
        go(...bend(p, b, q, j / 8))
        if (j === 4) marks.push(far)
      }
    }
  }
  const length = far,
    bring = (s) => (closed ? ((s % length) + length) % length : Math.max(0, Math.min(length, s)))
  const plan = (s) => {
    s = bring(s)
    let [lo, hi] = [0, way.length - 1]
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (way[m][2] <= s) lo = m
      else hi = m
    }
    const [a, b] = [way[lo], way[hi]],
      k = (s - a[2]) / (b[2] - a[2] || 1)
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
  }
  const height = (s) => {
    s = bring(s)
    let i = 0
    while (i < marks.length - 2 && marks[i + 1] <= s) i++
    const [a, b] = [marks[i], marks[i + 1]],
      t = (s - a) / (b - a),
      sag = b - a > 2.5 ? SAG * (b - a) ** 2 : 0
    return lerp(wrap(i)[2], wrap(i + 1)[2], t) - sag * 4 * t * (1 - t)
  }
  return {
    length,
    marks,
    bring,
    at(s) {
      const [x, z] = plan(s),
        [a, b] = [plan(s - 0.45), plan(s + 0.45)]
      // eased over each support, as a car's own hanger does
      let y = 0
      for (let i = -2; i <= 2; i++) y += height(s + i * 0.08) / 5
      return { x, y, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }
    },
  }
}
const bend = (a, b, c, t) => [
  (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0],
  (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1],
]

/** The masts between the stops: how far along the straight way from one stop to the next, how high the rope, and which side it stands. */
const MASTS = {
  'spaceport-growth': [
    [3.4, 4.6, 1],
    [-3.4, 4.6, 1],
  ],
  'growth-functions': [[3, 4.86, 1]],
  'functions-quadratics': [
    [3.4, 4.45, 1],
    [-3.75, 4.9, 1],
  ],
  'quadratics-equations': [[3.1, 4.7, -1]],
  'equations-spaceport': [[1.67, 4.69, -1]],
}
export const ROUND = ['spaceport', 'growth', 'functions', 'quadratics', 'equations']
const top = (id) => STOPS[id].level + CAR.hang
const toward = (a, b, d) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    k = (d < 0 ? l + d : d) / l
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
}
/** Every mast, [x, z, how high its rope is, side, the way of the line there]. */
export const masts = []
const between = (a, b, list) =>
  list.map(([d, y, side]) => {
    const [x, z] = toward(a, b, d),
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    masts.push({ x, z, y, side, way: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] })
    return [x, z, y]
  })

const points = [],
  first = {}
ROUND.forEach((id, i) => {
  const next = ROUND[(i + 1) % ROUND.length],
    [a, b] = [atStop(STOPS[id], WHEEL, 0), atStop(STOPS[next], -WHEEL, 0)]
  first[id] = points.length
  points.push([...atStop(STOPS[id], -WHEEL, 0), top(id)], [...a, top(id)])
  points.push(...between(a, b, MASTS[`${id}-${next}`]))
})
/** The rope round the lake. */
export const RING = rope(points, true)
/** How far along a line it is nearest to a place, between two marks. */
const nearest = (line, at, from, to) => {
  let [best, d] = [0, 9]
  for (let s = from; s <= to; s += 0.002) {
    const p = line.at(s),
      e = Math.hypot(p.x - at[0], p.z - at[1])
    if (e < d) [best, d] = [s, e]
  }
  return best
}
/** How far along it each stop is. */
export const RING_STOPS = Object.fromEntries(
  ROUND.map((id) => [
    id,
    nearest(RING, STOPS[id].at, RING.marks[first[id]], RING.marks[first[id] + 1]),
  ]),
)
/** Over the lake: from one shore's mast to the other's. */
export const LAKE_SPAN = [RING.marks[2], RING.marks[3]]
/**
 * How far each car is from the one AST-3R takes. The next one on either side is half the lake's span away: so on the way over the
 * water there is always one going down as another comes up. The rest are few and far apart.
 */
export const CARS = (() => {
  const near = (LAKE_SPAN[1] - LAKE_SPAN[0]) / 2,
    rest = RING.length - near * 2,
    n = Math.round(rest / (near * 3))
  return [0, ...Array.from({ length: n }, (_, i) => near + (rest * i) / n), RING.length - near]
})()

/** The other rope's stop at the spaceport: the same platform's end. A car there lies along `out`. */
export const SPUR_STOP = {
  at: atStop(STOPS.spaceport, STOPS.spaceport.ends[0] - DECK.from, DECK.wait + 0.3),
  way: STOPS.spaceport.out,
}
const spur = (() => {
  const { at, way } = SPUR_STOP,
    end = STOPS.data,
    on = (d) => [at[0] + way[0] * d, at[1] + way[1] * d],
    [a, b] = [on(WHEEL), atStop(end, -WHEEL, 0)]
  return [
    [...on(-WHEEL), top('spaceport')],
    [...a, top('spaceport')],
    ...between(a, b, [[3.4, 4.6, -1]]),
    [...b, top('data')],
    [...atStop(end, LAST, 0), top('data')],
  ]
})()
export const SPUR = rope(spur, false)
export const SPUR_STOPS = {
  spaceport: nearest(SPUR, SPUR_STOP.at, SPUR.marks[0], SPUR.marks[1]),
  data: nearest(SPUR, STOPS.data.at, SPUR.marks.at(-2), SPUR.marks.at(-1)),
}

/** What a car would touch first below it, at a place on a line: how much room there is under its floor. */
export const under = (p) => p.y - CAR.hang - CAR.under - ground(p.x, p.z)
