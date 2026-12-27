export type Kind = 'block' | 'stack' | 'row' | 'one'
export const KINDS: readonly Kind[]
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
  /** LD-42: a boat of a thousand or more: how wide a crate is in its blocks and stacks. */
  readonly v?: number
}
export function worth(pieces: readonly Piece[]): number
export function setOf(n: number): { block: number; stack: number; row: number; one: number }
export function roomFor(n: number): Room
type FitIn<F> = (
  box: { readonly w: number; readonly h: number },
  room: Room,
  most: number,
  ways?: readonly boolean[],
) => F
export const tryIn: FitIn<Fit | null>
export const fitIn: FitIn<Fit>
export function farIn(box: { readonly w: number; readonly h: number }, n: number, most: number): Fit
export function setOut(n: number, fit: Fit): Piece[]
export function bounds(pieces: readonly Piece[]): { x: number; y: number; w: number; h: number }
/** The rows and single crates close to the stacks. */
export function closeUp(pieces: Piece[]): Piece[]
export function deal(
  pieces: readonly Piece[],
  amounts: readonly number[],
): { hooks: Piece[][]; rest: Piece[]; open: number }
