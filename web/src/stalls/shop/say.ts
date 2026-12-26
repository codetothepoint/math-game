// How the seven shops say a number to a screen reader (specs/stalls/w04-octus-shops.md SH-33), and mix up what is only looks.
const PART: Readonly<Record<number, readonly [one: string, more: string]>> = {
  2: ['half', 'halves'],
  3: ['third', 'thirds'],
  4: ['quarter', 'quarters'],
  5: ['fifth', 'fifths'],
  6: ['sixth', 'sixths'],
  8: ['eighth', 'eighths'],
  9: ['ninth', 'ninths'],
  10: ['tenth', 'tenths'],
  12: ['twelfth', 'twelfths'],
  24: ['twenty-fourth', 'twenty-fourths'],
  100: ['hundredth', 'hundredths'],
}
/** "3 quarters". */
export const said = (n: number, d: number): string =>
  `${String(n)} ${PART[d]?.[n === 1 ? 0 : 1] ?? `over ${String(d)}`}`
/** "1 and 2 quarters": the wholes first. */
export function saidMixed(n: number, d: number): string {
  const [whole, rest] = [Math.floor(n / d), n % d]
  if (whole === 0) return said(n, d)
  return rest ? `${String(whole)} and ${said(rest, d)}` : String(whole)
}
/** "a, b and c". */
export const listed = (all: readonly string[]): string =>
  all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1) ?? ''}`

export function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const [a, b] = [out[i], out[j]]
    if (a !== undefined && b !== undefined) [out[i], out[j]] = [b, a]
  }
  return out
}
