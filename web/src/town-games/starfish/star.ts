// The rules of the Cartwheeling starfish (specs/games/w04-compass-point.md CO-601 to CO-603): a five-armed wheel that rolls from one pair
// of arms to the next.
export const ARMS = 5
/** From its middle to the tip of an arm. */
export const R = 0.44
const FIFTH = (2 * Math.PI) / ARMS
/** How far it gets with every fifth of a turn: from the tip of one arm to the tip of the next. */
export const STEP = 2 * R * Math.sin(FIFTH / 2)
/** As many fifths as make a whole turn, so that it stands at the end as it stood at the start. */
export const STEPS = ARMS
/** So many steps along: how far its middle has come, how high it is, and how far it has turned. It tips over the arm in front. */
export function roll(steps: number): { far: number; high: number; turn: number } {
  const n = Math.floor(steps)
  const turned = (steps - n) * FIFTH
  const lean = FIFTH / 2 - turned
  return {
    far: n * STEP + R * Math.sin(FIFTH / 2) - R * Math.sin(lean),
    high: R * Math.cos(lean),
    turn: n * FIFTH + turned,
  }
}
export const isRead = (text: string): boolean => text === '1'
