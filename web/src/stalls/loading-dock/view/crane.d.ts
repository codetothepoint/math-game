import type { Board, Lift } from '../logic/index.ts'
import type { Beat } from './beats.js'
import type { Measured } from './layout.js'
import type { Piece } from './pieces.js'

export function onPlatform(M: Measured, n: number): Piece[]
export function inTruck(M: Measured, truck: number, n: number): Piece[]
export function rig(
  M: Measured,
  before: Pick<Board, 'load' | 'each' | 'left'>,
  lift: Lift,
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
}
