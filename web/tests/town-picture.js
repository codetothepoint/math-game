import { PITCH } from '../src/places/hearthbake/figures.js'

/**
 * What can be seen of a town from one side: a map of how near its nearest face is, a square of `s` to a cell. Gives a function that
 * says whether a spot on the ground can be seen there, with so many cells of room on every side of it, as a finger needs.
 */
export function picture(root, yaw, { s = 0.1, size = 60 } = {}) {
  const N = Math.ceil((2 * size) / s),
    near = new Float32Array(N * N).fill(-1e9),
    [c, n, a, b] = [Math.cos(yaw), Math.sin(yaw), Math.cos(PITCH), Math.sin(PITCH)],
    at = (x, y, z) => {
      const f = x * n + z * c
      return [(x * c - z * n + size) / s, (y * a - f * b + size) / s, y * b + f * a]
    }
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.kit || !o.body) return
    const p = o.body.geometry.attributes.position,
      e = o.body.matrixWorld.elements,
      T = []
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      T[i % 3] = at(
        e[0] * x + e[4] * y + e[8] * z + e[12],
        e[1] * x + e[5] * y + e[9] * z + e[13],
        e[2] * x + e[6] * y + e[10] * z + e[14],
      )
      if (i % 3 < 2) continue
      const [A, B, C] = T,
        D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
      if (Math.abs(D) < 1e-9) continue
      const [x0, x1, y0, y1] = [0, 1].flatMap((k) => [
        Math.max(0, Math.ceil(Math.min(A[k], B[k], C[k]))),
        Math.min(N - 1, Math.floor(Math.max(A[k], B[k], C[k]))),
      ])
      for (let Y = y0; Y <= y1; Y++)
        for (let X = x0; X <= x1; X++) {
          const u = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / D,
            v = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / D
          if (u < 0 || v < 0 || u + v > 1) continue
          const d = A[2] + (B[2] - A[2]) * u + (C[2] - A[2]) * v,
            k = Y * N + X
          if (d > near[k]) near[k] = d
        }
    }
  })
  return (x, y, z, room = 3) => {
    const [u, v, d] = at(x, y, z).map((q, i) => (i < 2 ? Math.round(q) : q))
    for (let i = -room; i <= room; i++)
      for (let j = -room; j <= room; j++) if (near[(v + j) * N + u + i] > d + 0.75) return false
    return true
  }
}
