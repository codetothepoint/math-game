export const FLY: number
export const RETURN: number
export const HANG: number
export const LINGER: number
export const BACK: number
export const HOLD: number
export const BREATH: number
export const BUMP: number
export function bumped(since: number): number
export interface Beat {
  readonly opens: number
  readonly full: number
  readonly total: number
  readonly free: number
  readonly through: boolean
  readonly land?: number
  readonly jerk?: number
  readonly back?: number
  fill(truck: number): number
}
export function lifting(lift: {
  readonly trucks: number
  readonly opens: boolean
  readonly through: boolean
}): Beat
interface Reasons {
  readonly why: number
  readonly line: number
  readonly lines: number
}
export const RIGHT: Reasons & Readonly<Record<'toot' | 'note' | 'roll' | 'each' | 'away', number>>
export const SHORT: Reasons & Readonly<Record<'hop' | 'hops', number>>
export function reasons(
  t: number,
  when: Reasons,
  calm?: boolean,
): { written: number; lit: number | null; into: number }
export function notesOf(truck: number, trucks: number): number[]
export function tooting(t: number, truck: number, trucks: number): number | null
export function rolling(t: number, truck: number, calm?: boolean): number
export function over(outcome: 'right' | 'short', trucks: number): number
export function hopping(t: number, crate: number): number
