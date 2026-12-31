// The inchworm's rules (specs/games/w04-fairgrounds.md FF-401 to FF-403).
/** What it measures first, one after another, before it sets out for AST-3R. */
export const FIRST = ['pumpkin', 'leg', 'cucumber'] as const
export const next = (n: number): number => (n + 1) % FIRST.length
/** Every so many inches the mark is a longer one. */
export const LONG = 4
/** Kept: that it has been found. */
export const isRead = (text: string): boolean => text === '1'
