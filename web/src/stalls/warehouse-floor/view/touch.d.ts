import type { Board, Side } from '../logic/index.ts'
import type { Measured } from './layout.js'

interface Point {
  readonly x: number
  readonly y: number
}
interface Line {
  readonly side: Side
  readonly at: number
  readonly far: number
}
export interface Touch {
  readonly tag: 'on' | 'near' | null
  readonly part: number | null
  readonly rail: Side | null
  readonly corner: boolean
  readonly bay: boolean
  readonly line: Line | null
}
export const TAP: number
export const SLIP: number
export function along(M: Measured, p: Point, side: Side): number
export function railAt(
  M: Measured,
  p: Point,
): { readonly side: Side; readonly corner: boolean } | null
export function touchAt(
  M: Measured,
  board: Board,
  width: (text: string, size: number, own: boolean) => number,
  p: Point,
): Touch
export function tapOn(
  M: Measured,
  board: Board,
  hit: Touch,
  p: Point,
): {
  readonly part?: number | null
  readonly line?: Line
  readonly add?: Side
  readonly at?: number | null
} | null
export function slackOf(hit: Touch): number
export function pullFrom(
  M: Measured,
  board: Board,
  hit: Touch,
  p: Point,
  dx: number,
  dy: number,
): { readonly side: Side; readonly from: number | null } | null
