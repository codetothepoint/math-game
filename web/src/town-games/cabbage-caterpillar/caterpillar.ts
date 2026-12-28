// The rules of the cabbage caterpillar (specs/games/w04-cogsworth.md CG-601 to CG-603).
/** Leaves it eats at each of its first four taps. */
export const MEALS = [1, 2, 3, 4] as const
export const MOST = 10
/** What it is: how many meals it has had (0 to 4), then in its cocoon (5). A tap after that lets the butterfly out: 0 again. */
export const [FULL, COCOON] = [4, 5] as const
export const tap = (now: number): number => (now + 1) % (COCOON + 1)
/** The rings it is long, and the leaves that are gone: 1, 3, 6, 10. Before its first meal it is hardly there at all. */
export const rings = (now: number): number => {
  const n = Math.min(now, FULL)
  return (n * (n + 1)) / 2
}
/** The spots of a wing: in rows of 1, 2, 3, 4 and 5, where they are from the row's middle and which row. */
export const SPOTS: readonly (readonly [across: number, row: number])[] = [1, 2, 3, 4, 5].flatMap(
  (n) => Array.from({ length: n }, (_, i) => [i - (n - 1) / 2, n - 1] as const),
)
export const write = (now: number): string => String(now)
export const read = (text: string): number | null => (/^[0-5]$/.test(text) ? Number(text) : null)
