// The rules of the glowing mushrooms (specs/games/w09-growth.md GG-701 to GG-704).
export const ALL = 16
/** Which still glow after each time: all, half of those, half again, down to one. Which go is left to chance. */
export function waves(random: () => number): readonly (readonly number[])[] {
  let lit = Array.from({ length: ALL }, (_, i) => i)
  const out = [lit]
  while (lit.length > 1) {
    const some = [...lit]
    for (let i = some.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[some[i], some[j]] = [some[j] ?? 0, some[i] ?? 0]
    }
    lit = some.slice(0, lit.length / 2)
    out.push(lit)
  }
  return out
}
/** Found is all there is to keep. */
export const read = (text: string): true | null => (text === '1' ? true : null)
