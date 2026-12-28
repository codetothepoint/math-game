/** A duck that swims at (0, 0, 0) and looks along z. */
export function duck(k, { size, c, ink, neck }) {
  k.push().size(size)
  k.ball(0, 0.08, 0, 0.26, { c, ink, n: 10, m: 6, sx: 0.85, sy: 0.7, sz: 1.25, w: 0.8 })
  k.ball(0, 0.36, 0.24, 0.16, { c: neck ?? c, ink, n: 9, m: 5, w: 0.8 })
  // a tail that turns up, and folded wings
  k.solid(
    [
      [-0.09, 0.12, -0.24],
      [0.09, 0.12, -0.24],
      [0, 0.02, -0.26],
      [0, 0.27, -0.42],
    ],
    [
      [0, 3, 1],
      [1, 3, 2],
      [2, 3, 0],
      [0, 1, 2],
    ],
    { c, ink, w: 0.8 },
  )
  for (const s of [-1, 1])
    k.ball(s * 0.19, 0.13, -0.05, 0.13, {
      c,
      ink,
      n: 8,
      m: 5,
      sx: 0.45,
      sy: 0.75,
      sz: 1.35,
      w: 0.7,
    })
  k.solid(
    [
      [-0.07, 0.35, 0.38],
      [0.07, 0.35, 0.38],
      [0, 0.33, 0.54],
      [0, 0.4, 0.38],
    ],
    [
      [0, 2, 1],
      [0, 1, 3],
      [1, 2, 3],
      [2, 0, 3],
    ],
    { c: '#ff9a3d', ink: '#7a360b', w: 0.6 },
  )
  for (const s of [-1, 1]) k.ball(s * 0.1, 0.4, 0.35, 0.025, { c: '#1d1413', flat: 1, n: 5, m: 4 })
  k.pop()
}
