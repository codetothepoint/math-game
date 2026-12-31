import type { Bench, Box, Window } from '../../shared/bench.js'
import type { Level, Round } from '../logic/index.ts'
import type { Fit, Piece } from './pieces.js'

export interface Truck extends Box {
  /** Where its hook hangs. */
  readonly mid: number
  readonly bed: Box
  readonly cab: Box
}
export interface Measured extends Bench {
  readonly level: Level
  /** And of **Send**, that stands there for the plates (LD-20). */
  readonly lever: Box
  readonly short: boolean
  readonly small: boolean
  readonly floor: number
  readonly platform: Box
  readonly edge: Box
  readonly yard: Box
  readonly beam: Box
  /** How wide the crane's posts are, at both sides of the dock. */
  readonly post: number
  /** Mary's feet and her size: she is about 118 of her own units tall and 60 wide. */
  readonly who: { readonly x: number; readonly y: number; readonly k: number }
  /** Whether her words go up between the chevron and Learn how. */
  readonly high: boolean
  /** Whether there is only room on one line for the shorter of her words. */
  readonly terse: boolean
  /** Where the crates and their signs may stand, and how big crates are, under a hundred and from a hundred on. */
  readonly pile: Box & {
    readonly loose: Fit
    readonly stacked: Fit | null
  }
  /** LD-45: a sign's board, but for where it stands along the platform, how big its number is, where its stake ends, and how far from it its pile stands. */
  readonly sign: Omit<Box, 'x'> & {
    readonly figure: number
    /** How big the word under the number is. */
    readonly unit: number
    readonly foot: number
    readonly gap: number
  }
  readonly trucks: readonly Truck[]
  /** How crates are set out on a truck: under a hundred, and from a hundred on where a level goes that far. */
  readonly loose: Fit
  readonly stacked: Fit | null
  readonly rest: number
  readonly throw: number
}
export function measure(window: Window, round: Pick<Round, 'level' | 'load'>): Measured
/** The piles on the platform, each beside its sign. */
export function stand(
  M: Measured,
  piles: readonly number[],
): { readonly n: number; readonly x: number; readonly pieces: readonly Piece[] }[]
/** LD-15: the crates that are left, bigger: how big, where each one's middle is, and where their sign stands. */
export function grown(
  M: Measured,
  n: number,
): {
  readonly size: number
  readonly sign: number
  readonly box: Box
  readonly at: readonly { readonly x: number; readonly y: number }[]
}
/** The three signs for them. */
export function signsAt(M: Measured): readonly Box[]
export function pulled(M: Measured, dy: number): number
