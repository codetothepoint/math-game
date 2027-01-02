// The rules of the pumpkin and the pump (specs/games/w04-fairgrounds.md FF-1001 to FF-1005): a foot at every puff, and then up.
/** In feet, as it grew. */
export const OWN = 4
/** So many puffs, and it floats. */
export const MOST = 4
/** A puff counts only while Luther is away, and while it still stands on the grass. */
export const puff = (puffs: number, away: boolean): number =>
  away && puffs < MOST ? puffs + 1 : puffs
export const feet = (puffs: number): number => OWN + puffs
export const floats = (puffs: number): boolean => puffs === MOST
/** How much bigger than its own size it is drawn: as high as it says, and rounder. */
export const size = (high: number): { readonly high: number; readonly wide: number } => ({
  high: high / OWN,
  wide: 1 + (high / OWN - 1) * 0.5,
})
/** What Luther says to it, measured. */
export const SAID: Readonly<Record<number, string>> = {
  5: 'Five feet! That’s one more!',
  6: 'SIX?',
  7: 'SEVEN! What did I feed you?',
}
const WORDS: Readonly<Record<number, string>> = { 5: 'five', 6: 'six', 7: 'seven', 8: 'eight' }
/** For a screen reader. */
export const say = (puffs: number): string =>
  floats(puffs)
    ? 'AST-3R pushes the pump’s handle down. The pumpkin lifts off, slow as a balloon, and floats as high as a roof.'
    : `AST-3R pushes the pump’s handle down. The pumpkin swells by a foot: it is ${WORDS[feet(puffs)] ?? ''} feet high.`
