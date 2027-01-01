// How far every place near a long line is from it, kept in a net so that it can be asked ten thousand times over.

const S = 0.5,
  OUT = 12

/**
 * line: points, one after another, from one end of the country to the other. round: points far off that close it, on the side that
 * counts as inside. Gives a function: how far (x, z) is from the line, more than 0 inside, and never more than 12 either way.
 */
export function makeNear(line, round, { x0 = -80, z0 = -80, n = 340 } = {}) {
  let net = null
  const all = [...line, ...round]
  const inside = (x, z) => {
    let on = false
    all.forEach(([a, b], i) => {
      const [c, d] = all.at(i - 1)
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on
    })
    return on
  }
  const from = (x, z, i) => {
    const [a, b] = [line[i], line[i + 1]],
      [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
  }
  const make = () => {
    net = new Float32Array(n * n).fill(OUT)
    line.slice(1).forEach((b, i) => {
      const a = line[i],
        [i0, i1, j0, j1] = [
          Math.max(0, Math.ceil((Math.min(a[0], b[0]) - OUT - x0) / S)),
          Math.min(n - 1, Math.floor((Math.max(a[0], b[0]) + OUT - x0) / S)),
          Math.max(0, Math.ceil((Math.min(a[1], b[1]) - OUT - z0) / S)),
          Math.min(n - 1, Math.floor((Math.max(a[1], b[1]) + OUT - z0) / S)),
        ]
      for (let j = j0; j <= j1; j++)
        for (let k = i0; k <= i1; k++) {
          const d = from(x0 + k * S, z0 + j * S, i)
          if (d < net[j * n + k]) net[j * n + k] = d
        }
    })
    // row by row, a side changes only where the line is crossed
    for (let j = 0; j < n; j++) {
      const z = z0 + j * S + 1e-6,
        cuts = []
      all.forEach(([a, b], i) => {
        const [c, d] = all.at(i - 1)
        if (b > z !== d > z) cuts.push(((c - a) * (z - b)) / (d - b) + a)
      })
      cuts.sort((p, q) => p - q)
      let m = 0
      for (let k = 0; k < n; k++) {
        while (m < cuts.length && cuts[m] <= x0 + k * S) m++
        if (m % 2 === 0) net[j * n + k] *= -1
      }
    }
  }
  return (x, z) => {
    if (!net) make()
    const [u, v] = [(x - x0) / S, (z - z0) / S]
    if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) return inside(x, z) ? OUT : -OUT
    const [i, j] = [Math.floor(u), Math.floor(v)],
      [s, t] = [u - i, v - j],
      k = j * n + i
    return (
      (net[k] * (1 - s) + net[k + 1] * s) * (1 - t) +
      (net[k + n] * (1 - s) + net[k + n + 1] * s) * t
    )
  }
}
