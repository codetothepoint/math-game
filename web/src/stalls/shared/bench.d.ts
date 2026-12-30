import type { Box } from './lesson-panel.js'

export type { Box }
export interface Point {
  readonly x: number
  readonly y: number
}
export interface Window {
  readonly W: number
  readonly H: number
  readonly safe: {
    readonly top: number
    readonly right: number
    readonly bottom: number
    readonly left: number
  }
}
export interface Bench {
  readonly W: number
  readonly H: number
  readonly wide: boolean
  readonly narrow: boolean
  readonly k: number
  /** Whether the docket's writing goes close to its edges. */
  readonly tight: boolean
  readonly desk: Box
  readonly docket: Box
  readonly counter: Box & { readonly wheels: readonly Box[] }
  readonly go: Box
  readonly again: Box
  /** Where the notepad's button is, until the result shows (TS-59). */
  readonly pad: Box
  readonly learn: Box
  readonly caption: Box
  readonly scene: Box
  readonly menuRight: number
  readonly menuBottom: number
}
export const FINGER: number
export const TAP: number
export const SLIP: number
export function inside(p: Point, b: Box, margin?: number): boolean
export function over(a: Box, b: Box): number
export function benchAt(
  window: Window,
  wheels: number,
  options?: { readonly after?: boolean },
): Bench
export function topBarAt<M extends object>(M: M): M & Bench
export function wheelAt(
  counter: Bench['counter'],
  p: Point,
): { readonly wheel: number; readonly by: 1 | -1 } | null
