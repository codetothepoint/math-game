// specs/stalls/w04-warehouse-floor.md §2: a bay of tiles, the chalk lines across it, and the parts they cut it into. `across`
// counts from the bay's left edge and `down` from its top. Everything is in whole tiles (WF-02).

export interface Bay {
  readonly across: number
  readonly down: number
}
export type Side = keyof Bay
/** Where the lines stand on each side, smallest first. A line at 20 across has 20 tiles to its left. */
export interface Lines {
  readonly across: readonly number[]
  readonly down: readonly number[]
}
export interface Part {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/** WF-03: lines each way. */
export const MOST_LINES = 2
export const NO_LINES: Lines = Object.freeze({ across: [], down: [] })

export const areaOf = ({ w, h }: Part): number => w * h
export const keyOf = ({ x, y, w, h }: Part): string => [x, y, w, h].join()

/** The stretches a side is cut into. */
export function stretches(
  length: number,
  lines: readonly number[],
): { at: number; size: number }[] {
  const edges = [0, ...lines, length]
  return edges.slice(1).map((end, i) => ({ at: edges[i] ?? 0, size: end - (edges[i] ?? 0) }))
}

/** The parts, row by row from the top left: the order they are written in (WF-07). */
export function partsOf(bay: Bay, lines: Lines): Part[] {
  const across = stretches(bay.across, lines.across)
  return stretches(bay.down, lines.down).flatMap((row) =>
    across.map((col) => ({ x: col.at, y: row.at, w: col.size, h: row.size })),
  )
}

export function legalLines(bay: Bay, lines: Lines): boolean {
  return (['across', 'down'] as const).every(
    (side) =>
      lines[side].length <= MOST_LINES &&
      lines[side].every(
        (n, i, all) => Number.isInteger(n) && n > (i ? (all[i - 1] ?? 0) : 0) && n < bay[side],
      ),
  )
}

/** Every place on a side where one more line can stand, or this one can move to. */
export function places(bay: Bay, lines: Lines, side: Side, moving?: number): number[] {
  const taken = lines[side].filter((n) => n !== moving)
  if (taken.length >= MOST_LINES) return []
  return Array.from({ length: bay[side] - 1 }, (_, i) => i + 1).filter((n) => !taken.includes(n))
}

const nearest = (all: readonly number[], at: number): number | null =>
  all.reduce<number | null>(
    (best, n) => (best === null || Math.abs(n - at) < Math.abs(best - at) ? n : best),
    null,
  )

/** WF-02: the whole tile nearest a finger that is `at` tiles along, or null where no line can go. */
export function pullTo(
  bay: Bay,
  lines: Lines,
  side: Side,
  at: number,
  moving?: number,
): number | null {
  return nearest(places(bay, lines, side, moving), at)
}

/** WF-05: where a tap on the frame puts a line: the nearest ten, or the nearest tile where there is no ten left inside. */
export function tapTo(bay: Bay, lines: Lines, side: Side, at: number): number | null {
  const free = places(bay, lines, side)
  const tens = free.filter((n) => n % 10 === 0)
  return nearest(tens.length ? tens : free, at)
}

/** WF-05: one tile (or ten) back or on, over a line that is in the way; null where it would leave the bay. */
export function stepTo(
  bay: Bay,
  lines: Lines,
  side: Side,
  from: number,
  by: number,
): number | null {
  const free = places(bay, lines, side, from)
  const way = Math.sign(by)
  const beyond = free.filter((n) => (n - from) * way >= Math.abs(by))
  return beyond.length ? (way > 0 ? Math.min(...beyond) : Math.max(...beyond)) : null
}

export function withLine(lines: Lines, side: Side, at: number, moving?: number): Lines {
  const kept = lines[side].filter((n) => n !== moving && n !== at)
  return { ...lines, [side]: [...kept, at].sort((a, b) => a - b) }
}
export function withoutLine(lines: Lines, side: Side, at: number): Lines {
  return { ...lines, [side]: lines[side].filter((n) => n !== at) }
}
