// The rules of the fish story (specs/games/w09-growth.md GG-801 to GG-806): each who hears it tells two more, and to them the fish is
// twice as big.
/** So many each one tells, and so many times bigger the fish is to those who hear it than to whoever tells them. */
export const TELLS = 2
export const GROWS = 2
/** After so many rounds everybody has had enough, and by then it is a whale. */
export const ROUNDS = 3
/** One, two and four. */
export const MOST = 7
export interface At {
  readonly x: number
  readonly z: number
}
export interface Told<P> {
  readonly who: P
  /** Who told them: nobody, if that was AST-3R. */
  readonly by: P | null
}
const apart = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z)
/** Who hears it: who is out and about, and then those who keep a shop near by, nearest first, until there are enough with the first. */
export const hearers = <P>(about: readonly P[], keepers: readonly P[]): readonly P[] =>
  [...about, ...keepers].slice(0, MOST - 1)
/**
 * Who hears it from whom, a round at a time. first: whom AST-3R told. Each tells the two nearest of those who haven't heard it.
 * Nobody hears it twice, and with fewer people it ends sooner.
 */
export function story<P extends At>(
  first: P,
  others: readonly P[],
): readonly (readonly Told<P>[])[] {
  const left = new Set(others.filter((p) => p !== first))
  const rounds: Told<P>[][] = [[{ who: first, by: null }]]
  while (rounds.length < ROUNDS && left.size) {
    const now: Told<P>[] = []
    // one each, and then another each, so that nobody is left without while somebody else tells two
    for (let n = 0; n < TELLS; n++)
      for (const { who: by } of rounds[rounds.length - 1] ?? []) {
        const [who] = [...left].sort((a, b) => apart(a, by) - apart(b, by))
        if (!who) break
        left.delete(who)
        now.push({ who, by })
      }
    rounds.push(now)
  }
  return rounds
}
/** How big the fish is to those of a round, from 0, where the real one is 1. */
export const big = (round: number): number => GROWS ** (round + 1)
/** From this big it is a whale. */
export const WHALE = big(ROUNDS - 1)
/** What everybody says in the end, going by the biggest fish there was. */
export const gasp = (size: number): string => (size >= WHALE ? 'A WHALE?' : 'THAT big?')
