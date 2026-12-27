import type { Box } from '../../shared/bench.js'
import type { Board } from '../logic/index.ts'
import type { Beat } from './beats.js'
import type { Measured } from './layout.js'
import type { Kind, Piece } from './pieces.js'

export function inTruck(M: Measured, truck: number, n: number): Piece[]
/** The crates of one kind on the first truck, as they come forward to be counted. */
export function countOut(
  M: Measured,
  each: number,
  kind: Kind,
  k?: number,
): { readonly box: Box; readonly pieces: readonly Piece[] } | null
export function rig(
  M: Measured,
  before: Board,
  after: Board,
  low?: number,
): {
  readonly beat: Beat
  readonly amounts: readonly number[]
  readonly hung: readonly { readonly w: number; readonly pieces: readonly Piece[] }[]
  hookAt(truck: number, t: number): { x: number; y: number; on: boolean }
  crates(t: number): {
    readonly trucks: readonly (readonly Piece[])[]
    readonly platform: readonly Piece[]
    readonly air: readonly Piece[]
  }
  /** Each pile's sign: what it says, where it stands, and whether it is the one to solve now. */
  signs(t: number): readonly {
    readonly n: number
    readonly x: number
    readonly dim: number
    readonly live: boolean
  }[]
}
