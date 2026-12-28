// Smooth curves for roads and paths, as plain numbers (specs/towns-and-stalls.md TS-56).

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

/** Where two lines of points cross: how far along each, in points. Null where they don't. */
export function crossing(a, b) {
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const [p, q] = [a[i - 1], b[j - 1]],
        [u, v] = [
          [a[i][0] - p[0], a[i][1] - p[1]],
          [b[j][0] - q[0], b[j][1] - q[1]],
        ],
        det = u[0] * v[1] - u[1] * v[0]
      if (!det) continue
      const [x, z] = [q[0] - p[0], q[1] - p[1]],
        s = (x * v[1] - z * v[0]) / det,
        t = (x * u[1] - z * u[0]) / det
      if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return [i - 1 + s, j - 1 + t]
    }
  return null
}

/** The place `far` along a line of points from another one, and which way the line runs there. */
export function onward(line, at, far) {
  const step = Math.sign(far) || 1
  let i = Math.min(line.length - 2, Math.floor(at)),
    t = at - i,
    left = Math.abs(far)
  for (;;) {
    const l = apart(line[i], line[i + 1]),
      room = l * (step > 0 ? 1 - t : t)
    if (left <= room || !line[i + step] || !line[i + step + 1]) {
      t += (step * Math.min(left, room)) / (l || 1)
      return {
        p: add(line[i], add(line[i + 1], line[i], -1), t),
        d: unit(add(line[i + 1], line[i], -1)),
      }
    }
    left -= room
    i += step
    t = step > 0 ? 0 : 1
  }
}

/**
 * Where a way comes to a road: each side of the way turns into the road's edge in a rounded corner, `round` along both. sides: the way's
 * two sides, as they run to the road and into it. edge: the road's edge on that side. Each corner is { line, base }: the points of the
 * curve, and beside each the one that it is drawn from, along the way's side to where that would have met the edge, and on along the edge.
 */
export function mouth(sides, edge, round, n = 12) {
  const met = sides.map((s) => crossing(s, edge))
  return sides.map((side, k) => {
    const [i, j] = met[k],
      out = Math.sign(j - met[1 - k][1]) || 1,
      from = onward(side, i, -round),
      to = onward(edge, j, out * round),
      at = rounding(from.p, from.d, to.p, [to.d[0] * out, to.d[1] * out])
    const share = Array.from({ length: n + 1 }, (_, m) => m / n)
    return {
      line: share.map(at),
      base: share.map((t) =>
        t < 0.5
          ? onward(side, i, -round * (1 - 2 * t)).p
          : onward(edge, j, out * round * (2 * t - 1)).p,
      ),
    }
  })
}
