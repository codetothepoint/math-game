// Where everything is in the Timber Lab, for any window (specs/stalls/w09-timber-lab.md §6, TL-40, TL-41): the shelf with its four
// places, the boards beside or under it, and where the counts come up when the days have gone by. All in the drawing's units.
import type { View } from '../../town-games/stage.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { bigButtons, splitOf, type Split } from '../shop/split.ts'
import { labelsFor, type Labels } from './label.ts'
import type { Round } from './rounds.ts'

/**
 * `wide`: the shelf over the whole width, the boards and the buttons under it (the drawing). `low`: the buttons in a column of their
 * own, beside everything. `flat`: upright, with room for four side by side. `column`: upright, the shelf standing.
 */
export type Mode = 'wide' | 'low' | 'flat' | 'column'
/** What doesn't hang on the round. */
export interface Frame extends Split {
  readonly mode: Mode
  /** The calculator's button, and where its panel can go, clear of the big buttons. */
  readonly calc: Rect
  readonly room: Rect
  /** All that the shelf and the boards have. */
  readonly area: Rect
  /** What the boards under the shelf have of its width. */
  readonly wait: number
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
/** Under a big button there is its own edge. */
const EDGE = 6

export function frameOf(view: View, shape: Shape): Frame {
  const split = splitOf(view, shape, { under: true })
  const { whole, scene, board, buttons } = split
  const m = scene.x - whole.x
  const [left, right] = [scene.x, whole.x + whole.w - m]
  const [top, bottom] = [scene.y, whole.y + whole.h - 8]
  const { learnHow } = buttons
  if (shape === 'wide' && whole.w >= 840) {
    const col = whole.w >= 900 ? 172 : 140
    const x = right - col
    const submit = rect(x, bottom - EDGE - 60, col, 60)
    const ends = bigButtons(
      learnHow,
      rect((left + right) / 2 - 190, bottom - EDGE - 6 - 48, 380, 48),
    )
    return {
      ...split,
      mode: 'wide',
      clears: true,
      area: rect(left, top, right - left, bottom - top),
      wait: x - 14 - left,
      calc: rect(x, submit.y - 12 - 48, col, 46),
      room: rect(left, top, x - 10 - left, bottom - top),
      buttons: { ...ends, submit },
    }
  }
  if (shape === 'wide') {
    const col = whole.w < 500 ? 76 : clamp(whole.w * 0.17, 90, 140)
    const x = right - col
    // The way to the real world, where the goal's card has no room for it, at the top of the column.
    const own = board.w < 420
    const deep = bottom - top > 260 ? 58 : 50
    const submit = rect(x, bottom - EDGE - deep, col, deep)
    const calc = rect(x, submit.y - 12 - 48, col, 46)
    const w = x - (whole.w < 500 ? 5 : 10) - left
    return {
      ...split,
      mode: 'low',
      forReal: own ? rect(x, top, col, 44) : split.forReal,
      area: rect(left, top, w, bottom - top),
      wait: w,
      calc,
      room: rect(left, top, w, bottom - top),
      buttons: { learnHow, submit, next: submit, again: { ...calc, h: 48 } },
    }
  }
  // Upright: one row of buttons at the foot of the window.
  const deep = whole.h < 600 ? 50 : 58
  const y = bottom - EDGE - deep
  const strip = rect(left, y, right - left, deep)
  const calcW = strip.w > 480 ? 170 : 72
  const area = rect(left, top, strip.w, y - 10 - top)
  return {
    ...split,
    mode: shape === 'square' ? 'flat' : 'column',
    area,
    wait: area.w,
    calc: rect(left, y, calcW, deep),
    room: area,
    buttons: {
      ...bigButtons(learnHow, strip),
      submit: rect(left + calcW + 10, y, strip.w - calcW - 10, deep),
    },
  }
}

export interface Plan extends Frame {
  /** The shelf, and how far it grows for the counts. */
  readonly shelf: Rect
  readonly grown: Rect
  /** The four places, from the least on. */
  readonly places: readonly Rect[]
  /** What stands over the first place and the last, or beside them, or in them while they are empty. */
  readonly ends:
    | { readonly how: 'beside'; readonly at: readonly [Point, Point] }
    | { readonly how: 'over'; readonly at: readonly [Point, Point] }
    | { readonly how: 'in' }
  /** Where each board lies before it is on the shelf, and all of that. */
  readonly homes: readonly Rect[]
  readonly waiting: Rect
  readonly hint: Point | null
  /** Where the counts come up. Under the boards, or beside them. */
  readonly cards: readonly Rect[]
  /** A board: as wide as it is, its wood and its label. */
  readonly w: number
  readonly wood: number
  readonly h: number
  readonly labels: Labels
}
/** Between the wood and its label. */
export const SEAM = 3
/** A place is this much bigger than a board, each way. */
const slotOf = (small: boolean): number => (small ? 3 : 5)
const HEAD = 20
/** Letters at the ends of the shelf. */
export const ENDS = 15

/** A label that leaves the wood enough, and the wood no higher than it need be. */
function boardOf(
  round: Round,
  w: number,
  most: number,
  { letters, tall }: { readonly letters: number; readonly tall: number },
): { labels: Labels; wood: number } {
  const least = clamp(most * 0.42, 22, 70)
  const labels =
    labelsFor(round, w, most - SEAM - least, letters) ??
    labelsFor(round, w, most - SEAM - 17, letters) ??
    labelsFor(round, w, Infinity, letters)
  if (!labels) throw new Error(`no room for a rule: ${round.id} in ${w.toFixed(0)}`)
  return { labels, wood: Math.max(16, Math.min(most - SEAM - labels.h, w * tall)) }
}

export function planOf(frame: Frame, round: Round): Plan {
  return frame.mode === 'column' ? standing(frame, round) : across(frame, round)
}

function across(frame: Frame, round: Round): Plan {
  const { area, mode, wait } = frame
  const small = area.h < 300 || area.w < 600
  // The lowest phone, with a notch: every bit of its width is the boards'.
  const tiny = area.w < 400
  const s = tiny ? 2 : slotOf(small)
  const pad = tiny ? 3 : small ? 5 : 7
  const gap = tiny ? 2 : area.w > 640 ? 12 : 5
  const beside = mode === 'wide' && area.w >= 860
  const side = beside ? 74 : 0
  const cell = (area.w - 2 * (pad + side) - 3 * gap) / 4
  const w = Math.min(cell - 2 * s, (wait - 3 * (gap + 2)) / 4)
  // In the lowest windows there is no line for the names of the ends, and they are in the empty places.
  const head = beside || area.h < 250 ? 0 : HEAD
  const under = 7
  const between = small ? 8 : 12
  const fixed = 2 * (pad + s) + head + between + under
  const most = (area.h - fixed) / 2
  const roomy = most > 190
  const { labels, wood } = boardOf(round, w, most, {
    letters: roomy ? 22 : 19,
    tall: roomy ? 0.9 : 0.42,
  })
  const h = wood + SEAM + labels.h
  const spare = area.h - fixed - 2 * h
  const y = area.y + pad + head
  const places = [0, 1, 2, 3].map((k) =>
    rect(area.x + pad + side + k * (cell + gap), y, cell, h + 2 * s),
  )
  const shelf = rect(area.x, area.y, area.w, 2 * (pad + s) + head + h)
  const hint = spare >= 20
  // What height is left over is shared out round the boards.
  const more = Math.max(0, spare - (hint ? 20 : 0))
  const from = shelf.y + shelf.h + between + (hint ? 20 : 0) + more * (roomy ? 0.5 : 0.35)
  const apart = Math.min((wait - 4 * w) / 3, roomy ? 40 : 26)
  const x0 = mode === 'flat' ? area.x + (area.w - 4 * w - 3 * apart) / 2 : area.x + 2
  const homes = [0, 1, 2, 3].map((i) => rect(x0 + i * (w + apart), from, w, h))
  const end = area.y + area.h
  const cardTop = y + h + 2 * s + (small ? 7 : 12)
  const foot = mode === 'wide' ? frame.buttons.next.y - 9 : end - pad
  const cards = places.map((p) => rect(p.x + s, cardTop, p.w - 2 * s, foot - cardTop))
  const [first, last] = [places[0] ?? shelf, places[3] ?? shelf]
  return {
    ...frame,
    shelf,
    grown: rect(area.x, area.y, area.w, area.h),
    places,
    ends: beside
      ? {
          how: 'beside',
          at: [
            { x: area.x + pad + side / 2 - 2, y: y + h / 2 },
            { x: area.x + area.w - pad - side / 2 + 2, y: y + h / 2 },
          ],
        }
      : head
        ? {
            how: 'over',
            at: [
              { x: first.x + first.w / 2, y: y - head / 2 },
              { x: last.x + last.w / 2, y: y - head / 2 },
            ],
          }
        : { how: 'in' },
    homes,
    waiting: rect(area.x, shelf.y + shelf.h, wait, end - shelf.y - shelf.h),
    hint: hint ? { x: x0 + 2, y: from - 14 } : null,
    cards,
    w,
    wood,
    h,
    labels,
  }
}

/** Upright: the first place on top, the boards beside the shelf, and the counts where they lay. */
function standing(frame: Frame, round: Round): Plan {
  const { area } = frame
  const small = area.h < 480
  const s = slotOf(small)
  const pad = small ? 4 : 7
  const gap = small ? 3 : 7
  const head = small ? 16 : HEAD
  const between = 9
  const w = (area.w - 2 * (pad + s) - between) / 2
  const most = (area.h - 6 - 2 * (pad + head) - 8 * s - 3 * gap) / 4
  const { labels, wood } = boardOf(round, w, most, { letters: most > 170 ? 22 : 19, tall: 0.62 })
  const h = wood + SEAM + labels.h
  const high = h + 2 * s
  // Where the boards need less than there is, they stand farther apart.
  const step = Math.min((area.h - 6 - 2 * (pad + head) - high) / 3, high + 26)
  const all = 3 * step + high + 2 * (pad + head)
  const top = area.y + Math.max(0, (area.h - 6 - all) / 2)
  const shelf = rect(area.x, top, w + 2 * (pad + s), all)
  const places = [0, 1, 2, 3].map((k) =>
    rect(area.x + pad, top + pad + head + k * step, w + 2 * s, high),
  )
  const x = shelf.x + shelf.w + between
  const homes = places.map((p) => rect(x, p.y + s, w, h))
  const mid = shelf.x + shelf.w / 2
  return {
    ...frame,
    shelf,
    grown: shelf,
    places,
    ends: {
      how: 'over',
      at: [
        { x: mid, y: top + pad + head / 2 - 1 },
        { x: mid, y: top + all - pad - head / 2 + 1 },
      ],
    },
    homes,
    waiting: rect(x - between / 2, area.y, area.x + area.w - x + between / 2, area.h),
    hint: null,
    cards: homes,
    w,
    wood,
    h,
    labels,
  }
}
