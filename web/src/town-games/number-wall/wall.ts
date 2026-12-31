// The rules of the number wall (specs/games/w04-cogsworth.md CG-1001 to CG-1010): a hundred tiles in ten rows, what color each is, which
// of them light for a number, when, and to what tune.
export const MOST = 100
export const WIDE = 10
/** Everything is lit by then, however much it is, in seconds. */
export const WITHIN = 2.5

/** The color of a tile: that of the smallest prime that goes into it. A prime is the cream it was before any sieve; 1 is neither. */
export const SIEVED: Readonly<Record<number, string>> = {
  2: '#2f9c93',
  3: '#d95b45',
  5: '#fbc84a',
  7: '#4f7fb8',
}
export const PRIME = '#fff6e0'
export const ONE = '#d9a520'
export const tone = (n: number): string => {
  if (n === 1) return ONE
  const p = [2, 3, 5, 7].find((q) => n % q === 0)
  return p === undefined || p === n ? PRIME : (SIEVED[p] ?? PRIME)
}
/** The color of the number on it. */
export const inkOf = (n: number): string =>
  ({ [PRIME]: '#7a5230', '#fbc84a': '#6e4606' })[tone(n)] ?? '#fffaf0'

/** Which column and row it is in, both from 0. */
export const cellOf = (n: number): readonly [column: number, row: number] => [
  (n - 1) % WIDE,
  Math.floor((n - 1) / WIDE),
]
export const multiples = (n: number): number[] =>
  Array.from({ length: Math.floor(MOST / n) }, (_, i) => (i + 1) * n)
export const isPrime = (n: number): boolean => n > 1 && tone(n) === PRIME
/** It has only itself. */
export const isAlone = (n: number): boolean => n * 2 > MOST

/** From one light to the next where there are few; and how long many of them take. */
const [STEP, LONG] = [0.17, 2.3]
/** When each of a number's multiples lights, in seconds, in their order (CG-1002). 1's go in a wave from its corner (CG-1005). */
export function when(n: number): number[] {
  const all = multiples(n)
  if (n === 1)
    return all.map((m) => {
      const [column, row] = cellOf(m)
      return ((column + row) / (2 * WIDE - 2)) * LONG
    })
  const last = all.length - 1
  if (last * STEP <= LONG) return all.map((_, i) => i * STEP)
  // the first step is as long as ever, and each after it a little shorter
  const bend = Math.log(STEP / LONG) / Math.log(1 / last)
  return all.map((_, i) => LONG * (i / last) ** bend)
}

/** A tile's own note, of ten: up along the slants, and down again. */
export function noteOf(n: number): number {
  const [column, row] = cellOf(n)
  const slant = column + row
  return Math.min(slant, 2 * (WIDE - 1) - slant)
}
/** Two notes nearer to each other than this are one to the ear. */
const APART = 0.07
/** What a number sounds like as its multiples light (CG-1004). */
export function tune(n: number): { readonly at: number; readonly note: number }[] {
  const times = when(n)
  const notes: { at: number; note: number }[] = []
  // 1's lights don't come in the order of their numbers
  const order = multiples(n)
    .map((m, i) => ({ at: times[i] ?? 0, note: noteOf(m) }))
    .sort((a, b) => a.at - b.at)
  for (const { at, note } of order) {
    const last = notes.at(-1)
    if (last && at - last.at < APART) continue
    notes.push({ at, note: note !== last?.note ? note : note < WIDE - 1 ? note + 1 : note - 1 })
  }
  return notes
}

/** How far off the tiles a finger still means one of them, in tiles: as far as the wall goes. */
const EDGE = 0.9
/** The tile nearest to a point on the wall, which is so many tiles from its upper left corner; or null, off the wall. */
export function nearest(x: number, y: number): number | null {
  if (Math.min(x, y) < -EDGE || Math.max(x, y) > WIDE + EDGE) return null
  const [column, row] = [x, y].map((v) => Math.max(0, Math.min(WIDE - 1, Math.floor(v)))) as [
    number,
    number,
  ]
  return row * WIDE + column + 1
}

/** What lit, for a screen reader (CG-1008). */
export function said(n: number): string {
  const all = multiples(n)
  if (all.length === 1) return `${String(n)}, and no other`
  const last = String(all.at(-1))
  return all.length < 5
    ? `${all.slice(0, -1).join(', ')} and ${last}`
    : `${all.slice(0, 3).join(', ')} and on to ${last}`
}

export const write = (n: number): string => String(n)
export function read(text: string): number | null {
  const n = Number(text)
  return /^[1-9]\d{0,2}$/.test(text) && n <= MOST ? n : null
}
