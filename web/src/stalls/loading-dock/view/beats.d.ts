export const FLY: number
export const RETURN: number
export const HANG: number
export const BACK: number
export const BREATH: number
export const TOOT: number
export const BUMP: number
export const SLOW: number
export const JOY: number
export const SPLIT: Readonly<Record<'room' | 'part' | 'hold' | 'settle' | 'done', number>>
export const END: Readonly<
  Record<'toot' | 'note' | 'sum' | 'answer' | 'roll' | 'each' | 'away', number>
>
export const PULSE: Readonly<Record<'every' | 'long', number>>
export interface Beat {
  readonly opens: number
  readonly full: number
  readonly total: number
  readonly free: number
  readonly good: boolean
  readonly down?: number
  readonly land?: number
  readonly jerk?: number
  readonly back?: number
  fill(truck: number): number
}
export function lifting(lift: {
  readonly trucks: number
  readonly opens: boolean
  readonly good: boolean
}): Beat
export function part(t: number, from: number, to: number): number
export function splitting(
  t: number,
  whole?: boolean,
): Readonly<Record<'room' | 'gone' | 'part' | 'settle' | 'done' | 'next', number>>
export function bumped(since: number): number
export function notesOf(truck: number, trucks: number): number[]
export function tooting(t: number, truck: number, trucks: number): number | null
export function rolling(t: number, truck: number, calm?: boolean): number
export function over(trucks: number): number
export function jumping(t: number): number
export function pulsing(t: number): number
