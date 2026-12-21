// Pure shapes for the close-up panels and the card's drawing: specs/stalls/w04-bakery.md BK-50
// (the 2-cup jug: eighths for the 1/2, 1/4 and 1/8, thirds for the 1/3), BK-51 (the 12-hollow egg
// tray and the recipe's outline) and BK-62 (the card's drawing: a cup or a bar in parts).
import { MEASURES, type Fraction, type MeasureId } from './logic/index.ts'

/** The jug holds two cups. */
export const JUG_CUPS = 2

/** BK-50: the jug's marking for a measure: 8 parts a cup, or 3 for the third cup. */
export function jugParts(measure: MeasureId | null): 3 | 8 {
  return measure === 'third' ? 3 : 8
}

export interface Mark {
  /** Height as a share of the jug's full height (0 bottom, 1 the 2-cup brim). */
  readonly at: number
  /** Whole cups get the long mark. */
  readonly major: boolean
}

/** BK-50: every mark on the jug, bottom to top, the brim included. */
export function jugMarks(parts: 3 | 8): Mark[] {
  const out: Mark[] = []
  for (let k = 1; k <= JUG_CUPS * parts; k++) {
    out.push({ at: k / (JUG_CUPS * parts), major: k % parts === 0 })
  }
  return out
}

/** The recipe's line on the jug, as a share of its height. */
export function jugLine(amount: Fraction): number {
  return amount.n / amount.d / JUG_CUPS
}

/** BK-50: the player's measures stacked one by one: [bottom, top] shares of the jug's height. */
export function jugStack(measure: MeasureId, count: number): [number, number][] {
  const size = MEASURES[measure].size
  const step = size.n / size.d / JUG_CUPS
  return Array.from({ length: count }, (_, i) => [i * step, (i + 1) * step] as [number, number])
}

/** BK-51: the egg tray is 3 rows of 4. */
export const EGG_ROWS = 3
export const EGG_COLS = 4

/** BK-51: hollow i (laid row by row, left to right) as [column, row]. */
export function eggCell(i: number): [number, number] {
  return [i % EGG_COLS, Math.floor(i / EGG_COLS)]
}

/** BK-51: k = amount × 12. */
export function eggsFor(amount: Fraction): number {
  const k = (amount.n * 12) / amount.d
  if (!Number.isInteger(k)) throw new Error('not a whole number of eggs')
  return k
}

/**
 * BK-51: the outline around the first k hollows, as a polygon in cell units (x across, y down):
 * whole rows, then a run along the next row.
 */
export function eggOutline(k: number): [number, number][] {
  if (k <= 0) return []
  const rows = Math.floor(k / EGG_COLS)
  const rest = k % EGG_COLS
  if (rest === 0)
    return [
      [0, 0],
      [EGG_COLS, 0],
      [EGG_COLS, rows],
      [0, rows],
    ]
  if (rows === 0)
    return [
      [0, 0],
      [rest, 0],
      [rest, 1],
      [0, 1],
    ]
  return [
    [0, 0],
    [EGG_COLS, 0],
    [EGG_COLS, rows],
    [rest, rows],
    [rest, rows + 1],
    [0, rows + 1],
  ]
}

/**
 * BK-62: the card's drawing, a cup or a bar split into d equal parts with n shaded: each part as
 * [from, to] shares (bottom up for the cup, left to right for the bar) and whether it is shaded.
 */
export function cardParts(amount: Fraction): { from: number; to: number; shaded: boolean }[] {
  return Array.from({ length: amount.d }, (_, i) => ({
    from: i / amount.d,
    to: (i + 1) / amount.d,
    shaded: i < amount.n,
  }))
}
