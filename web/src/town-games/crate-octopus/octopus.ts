// The rules of the crate octopus (specs/games/w04-port-ledger.md PG-401 to PG-405).
export const CRATES = 8
/** How many crates it has: one more at a tap, and at the tap after the last, none (PG-404). */
export const tap = (has: number): number => (has + 1) % (CRATES + 1)
/** Found, and all put back, is not the same as never found (TG-30). */
export const write = (has: number): string => String(has)
export const read = (text: string): number | null => (/^[0-8]$/.test(text) ? Number(text) : null)
/** Where the ith crate stands: two by two by two, the last one taken at the bottom. */
export const place = (i: number): readonly [number, number, number] => [
  (i & 1) - 0.5,
  i >> 2,
  ((i >> 1) & 1) - 0.5,
]
