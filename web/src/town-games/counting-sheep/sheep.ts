// The rules of the counting sheep (specs/games/w04-cogsworth.md CG-501 to CG-503).
export const SHEEP = 9
/** They hop in this order: white, white, black, and so three times over. */
export const isBlack = (i: number): boolean => i % 3 === 2
/** Where the flock is: at home, or over the stile with the last of them asleep on top. */
export type Side = 'home' | 'over'
export const tap = (side: Side): Side => (side === 'home' ? 'over' : 'home')
export const write = (side: Side): string => (side === 'over' ? '1' : '0')
export const read = (text: string): Side | null =>
  text === '1' ? 'over' : text === '0' ? 'home' : null
