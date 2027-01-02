// The rules of the winking cottage (specs/games/w04-hearthbake.md HG-1901 to HG-1904): its three lights count to seven, as a computer does.
export const WINDOWS = ['door', 'side', 'roof'] as const
export const ALL = 7
/** The next count: after all three, dark again. */
export const next = (count: number): number => (count + 1) % (ALL + 1)
/** Which of the three are lit: the one by the door is worth one, the one at the side two, and the one under the roof four. */
export const lit = (count: number): readonly boolean[] =>
  WINDOWS.map((_, i) => ((count >> i) & 1) === 1)
/** For a screen reader. */
export const say = (count: number): string => {
  const on = WINDOWS.filter((_, i) => lit(count)[i])
  const names = { door: 'by the door', side: 'at the side', roof: 'under the roof' }
  if (!on.length) return 'The cottage is dark.'
  if (on.length === WINDOWS.length) return 'All three windows are lit.'
  return `There is a light ${on.map((w) => names[w]).join(' and ')}.`
}
