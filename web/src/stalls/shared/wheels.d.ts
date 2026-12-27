// The parts of ./wheels.js that tests and typed code read.
import type { Box } from './bench.js'

export interface CounterBox extends Box {
  /** How far apart two digits are on a wheel. */
  readonly pitch: number
  readonly wheels: readonly Box[]
}
export function counterSize(n: number, k?: number, room?: number): { w: number; h: number }
export function counterAt(x: number, y: number, n: number, k?: number, room?: number): CounterBox
