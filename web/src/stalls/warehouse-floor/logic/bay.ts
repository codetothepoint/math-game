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

/** WF-18: a bay too long to be a floor is the quay outside, drawn in stretches. */
export const isQuay = ({ across }: Bay): boolean => across > 99

/** WF-03: lines each way: one more along a quay. */
export const mostLines = (bay: Bay, side: Side): number =>
  side === 'across' && isQuay(bay) ? 3 : 2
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

/** WF-18: one stretch of a quay: `size` tiles from `at` on, counted in units of a thousand, a hundred, ten or one. */
export interface Stretch {
  readonly at: number
  readonly size: number
  readonly unit: number
}
/** WF-18: the stretches of a quay, one for each place of its length that isn't 0. */
export function quayOf(length: number): Stretch[] {
  const out: Stretch[] = []
  let at = 0
  for (const unit of [1000, 100, 10, 1]) {
    const size = Math.floor((length - at) / unit) * unit
    if (size) out.push({ at, size, unit })
    at += size
  }
  return out
}
/** WF-02, WF-18: where a string stops on a side: on every tile inside, or along a quay on every mark inside. */
export function stopsOf(bay: Bay, side: Side): number[] {
  if (side === 'across' && isQuay(bay))
    return quayOf(bay.across)
      .flatMap(({ at, size, unit }) =>
        Array.from({ length: size / unit }, (_, i) => at + (i + 1) * unit),
      )
      .filter((n) => n < bay.across)
  return Array.from({ length: bay[side] - 1 }, (_, i) => i + 1)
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
      lines[side].length <= mostLines(bay, side) &&
      lines[side].every(
        (n, i, all) => Number.isInteger(n) && n > (i ? (all[i - 1] ?? 0) : 0) && n < bay[side],
      ),
  )
}

/** Every tile on a side where one more line can stand, or this one can be moved to, one tile at a time. */
export function places(bay: Bay, lines: Lines, side: Side, moving?: number): number[] {
  const taken = lines[side].filter((n) => n !== moving)
  if (taken.length >= mostLines(bay, side)) return []
  return Array.from({ length: bay[side] - 1 }, (_, i) => i + 1).filter((n) => !taken.includes(n))
}

/** Where `at` tiles along a side looks to be: a quay is not drawn to scale, so what is nearest a finger there goes by this. */
export type Looks = (at: number) => number
const nearest = (all: readonly number[], at: number, looks: Looks = (n) => n): number | null => {
  const from = looks(at)
  return all.reduce<number | null>(
    (best, n) =>
      best === null || Math.abs(looks(n) - from) < Math.abs(looks(best) - from) ? n : best,
    null,
  )
}
/**
 * The stops where one more line can stand, or this one can be pulled to. WF-18: a short quay may have a single mark, so once every
 * mark is taken it is any tile that is free.
 */
export function openStops(bay: Bay, lines: Lines, side: Side, moving?: number): number[] {
  const open = places(bay, lines, side, moving)
  const marks = new Set(stopsOf(bay, side))
  const stops = open.filter((n) => marks.has(n))
  return stops.length ? stops : open
}

/** WF-02: the stop nearest a finger that is `at` tiles along, or null where no line can go. */
export function pullTo(
  bay: Bay,
  lines: Lines,
  side: Side,
  at: number,
  moving?: number,
  looks?: Looks,
): number | null {
  return nearest(openStops(bay, lines, side, moving), at, looks)
}

/**
 * WF-05: where a tap on the frame puts a line: the nearest ten, or the nearest tile where there is no ten left inside. WF-18:
 * along a quay, the nearest end of a stretch, or the nearest mark where no end is left, or tile where no mark is.
 */
export function tapTo(
  bay: Bay,
  lines: Lines,
  side: Side,
  at: number,
  looks?: Looks,
): number | null {
  const all = openStops(bay, lines, side)
  const quay = side === 'across' && isQuay(bay)
  const ends = quay ? quayOf(bay.across).map((s) => s.at) : []
  const best = all.filter((n) => (quay ? ends.includes(n) : n % 10 === 0))
  return nearest(best.length ? best : all, at, looks)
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
