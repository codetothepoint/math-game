// The eight lawns of Goat in the garden (specs/games/w04-fairgrounds.md FF-905), found by trying a great many: each has fewer right
// answers than the one before (16, 10, 7, 5, 4, 3, 2 and 1), and in none of those is anything close to the circle but not on it (FF-904).
import type { Lawn } from './garden.ts'

// prettier-ignore
export const LAWNS: readonly Lawn[] = [
  { weeds: [[3, 1], [4, 3], [5, 1]], roses: [[1, 4], [9, 3]], peg: [6, 4], lead: 2 },
  { weeds: [[3, 5], [6, 5], [6, 3], [3, 3]], roses: [[1, 2], [8, 2]], peg: [6, 1], lead: 2 },
  { weeds: [[3, 5], [3, 3], [5, 4], [1, 5]], roses: [[1, 1], [3, 1], [5, 2]], peg: [7, 3], lead: 2 },
  { weeds: [[7, 5], [6, 3], [2, 5], [3, 3]], roses: [[3, 1], [1, 3], [9, 4], [8, 2]], peg: [5, 2], lead: 2 },
  { weeds: [[7, 4], [3, 3], [9, 3], [6, 1], [8, 1]], roses: [[9, 5], [1, 4], [3, 5], [1, 2]], peg: [5, 5], lead: 2 },
  { weeds: [[6, 5], [2, 4], [5, 1], [7, 2], [3, 2]], roses: [[8, 5], [1, 1], [9, 1], [9, 3]], peg: [7, 4], lead: 2 },
  { weeds: [[3, 3], [5, 5], [8, 5], [9, 3], [6, 3]], roses: [[1, 3], [3, 1], [3, 5], [1, 1], [1, 5]], peg: [6, 1], lead: 2 },
  { weeds: [[7, 3], [9, 1], [3, 3], [7, 1], [1, 1]], roses: [[7, 5], [9, 3], [4, 5], [1, 3], [2, 5]], peg: [5, 3], lead: 2 },
]
