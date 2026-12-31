// The high striker's rules (specs/games/w04-fairgrounds.md FF-601 to FF-603).
export const WHO = ['mouse', 'child', 'goat', 'aster'] as const
export type Who = (typeof WHO)[number]
/** How far up the tower the puck goes for each: a quarter, a half, three quarters, and all the way to the bell. */
export const RISE = WHO.map((_, i) => (i + 1) / WHO.length)
/** Whose turn it is once so many have had a go. */
export const who = (turn: number): Who => WHO[turn % WHO.length] ?? 'mouse'
export const next = (turn: number): number => (turn + 1) % WHO.length
export const write = (turn: number): string => String(turn)
export const read = (text: string): number | null => (/^[0-3]$/.test(text) ? Number(text) : null)
