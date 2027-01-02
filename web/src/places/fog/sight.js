// What hides what in the usual view of a town, for finding a sign a place where it is seen (specs/towns-and-stalls.md TS-53).

/** In units: how far round its middle it looks, and how big a dot of it is. */
const REACH = 11,
  DOT = 0.12,
  N = Math.ceil((2 * REACH) / DOT)

/**
 * How near the view everything of these roots round (x, z) comes, dot by dot, as the usual view sees it: turned by yaw, and looking down at
 * pitch. Gives (x, y, z): whether something is before that point.
 */
export function makeSight(roots, { x, y = 0, z, yaw, pitch }) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)],
    [down, flat] = [Math.sin(pitch), Math.cos(pitch)],
    // across the screen, up it, and out of it
    seen = (px, py, pz) => {
      const [dx, dy, dz] = [px - x, py - y, pz - z],
        out = dx * s + dz * c
      return [(dx * c - dz * s + REACH) / DOT, (dy * flat - out * down + REACH) / DOT, out * flat + dy * down] // prettier-ignore
    },
    near = new Float32Array(N * N).fill(-1e9)
  for (const root of roots) root.updateMatrixWorld(true)
  const take = (o) => {
    const at = o.geometry?.attributes
    // the shapes themselves, and not their outlines or what is painted on them; what moves by itself may be elsewhere by then
    if (!at?.col || !at.normal || o.material.defines?.PARTS) return
    const p = at.position.array,
      e = o.matrixWorld.elements,
      corner = [0, 0, 0]
    for (let i = 0; i < p.length; i += 3) {
      const [a, b, d] = [p[i], p[i + 1], p[i + 2]]
      corner[(i / 3) % 3] = seen(
        e[0] * a + e[4] * b + e[8] * d + e[12],
        e[1] * a + e[5] * b + e[9] * d + e[13],
        e[2] * a + e[6] * b + e[10] * d + e[14],
      )
      if (i % 9 === 6) dots(...corner)
    }
  }
  function dots(a, b, d) {
    const u0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))),
      u1 = Math.min(N - 1, Math.floor(Math.max(a[0], b[0], d[0]))),
      v0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]))),
      v1 = Math.min(N - 1, Math.floor(Math.max(a[1], b[1], d[1]))),
      all = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
    if (u0 > u1 || v0 > v1 || !all) return
    for (let v = v0; v <= v1; v++)
      for (let u = u0; u <= u1; u++) {
        const k = ((u - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (v - a[1])) / all,
          l = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / all
        if (k < 0 || l < 0 || k + l > 1) continue
        const t = a[2] + (b[2] - a[2]) * k + (d[2] - a[2]) * l
        if (t > near[v * N + u]) near[v * N + u] = t
      }
  }
  for (const root of roots) root.traverse(take)
  return (px, py, pz) => {
    const [u, v, t] = seen(px, py, pz),
      [i, j] = [Math.round(u), Math.round(v)]
    return i >= 0 && j >= 0 && i < N && j < N && near[j * N + i] > t + 0.2
  }
}
