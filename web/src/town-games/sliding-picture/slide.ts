// The sliding picture's rules (specs/games/w04-hearthbake.md HG-1601 to HG-1605), with no screen.

export const PICTURES = 4
export interface Slide {
  /** Which tile lies at each place, row by row, counted from 0; the last is the one that is out. */
  readonly tiles: readonly number[]
  readonly mended: number
  /** The first mix, and not a tile of it has been slid yet. */
  readonly still?: true
}

/** Tiles along a side of the picture that comes after so many mended (HG-1603), and how many slides mix it. */
export const sideOf = (mended: number): number => (mended < PICTURES ? 3 : 4)
export const slidesFor = (mended: number): number =>
  mended < PICTURES ? 6 + 4 * mended : Math.min(60, 12 + 6 * (mended - PICTURES))

const whole = (side: number): readonly number[] => Array.from({ length: side * side }, (_, i) => i)
export const isWhole = (tiles: readonly number[]): boolean => tiles.every((t, i) => t === i)
export const side = (tiles: readonly number[]): number => Math.sqrt(tiles.length)
export const gapOf = (tiles: readonly number[]): number => tiles.indexOf(tiles.length - 1)
/** The picture that shows: a mended one stays until the next is asked for. */
export const pictureOf = (s: Slide): number =>
  (isWhole(s.tiles) ? s.mended - 1 : s.mended) % PICTURES

/** The places beside the gap. */
function beside(gap: number, n: number): number[] {
  const [x, y] = [gap % n, Math.floor(gap / n)]
  return [
    ...(x > 0 ? [gap - 1] : []),
    ...(x < n - 1 ? [gap + 1] : []),
    ...(y > 0 ? [gap - n] : []),
    ...(y < n - 1 ? [gap + n] : []),
  ]
}
/** Slides the tile at a place, and all between it and the gap, one along. Null where it isn't in line with the gap. */
export function push(tiles: readonly number[], place: number): readonly number[] | null {
  const n = side(tiles)
  const gap = gapOf(tiles)
  const row = Math.floor(place / n) === Math.floor(gap / n)
  if (place === gap || place < 0 || place >= tiles.length) return null
  if (!row && place % n !== gap % n) return null
  const by = (row ? 1 : n) * Math.sign(place - gap)
  const next = [...tiles]
  for (let at = gap; at !== place; at += by) next[at] = tiles[at + by] as number
  next[place] = tiles.length - 1
  return next
}

/** Mixed by sliding (HG-1602): never straight back, and never whole at the end. */
export function mix(mended: number, random: () => number = Math.random): Slide {
  const n = sideOf(mended)
  const slides = slidesFor(mended)
  for (;;) {
    let tiles = whole(n)
    let last = -1
    for (let k = 0; k < slides; k++) {
      const gap = gapOf(tiles)
      const free = beside(gap, n).filter((p) => p !== last)
      tiles = push(tiles, free[Math.floor(random() * free.length)] ?? free[0] ?? 0) ?? tiles
      last = gap
    }
    if (!isWhole(tiles)) return { tiles, mended }
  }
}

export const write = (s: Slide): string => JSON.stringify({ v: 1, ...s })
export function read(text: string): Slide | null {
  try {
    const o = JSON.parse(text) as { v?: unknown; tiles?: unknown; mended?: unknown } | null
    if (o?.v !== 1 || !Number.isInteger(o.mended) || (o.mended as number) < 0) return null
    const mended = o.mended as number
    const tiles = o.tiles
    if (!Array.isArray(tiles)) return null
    const done = isWhole(tiles as number[])
    if (done && mended === 0) return null
    const n = sideOf(done ? mended - 1 : mended) ** 2
    if (tiles.length !== n || new Set(tiles).size !== n) return null
    if (!tiles.every((t) => Number.isInteger(t) && t >= 0 && t < n)) return null
    if (!canBeMended(tiles as number[])) return null
    const still = (o as { still?: unknown }).still === true
    return { tiles: tiles as number[], mended, ...(still && { still }) }
  } catch {
    return null
  }
}

/** Half of all ways to lay the tiles can never be put right: the ones an odd number of swaps away, the gap's own way counted. */
export function canBeMended(tiles: readonly number[]): boolean {
  const n = side(tiles)
  let swaps = 0
  const at = [...tiles]
  for (let i = 0; i < at.length; i++)
    while (at[i] !== i) {
      const j = at[i] as number
      ;[at[i], at[j]] = [at[j] as number, j]
      swaps++
    }
  const gap = gapOf(tiles)
  const steps = n - 1 - (gap % n) + (n - 1 - Math.floor(gap / n))
  return swaps % 2 === steps % 2
}
