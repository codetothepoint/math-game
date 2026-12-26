// The counting flowers' rules (specs/games/w04-hearthbake.md HG-501 to HG-503), with no screen.

export const FLOWERS = [
  { name: 'An iris', petals: 3 },
  { name: 'A buttercup', petals: 5 },
  { name: 'A delphinium', petals: 8 },
  { name: 'A ragwort', petals: 13 },
  { name: 'An aster', petals: 21 },
] as const

/** How many are open after a tap: the next one, or none, when the whole row has sneezed. */
export const tap = (open: number): number => (open < FLOWERS.length ? open + 1 : 0)

export const write = String
export const read = (text: string): number | null => (/^[0-5]$/.test(text) ? Number(text) : null)
