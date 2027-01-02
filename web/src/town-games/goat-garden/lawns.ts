// The eight lawns of Goat in the garden (specs/games/w04-fairgrounds.md FF-905), found by trying a great many: each has fewer right
// answers than the one before (8, 7, 6, 5, 4, 3, 2 and 1), and in none of those is anything close to the line (FF-904). What grows is
// in the middle of a square, and so nothing is ever just on the line.
import type { Lawn } from './garden.ts'

// prettier-ignore
export const LAWNS: readonly Lawn[] = [
  { weeds: [[4.5, 3.5], [3.5, 5.5], [6.5, 5.5]], roses: [[8.5, 4.5], [2.5, 1.5]], post: [7, 2], leash: 2 },
  { weeds: [[3.5, 5.5], [5.5, 5.5], [5.5, 3.5]], roses: [[6.5, 1.5], [1.5, 4.5], [8.5, 1.5]], post: [2, 1], leash: 2 },
  { weeds: [[5.5, 3.5], [3.5, 2.5], [5.5, 1.5]], roses: [[1.5, 1.5], [8.5, 5.5], [1.5, 5.5], [8.5, 1.5]], post: [6, 5], leash: 2 },
  { weeds: [[3.5, 1.5], [1.5, 0.5], [7.5, 2.5], [8.5, 0.5]], roses: [[4.5, 5.5], [1.5, 5.5], [8.5, 5.5]], post: [8, 3], leash: 2 },
  { weeds: [[3.5, 3.5], [4.5, 5.5], [1.5, 5.5], [6.5, 5.5]], roses: [[3.5, 1.5], [7.5, 2.5], [8.5, 4.5], [5.5, 1.5]], post: [2, 4], leash: 2 },
  { weeds: [[4.5, 1.5], [6.5, 2.5], [1.5, 1.5], [7.5, 0.5], [1.5, 3.5]], roses: [[8.5, 3.5], [8.5, 5.5], [2.5, 5.5], [6.5, 5.5]], post: [7, 1], leash: 2 },
  { weeds: [[2.5, 2.5], [4.5, 4.5], [6.5, 1.5], [4.5, 2.5], [6.5, 3.5]], roses: [[8.5, 1.5], [7.5, 5.5], [1.5, 4.5], [1.5, 0.5]], post: [4, 5], leash: 2 },
  { weeds: [[6.5, 0.5], [5.5, 2.5], [8.5, 1.5], [4.5, 0.5], [5.5, 4.5]], roses: [[8.5, 4.5], [3.5, 4.5], [2.5, 1.5], [1.5, 3.5], [1.5, 5.5]], post: [6, 5], leash: 2 },
]
