import type { Bay, Lines, Part, Side } from '../logic/index.ts'
import type { Bench, Box, Window } from '../../shared/bench.js'

export { FINGER, inside } from '../../shared/bench.js'
export type { Box, Window }
export interface Measured extends Bench {
  /** One tile, in dp. */
  readonly U: number
  /** How wide the bay's frame is. */
  readonly rail: number
  readonly bay: Box
  readonly frame: Box
  readonly spare: Box
  readonly store: Box | null
  /** Shakuntala's feet, and her size: she is about 118 of her own units tall and 60 wide. */
  readonly who: { readonly x: number; readonly y: number }
  readonly whoScale: number
}
export function measure(window: Window, bay: Bay, wheels: number, after?: boolean): Measured
export function partBox(M: Measured, part: Part): Box
export function touchBox(b: Box, least?: number): Box
export function partAt(
  M: Measured,
  parts: readonly Part[],
  p: { x: number; y: number },
): number | null
export function rails(M: Measured): (Box & { readonly side: Side })[]
export function lineEnd(M: Measured, side: Side, at: number): Box
export function lineTools(M: Measured, side: Side, at: number): (Box & { readonly act: string })[]
export interface Tag {
  readonly side: Side
  readonly n: number
  readonly x: number
  readonly y: number
}
export function tagsOf(M: Measured, lines: Lines): Tag[]
export function spread(tags: readonly Tag[], room: { w: number; h: number }): Tag[]
export function partWriting(
  M: Measured,
  part: Part,
  text: string,
  width: (text: string, size: number, own: boolean) => number,
): {
  readonly how: 'stacked' | 'inline' | 'tag'
  readonly sides: string
  readonly label: number
  readonly size: number
}
export function beside(M: Measured, parts: readonly Part[]): (Box & { readonly part: Part })[]
