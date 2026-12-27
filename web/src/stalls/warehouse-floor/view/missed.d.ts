import type { Part, Result } from '../logic/index.ts'
import type { Box, Measured } from './layout.js'

export function gapsOf(
  M: Measured,
  result: Result,
): readonly {
  readonly part: Part
  readonly box: Box
  readonly line: string
  readonly bare: readonly Box[]
}[]
export function afterMiss(
  c: CanvasRenderingContext2D,
  M: Measured,
  result: Result,
): {
  readonly labels: readonly (Box & { readonly size: number })[]
  readonly her: { readonly x: number; readonly y: number }
  readonly words: Box
}
