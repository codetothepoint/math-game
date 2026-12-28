// The rules of the echo mouse (specs/games/w09-growth.md GG-401 to GG-404).
/** How often the beep comes back. */
export const ECHOES = 4
/** How loud the nth is, and how big its ring: half of the one before. The beep itself is the 0th. */
export const loud = (n: number): number => 0.5 ** n
/** Found is all there is to keep. */
export const read = (text: string): true | null => (text === '1' ? true : null)
