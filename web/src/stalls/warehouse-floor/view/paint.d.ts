import type { Box, Measured } from './layout.js'

/** Everything a picture is drawn from: `scene()` in ./warehouse.js. */
export type Scene = Readonly<Record<string, unknown>>
export function drawWork(c: CanvasRenderingContext2D, M: Measured, S: Scene): void
export function drawLive(c: CanvasRenderingContext2D, M: Measured, S: Scene): void
export function openingAt(c: CanvasRenderingContext2D, M: Measured, text: string): Box
