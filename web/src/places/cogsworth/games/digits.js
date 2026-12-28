// Numbers drawn with a few strokes, for what is too small and too many for a painted board. Each is 1 high and 0.6 wide.
const round = (cx, cy, rx, ry, from, to, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })
const STROKES = [
  [round(0, 0, 0.28, 0.5, 0, 360, 10)],
  [
    [
      [-0.16, 0.28],
      [0.06, 0.5],
      [0.06, -0.5],
    ],
  ],
  [[...round(0, 0.22, 0.27, 0.28, 170, -40, 6), [-0.27, -0.5], [0.3, -0.5]]],
  [
    [
      ...round(-0.02, 0.25, 0.25, 0.25, 150, -80, 6),
      ...round(-0.02, -0.24, 0.29, 0.26, 80, -150, 7),
    ],
  ],
  [
    [
      [0.12, -0.5],
      [0.12, 0.5],
      [-0.3, -0.18],
      [0.3, -0.18],
    ],
  ],
  [[[0.24, 0.5], [-0.2, 0.5], [-0.24, 0.08], ...round(-0.02, -0.18, 0.28, 0.32, 110, -140, 7)]], // prettier-ignore
  [[[0.18, 0.5], ...round(0, -0.2, 0.28, 0.3, 170, -190, 9)]],
  [
    [
      [-0.28, 0.5],
      [0.28, 0.5],
      [-0.06, -0.5],
    ],
  ],
  [round(0, 0.26, 0.22, 0.24, -90, 270, 8), round(0, -0.24, 0.28, 0.26, 90, 450, 8)],
  [[...round(0, 0.2, 0.28, 0.3, -10, 350, 9), [-0.14, -0.5]]],
]
/** A number on the plane at z, its middle at x and y, h high. */
export function digits(k, n, x, y, z, h, c, w = 0.8) {
  const all = [...String(n)]
  all.forEach((d, i) => {
    const at = x + (i - (all.length - 1) / 2) * h * 0.72
    for (const s of STROKES[d])
      k.path(
        s.map(([u, v]) => [at + u * h, y + v * h, z]),
        c,
        w,
      )
  })
}
