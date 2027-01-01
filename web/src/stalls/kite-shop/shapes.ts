// The kites of the Kite Shop, and what can be asked about one (specs/stalls/w04-kite-shop.md KS-20 to KS-24). Each is drawn on
// whole steps of a grid, so that what is said of its sides and corners is worked out exactly, from where its corners are.

export type P2 = readonly [number, number]
export interface Shape {
  readonly id: string
  /** What its card calls it where the cards have names (KS-27). */
  readonly name: string
  /** Its corners, the way a clock goes. */
  readonly p: readonly P2[]
  /**
   * What a step down is worth: 1 on a grid of squares. On a grid of equal triangles a step along is half a side and a step down is
   * as high as the triangle, whose squares are as 1 to 3.
   */
  readonly k: 1 | 3
}
const shape = (id: string, name: string, k: 1 | 3, ...p: P2[]): Shape =>
  Object.freeze({ id, name, k, p })

export const SHAPES: readonly Shape[] = [
  shape('sq', 'square', 1, [0, 0], [4, 0], [4, 4], [0, 4]),
  shape('re', 'rectangle', 1, [0, 0], [6, 0], [6, 3], [0, 3]),
  shape('bo', 'rectangle', 1, [0, 0], [4, 0], [4, 6], [0, 6]),
  shape('rh', 'rhombus', 1, [3, 0], [6, 5], [3, 10], [0, 5]),
  shape('di', 'rhombus', 1, [2, 0], [4, 4], [2, 8], [0, 4]),
  shape('pg', 'parallelogram', 1, [2, 0], [8, 0], [6, 4], [0, 4]),
  shape('sl', 'parallelogram', 1, [4, 0], [12, 0], [8, 4], [0, 4]),
  shape('tz', 'trapezoid', 1, [2, 0], [6, 0], [8, 4], [0, 4]),
  shape('bu', 'trapezoid', 1, [0, 0], [10, 0], [7, 5], [3, 5]),
  shape('ct', 'trapezoid', 1, [0, 0], [3, 0], [7, 6], [0, 6]),
  shape('rk', 'kite', 1, [4, 0], [8, 2], [4, 10], [0, 2]),
  shape('kq', 'kite', 1, [3, 0], [6, 3], [3, 12], [0, 3]),
  shape('ir', 'four sides', 1, [7, 0], [8, 3], [7, 7], [0, 8]),
  shape('iq', 'four sides', 1, [0, 0], [8, 5], [4, 8], [0, 8]),
  shape('ho', 'pentagon', 1, [3, 0], [6, 3], [6, 8], [0, 8], [0, 3]),
  shape('ge', 'pentagon', 1, [1, 0], [8, 7], [5, 8], [1, 7], [0, 3]),
  shape('pa', 'pentagon', 1, [3, 0], [8, 0], [5, 8], [2, 8], [0, 3]),
  shape('hx', 'hexagon', 3, [2, 0], [6, 0], [8, 2], [6, 4], [2, 4], [0, 2]),
  shape('lo', 'hexagon', 1, [2, 0], [8, 0], [10, 3], [8, 6], [2, 6], [0, 3]),
  shape('rt', 'triangle', 1, [0, 0], [6, 8], [0, 8]),
  shape('ri', 'triangle', 1, [0, 0], [7, 7], [0, 7]),
  shape('te', 'triangle', 1, [3, 0], [6, 8], [0, 8]),
  shape('eq', 'triangle', 3, [4, 0], [8, 4], [0, 4]),
  shape('fl', 'triangle', 1, [3, 0], [6, 2], [0, 2]),
  shape('wi', 'triangle', 1, [4, 0], [8, 2], [0, 2]),
  shape('ob', 'triangle', 1, [0, 0], [9, 4], [3, 4]),
]
/** The shape with that name in a round's id. */
export function shapeOf(id: string): Shape {
  const found = SHAPES.find((s) => s.id === id)
  if (!found) throw new Error(`no shape ${id}`)
  return found
}

// ── what is so of one ──
/** One side, as how far it goes along and down. */
export const sides = ({ p }: Shape): P2[] =>
  p.map((a, i) => {
    const b = p[(i + 1) % p.length] ?? a
    return [b[0] - a[0], b[1] - a[1]]
  })
const cross = (a: P2, b: P2): number => a[0] * b[1] - a[1] * b[0]
const dot = (k: number, a: P2, b: P2): number => a[0] * b[0] + k * a[1] * b[1]
/** Each corner, between the side that comes to it and the one that goes on: below nothing it is narrow, above it is wide. */
export function corners(s: Shape): number[] {
  const all = sides(s)
  return all.map((from, i) =>
    Math.sign(dot(s.k, all[(i + all.length - 1) % all.length] ?? from, from)),
  )
}
/** The pairs of sides that run side by side. */
export function pairs(s: Shape): (readonly [number, number])[] {
  const all = sides(s)
  return all.flatMap((a, i) =>
    all.flatMap((b, j) => (j > i && cross(a, b) === 0 ? [[i, j] as const] : [])),
  )
}
/** The sides in lots that are equally long, the biggest lot first. */
export function alike(s: Shape): number[][] {
  const lots = new Map<number, number[]>()
  sides(s).forEach((v, i) => {
    const long = dot(s.k, v, v)
    lots.set(long, [...(lots.get(long) ?? []), i])
  })
  return [...lots.values()].sort((a, b) => b.length - a.length)
}

/** What can be asked (KS-20). */
export const ASKS = ['P', 'D', 'R', 'S', 'W', 'N', 'E', 'I', 'T', 'M'] as const
export type Ask = (typeof ASKS)[number]
export function holds(s: Shape, ask: Ask): boolean {
  const n = s.p.length
  const c = corners(s)
  switch (ask) {
    case 'P':
      return pairs(s).length > 0
    case 'D':
      return pairs(s).length > 1
    case 'R':
    case 'S':
      return c.includes(0)
    case 'W':
      return c.includes(1)
    case 'N':
      return c.every((v) => v < 0)
    case 'E':
      return alike(s)[0]?.length === n
    case 'I':
      return (alike(s)[0]?.length ?? 0) > 1
    case 'T':
      return n === 3
    case 'M':
      return n > 4
  }
}
