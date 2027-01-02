// The rules of How many in there? (specs/games/w04-fairgrounds.md FF-801 to FF-804): who comes out at each tap, and who stands on whom.
/** How many rows they are, at the most. */
export const MOST = 4
/** How many acrobats there are in so many rows: one, three, six, ten. */
export const count = (rows: number): number => (rows * (rows + 1)) / 2
/** The next tap: one row more, and after the last they bow and go. */
export const next = (rows: number): number => (rows < MOST ? rows + 1 : 0)
/** Who comes out to make it so many rows, by the order they come out in: as many as the rows there are. */
export const comers = (rows: number): readonly number[] =>
  Array.from({ length: rows }, (_, i) => count(rows - 1) + i)
export interface Place {
  /** How many others are under them, one on another. */
  readonly up: number
  /** How far to the right of the middle, in acrobats. */
  readonly across: number
}
/** Where that one stands when they are so many rows, or null if they are still inside. Whoever came out last is at the bottom. */
export function place(who: number, rows: number): Place | null {
  let row = 1
  while (count(row) <= who) row++
  return row > rows ? null : { up: rows - row, across: who - count(row - 1) - (row - 1) / 2 }
}
/** For a screen reader. */
export const say = (rows: number): string =>
  [
    'The acrobats bow, hop down, and go off behind their wagon, one after another.',
    'An acrobat comes out through the curtain, and bows.',
    'Two more come out. The first one is up on their shoulders. That makes 3.',
    'Three more come out, and the others are up on their shoulders. That makes 6.',
    'Four more come out. They stand four rows high. That makes 10.',
  ][rows] ?? ''
