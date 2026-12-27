import type { Box } from '../../shared/bench.js'
import type { Board } from '../logic/index.ts'
import type { Measured } from './layout.js'

/** Where a piece of the docket's writing goes: `y` is its middle. */
interface Written extends Omit<Box, 'h'> {
  readonly text: string | null
}
export function docketOf(
  c: CanvasRenderingContext2D,
  M: Measured,
  S: {
    readonly board: Board
    readonly open: boolean
    readonly now: { readonly done: boolean; readonly strike: number } | null
    readonly said: {
      readonly right: boolean
      readonly written: number
      readonly lifts: readonly number[]
    } | null
  },
): { readonly size: number; readonly pieces: readonly Written[] }
export function wordsAt(
  c: CanvasRenderingContext2D,
  M: Measured,
  text: string,
  left: number,
  hooked?: boolean,
): Box
export function plateOn(
  c: CanvasRenderingContext2D,
  M: Measured,
  truck: number,
  text: string,
): Box & { readonly size: number }
