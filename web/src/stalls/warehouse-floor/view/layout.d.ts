import type { Bay, Lines, Part, Piece, Side, Stretch } from '../logic/index.ts'
import type { Bench, Box, Window } from '../../shared/bench.js'

export { FINGER, inside } from '../../shared/bench.js'
export type { Box, Window }
export interface Measured extends Bench {
  /** One tile, in dp; on a quay, how deep a row is. */
  readonly U: number
  /** WF-18: only on a quay: its stretches, and every mark along it as [tiles, px]. */
  readonly stretches?: readonly (Stretch & {
    readonly count: number
    readonly x: number
    readonly w: number
  })[]
  readonly marks?: readonly (readonly [number, number])[]
  /** How wide the bay's frame is. */
  readonly rail: number
  /** How far outside the frame its two tags are (WF-01). */
  readonly clear: number
  readonly bay: Box
  readonly frame: Box
  /** As low as anything on the floor may stand. */
  readonly floor: number
  readonly spare: Box
  readonly store: Box | null
  /** Shakuntala's feet, and her size: she is about 118 of her own units tall and 60 wide. */
  readonly who: { readonly x: number; readonly y: number }
  readonly whoScale: number
}
export function measure(window: Window, bay: Bay, wheels: number, after?: boolean): Measured
export function withLines(M: Measured, lines: Lines): Measured
export function pxOf(M: Measured, side: Side, at: number): number
export function tileOf(M: Measured, side: Side, px: number): number
export function looks(M: Measured, side: Side): ((at: number) => number) | undefined
export function rowBox(M: Measured, row: Pick<Piece, 'x' | 'y' | 'w' | 'end'>): Box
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
export interface Total {
  readonly side: Side
  readonly n: number
  /** How big the word "tiles" is on it. */
  readonly unit: number
  readonly box: Box
  readonly line: {
    readonly x0: number
    readonly y0: number
    readonly x1: number
    readonly y1: number
  }
}
export function totalsOf(M: Measured): Total[]
export function aprons(M: Measured): (Box & { readonly side: Side })[]
export function standClear(
  M: Measured,
  spot: { x: number; y: number },
): { readonly x: number; readonly y: number }
export const HIDES: number
export interface StringTag {
  readonly side: Side
  readonly at: number
  readonly place: 'near' | 'far' | 'out'
  readonly size: number
  readonly box: Box
  readonly halves: readonly (Box & { readonly n: number })[]
}
export function stringTag(
  M: Measured,
  side: Side,
  at: number,
  run: readonly [number, number],
  finger?: number | null,
  was?: StringTag['place'] | null,
): StringTag
export function besides(b: Box, q: Box): Box
export function partWriting(
  M: Measured,
  part: Part,
  text: string,
  width: (text: string, size: number, own: boolean) => number,
  b?: Box,
): {
  readonly how: 'stacked' | 'inline' | 'tag'
  readonly sides: string
  readonly label: number
  readonly size: number
}
export interface Writing extends Box {
  readonly how: 'stacked' | 'inline'
}
export function writingsOf(
  M: Measured,
  parts: readonly Part[],
  texts: readonly string[],
  width: (text: string, size: number, own: boolean) => number,
): {
  readonly tags: readonly (Box & { readonly part: Part; readonly i: number })[]
  readonly writing: readonly (Writing | null)[]
}
