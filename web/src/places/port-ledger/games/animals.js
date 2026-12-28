import * as THREE from 'three'
// The gulls and the two cats of Port Myriad's games, each standing on (0, 0, 0) and looking along z, and where to put copies.
const beak = { c: '#ffb23d', ink: '#7a4a0b', w: 0.5 },
  white = { c: '#fffdf8', ink: '#5b6677', n: 8, m: 4, w: 0.7 },
  grey = { c: '#aebbcc', ink: '#5b6677', w: 0.6 }

/** wings: spread, for flying. */
export function gull(k, wings) {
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
}

export const GINGER = { c: '#f0953f', dark: '#c96a22', ink: '#5e2f10', pale: '#ffe9cf' },
  TUXEDO = { c: '#4a4c5e', dark: '#34354a', ink: '#1d1d2b', pale: '#fffaf2' }
/** A cat sitting up. About as high as 0.42. */
export function cat(k, { c, dark, ink, pale }) {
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
}

const [m, p, s, q, e] = [
  new THREE.Matrix4(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Quaternion(),
  new THREE.Euler(0, 0, 0, 'YXZ'),
]
/** Where a copy goes: turned round y first, then tipped forward and rolled. */
export const put = (x, y, z, turn = 0, size = 1, tip = 0, roll = 0) =>
  m.compose(p.set(x, y, z), q.setFromEuler(e.set(tip, turn, roll)), s.setScalar(size))
const [up, way] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3()]
/** Where a copy of something one high goes, to reach from a to b. */
export function span(a, b, wide = 1) {
  way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const long = Math.max(1e-4, way.length())
  q.setFromUnitVectors(up, way.divideScalar(long))
  return m.compose(p.set(...a), q, s.set(wide, long, wide))
}
/** A ring lying on the water, 1 from its middle. */
export function ripple(k) {
  const rim = (r) =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * 2 * Math.PI
      return [Math.sin(a) * r, 0, Math.cos(a) * r]
    })
  k.solid(
    [...rim(1), ...rim(0.87)],
    Array.from({ length: 18 }, (_, i) => [i, (i + 1) % 18, 18 + ((i + 1) % 18), 18 + i]),
    { c: '#dff5fd', flat: 1 },
  )
}
export const ease = (t) => t * t * (3 - 2 * t)
export const clamp = (t) => Math.max(0, Math.min(1, t))
