// The rules of the pump (specs/games/w04-cogsworth.md CG-901, CG-903): how many ducklings swim in its pool, and where.
/** So many to a side of their square at most. */
export const SIDE = 4
export const MOST = SIDE * SIDE
/** Of ducklings to a side, after one more tap: 1, 2, 3, 4, and then they all go. */
export const tap = (side: number): number => (side >= SIDE ? 0 : side + 1)
/** Which column and row a duckling has: the first is in the corner, and each lot after it goes along two sides of those there. */
export function cell(i: number): readonly [column: number, row: number] {
  const k = Math.floor(Math.sqrt(i))
  const along = i - k * k
  return along <= k ? [k, along] : [2 * k - along, k]
}
/** Where it swims, from the middle of the pool, one from each to the next: the square is in the very middle, however big it is. */
export function place(i: number, side: number): readonly [x: number, y: number] {
  const [a, b] = cell(i)
  const half = (Math.max(1, side) - 1) / 2
  return [a - half, b - half]
}

export const write = (side: number): string => String(side * side)
export function read(text: string): number | null {
  const side = Math.sqrt(Number(text))
  return /^\d{1,2}$/.test(text) && Number.isInteger(side) && side <= SIDE ? side : null
}
