// Where everything in Paddock Builder goes (specs/stalls/w04-paddock-builder.md §2, specs/stalls/w04-fair-shops.md FR-03). One unit of the
// drawing is one dp, from the safe corner of the window. Four ways to stand: a low window has its cards beside the field; a high
// wide one has them under it, with Wangari at its left; an unfolded phone has all of that under it, and so has one held upright.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { FIELD, RULE, type Pen } from './rounds.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const fit = (w: number, h: number, safe: Edges): Fit => [
  w - safe.left - safe.right,
  h - safe.top - safe.bottom,
  0,
  0,
  0,
]

export type Way = 'side' | 'wide' | 'stack' | 'tall'
interface Frame {
  readonly way: Way
  /** All that a finger may reach. */
  readonly w: number
  readonly h: number
  readonly keeper: Place['keeper']
  readonly say: Place['say']
  readonly buttons: Readonly<Record<Name, Rect>>
  readonly forReal: Rect
  /** Where the field and its cards go, in any round. */
  readonly play: Rect
}
/** The top bar, the round grip, and what is kept clear round what a finger drags (FR-03). */
const BAR = 58
export const GRIP = 24
/** How far out of the corner the grip's middle is. */
export const OUT = 7
export const CLEAR = 8
const REACH = GRIP + OUT
const EDGE = 8
/** Over the field: the fence at the top of a paddock, and the label over that; and at its left: the number of yards. */
const [OVER, LABEL] = [19, 16]
const BESIDE = 26

function frame(v: View, shape: Shape): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const way: Way =
    shape === 'tall' ? 'tall' : shape === 'square' ? 'stack' : h < 560 ? 'side' : 'wide'
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const send = submitAt(W, H, safe, 54, 164)
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  const foot = submit.y + submit.h
  const small = w < 380
  // Both ways out of the round share the top bar between the game's own two buttons.
  const room = w - 124
  const realW = clamp(room * 0.4, 80, 108)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = 62 + (room - learnW - realW - 8) / 2
  const learnHow = rect(learnX, 5, learnW, 48)
  const forReal = rect(learnX + learnW + 8, 7, realW, 42)
  const next0 = small ? 126 : 150
  const less = small ? 108 : 118

  if (way === 'side') {
    const left = clamp(w * 0.18, 116, 190)
    const col = rect(w - EDGE - sideCol(w), 0, sideCol(w), h)
    const k = Math.min((h - BAR - 116) / 128, left / 78)
    const keeper = { x: left / 2, y: h - 5, k, phi: 0.45 }
    // One over the other, in the cards' own column: the field stays as it is.
    const next = rect(col.x + 2, foot - 54, col.w - 6, 54)
    return {
      way,
      w,
      h,
      keeper,
      say: {
        ...rect(6, BAR + 2, left - 4, h - 5 - 124 * k - BAR - 14),
        rows: 6,
        size: 17,
        least: 13,
        tail: 'down',
        to: { x: keeper.x, y: h - 5 - 122 * k },
      },
      buttons: { submit, learnHow, next, again: rect(next.x, next.y - 58, next.w, 48) },
      forReal,
      play: rect(left, BAR, w - EDGE - left, h - BAR - 4),
    }
  }
  const next = rect(w - 14 - next0, foot - 54, next0, 54)
  const again = rect(next.x - 10 - less, foot - 54, less, 54)
  const buttons = { submit, learnHow, next, again }
  if (way === 'wide') {
    const left = clamp(w * 0.17, 150, 230)
    const k = Math.min(left / 74, (h - BAR - 190) / 128)
    const keeper = { x: left / 2 + 4, y: h - 8, k, phi: 0.45 }
    return {
      way,
      w,
      h,
      keeper,
      say: {
        ...rect(10, h - 8 - 124 * k - 190, left - 6, 174),
        rows: 6,
        size: 21,
        least: 14,
        tail: 'down',
        to: { x: keeper.x, y: h - 8 - 122 * k },
      },
      buttons,
      forReal,
      play: rect(left, BAR, w - EDGE - left, h - BAR - 14),
    }
  }
  if (way === 'stack') {
    const x = 84
    const k = 2.2
    return {
      way,
      w,
      h,
      keeper: { x, y: h + 22 * k, k, phi: 0.45 },
      say: {
        ...rect(x + 30 * k, foot - 62, again.x - 12 - x - 30 * k, 66),
        rows: 3,
        size: 20,
        least: 14,
        tail: 'left',
        to: { x: x + 20 * k, y: foot - 50 },
      },
      buttons,
      forReal,
      play: rect(EDGE, BAR, w - 2 * EDGE, h - BAR - 4),
    }
  }
  const k = small ? 1.5 : 1.7
  const x = 26 * k
  return {
    way,
    w,
    h,
    keeper: { x, y: h + 36 * k, k, phi: 0.45 },
    say: {
      ...rect(x + 28 * k, foot - 54 - 10 - 56, w - 10 - x - 28 * k, 56),
      rows: 3,
      size: 18,
      least: 13,
      tail: 'left',
      to: { x: x + 20 * k, y: foot - 54 - 30 },
    },
    buttons,
    forReal,
    play: rect(EDGE, BAR, w - 2 * EDGE, h - BAR - 4),
  }
}
const sideCol = (w: number): number => clamp(w * 0.213, 174, 230)

export function place(v: View, shape: Shape): Place {
  const f = frame(v, shape)
  return {
    play: f.play,
    corner: rect(
      f.buttons.submit.x,
      f.buttons.submit.y,
      f.w - f.buttons.submit.x,
      f.h - f.buttons.submit.y,
    ),
    keeper: f.keeper,
    say: f.say,
    buttons: f.buttons,
    forReal: f.forReal,
    clears: true,
  }
}

/** The field: its corner, a square's side, and how many squares it has. */
export interface Field {
  readonly x: number
  readonly y: number
  readonly s: number
  readonly cols: number
  readonly rows: number
  /** PB-15: it stands up, and what is made in it with it. */
  readonly turned: boolean
}
/** Level 4's ground: from the hedge at `x` to the rule's end, `foot` its near edge, along which the rule lies. */
export interface Ground {
  readonly x: number
  readonly foot: number
  readonly s: number
}
export interface Plan {
  readonly way: Way
  readonly view: View
  readonly w: number
  readonly h: number
  readonly keeper: Place['keeper']
  readonly play: Rect
  readonly field: Field
  readonly wall: Rect | null
  /** "Each square is 1 yard by 1 yard": its right end, over the field's edge. A wall wide enough for it has it instead. */
  readonly label: Point
  readonly herds: readonly Rect[]
  readonly roll: Rect
  readonly ground: Ground
  readonly order: Rect
  readonly shelf: Rect
  readonly less: Rect
  readonly more: Rect
  readonly count: Rect
  /** The math of a result (PB-10). */
  readonly why: Rect
}
const NONE = rect(0, 0, 0, 0)

export function plan(at: Layout, p: Pen): Plan {
  const f = frame(at.view, at.shape)
  const { way, w, h, buttons } = f
  const { submit, again } = buttons
  // It is smaller while an open tool has some of it (SH-36).
  const play = at.play
  const two = p.job === 'two'
  const wallH = p.job === 'wall' ? (way === 'side' ? 27 : way === 'tall' ? 38 : 46) : 0
  // The barn's wall has the label on it, or where it is too narrow for that the label is under the field, clear of the grip.
  const under = wallH > 0 && (way === 'tall' || (way === 'side' && w < 850)) ? 24 : 0
  const over = wallH || OVER + LABEL
  const turned = way === 'tall' && p.job === 'plain'
  const [cols, rows] = turned ? [FIELD.h, FIELD.w] : [FIELD.w, FIELD.h]
  // Where the cards go, and what is left for the field.
  let info: Rect
  let free: Rect
  if (way === 'side') {
    const col = sideCol(w)
    info = rect(w - EDGE - col, BAR + 4, col, submit.y - 10 - BAR - 4)
    free = rect(play.x, BAR, info.x - CLEAR - play.x, h - BAR - 3)
  } else if (way === 'wide') {
    const high = clamp(h * 0.19, 120, 170)
    info = rect(play.x + 10, submit.y + submit.h - high, submit.x - 14 - play.x - 10, high)
    free = rect(play.x, BAR, w - EDGE - play.x, info.y - CLEAR - BAR)
  } else {
    const least = way === 'stack' ? 158 : p.job === 'plain' ? 128 : 160
    const low = Math.min(play.y + play.h, way === 'stack' ? submit.y - 14 : f.say.y - 10)
    const left = way === 'stack' ? f.keeper.x + 34 * f.keeper.k : EDGE
    const wide = Math.min((w - BESIDE - REACH - EDGE) / cols, 84)
    const s = Math.min(wide, (low - least - CLEAR - REACH - BAR - over - 2 - under) / rows)
    const end = BAR + over + 2 + s * rows + REACH + CLEAR + under
    // What is left over goes to the cards, as much as they can use, and then round the field.
    const most = way === 'stack' ? 216 : p.job === 'plain' ? 150 : 290
    const high = Math.min(low - end, most)
    info = rect(left, low - high, w - EDGE - left, high)
    free = rect(EDGE, BAR, w - 2 * EDGE, info.y - CLEAR - BAR)
  }
  const s = Math.min(
    (free.w - BESIDE - REACH) / cols,
    (free.h - over - 2 - REACH - under) / rows,
    84,
  )
  const spare = [free.w - BESIDE - REACH - s * cols, free.h - over - 2 - REACH - under - s * rows]
  const field: Field = {
    x: free.x + BESIDE + (spare[0] ?? 0) / 2,
    y: free.y + over + 2 + (spare[1] ?? 0) * (way === 'side' ? 0.4 : 0.5),
    s,
    cols,
    rows,
    turned,
  }

  // The cards.
  const gap = 8
  let herds: Rect[]
  let roll: Rect
  if (way === 'side') {
    const low = two ? 66 : 84
    roll = rect(info.x, info.y + info.h - low, info.w, low)
    const each = (info.h - low - gap * (two ? 2 : 1)) / (two ? 2 : 1)
    herds = p.herds.map((_, i) => rect(info.x, info.y + i * (each + gap), info.w, each))
  } else if (way === 'tall' && p.job !== 'plain') {
    const low = Math.min(94, info.h * 0.4)
    roll = rect(info.x, info.y + info.h - low, info.w, low)
    const each = (info.w - gap * (p.herds.length - 1)) / p.herds.length
    herds = p.herds.map((_, i) => rect(info.x + i * (each + gap), info.y, each, info.h - low - gap))
  } else {
    const wide = way === 'tall' ? Math.max(132, info.w * 0.37) : clamp(info.w * 0.3, 190, 280)
    roll = rect(info.x + info.w - wide, info.y, wide, info.h)
    const each = (info.w - wide - gap * p.herds.length) / p.herds.length
    herds = p.herds.map((_, i) => rect(info.x + i * (each + gap), info.y, each, info.h))
  }

  // Level 4.
  const [hedge, rule, step] = [50, 34, 52]
  let ground: Ground = { x: 0, foot: 0, s: 1 }
  let [order, shelf, less, more, count] = [NONE, NONE, NONE, NONE, NONE]
  if (p.job === 'sized') {
    let area = free
    if (way === 'side') {
      // The rule needs less room across than the field does, and the shelf more.
      const col = Math.max(sideCol(w), Math.min(290, w * 0.31))
      info = rect(w - EDGE - col, info.y, col, info.h)
      area = rect(free.x, free.y, info.x - CLEAR - free.x, free.h)
      const cut = clamp(info.h * 0.36, 78, 120)
      order = rect(info.x, info.y, info.w, cut)
      shelf = rect(info.x, info.y + cut + gap, info.w, info.h - cut - gap)
    } else if (way === 'tall') {
      const s1 = (free.w - hedge - REACH) / RULE
      const end = BAR + 8 + s1 * 12 + rule + step + 12
      const low = Math.min(play.y + play.h, f.say.y - 10)
      const high = Math.max(170, Math.min(low - end, 300))
      info = rect(EDGE, low - high, w - 2 * EDGE, high)
      area = rect(free.x, BAR, free.w, info.y - 6 - BAR)
      const cut = clamp(info.h * 0.34, 74, 100)
      order = rect(info.x, info.y, info.w, cut)
      shelf = rect(info.x, info.y + cut + gap, info.w, info.h - cut - gap)
    } else {
      const cut = info.w * 0.42
      order = rect(info.x, info.y, cut, info.h)
      shelf = rect(info.x + cut + gap, info.y, info.w - cut - gap, info.h)
    }
    const over1 = 16
    const s1 = Math.min(
      (area.w - hedge - REACH) / RULE,
      (area.h - over1 - rule - step - 6) / 12,
      44,
    )
    const [ex, ey] = [
      area.w - hedge - REACH - s1 * RULE,
      area.h - over1 - rule - step - 6 - s1 * p.side,
    ]
    ground = { x: area.x + hedge + ex / 2, foot: area.y + over1 + ey / 2 + s1 * p.side, s: s1 }
    const mid = ground.x + (RULE * s1) / 2
    const y = ground.foot + rule + 6
    count = rect(mid - 62, y, 124, 48)
    less = rect(count.x - 58, y, 50, 48)
    more = rect(count.x + count.w + 8, y, 50, 48)
  }
  const why =
    way === 'side'
      ? rect(info.x, info.y, info.w, again.y - 10 - info.y)
      : way === 'wide'
        ? rect(info.x, info.y, again.x - 16 - info.x, info.h)
        : info
  return {
    way,
    view: at.view,
    w,
    h,
    keeper: f.keeper,
    play,
    field,
    wall: p.job === 'wall' ? rect(field.x - 10, field.y - wallH, field.cols * s + 20, wallH) : null,
    label: {
      x: field.x + field.cols * s,
      y: under ? field.y + field.rows * s + REACH + CLEAR + 13 : field.y - OVER - 5,
    },
    herds,
    roll,
    ground,
    order,
    shelf,
    less,
    more,
    count,
    why,
  }
}
/** PB-01: the grip's middle, for a corner so many squares along and down. */
export const gripAt = (f: Field, cols: number, rows: number): Point => ({
  x: f.x + cols * f.s + OUT,
  y: f.y + rows * f.s + OUT,
})
/** PB-20: the middle fence's own. */
export const midGrip = (f: Field, mid: number, rows: number): Point => ({
  x: f.x + mid * f.s,
  y: f.y + (rows * f.s) / 2,
})
