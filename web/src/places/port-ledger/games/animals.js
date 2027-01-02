import { spare } from '../../town/copies.js'
// The gulls and the two cats of Port Myriad's games, each standing on (0, 0, 0) and looking along z.
const beak = { c: '#ffb23d', ink: '#7a4a0b', w: 0.5 },
  white = { c: '#fffdf8', ink: '#5b6677', n: 8, m: 4, w: 0.7 },
  grey = { c: '#aebbcc', ink: '#5b6677', w: 0.6 }

/** wings: spread, for flying. */
export const gull = spare((k, wings) => {
  if (!wings)
    for (const s of [-1, 1])
      k.rod([s * 0.045, 0.1, 0], [s * 0.045, 0, 0.01], 0.012, 4, { c: '#ff9a3d', flat: 1 })
  k.soft(0, 0.17, -0.01, 0.095, 0.085, 0.15, 0.9, white)
  k.ball(0, 0.31, 0.11, 0.078, { ...white, n: 7, m: 4 })
  k.solid(
    [
      [-0.026, 0.31, 0.175],
      [0.026, 0.31, 0.175],
      [0, 0.285, 0.265],
      [0, 0.33, 0.175],
    ],
    [
      [0, 2, 1],
      [0, 1, 3],
      [1, 2, 3],
      [2, 0, 3],
    ],
    beak,
  )
  for (const s of [-1, 1]) {
    k.ball(s * 0.052, 0.33, 0.158, 0.013, { c: '#22202a', flat: 1, n: 4, m: 3 })
    if (wings)
      k.solid(
        [
          [s * 0.07, 0.22, 0.07],
          [s * 0.32, 0.3, 0.05],
          [s * 0.55, 0.25, -0.08],
          [s * 0.3, 0.28, -0.1],
          [s * 0.07, 0.2, -0.1],
        ],
        [
          [0, 1, 2, 3, 4],
          [4, 3, 2, 1, 0],
        ],
        grey,
      )
    else k.soft(s * 0.085, 0.185, -0.05, 0.03, 0.06, 0.15, 0.9, { ...grey, n: 6, m: 4 })
  }
  // a dark tail
  k.solid(
    [
      [-0.05, 0.17, -0.13],
      [0.05, 0.17, -0.13],
      [0, 0.14, -0.14],
      [0, 0.18, -0.27],
    ],
    [
      [0, 3, 1],
      [1, 3, 2],
      [2, 3, 0],
      [0, 1, 2],
    ],
    { c: '#4c5666', ink: '#2b3140', w: 0.5 },
  )
})

export const GINGER = { c: '#f0953f', dark: '#c96a22', ink: '#5e2f10', pale: '#ffe9cf' },
  TUXEDO = { c: '#4a4c5e', dark: '#34354a', ink: '#1d1d2b', pale: '#fffaf2' }
/** A cat sitting up. About as high as 0.42. */
export const cat = spare((k, { c, dark, ink, pale }) => {
  const fur = { c, ink, n: 10, m: 6, w: 0.7 }
  k.soft(0, 0.13, -0.02, 0.115, 0.13, 0.13, 0.85, fur)
  k.soft(0, 0.12, 0.085, 0.06, 0.08, 0.03, 0.9, { c: pale, n: 8, m: 5, flat: 1 })
  for (const s of [-1, 1])
    k.soft(s * 0.05, 0.03, 0.11, 0.035, 0.03, 0.045, 0.8, { ...fur, c: pale, n: 7, m: 4 })
  k.soft(0, 0.32, 0.03, 0.125, 0.095, 0.1, 0.85, fur)
  for (const s of [-1, 1]) {
    k.cyl(s * 0.08, 0.385, 0.03, 0.042, 0, 0.085, 5, { ...fur, c: dark })
    k.ball(s * 0.048, 0.335, 0.124, 0.017, { c: '#22202a', n: 6, m: 4, flat: 1 })
  }
  k.soft(0, 0.29, 0.12, 0.04, 0.026, 0.02, 0.9, { c: pale, n: 7, m: 4, flat: 1 })
  k.ball(0, 0.307, 0.138, 0.013, { c: '#f08a95', n: 6, m: 4, flat: 1 })
  k.tube(
    [
      [0.09, 0.05, -0.08],
      [0.17, 0.05, -0.05],
      [0.2, 0.09, 0.03],
      [0.17, 0.12, 0.09],
    ],
    0.026,
    6,
    { ...fur, c: dark },
  )
})
