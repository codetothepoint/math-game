// Where everything is in the Timber Lab, for any window (specs/stalls/w09-timber-lab.md §6, TL-40, TL-41): the shelf with its four
// places, the boards beside or under it, and where the counts come up when the days have gone by. All in the drawing's units.
import type { View } from '../../town-games/stage.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { besideTools, bigButtons, cornerOf, overTools, splitOf, type Split } from '../shop/split.ts'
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
  /** Units to one dp. */
  readonly dp: number
  /** All that the shelf and the boards have. */
  readonly area: Rect
  /** What the boards under the shelf have of its width. */
  readonly wait: number
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

export function frameOf(view: View, shape: Shape): Frame {
  const split = { ...splitOf(view, shape, { under: true }), dp: view.dp }
  const { whole, scene, board, buttons } = split
  const m = scene.x - whole.x
  const [left, right] = [scene.x, whole.x + whole.w - m]
  const [top, bottom] = [scene.y, whole.y + whole.h - 8]
  const { learnHow } = buttons
  const c = { ...cornerOf(view), foot: whole.y + cornerOf(view).foot }
  if (shape === 'wide' && whole.w >= 840) {
    const col = whole.w >= 900 ? 172 : 140
    const x = right - col
    const { submit, tools } = overTools({ x, w: col }, top, 58, c)
    const ends = bigButtons(learnHow, submit, rect((left + right) / 2 - 190, c.foot - 48, 380, 48))
    return {
      ...split,
      mode: 'wide',
      clears: true,
      area: rect(left, top, right - left, bottom - top),
      wait: x - 14 - left,
      tools,
      buttons: ends,
    }
  }
  if (shape === 'wide') {
    // In the lowest window of all the boards' own row ends at the tools, and what is over it goes on to a narrower Submit.
    const lowest = whole.w < 500
    const col = lowest ? 78 : clamp(whole.w * 0.17, c.wide, 140)
    const x = right - col
    // The way to the real world, where there is no room for it along the top, at the top of the column.
    const own = split.forReal.y > board.y + board.h / 2
    const { submit, tools } = overTools({ x, w: col }, top, bottom - top > 260 ? 58 : 50, c)
    const w = x - (lowest ? 4 : 10) - left
    const wait = lowest ? tools.x - 3 - left : w
    return {
      ...split,
      mode: 'low',
      forReal: own ? rect(x, top, col, 44) : split.forReal,
      area: rect(left, top, w, bottom - top),
      wait,
      tools,
      // The tools aren't there beside a result, and Again has their place.
      buttons: { learnHow, submit, next: submit, again: { ...tools, x, w: col } },
    }
  }
  // Upright: one row of buttons at the foot of the window.
  const deep = whole.h < 600 ? 50 : 58
  const y = c.foot - deep
  const strip = rect(left, y, right - left, deep)
  const { submit, tools } = besideTools(strip, c)
  const area = rect(left, top, strip.w, y - 10 - top)
  return {
    ...split,
    mode: shape === 'square' ? 'flat' : 'column',
    area,
    wait: area.w,
    tools,
    buttons: bigButtons(learnHow, submit, strip),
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
  /** What to do with them, and which way the shelf is. */
  readonly hint: (Point & { readonly way: 'up' | 'over' }) | null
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
/** A line over the boards that aren't on the shelf yet. */
const HINT = 20
/** Letters at the ends of the shelf. */
export const ENDS = 15

/** A label that leaves the wood enough, and the wood no higher than it need be. */
function boardOf(
  round: Round,
  w: number,
  most: number,
  { letters, tall }: { readonly letters: number; readonly tall: number },
): { labels: Labels; wood: number; h: number } {
  const least = clamp(most * 0.42, 22, 70)
  const labels =
    labelsFor(round, w, most - SEAM - least, letters) ??
    labelsFor(round, w, most - SEAM - 17, letters) ??
    labelsFor(round, w, Infinity, letters)
  if (!labels) throw new Error(`no room for a rule: ${round.id} in ${w.toFixed(0)}`)
  const wood = Math.max(16, Math.min(most - SEAM - labels.h, w * tall))
  return { labels, wood, h: wood + SEAM + labels.h }
}
export const planOf = (frame: Frame, round: Round): Plan =>
  frame.mode === 'column' ? standing(frame, round) : across(frame, round)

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
  const roomy = (area.h - fixed) / 2 > 190
  const boards = (more: number): ReturnType<typeof boardOf> =>
    boardOf(round, w, (area.h - fixed - more) / 2, {
      letters: roomy ? 22 : 19,
      tall: roomy ? 0.9 : 0.42,
    })
  // What to do with them has its line over them, unless that would leave the rules less room, or too little wood for the spots.
  const [full, less] = [boards(0), boards(HINT)]
  const { labels, wood, h } = less.wood >= 40 && less.labels.less <= full.labels.less ? less : full
  const spare = area.h - fixed - 2 * h
  const y = area.y + pad + head
  const places = [0, 1, 2, 3].map((k) =>
    rect(area.x + pad + side + k * (cell + gap), y, cell, h + 2 * s),
  )
  const shelf = rect(area.x, area.y, area.w, 2 * (pad + s) + head + h)
  const hint = spare >= HINT - 0.01
  // What height is left over is shared out round the boards.
  const more = Math.max(0, spare - (hint ? HINT : 0))
  const from = shelf.y + shelf.h + between + (hint ? HINT : 0) + more * (roomy ? 0.5 : 0.35)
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
    hint: hint ? { x: x0 + 2, y: from - 14, way: 'up' } : null,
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
  const letters = most > 170 ? 22 : 19
  const { labels, wood, h } = boardOf(round, w, most, { letters, tall: 0.62 })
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
    // Beside the name of the shelf's first end.
    hint: { x: x + 2, y: top + pad + head / 2 - 1, way: 'over' },
    cards: homes,
    w,
    wood,
    h,
    labels,
  }
}
