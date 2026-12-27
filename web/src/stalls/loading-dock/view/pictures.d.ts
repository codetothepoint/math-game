// The parts of ./pictures.js that a test reads.
import type { Cargo } from '../logic/index.ts'

/** Draws one of what is in the crates. It has its number, `i`, except where it is only the picture on a lid. */
export const THING: Record<
  Cargo,
  (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    k: number,
    more?: { i?: number; turn?: number; soft?: number },
  ) => void
>
