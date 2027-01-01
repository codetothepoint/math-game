// The rules of the Weathervane gulls (specs/games/w04-compass-point.md CO-701 to CO-703).
/** How many sit on the arrow, and which of them looks the wrong way. */
export const GULLS = 4
export const WRONG = 1
/** What the wind does, one tap after another: it swings them all round, and the next time it blows that one off. */
export const TURNS = ['round', 'off'] as const
export const next = (n: number): number => (n + 1) % TURNS.length
/** Kept: what the wind does next time; anything kept means they have been found. */
export const write = (n: number): string => String(n)
export const read = (text: string): number | null => (/^[01]$/.test(text) ? Number(text) : null)
