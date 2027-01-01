// The pictures of Fold and snip (specs/games/w04-compass-point.md CO-304): the paper opened out, eight squares by eight. # is a square
// that is cut out: a hole, or at the edge a piece of the outline.
import type { Fold } from './paper.ts'

export interface Picture {
  readonly name: string
  readonly snips: number
  /** The folds the player has to choose from: one alone is made already. */
  readonly folds: readonly Fold[]
  readonly rows: string
  readonly paper: string
}
const [BOOK, DOWN, CORNER, TWICE, THRICE] = ['book', 'down', 'corner', 'twice', 'thrice'] as const // prettier-ignore
const THREE = [BOOK, DOWN, CORNER] as const
const FOUR = [BOOK, DOWN, CORNER, TWICE] as const
const ALL = [BOOK, DOWN, CORNER, TWICE, THRICE] as const

export const PICTURES: readonly Picture[] = [
  { name: 'Face', snips: 3, folds: [BOOK], paper: '#ffe08a', rows: '........ ........ ..#..#.. ........ ........ ..#..#.. ...##... ........' }, // prettier-ignore
  { name: 'Arrow', snips: 6, folds: THREE, paper: '#9fd0f5', rows: '........ .###.... .##..... .#.#.... ....#... ........ ........ ........' }, // prettier-ignore
  { name: 'Snowflake', snips: 4, folds: FOUR, paper: '#eaf6ff', rows: '...##... ........ ..#..#.. #..##..# #..##..# ..#..#.. ........ ...##...' }, // prettier-ignore
  { name: 'Cat', snips: 6, folds: THREE, paper: '#c9b8dc', rows: '..####.. ...##... ........ ..#..#.. ........ ...##... ........ #......#' }, // prettier-ignore
  { name: 'Butterfly', snips: 4, folds: FOUR, paper: '#f9a8c4', rows: '...##... ...##... .#....#. #......# #......# .#....#. ...##... ...##...' }, // prettier-ignore
  { name: 'House', snips: 9, folds: THREE, paper: '#f6b48a', rows: '###..### ##....## #......# ........ .#....#. ........ ...##... ...##...' }, // prettier-ignore
  { name: 'Clover', snips: 3, folds: ALL, paper: '#a5db8f', rows: '#..##..# ........ ........ #..##..# #..##..# ........ ........ #..##..#' }, // prettier-ignore
  { name: 'Fish', snips: 8, folds: FOUR, paper: '#8fd3c8', rows: '##...##. #....#.. ........ .#.....# .#.....# ........ #....#.. ##...##.' }, // prettier-ignore
  { name: 'Star', snips: 5, folds: ALL, paper: '#ffd45e', rows: '###..### ###..### ##....## ........ ........ ##....## ###..### ###..###' }, // prettier-ignore
  { name: 'Ghost', snips: 7, folds: THREE, paper: '#f3f0fa', rows: '##....## #......# ........ ..#..#.. ........ ...##... ........ .#.##.#.' }, // prettier-ignore
  { name: 'Crab', snips: 10, folds: FOUR, paper: '#f58e74', rows: '..####.. ..####.. #.####.# ........ ..#..#.. ........ ........ .#.##.#.' }, // prettier-ignore
  { name: 'Bow tie', snips: 5, folds: FOUR, paper: '#f2c85b', rows: '..####.. ...##... .#.##.#. ........ ........ .#.##.#. ...##... ..####..' }, // prettier-ignore
  { name: 'Heart', snips: 10, folds: FOUR, paper: '#ff9a9a', rows: '#..##..# ........ ........ ........ #......# ##....## ##....## ###..###' }, // prettier-ignore
  { name: 'Rabbit', snips: 7, folds: THREE, paper: '#f7dcc4', rows: '#..##..# #..##..# ........ ..#..#.. ........ ...##... ........ #......#' }, // prettier-ignore
  { name: 'Leaf', snips: 9, folds: ALL, paper: '#a9d977', rows: '.....### ......## ...#...# ..#.#... ...#.#.. #...#... ##...... ###.....' }, // prettier-ignore
  { name: 'Flower', snips: 4, folds: ALL, paper: '#f6a6d0', rows: '#.#..#.# ..#..#.. ##....## ...##... ...##... ##....## ..#..#.. #.#..#.#' }, // prettier-ignore
  { name: 'Owl', snips: 9, folds: FOUR, paper: '#d3a878', rows: '..####.. ........ .##..##. .##..##. ........ ...##... ........ #..##..#' }, // prettier-ignore
  { name: 'Rocket', snips: 10, folds: FOUR, paper: '#e9eef5', rows: '....#### .....### #......# .....#.. .....#.. #......# .....### ....####' }, // prettier-ignore
  { name: 'Crown', snips: 6, folds: FOUR, paper: '#ffd76a', rows: '.##..##. .##..##. ........ ........ ........ .#.##.#. ........ ........' }, // prettier-ignore
  { name: 'T-shirt', snips: 9, folds: FOUR, paper: '#8db8f0', rows: '...##... ........ ........ ........ ##....## ##....## ##....## ##....##' }, // prettier-ignore
  { name: 'Turtle', snips: 10, folds: FOUR, paper: '#9bd18c', rows: '.##..##. ........ #......# #..##..# #......# #......# ........ .######.' }, // prettier-ignore
  { name: 'Ice crystal', snips: 5, folds: ALL, paper: '#dff1ff', rows: '#.####.# .#....#. #..##..# #.#..#.# #.#..#.# #..##..# .#....#. #.####.#' }, // prettier-ignore
  { name: 'Robot', snips: 9, folds: ALL, paper: '#b9d3da', rows: '###..### #......# ........ .#.##.#. ........ ..#..#.. ...##... #......#' }, // prettier-ignore
  { name: 'Frog', snips: 7, folds: FOUR, paper: '#9ad66f', rows: '#..##..# .#....#. ........ ........ .#....#. ..####.. ........ #......#' }, // prettier-ignore
  { name: 'Mushroom', snips: 9, folds: FOUR, paper: '#f0928a', rows: '##....## #..##..# ........ .#....#. ........ ........ ##....## ##....##' }, // prettier-ignore
]
