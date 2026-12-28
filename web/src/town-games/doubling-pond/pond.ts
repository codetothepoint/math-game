// The rules of the doubling pond (specs/games/w09-growth.md GG-301 to GG-305).
/** How many patches of weed cover it. */
export const FULL = 32
/** Half of it, as the town is found. */
export const NEW = 16
/** The weed a day later: twice as much, or, from a full pond, what the ducks leave. */
export const tomorrow = (n: number): number => (n >= FULL ? 1 : n * 2)
export const write = String
export function read(text: string): number | null {
  const n = Number(text)
  return /^\d+$/.test(text) && [1, 2, 4, 8, 16, 32].includes(n) ? n : null
}

/** The pond as an oval, a by b, and how many patches lie along each of its rows. All patches have the same area. */
export const SHAPE = { a: 2.4, b: 1.5 }
/** How far along the oval's width a part of its area reaches, from -1 to 1. */
function along(part: number): number {
  let [low, high] = [-1, 1]
  for (let i = 0; i < 40; i++) {
    const x = (low + high) / 2
    if ((Math.asin(x) + x * Math.sqrt(1 - x * x)) / Math.PI + 0.5 < part) low = x
    else high = x
  }
  return (low + high) / 2
}
/** 8 columns of 4, each cut across so that its four have the same area. The first 16 are the west half. */
export const COLUMNS = 8
export const ROWS = FULL / COLUMNS
export const edge = (i: number): number => along(i / COLUMNS)
/** The outline of a patch, from the middle of the pond. */
export function patch(i: number): readonly (readonly [number, number])[] {
  const [column, row] = [Math.floor(i / ROWS), i % ROWS]
  const steps = 5
  const line = (share: number): [number, number][] =>
    Array.from({ length: steps + 1 }, (_, k) => {
      const x = edge(column) + ((edge(column + 1) - edge(column)) * k) / steps
      return [x * SHAPE.a, (2 * share - 1) * Math.sqrt(Math.max(0, 1 - x * x)) * SHAPE.b]
    })
  return [...line(row / ROWS), ...line((row + 1) / ROWS).reverse()]
}
/** The patches in the order they grow over: each day's lie beside those of the days before. */
export const ORDER: readonly number[] = (() => {
  const west = [9, 10, 5, 6, 13, 14, 1, 2, 8, 11, 4, 7, 12, 15, 0, 3]
  // and on the last day the east half, as the west in a mirror
  return [...west, ...west.map((i) => (COLUMNS - 1 - Math.floor(i / ROWS)) * ROWS + (i % ROWS))]
})()
