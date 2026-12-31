import type { Board, Place } from '../logic/index.ts'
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
export function openingAt(c: CanvasRenderingContext2D, M: Measured, text: string): Box
/** WF-02, WF-18: where the notes at the bay stand, null for one that isn't there. */
export function notesOf(
  c: CanvasRenderingContext2D,
  M: Measured,
  S: {
    readonly board: Board
    readonly pull?: object | null
    readonly tool?: { readonly side: string; readonly at: number } | null
    readonly touched?: boolean
  },
): { readonly pull: Box | null; readonly shorter: Box | null; readonly over: boolean }
