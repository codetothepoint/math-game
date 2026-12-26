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
  readonly desk: Box
  readonly docket: Box
  readonly counter: Box & { readonly wheels: readonly Box[] }
  readonly lever: Box | null
  readonly go: Box
  readonly again: Box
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
  options?: {
    readonly after?: boolean
    readonly lever?: number
    readonly sheet?: number
    readonly beside?: boolean
  },
): Bench
export function wheelAt(
  counter: Bench['counter'],
  p: Point,
): { readonly wheel: number; readonly by: 1 | -1 } | null
