// The ribbon goose's rules (specs/games/w04-fairgrounds.md FF-701, FF-702).
/** So many prizes, and so many ribbons. */
export const MOST = 4
/** How many she wears after a tap: one more, or, when she has them all, off she goes, and comes back with none. */
export const tap = (has: number): number => (has >= MOST ? 0 : has + 1)
export const write = (has: number): string => String(has)
export const read = (text: string): number | null => (/^[0-4]$/.test(text) ? Number(text) : null)
