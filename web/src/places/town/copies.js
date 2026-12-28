import * as THREE from 'three'
// Where the copies of a moving part go, and other small things that towns' games share.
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
