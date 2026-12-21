// specs/stalls/w04-bakery.md §4: one round's board. BK-30 (the tray), BK-31 (level 5: pick a
// measure), BK-32 (fill, refusals), BK-33 (undo and shift), BK-35 (commit lock), BK-87 (the hint
// taken during the build). The board never carries a total (BK-34); the scene draws `count`
// copies of `picked` in the leftmost slots.
import { JUG_FULL_LINE, TRAY_FULL_LINE } from './copy.ts'
import { MEASURES, SLOTS, type MeasureId, type Round } from './pool.ts'

export type HintState = 'none' | 'offered' | 'taken'

export interface Board {
  readonly round: Round
  /** The board's slot count (D R-03), shown every round. */
  readonly slots: number
  /** The measure in play; null at level 5 until one is picked (BK-31). */
  readonly picked: MeasureId | null
  /** Measures on the board, filling the slots from the left. */
  readonly count: number
  /** BK-35: after Into the bowl, nothing on the tray responds until the next round. */
  readonly locked: boolean
  readonly hint: HintState
}

export function newBoard(round: Round, hintOffered: boolean): Board {
  const only = round.measures.length === 1 ? (round.measures[0] ?? null) : null
  return Object.freeze({
    round,
    slots: SLOTS[round.level],
    picked: round.level === 5 ? null : only,
    count: 0,
    locked: false,
    hint: hintOffered ? 'offered' : 'none',
  })
}

function with_(b: Board, patch: Partial<Board>): Board {
  return Object.freeze({ ...b, ...patch })
}

export type SourceTap =
  | { readonly kind: 'added'; readonly board: Board; readonly slot: number }
  /** BK-32: the board is full; nothing happens and Ada says nothing. */
  | { readonly kind: 'board-full'; readonly board: Board }
  /** BK-32: the jug's (or egg tray's) limit; Ada says `line`. */
  | { readonly kind: 'limit'; readonly board: Board; readonly line: string }
  /** BK-31: level 5 with no measure picked; the sack does nothing. */
  | { readonly kind: 'no-measure'; readonly board: Board }
  | { readonly kind: 'locked'; readonly board: Board }

/** BK-32: tap the sack (or the egg basket): one level measure into the leftmost empty slot. */
export function tapSource(b: Board): SourceTap {
  if (b.locked) return { kind: 'locked', board: b }
  if (b.picked === null) return { kind: 'no-measure', board: b }
  // QUESTION: at level 3 the board (12 slots) and the egg tray (12) fill at the same count. Is
  // the 13th tap the silent full-board refusal or Ada's "That's all the tray holds."? Built: the
  // full board wins (D R-03: "A tap on a full board does nothing and Ada says nothing").
  if (b.count >= b.slots) return { kind: 'board-full', board: b }
  if (b.count >= MEASURES[b.picked].limit) {
    return { kind: 'limit', board: b, line: b.picked === 'egg' ? TRAY_FULL_LINE : JUG_FULL_LINE }
  }
  return { kind: 'added', board: with_(b, { count: b.count + 1 }), slot: b.count }
}

export type SlotTap =
  | { readonly kind: 'removed'; readonly board: Board; readonly slot: number }
  | { readonly kind: 'empty'; readonly board: Board }
  | { readonly kind: 'locked'; readonly board: Board }

/** BK-33: tap a filled slot to tip that measure back; those to its right shift left. */
export function tapSlot(b: Board, slot: number): SlotTap {
  if (b.locked) return { kind: 'locked', board: b }
  if (!Number.isInteger(slot) || slot < 0 || slot >= b.count) return { kind: 'empty', board: b }
  return { kind: 'removed', board: with_(b, { count: b.count - 1 }), slot }
}

export type MeasurePick =
  | { readonly kind: 'picked'; readonly board: Board }
  /** A different measure while the board held some: the board tipped back into the sack. */
  | { readonly kind: 'tipped-back'; readonly board: Board; readonly tipped: number }
  /** The picked measure again, a measure not on the tray, a level below 5, or a locked board. */
  | { readonly kind: 'ignored'; readonly board: Board }

/** BK-31: level 5, tap a measure on the tray to pick it. */
export function pickMeasure(b: Board, measure: MeasureId): MeasurePick {
  if (b.locked || b.round.level !== 5 || !b.round.measures.includes(measure)) {
    return { kind: 'ignored', board: b }
  }
  if (b.picked === measure) return { kind: 'ignored', board: b }
  if (b.count > 0) {
    return { kind: 'tipped-back', board: with_(b, { picked: measure, count: 0 }), tipped: b.count }
  }
  return { kind: 'picked', board: with_(b, { picked: measure }) }
}

/** BK-35: Into the bowl is live once the board holds at least one measure. */
export function canCommit(b: Board): boolean {
  return !b.locked && b.count > 0 && b.picked !== null
}

/** BK-35: Into the bowl. Returns the board unchanged when it cannot commit. */
export function commit(b: Board): Board {
  return canCommit(b) ? with_(b, { locked: true }) : b
}

/** BK-87: take the offered jug, during the build only. */
export function takeHint(b: Board): Board {
  return b.hint === 'offered' && !b.locked ? with_(b, { hint: 'taken' }) : b
}

/** True while the round's slate line should be smudged (BK-71): the round is still in play. */
export function inPlay(b: Board): boolean {
  return !b.locked
}
