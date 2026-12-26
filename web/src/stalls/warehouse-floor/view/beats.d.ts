export const FALL: number
export function laying(counts: readonly number[]): {
  readonly total: number
  at(part: number, piece: number): number
  lit(t: number): number
  down(t: number): number
}
export const SHOW: Readonly<Record<string, number>>
export function counting(
  t: number,
  numbers: readonly number[],
): { lit: number | null; index: number; sum: number; done: boolean } | null
export function rowsShown(
  t: number,
  count: number,
  calm?: boolean,
): { index: number; k: number } | null
export function rowsRest(t: number, count: number, calm?: boolean): number
export const LATE: number
export function due<E extends { readonly at: number }>(events: E[], t: number): E[]
export function spareShown(t: number, n: number, calm?: boolean): number
