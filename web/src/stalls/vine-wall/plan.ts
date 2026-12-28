// Where everything is on the Vine Wall, for any window (specs/stalls/w09-vine-wall.md VW-40): the photos on their board, the
// graph they become, the squared paper of level 4, and the bars of level 5. All in the drawing's units (../shop/split.ts).
import type { Point, View } from '../../town-games/stage.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { chipWide } from '../shop/board.ts'
import { splitOf, type Split } from '../shop/split.ts'
import { growth } from './average.ts'
import { pointsOf } from './curve.ts'
import { lettersBy } from './tags.ts'
import { SIGN } from './words.ts'
import type { AverageRound, CurveRound, Dot, PhotoRound, RuleRound } from './rounds.ts'

/** The paper has two rows of numbers with a name each, so it is never lower than this. */
export const planOf = (view: View, shape: Shape): Split =>
  splitOf(view, shape, { deep: [0.2, 122, 210] })

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** The photos, or level 5's blank ones, each at its place on the wood. */
export interface Board {
  readonly cards: readonly Rect[]
  /** How many are in the first row. */
  readonly row: number
}
/** Rows of so many, as big as they can be: the ways to share them out, how high one is for its width, and the most it is. */
function hang(
  scene: Rect,
  ways: readonly (readonly number[])[],
  [least, high]: readonly [least: number, high: number],
  most: number,
): Board {
  const pad = clamp(scene.w * 0.016, 7, 12)
  // Over each row there is room for its pins.
  const [over, gap] = [clamp(scene.h * 0.062, 12, 20), clamp(scene.w * 0.014, 6, 10)]
  // And under the last one for its frame, where it is lifted.
  const low = clamp(scene.h * 0.045, 11, 16)
  const all = ways.map((rows) => {
    const many = Math.max(...rows)
    const w = Math.min(most, (scene.w - 2 * pad - (many - 1) * gap) / many)
    const h = Math.min((scene.h - low - rows.length * over) / rows.length, w * high)
    const wide = Math.min(w, h / least)
    return { rows, w: wide, h, size: Math.min(wide * 1.9, h) }
  })
  const best = all.reduce((a, b) => (b.size > a.size * 1.06 ? b : a))
  const { rows, w, h } = best
  const deep = rows.length * h + (rows.length - 1) * over
  const y0 = scene.y + over + (scene.h - low - over - deep) / 2
  // Where a row has room to spare its photos are a little further apart.
  const cards = rows.flatMap((n, r) => {
    const apart = Math.min(gap * 2.2, (scene.w - 2 * pad - n * w) / Math.max(1, n - 1))
    const x0 = scene.x + (scene.w - n * w - (n - 1) * apart) / 2
    return Array.from({ length: n }, (_, i) => ({
      x: x0 + i * (w + apart),
      y: y0 + r * (h + over),
      w,
      h,
    }))
  })
  return { cards, row: rows[0] ?? 0 }
}
export const photosOf = (scene: Rect): Board => hang(scene, [[5], [3, 2]], [1.3, 3.4], 190)
export const blanksOf = (scene: Rect): Board =>
  hang(
    scene,
    [
      [4, 4],
      [2, 2, 2, 2],
    ],
    [0.6, 1.7],
    190,
  )

/** The size of what is written on a card, the numbers and the words. */
export const lettersOf = ({ w }: Rect): { readonly big: number; readonly small: number } => ({
  big: clamp(w * 0.185, 15, 26),
  small: clamp(w * 0.165, 13.5, 23),
})
/** The picture on a photo, and one centimeter of its ruler. */
export interface Pane extends Rect {
  /** The top of the soil. */
  readonly soil: number
  readonly u: number
}
export function paneOf(card: Rect): Pane {
  const { big, small } = lettersOf(card)
  const m = clamp(card.w * 0.065, 4, 11)
  const h = card.h - m - (big + small) * 1.22 - m * 0.6
  const deep = clamp(h * 0.09, 6, 18)
  const pane = { x: card.x + m, y: card.y + m, w: card.w - 2 * m, h }
  return { ...pane, soil: pane.y + h - deep, u: (h - deep - 8) / 42 }
}

/** The graph of the result: days along, centimeters up. */
export interface Graph {
  readonly left: number
  readonly right: number
  readonly base: number
  readonly top: number
  readonly u: number
  /** The letters along its sides. */
  readonly size: number
  readonly last: number
  x(day: number): number
  y(cm: number): number
}
export function graphOf(scene: Rect, { photos }: PhotoRound | AverageRound): Graph {
  const size = clamp(scene.w * 0.026, 13, 17)
  const last = photos.at(-1)?.day ?? 1
  const [left, right] = [
    scene.x + size * 4.2 + 8,
    scene.x + scene.w - clamp(scene.w * 0.045, 16, 34),
  ]
  // Much higher than it is wide, every string would look steep.
  const deep = Math.min(scene.h, (right - left) * 1.4)
  const y1 = scene.y + (scene.h + deep) / 2
  const [base, top] = [y1 - size * 2.3, y1 - deep + size * 1.9]
  const u = (base - top) / 40
  return {
    ...{ left, right, base, top, u, size, last },
    x: (day) => left + ((right - left) * day) / last,
    y: (cm) => base - cm * u,
  }
}

/** Level 4's squared paper: from its lower left corner so many squares along and up. */
export interface Squares {
  readonly sheet: Rect
  readonly cell: number
  /** The letters of the dots, and the middle of each. */
  readonly size: number
  readonly letters: readonly Point[]
  at(dot: Dot): Point
}
export function squaresOf(scene: Rect, { dots }: CurveRound): Squares {
  const m = clamp(scene.w * 0.02, 7, 14)
  const sheet = {
    x: scene.x + m,
    y: scene.y + m,
    w: scene.w - 2 * m,
    h: scene.h - 2 * m,
  }
  const [a, b] = [dots[0], dots.at(-1)]
  if (!a || !b) throw new Error('no dots')
  // The part of the grid that the dots are on, as big as it can be, with room for a letter at its corners.
  const room = 29
  const cell = Math.min(
    (sheet.w - 2 * room) / (b.along - a.along),
    (sheet.h - 2 * room) / (b.up - a.up),
    46,
  )
  const [cx, cy] = [sheet.x + sheet.w / 2, sheet.y + sheet.h / 2]
  const at = ({ along, up }: Dot): Point => ({
    x: cx + (along - (a.along + b.along) / 2) * cell,
    y: cy - (up - (a.up + b.up) / 2) * cell,
  })
  const size = clamp(cell * 0.72, 15, 21)
  const letters = lettersBy(dots.map(at), pointsOf(dots, 6).map(at), size, sheet)
  return { sheet, cell, size, letters, at }
}

/** Level 5's result: a column to each day, and how high so many centimeters are. */
export interface Bars {
  readonly left: number
  readonly right: number
  readonly base: number
  readonly top: number
  readonly size: number
  /** The left edge of a day's column, which is where the day begins. */
  x(day: number): number
  y(cm: number): number
  /** What is taller than there is room for is broken off at the top. */
  readonly most: number
}
export function barsPlan(scene: Rect, { rule, goal }: RuleRound, picked: number): Bars {
  const size = clamp(scene.w * 0.027, 13, 18)
  // The number of the line is at its left end.
  const [left, right] = [
    scene.x + 16 + chipWide(SIGN.line(goal), size * 0.94),
    scene.x + scene.w - clamp(scene.w * 0.03, 10, 18),
  ]
  const deep = Math.min(scene.h, (right - left) * 1.35)
  const y1 = scene.y + (scene.h + deep) / 2
  const [base, top] = [y1 - size * 2.3, y1 - deep + size * 2.4]
  // All of the player's own bar, where that leaves the line high enough to see what is under it.
  const last = growth(rule, picked)
  const most = last > goal * 3.4 ? goal * 2.1 : Math.max(last, goal * 1.45)
  return {
    ...{ left, right, base, top, size, most },
    x: (day) => left + ((right - left) * day) / 8,
    y: (cm) => base - ((base - top) * Math.min(cm, most)) / most,
  }
}
