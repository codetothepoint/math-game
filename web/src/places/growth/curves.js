// Smooth curves for the ways of Halflife Hollow, as plain numbers (specs/design/world-09/growth/halflife-hollow.md §3).

const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s]
const unit = ([x, z]) => {
  const l = Math.hypot(x, z) || 1
  return [x / l, z / l]
}
export const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** A cubic Bézier curve through a and d: where it is at t from 0 to 1, and which way it goes there. */
const bezier = (a, b, c, d) => {
  const mix = (...w) => [0, 1].map((k) => a[k] * w[0] + b[k] * w[1] + c[k] * w[2] + d[k] * w[3])
  return (t) => {
    const s = 1 - t
    return {
      p: mix(s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t),
      d: unit(mix(-3 * s * s, 3 * s * s - 6 * s * t, 6 * s * t - 3 * t * t, 3 * t * t)),
    }
  }
}

/**
 * One curve after another through some points, each { p, d }: where, and which way the curve goes there. bend is how far its handles
 * reach, as a share of the way to the next point. It never turns a corner where two of them meet.
 */
export function curve(points, step = 0.25) {
  const all = []
  points.slice(1).forEach((to, n) => {
    const from = points[n],
      l = apart(from.p, to.p),
      at = bezier(
        from.p,
        add(from.p, from.d, l * (from.bend ?? 0.4)),
        add(to.p, to.d, -l * (to.bend ?? 0.4)),
        to.p,
      ),
      N = Math.max(6, Math.ceil((l * 1.2) / step))
    for (let i = n ? 1 : 0; i <= N; i++) all.push(at(i / N))
  })
  return all
}

/** The two sides of a way, w to each side of a curve: a width, or one for every share of its length. */
export function sides(line, w) {
  const far = [0]
  line.slice(1).forEach(({ p }, i) => far.push(far[i] + apart(p, line[i].p)))
  return [1, -1].map((s) =>
    line.map(({ p, d }, i) => {
      const h = s * (typeof w === 'function' ? w(far[i] / far.at(-1)) : w)
      return add(p, [d[1], -d[0]], h)
    }),
  )
}

/** Where a side of a way leaves its own line for the edge of a road, and comes in along that edge at a corner. It gets there at t = 1. */
export const rounding = (from, d, corner, along) => {
  const far = apart(from, corner) * 0.52
  return bezier(from, add(from, d, far), add(corner, along, -far), corner)
}
