import type { Bench, Box, Window } from '../../shared/bench.js'
import type { Round } from '../logic/index.ts'
import type { Fit } from './pieces.js'

export interface Truck extends Box {
  /** Where its hook hangs. */
  readonly mid: number
  readonly bed: Box
  readonly cab: Box
}
export interface Measured extends Bench {
  readonly lever: Box
  readonly floor: number
  readonly platform: Box
  readonly edge: Box
  readonly yard: Box
  readonly beam: Box
  /** Mary's feet and her size: she is about 118 of her own units tall and 60 wide. */
  readonly who: { readonly x: number; readonly y: number; readonly k: number }
  readonly bin: Box
  /** Where the crates may stand, and how they do, under a hundred and from a hundred on. */
  readonly pile: Box & {
    readonly loose: Fit
    readonly stacked: Fit | null
  }
  /** Where the crates begin, beside their sign. */
  readonly heap: number
  /** LD-45: the board of the sign, how big its number is, and where its stake stands. */
  readonly sign: Box & { readonly figure: number; readonly foot: number }
  readonly trucks: readonly Truck[]
  /** How crates are set out on a truck: under a hundred, and from a hundred on where a level goes that far. */
  readonly loose: Fit
  readonly stacked: Fit | null
  readonly rest: number
}
export const THROW: number
export function measure(
  window: Window,
  round: Pick<Round, 'level' | 'load'>,
  after?: boolean,
): Measured
export function pulled(M: Measured, dy: number): number
