// Lanes, aprons and roads laid as one smooth shape, however many of them meet (specs/towns-and-stalls.md TS-56): how far every place is
// from the edge of each is worked out on a fine net, the edges are melted into one another where two come near, and the line that is
// left is walked round. So every corner between two ways is rounded, and there are no joints.

const STEP = 0.25
/** How far past an edge it is worked out. */
const OUT = 3.4
/** How near two edges have to come to melt together, and so how round the corners are. */
const MELT = 2.2

/** Two edges as one, rounded where they meet. */
const melt = (a, b, k = MELT) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - (h * h * k) / 4
}

/** A net over a piece of land, and on it how far each place is from the nearest edge: less than 0 inside. */
export function makeNet({ x0, z0, x1, z1 }) {
  const nx = Math.round((x1 - x0) / STEP) + 1,
    nz = Math.round((z1 - z0) / STEP) + 1,
    far = new Float32Array(nx * nz).fill(OUT)
  /** Adds one shape: `from` says how far a place is from it, and is only asked near these points. */
  const add = (points, reach, from) => {
    const own = new Float32Array(nx * nz).fill(OUT)
    const m = reach + OUT
    for (const [i, p] of points.entries()) {
      const [a, b, c, d] = [
        Math.max(0, Math.ceil((p[0] - m - x0) / STEP)),
        Math.min(nx - 1, Math.floor((p[0] + m - x0) / STEP)),
        Math.max(0, Math.ceil((p[1] - m - z0) / STEP)),
        Math.min(nz - 1, Math.floor((p[1] + m - z0) / STEP)),
      ]
      for (let j = c; j <= d; j++)
        for (let k = a; k <= b; k++) {
          const n = j * nx + k,
            f = from(x0 + k * STEP, z0 + j * STEP, i)
          if (f < own[n]) own[n] = f
        }
    }
    for (let n = 0; n < far.length; n++) far[n] = melt(far[n], own[n])
  }
  return {
    disc: (x, z, r) => add([[x, z]], r, (u, v) => Math.hypot(u - x, v - z) - r),
    /** A way w to each side of a line. */
    way(line, w) {
      const p = line.map((o) => o.p)
      add(p, w + STEP * 2, (u, v, i) => {
        const a = p[i],
          b = p[Math.min(i + 1, p.length - 1)],
          [dx, dz] = [b[0] - a[0], b[1] - a[1]],
          l = dx * dx + dz * dz,
          t = l ? Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dz) / l)) : 0
        return Math.hypot(u - a[0] - dx * t, v - a[1] - dz * t) - w
      })
    },
    /** How far a place is from the edge. */
    at(x, z) {
      const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / STEP)),
        v = Math.max(0, Math.min(nz - 1.001, (z - z0) / STEP)),
        [i, j] = [Math.floor(u), Math.floor(v)],
        [s, t] = [u - i, v - j],
        n = j * nx + i
      return (
        (far[n] * (1 - s) + far[n + 1] * s) * (1 - t) +
        (far[n + nx] * (1 - s) + far[n + nx + 1] * s) * t
      )
    },
    copy() {
      const other = makeNet({ x0, z0, x1, z1 })
      other.take(far)
      return other
    },
    take: (from) => far.set(from),
    edges: () => edges(far, nx, nz, x0, z0),
  }
}

/** The lines where it is 0, each once round and back to where it began. What runs off the net is closed along its border. */
function edges(far, nx, nz, x0, z0) {
  const f = (i, j) => (i <= 0 || j <= 0 || i >= nx - 1 || j >= nz - 1 ? 0.02 : far[j * nx + i]),
    next = new Map(),
    where = new Map(),
    // the place on a side of a square where it is 0; each side has a number of its own
    cut = (i, j, down) => {
      const id = (j * nx + i) * 2 + (down ? 1 : 0)
      if (!where.has(id)) {
        const [a, b] = [f(i, j), down ? f(i, j + 1) : f(i + 1, j)],
          t = a / (a - b)
        where.set(id, [x0 + (i + (down ? 0 : t)) * STEP, z0 + (j + (down ? t : 0)) * STEP])
      }
      return id
    }
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const q = [f(i, j) < 0, f(i + 1, j) < 0, f(i + 1, j + 1) < 0, f(i, j + 1) < 0],
        n = q.reduce((s, v, k) => s + (v ? 1 << k : 0), 0)
      if (n === 0 || n === 15) continue
      const side = [
        () => cut(i, j, false),
        () => cut(i + 1, j, true),
        () => cut(i, j + 1, false),
        () => cut(i, j, true),
      ]
      // from each side where it goes in to the next where it comes out, with the inside always on the same hand
      for (let k = 0; k < 4; k++)
        if (!q[k] && q[(k + 1) % 4]) {
          let m = (k + 1) % 4
          while (q[(m + 1) % 4]) m = (m + 1) % 4
          next.set(side[k](), side[m]())
        }
    }
  const loops = []
  while (next.size) {
    const [first] = next.keys(),
      loop = []
    for (let id = first; next.has(id);) {
      loop.push(where.get(id))
      const to = next.get(id)
      next.delete(id)
      id = to
    }
    if (loop.length > 8) loops.push(even(loop))
  }
  return loops
}

/** The same line in steps of one length, and smoothed a little: the net leaves it a hair uneven. */
function even(loop, step = 0.3) {
  const far = [0]
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length]
    far.push(far[i] + Math.hypot(q[0] - p[0], q[1] - p[1]))
  })
  const long = far.at(-1),
    n = Math.round(long / step)
  let o = [],
    i = 0
  for (let k = 0; k < n; k++) {
    const d = (long * k) / n
    while (far[i + 1] < d) i++
    const t = (d - far[i]) / (far[i + 1] - far[i] || 1),
      [a, b] = [loop[i], loop[(i + 1) % loop.length]]
    o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  for (let r = 0; r < 3; r++)
    o = o.map((p, k) => {
      const [a, b] = [o.at(k - 1), o[(k + 1) % o.length]]
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]
    })
  return o
}
