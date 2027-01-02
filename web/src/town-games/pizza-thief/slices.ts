// The rules of the pizza thief (specs/games/w04-hearthbake.md HG-2001 to HG-2006): a slice goes whenever the cook hums, and what is
// left is cut in eight again.
export const SLICES = 8
/** Which slice is the one with the pepper. */
export const LAST = 4
export interface Pizza {
  /** How many slices AST-3R has had. */
  readonly taken: number
  /** How many there are on the table. */
  readonly slices: number
}
export const WHOLE: Pizza = { taken: 0, slices: SLICES }
/** Whether the next one is the pepper's. */
export const hot = (p: Pizza): boolean => p.taken === LAST - 1 && p.slices === SLICES
export const over = (p: Pizza): boolean => p.taken === LAST
/** A slice is taken: not while she looks, nor before what is left has been cut again. */
export const take = (p: Pizza, looking: boolean): Pizza =>
  looking || p.slices < SLICES || over(p)
    ? p
    : // the one with the pepper lies on top of the eight
      { taken: p.taken + 1, slices: hot(p) ? SLICES : SLICES - 1 }
/** What is left is pushed together and cut afresh. */
export const cut = (p: Pizza): Pizza => ({ ...p, slices: SLICES })
/** How much pizza there is beside a whole one, once it is cut again: seven eighths of the one before, and the pepper's is none of it. */
export const left = (p: Pizza): number => ((SLICES - 1) / SLICES) ** Math.min(p.taken, LAST - 1)
/** And so how wide it is beside a whole one. */
export const wide = (p: Pizza): number => Math.sqrt(left(p))
/** What she says when she looks again, and whether she then says how many there are. */
export const SAYS: readonly (string | null)[] = [
  'Five, six, seven… seven?',
  'Is my pizza shrinking?',
  null,
]
