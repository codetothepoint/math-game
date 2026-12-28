// How far a word is from a line (specs/stalls/w09-rumor-mill.md RM-13).
export type P = readonly [x: number, y: number]
export type Spot = readonly [x: number, y: number, w: number, h: number]

const toSpot = ([x, y]: P, [l, t, w, h]: Spot): number =>
  Math.hypot(Math.max(l - x, 0, x - l - w), Math.max(t - y, 0, y - t - h))
const side = ([ax, ay]: P, [bx, by]: P, [px, py]: P): number =>
  Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax))
function toLine(p: P, a: P, b: P): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const long = dx * dx + dy * dy
  const k = long ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / long : 0
  const t = Math.max(0, Math.min(1, k))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
/** From the nearest edge of the word to the nearest part of the line, between its points too. None where they touch. */
export function farFrom(spot: Spot, line: readonly P[]): number {
  const [x, y, w, h] = spot
  const corners: readonly P[] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]
  let least = Infinity
  line.forEach((a, i) => {
    least = Math.min(least, toSpot(a, spot))
    const b = line[i + 1]
    if (!b || least === 0) return
    // The box round the two of them is no nearer than that: most are far off.
    const [l, t] = [Math.min(a[0], b[0]), Math.min(a[1], b[1])]
    const [r, u] = [Math.max(a[0], b[0]), Math.max(a[1], b[1])]
    if (Math.hypot(Math.max(l - x - w, 0, x - r), Math.max(t - y - h, 0, y - u)) >= least) return
    const sides = corners.map((c) => side(a, b, c))
    // With both its ends outside it can still go right through.
    if (sides.some((s) => s > 0) && sides.some((s) => s < 0)) {
      const through = l < x + w && r > x && t < y + h && u > y
      if (through) {
        least = 0
        return
      }
    }
    for (const c of corners) least = Math.min(least, toLine(c, a, b))
  })
  return least
}
