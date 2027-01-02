// The rules of Bubble trouble (specs/games/w04-hearthbake.md HG-1701 to HG-1706): one bar of soap, and every splash doubles the foam.
/** How many stones the square's floor is, all round. */
export const STONES = 16
export interface Bubbles {
  /** On the washtub, on AST-3R's head, or in the fountain. */
  readonly soap: 'tub' | 'carried' | 'in'
  /** How many of the stones have foam on them. */
  readonly foam: number
}
export const NEW: Bubbles = { soap: 'tub', foam: 0 }
/** The soap is taken from the tub, if it is there. */
export const take = (b: Bubbles): Bubbles => (b.soap === 'tub' ? { ...b, soap: 'carried' } : b)
/** A splash at the fountain: the soap goes in and makes the first foam, and every splash after that is twice as much. */
export const splash = (b: Bubbles): Bubbles =>
  b.soap === 'carried'
    ? { soap: 'in', foam: 1 }
    : b.soap === 'in'
      ? { ...b, foam: Math.min(STONES, b.foam * 2) }
      : b
export const full = (b: Bubbles): boolean => b.foam === STONES
/** The order the stones get their foam in: outward both ways from the one in front, so what there is is always in one piece. */
export const ORDER: readonly number[] = Array.from({ length: STONES }, (_, i) => {
  const out = Math.ceil(i / 2) * (i % 2 ? 1 : -1)
  return (4 + out + STONES) % STONES
})
/** How many people have come to look by then, at most (HG-1704). */
export const lookers = (foam: number): number => (foam < 4 ? 0 : foam < 8 ? 2 : 4)
