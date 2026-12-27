import type { Board, Load, Page } from '../logic/index.ts'
import type { Measured } from './layout.js'
import type { Box } from '../../shared/bench.js'

/** A piece of the writing: `y` is its middle. */
export interface Item {
  readonly text: string
  readonly x: number
  readonly y: number
  readonly w: number
  readonly size: number
  readonly ink: 'job' | 'own'
  readonly alpha: number
}
export interface Docket {
  readonly size: number
  readonly lines: number
  readonly page: Page
  readonly items: readonly Item[]
  readonly frames: readonly (Box & { readonly alpha: number; readonly lit?: boolean })[]
  readonly checks: readonly { readonly line: number; readonly alpha: number }[]
  /** The boxes for the number the wheels are at. */
  readonly slots: readonly (Box & { readonly alpha: number })[]
}
export function docketOf(
  c: CanvasRenderingContext2D,
  M: Measured,
  S: {
    readonly board: Board
    readonly before?: Board | null
    readonly since?: number
    readonly set?: number
    readonly end?: number | null
    readonly calm?: boolean
  },
): Docket
/** The page's writing for a round: how big, and how many lines. */
export function sheetOf(
  c: CanvasRenderingContext2D,
  M: Measured,
  load: Load,
): { readonly size: number; readonly lines: number }
