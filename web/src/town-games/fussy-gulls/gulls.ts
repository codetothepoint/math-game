// The rules of the fussy gulls (specs/games/w04-port-ledger.md PG-701 to PG-704).
/** One more than twelve, which goes into rows in many ways, and thirteen in none: so one is always left over. */
export const GULLS = 13
/** The rows they land in, one after another: how many rows, of how many gulls. */
export const ROWS = [
  [3, 4],
  [2, 6],
  [4, 3],
  [6, 2],
] as const
/** Before anyone has clapped they stand about anyhow, which is how. */
export type How = number | null
export const clap = (how: How): number => (how === null ? 0 : (how + 1) % ROWS.length)
/** Where each stands, in steps from the middle; the last one isn't in the rows at all. */
export function spots(how: number): (readonly [across: number, down: number])[] {
  const [rows, long] = ROWS[how] ?? ROWS[0]
  return Array.from({ length: rows * long }, (_, i) => [
    (i % long) - (long - 1) / 2,
    Math.floor(i / long) - (rows - 1) / 2,
  ])
}
export const write = (how: number): string => String(how)
export const read = (text: string): number | null => (/^[0-3]$/.test(text) ? Number(text) : null)
