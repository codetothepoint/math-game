// What the tests of the unit set are called, and which of them are the same test over again (./light-runner.ts).
const WINDOW = /\b(wide|square|tall|small|tablet|open|upright|sideways|folded|unfolded)\b/g
/** What a test is called without its numbers and its window. */
export const plain = (name: string): string =>
  name.replace(/\d+(\.\d+)?/g, '#').replace(WINDOW, '@')

/** Which two of them stay. */
export function two(names: readonly string[]): readonly number[] {
  if (names.length <= 2) return names.map((_, i) => i)
  const sizes = names.map((n) => /(\d{3,4})(?: by | x |, ?)(\d{3,4})/.exec(n)?.slice(1).map(Number))
  const smallest = (fits: (w: number, h: number) => boolean): number =>
    sizes.reduce((best, s, i) => {
      const [w = 0, h = 0] = s ?? []
      const [bw = Infinity, bh = Infinity] = sizes[best] ?? []
      return s && fits(w, h) && (best < 0 || w * h < bw * bh) ? i : best
    }, -1)
  const named = (...all: string[]): number =>
    names.findIndex((n) => all.some((w) => new RegExp(`\\b${w}\\b`).test(n)))
  const ends = [
    [smallest((w, h) => h > w), smallest((w, h) => w >= h)],
    [named('small', 'upright', 'folded'), named('wide', 'sideways', 'unfolded')],
  ].find(([a = -1, b = -1]) => a >= 0 && b >= 0 && a !== b)
  return ends ?? [0, names.length - 1]
}
