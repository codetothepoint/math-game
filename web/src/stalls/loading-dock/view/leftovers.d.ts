// The parts of ./leftovers.js that a test reads.
import type { Box } from '../../shared/bench.js'
import type { Leftovers, Load, Way } from '../logic/index.ts'
import type { Measured } from './layout.js'

/** The leftovers at a moment: `t` ms after they came, and into what comes of a sign, if one was chosen. */
export interface Scene extends Leftovers {
  readonly left: number
  readonly load: Load
  readonly calm: boolean
  readonly t: number
  readonly again: boolean
  readonly play: { readonly way: Way; readonly fits: boolean; readonly t: number } | null
  readonly pressed: Way | null
  readonly glow: number
}
/** The crates on the platform. `sign` draws the one that says how many. */
export function drawLeft(
  c: CanvasRenderingContext2D,
  M: Measured,
  X: Scene,
  sign: (at: { n: number; x: number; gone: number }) => void,
): void
/** The signs, and what comes of them. `look(i)`: the colors of truck `i`. */
export function drawYard(
  c: CanvasRenderingContext2D,
  M: Measured,
  X: Scene,
  look: (truck: number) => readonly string[],
): void
/** What Mary's words keep off. */
export function keepOff(M: Measured, left: number): readonly Box[]
/** A place in the yard for each truck: its cloth round (x, y), and where what is dealt to it lies. */
export function dealing(
  M: Measured,
  load: Load,
): readonly {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly things: readonly { readonly x: number; readonly y: number }[]
}[]
