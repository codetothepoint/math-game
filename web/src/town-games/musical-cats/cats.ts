// The rules of the musical cats (specs/games/w04-cogsworth.md CG-701 to CG-703).
export const [CATS, CHAIRS] = [6, 5] as const
/** The first of them is the biggest, and the one that is left over sits in its lap: so that is never the first itself. */
export const BIGGEST = 0
export const isRead = (text: string): boolean => text === '1'
/** Who is left over, never the same one twice in a row. */
export function leftOver(random: () => number, last: number | null): number {
  const some = Array.from({ length: CATS }, (_, i) => i).filter((i) => i !== BIGGEST && i !== last)
  return some[Math.floor(random() * some.length)] ?? 1
}
/**
 * Which chair each cat takes when the music stops, for the one left over none (null). turned: how far round they have run, in chairs.
 * Each goes to the one nearest to it that is still free, in the order they run.
 */
export function seats(out: number, turned: number): (number | null)[] {
  const chair = Array<number | null>(CATS).fill(null)
  const first = Math.round(turned)
  let n = 0
  for (let i = 0; i < CATS; i++)
    if (i !== out) chair[i] = (((first + n++) % CHAIRS) + CHAIRS) % CHAIRS
  return chair
}
