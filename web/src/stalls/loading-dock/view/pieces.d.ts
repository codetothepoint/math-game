export type Kind = 'stack' | 'row' | 'one'
export interface Piece {
  readonly kind: Kind
  readonly x: number
  readonly y: number
  /** How wide one crate of it is. */
  readonly u: number
  readonly a: number
  readonly from?: { readonly x: number; readonly y: number }
}
export interface Room {
  readonly stack: number
  readonly row: number
}
export interface Fit {
  readonly u: number
  readonly up: boolean
  readonly side: number
}
export function worth(pieces: readonly Piece[]): number
export function setOf(n: number): { stack: number; row: number; one: number }
export function roomFor(n: number): Room
export function fitIn(
  box: { readonly w: number; readonly h: number },
  room: Room,
  most: number,
  ways?: readonly boolean[],
): Fit | null
export function setOut(n: number, fit: Fit): Piece[]
export function bounds(pieces: readonly Piece[]): { x: number; y: number; w: number; h: number }
export function deal(
  pieces: readonly Piece[],
  amounts: readonly number[],
): { hooks: Piece[][]; rest: Piece[]; open: number }
