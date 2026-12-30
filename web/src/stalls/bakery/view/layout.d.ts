import type { Fraction, MeasureId, PileId, Round, SlateLine } from '../logic/index.ts'
import type { Equation } from '../logic/equation.ts'

export interface Box {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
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
export interface Measured {
  readonly one: boolean
  readonly tall: boolean
  readonly rows: number
  /** The bench's top, the scene's scale, and world coordinates to the window's. */
  readonly by: number
  readonly s: number
  X(x: number): number
  Y(y: number): number
  readonly piles: readonly { readonly pile: PileId; readonly x: number; readonly y: number }[]
  readonly go: Box
  readonly again: Box
  /** Where the notepad's button is, until the result shows (TS-59). */
  readonly pad: Box
  readonly board: Box
  readonly learn: Box
  readonly menuRight: number
}
export interface Cell {
  readonly type: 'term' | 'plus' | 'gap'
  readonly x: number
  readonly y: number
  readonly w: number
  readonly scrolls: boolean
}
export interface Laid {
  readonly cells: readonly Cell[]
  readonly over: boolean
  readonly max: number
  readonly scroll: number
  readonly equals: { readonly x: number; readonly y: number }
  readonly amount: { readonly x: number; readonly y: number }
  readonly fake: readonly Cell[]
}

export const TERM: number
export const PLUS: number
export const CARD: number
export function clamp(v: number, a: number, b: number): number
export function measure(window: Window, round: Round, why: boolean): Measured
export function layoutEquation(
  M: Measured,
  eq: Equation<MeasureId>,
  amount: Fraction,
  options?: {
    at?: { term: Equation<MeasureId>['terms'][number]; side: -1 | 1 } | null
    gaps?: boolean
    scroll?: number
  },
): Laid
export function inView(E: Laid, c: Cell): boolean
export function whollyInView(E: Laid, c: Cell): boolean
export function jugMarks(
  amount: Fraction,
  total: Fraction,
  values: readonly MeasureId[],
): { cups: 1 | 2; parts: 3 | 8 }
export const ROW: number
export function rowUnits(cols: number): number
export function equalityFit(
  n: number,
  w: number,
  h: number,
  max: number,
): { rows: number; size: number }
export function slateLayout(
  lines: readonly SlateLine[],
  s: number,
): { line: SlateLine; rows: number; size: number; h: number; y: number }[]
