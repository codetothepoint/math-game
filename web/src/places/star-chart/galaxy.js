// Where the twelve worlds are in their galaxy (specs/design/universe.md). Plain numbers, so that it can be tested without
// drawing anything.
//
// World n is √n from the middle, so the circle out to it holds n times the sky that the circle out to world 1 does: each
// world adds the same amount of galaxy. Every hop of the route, from one world to the next, is the same length: 2. Those
// two rules alone make the spiral.
export const HOP = 2
const COUNT = 12,
  { PI, cos, sin, sqrt, hypot, max, min } = Math

/** How far round each world is, in radians, from world 1. */
export const ROUND = (() => {
  const a = [0]
  // the side opposite the angle at the middle is the hop: the law of cosines
  for (let n = 1; n < COUNT; n++)
    a.push(a[n - 1] + Math.acos((n + (n + 1) - HOP * HOP) / (2 * sqrt(n * (n + 1)))))
  return a
})()

/** The route between the worlds as one smooth curve: t = n is world n. [how far out, how far round] */
export function along(t) {
  const i = max(1, min(COUNT - 1, Math.floor(t))),
    f = t - i,
    at = (n) =>
      n < 1
        ? 2 * ROUND[0] - ROUND[1]
        : n > COUNT
          ? 2 * ROUND[COUNT - 1] - ROUND[COUNT - 2]
          : ROUND[n - 1],
    [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
  return [
    sqrt(t),
    0.5 *
      (2 * b +
        (c - a) * f +
        (2 * a - 5 * b + 4 * c - d) * f * f +
        (3 * b - a - 3 * c + d) * f * f * f),
  ]
}

/** The same curve as a formula, for drawing the galaxy's arms: how far round it is, how far out. */
export const ARM = (() => {
  // it nears a spiral with evenly spaced turns, 2 × HOP radians a unit; the rest is a small bend near the middle
  const rows = ROUND.map((a, i) => [1 / sqrt(i + 1), a - 2 * HOP * sqrt(i + 1)]),
    n = rows.length,
    [sx, sy] = [0, 1].map((k) => rows.reduce((s, r) => s + r[k], 0)),
    sxx = rows.reduce((s, [x]) => s + x * x, 0),
    sxy = rows.reduce((s, [x, y]) => s + x * y, 0),
    bend = (n * sxy - sx * sy) / (n * sxx - sx * sx)
  return { bend, from: (sy - bend * sx) / n }
})()

const WIDE = 1.5, // the galaxy is a disc seen aslant, always wider than it is tall: at least by this much,
  SEEN = 2.4, // and at most by this
  UPRIGHT = 0.8, // a window narrower than this, for its height, is an upright one
  ROOMY = 38, // a globe this big shows what stands on it
  REACH = 1.2 // a globe with what stands on it
/** Where a name starts, under its globe. */
export const UNDER = 1.1

/**
 * Lays the galaxy out in a window so that every world and every name is clear of the others, as big as that allows.
 * All in pixels, y down. names: [{ w, h }], sizes: how big each globe is, corners: boxes [x0, y0, x1, y1] to keep clear.
 * Where even the best is smaller than `least`, the galaxy is laid out bigger than the window, to be moved along. An upright
 * window asks for bigger globes, and only the width grows: it shows a part of a wide galaxy, never one squeezed to fit.
 */
export function arrange({
  W,
  H,
  names,
  sizes,
  corners = [],
  edge = [10, 8, 12, 8],
  least = W < H * UPRIGHT ? max(30, min(46, H / 19)) : 30,
  most = 112,
}) {
  let best = null
  W = max(W, 240)
  H = max(H, 240)
  const upright = W < H * UPRIGHT
  for (let more = 1; more < 4 || !best; more += upright ? 0.2 : 0.08) {
    const w = W * more,
      h = H * (upright ? 1 : 1 + (more - 1) * 0.35)
    best = fit(w, h, names, sizes, more > 1 ? [] : corners, edge, most)
    if (best && best.globe >= least) break
  }
  // Where there is room to spare, most of it is left as sky.
  if (best && best.globe > ROOMY) best.globe = ROOMY + (best.globe - ROOMY) * 0.6
  return best
}

function fit(w, h, names, sizes, corners, [top, right, bottom, left], most) {
  const n = names.length
  let best = null
  for (let turn = 0; turn < 2 * PI - 1e-6; turn += PI / 36) {
    const u = ROUND.map((a, i) => [sqrt(i + 1) * cos(a + turn), sqrt(i + 1) * sin(a + turn)])
    let lo = best ? best.globe : 8,
      hi = most
    if (best && !clear(lo + 0.5)) continue
    for (let k = 0; k < 9; k++) {
      const globe = (lo + hi) / 2,
        got = clear(globe)
      if (got) {
        lo = globe
        best = { ...got, globe, turn, w, h }
      } else hi = globe
    }

    function clear(g) {
      const side = u.map((_, i) => max(1.4 * sizes[i] * g, names[i].w / 2)),
        up = u.map((_, i) => 1.45 * sizes[i] * g),
        down = u.map((_, i) => UNDER * sizes[i] * g + names[i].h)
      // as far apart as the window lets them be
      let ax = Infinity,
        ay = Infinity
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const dx = u[i][0] - u[j][0],
            dy = u[i][1] - u[j][1]
          if (dx > 1e-6) ax = min(ax, (w - left - right - side[i] - side[j]) / dx)
          if (dy > 1e-6) ay = min(ay, (h - top - bottom - down[i] - up[j]) / dy)
        }
      if (ax <= 0 || ay <= 0) return null
      ax = min(ax, ay * SEEN)
      ay = min(ay, ax / WIDE)
      const middle = (k, a, from, to, before, after) => {
          let lo = -Infinity,
            hi = Infinity
          for (let i = 0; i < n; i++) {
            lo = max(lo, from + before[i] - u[i][k] * a)
            hi = min(hi, to - after[i] - u[i][k] * a)
          }
          return (lo + hi) / 2
        },
        x = middle(0, ax, left, w - right, side, side),
        y = middle(1, ay, top, h - bottom, up, down),
        at = u.map(([p, q]) => [x + p * ax, y + q * ay])
      return apart(at, g, names, sizes, corners) ? { x, y, ax, ay, at } : null
    }
  }
  return best
}

export function nameBox([x, y], g, { w, h }, size) {
  const y0 = y + UNDER * size * g
  return [x - w / 2, y0, x + w / 2, y0 + h]
}
/** Is every globe and every name clear of every other, and of the corners? */
export function apart(at, g, names, sizes, corners = []) {
  const n = at.length,
    r = sizes.map((s) => s * g * REACH),
    box = at.map((p, i) => nameBox(p, g, names[i], sizes[i])),
    off = ([x, y], [x0, y0, x1, y1], far) =>
      hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1)) >= far,
    boxes = (a, b, m) =>
      a[0] - m >= b[2] || b[0] - m >= a[2] || a[1] - m / 2 >= b[3] || b[1] - m / 2 >= a[3]
  for (let i = 0; i < n; i++) {
    for (const c of corners) if (!off(at[i], c, r[i]) || !boxes(box[i], c, 2)) return false
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      if (!off(at[i], box[j], r[i] + 2)) return false
      if (j > i) continue
      if (hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) < r[i] + r[j] + 4) return false
      if (!boxes(box[i], box[j], 8)) return false
    }
  }
  return true
}

const TAU = 2 * PI,
  turnTo = (a, b) => ((((b - a + PI) % TAU) + TAU) % TAU) - PI
/** How near a ship on its way comes to the middle of a world that it swings round, for the world's size. */
export const ROUND_IT = 1.5
/**
 * The ship's way from one world to another (TS-66): along the route, and round every world that it meets there, never through one.
 * line(t): where the route is, t = n at world n. sizes: each globe's. start, end: where the ship is, and where it stops, beside their
 * worlds. Gives the way as a line of points.
 */
export function course({ line, sizes, from, to, start, end }) {
  const way = Math.sign(to - from),
    middles = sizes.map((_, i) => line(i + 1)),
    /** From half a hop before world n to half a hop after it, on one side of it. The ends are where the ship waits. */
    round = (n, side) => {
      const m = middles[n - 1],
        arm = ([x, y]) => [hypot(x - m[0], y - m[1]), Math.atan2(y - m[1], x - m[0])],
        [far0, a0] = arm(n === from ? start : line(n - way / 2)),
        [far1, a1] = arm(n === to ? end : line(n + way / 2)),
        near = ROUND_IT * sizes[n - 1],
        berth = n === from || n === to,
        // the short way where it has only to come off a berth, or to it
        short = turnTo(a0, a1),
        by = berth || side * short > 0 ? short : short + side * TAU,
        out = []
      for (let i = 0; i <= 24; i++) {
        const k = i / 24,
          s = Math.abs(1 - 2 * k),
          far =
            n === from
              ? far0 + (far1 - far0) * k ** 2.4
              : n === to
                ? far1 + (far0 - far1) * (1 - k) ** 2.4
                : near + ((k < 0.5 ? far0 : far1) - near) * s ** 1.7,
          u = max(0, min(1, (k - 0.12) / 0.76)),
          a = a0 + by * u * u * (3 - 2 * u)
        out.push([m[0] + far * cos(a), m[1] + far * sin(a)])
      }
      return out
    },
    /** How clear a piece of the way is of every world, for that world's size. */
    clear = (piece) =>
      min(...piece.flatMap(([x, y]) => middles.map((m, i) => hypot(x - m[0], y - m[1]) / sizes[i])))
  const out = [start]
  for (let n = from; n !== to + way; n += way) {
    // round the outside of the galaxy, unless another world is too near there
    const both = [round(n, 1), round(n, -1)].sort((a, b) => hypot(...b[12]) - hypot(...a[12]))
    out.push(
      ...(clear(both[0]) > 1.35 || clear(both[0]) >= clear(both[1]) ? both[0] : both[1]).slice(1),
    )
  }
  return smooth(out)
}
/** The same way without its corners, in even steps. */
function smooth(points) {
  const at = onLine(points),
    N = points.length * 2
  let line = Array.from({ length: N + 1 }, (_, i) => at(i / N))
  for (let pass = 0; pass < 24; pass++)
    line = line.map((p, i) =>
      i === 0 || i === N ? p : [0, 1].map((k) => (line[i - 1][k] + 2 * p[k] + line[i + 1][k]) / 4),
    )
  return line
}
/** Where one is on a line of points, k of the way along it, from 0 to 1. */
export function onLine(points) {
  const far = [0]
  for (let i = 1; i < points.length; i++)
    far.push(far[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const all = far[far.length - 1]
  let i = 1
  return (k) => {
    const at = k * all
    while (i > 1 && far[i - 1] > at) i--
    while (i < points.length - 1 && far[i] < at) i++
    const [a, b] = [points[i - 1], points[i]],
      f = max(0, min(1, (at - far[i - 1]) / max(1e-9, far[i] - far[i - 1])))
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
  }
}
