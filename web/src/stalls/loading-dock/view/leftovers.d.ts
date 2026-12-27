// The parts of ./leftovers.js that a test reads.
import type { Box } from '../../shared/bench.js'
import type { Load } from '../logic/index.ts'
import type { Measured } from './layout.js'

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
