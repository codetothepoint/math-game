import type { Board, Part, Place, Result } from '../logic/index.ts'
import type { Box, Measured } from './layout.js'

/** Everything a picture is drawn from: `scene()` in ./warehouse.js. */
export type Scene = Readonly<Record<string, unknown>>
export function drawWork(c: CanvasRenderingContext2D, M: Measured, S: Scene): void
export function drawLive(c: CanvasRenderingContext2D, M: Measured, S: Scene): void
export function docketOf(
  c: CanvasRenderingContext2D,
  M: Measured,
  S: { readonly board: Board; readonly sum: number | null },
): { readonly size: number; readonly pieces: readonly (Box & { readonly place?: Place })[] }
export function gapsOf(
  M: Measured,
  result: Result,
): readonly { readonly part: Part; readonly box: Box; readonly line: string }[]
export function openingAt(c: CanvasRenderingContext2D, M: Measured, text: string): Box
