// The rules of the almost frog (specs/games/w09-growth.md GG-501 to GG-504).
/** How many hops it makes before it gives up. */
export const HOPS = 6
/** How much of the way to its pad is left after n hops. */
export const left = (n: number): number => 0.5 ** n
export type Side = 'grass' | 'pad'
export const NEW: Side = 'grass'
export const turn = (s: Side): Side => (s === 'pad' ? 'grass' : 'pad')
export const read = (text: string): Side | null =>
  text === 'grass' || text === 'pad' ? text : null
