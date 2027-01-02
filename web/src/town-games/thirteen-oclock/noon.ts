// The rules of Thirteen o'clock (specs/games/w04-cogsworth.md CG-1101 to CG-1104): twelve strokes, and a beep that makes one more.
export const TWELVE = 12
/** In seconds: for the hands to get to noon, between two strokes, and how long after the twelfth a beep still makes thirteen. */
export const TURN = 1.6
export const STROKE = 0.8
export const WINDOW = 4
/** When the twelfth comes, from the first. */
export const LAST = (TWELVE - 1) * STROKE
/** So many thirteens, and Elsie knows who it is. */
export const CAUGHT = 3
/** Then AST-3R has the bell: for a quarter of a minute, and while Elsie says so. */
export const RING = 15 + 3
export interface Noon {
  /** Seconds since the first stroke, below 0 while the hands are on their way, or null while it isn't noon. */
  readonly at: number | null
  /** How many thirteens there have been, of three. */
  readonly times: number
  /** Seconds AST-3R still has the bell for. */
  readonly ringing: number
}
export const NEW: Noon = { at: null, times: 0, ringing: 0 }
/** It gets to be noon, unless it is already, or AST-3R has the bell. */
export const begin = (n: Noon): Noon => (n.at === null && !n.ringing ? { ...n, at: -TURN } : n)
/** How many it has struck. */
export const struck = ({ at }: Noon): number =>
  at === null || at < 0 ? 0 : Math.min(TWELVE, Math.floor(at / STROKE + 1e-9) + 1)
/** What a beep is just now: nothing of its own, too early, the thirteenth, the third such, or a stroke of the bell. */
export type Beep = 'only a beep' | 'early' | 'thirteen' | 'caught' | 'stroke'
export function beep(n: Noon): { readonly noon: Noon; readonly was: Beep } {
  if (n.ringing) return { noon: n, was: 'stroke' }
  if (n.at === null) return { noon: n, was: 'only a beep' }
  if (struck(n) < TWELVE) return { noon: n, was: 'early' }
  return n.times + 1 < CAUGHT
    ? { noon: { ...NEW, times: n.times + 1 }, was: 'thirteen' }
    : { noon: { ...NEW, ringing: RING }, was: 'caught' }
}
/** So many seconds later. */
export function later(n: Noon, secs: number): Noon {
  const at = n.at === null ? null : n.at + secs
  return {
    ...n,
    at: at !== null && at > LAST + WINDOW ? null : at,
    ringing: Math.max(0, n.ringing - secs),
  }
}
/** Left in the middle: it isn't noon any more, and what has been heard is still remembered. */
export const leave = (n: Noon): Noon => ({ ...NEW, times: n.times })
