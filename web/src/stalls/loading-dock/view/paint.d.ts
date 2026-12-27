import type { Box } from '../../shared/bench.js'
import type { Measured } from './layout.js'

export function wordsAt(
  c: CanvasRenderingContext2D,
  M: Measured,
  text: string,
  piles: readonly number[],
  hooked?: boolean,
  keep?: readonly Box[] | null,
): Box
export function captionAt(c: CanvasRenderingContext2D, M: Measured): Box
export function plateOn(
  c: CanvasRenderingContext2D,
  M: Measured,
  truck: number,
  text: string,
): Box & { readonly size: number; readonly squeeze: number }
