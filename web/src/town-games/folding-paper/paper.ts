// The rules of folding paper (specs/games/w09-growth.md GG-601 to GG-604). Heights are in the town's units.
/** The fold that goes through the clouds. */
export const FOLDS = 9
export const SHEET = 0.0125
/** How thick it is after n folds. */
export const thick = (n: number): number => SHEET * 2 ** n
/** One fold more, or flat again after the last. */
export const fold = (n: number): number => (n >= FOLDS ? 0 : n + 1)
export const write = String
export function read(text: string): number | null {
  const n = Number(text)
  return /^\d$/.test(text) && n <= FOLDS ? n : null
}
