/**
 * A place in the town with a front of its own: a is the way that looks. w gives where something is, so far to its right (as it looks
 * out, u goes to the left of whoever looks at it from in front) and so far out from it; turn, which way something there looks.
 */
export const spotAt = ({ x, z, a = 0 }) => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return {
    ...{ x, z, a },
    w: (u, v) => [x + u * c + v * s, z - u * s + v * c],
    /** The other way: where a place in the town is, seen from here. */
    own: (px, pz) => [(px - x) * c - (pz - z) * s, (px - x) * s + (pz - z) * c],
    turn: (b) => a + b,
  }
}
/** A rosette with its two ends, looking along +z, r to its edge. */
export function rosette(k, r = 0.11, c = '#4b8fdc') {
  const blue = { c, ink: '#12305a', w: 0.55, edge: 0 },
    petals = Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * 2 * Math.PI,
        d = i % 2 ? r * 0.84 : r
      return [Math.cos(a) * d, Math.sin(a) * d]
    })
  for (const s of [-1, 1])
    k.slab([[s * r * 0.1, 0], [s * r * 0.62, -r * 0.1], [s * r * 0.95, -r * 2.1], [s * r * 0.5, -r * 1.8], [s * r * 0.2, -r * 2.2]], -0.012, 0, { ...blue, c: '#2a62a6' }) // prettier-ignore
  k.solid(
    [...petals.map(([x, y]) => [x, y, 0.02]), ...petals.map(([x, y]) => [x, y, -0.005])],
    [petals.map((_, i) => i), petals.map((_, i) => 39 - i), ...petals.map((_, i) => [(i + 1) % 20, i, 20 + i, 20 + ((i + 1) % 20)])], // prettier-ignore
    blue,
  )
  for (const [z, turn] of [
    [0.024, 0],
    [-0.009, Math.PI],
  ]) {
    k.push().move(0, 0, z).ry(turn) // prettier-ignore
    k.face(Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.6283) * r * 0.52, Math.sin(i * 0.6283) * r * 0.52]), 0, '#fffaf0') // prettier-ignore
    k.pop()
  }
}
