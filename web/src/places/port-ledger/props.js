import { disc, rrect } from '../../drawing/kit.js'
// What Port Myriad's later buildings share: what is chalked on the sign by a door, and shapes that follow a curve.

/** Three short lines in chalk, one over another, for ../town/parts.js aboard(). */
export const chalk = (lines) => (c, w, h) => {
  c.fillStyle = '#fffaf0'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  lines.forEach((t, i) => {
    if (t === '≈') {
      // drawn, since the chalk letters haven't got it
      c.strokeStyle = c.fillStyle
      c.lineWidth = h * 0.045
      c.lineCap = 'round'
      for (const y of [0.45, 0.55]) {
        c.beginPath()
        c.moveTo(w * 0.32, h * (y + 0.015))
        c.bezierCurveTo(
          w * 0.42,
          h * (y - 0.07),
          w * 0.56,
          h * (y + 0.07),
          w * 0.68,
          h * (y - 0.02),
        )
        c.stroke()
      }
      return
    }
    c.font = `700 ${h * (t.length > 4 ? 0.24 : 0.33)}px Kalam, "Comic Sans MS", cursive`
    c.fillText(t, w / 2, h * (0.2 + i * 0.3))
  })
}

/** A sheet as thick as the space between two lines, top(x) and low(x), from x0 to x1 in n pieces, and from z1 at the front to z0. */
export function sheet(k, x0, x1, n, z0, z1, top, low, o) {
  const pts = [],
    faces = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    pts.push([x, top(x), z1], [x, top(x), z0], [x, low(x), z1], [x, low(x), z0])
  }
  for (let i = 0; i < n; i++) {
    const a = i * 4,
      b = a + 4
    faces.push(
      [a, b, b + 1, a + 1],
      [a + 3, b + 3, b + 2, a + 2],
      [a + 2, b + 2, b, a],
      [b + 3, a + 3, a + 1, b + 1],
    )
  }
  const e = n * 4
  faces.push([2, 0, 1, 3], [e, e + 2, e + 3, e + 1])
  return k.solid(pts, faces, o)
}

/** A round thing on a wall, with a rim: a clock face, a port-hole. */
export function roundel(k, x, y, z, r, { rim, ink, face }) {
  k.slab(disc(r, 28, x, y), z, z + 0.1, { c: rim, ink })
  k.face(disc(r * 0.86, 26, x, y), z + 0.105, face)
  k.path(
    disc(r * 0.86, 26, x, y).map((p) => [...p, z + 0.108]),
    ink,
    0.5,
    true,
  )
}

/** A rounded rectangle's outline drawn on the plane. */
export const outline = (k, w, h, r, x, y, z, c, t = 0.5) =>
  k.path(
    rrect(w, h, r, 2, x, y).map((p) => [...p, z]),
    c,
    t,
    true,
  )
