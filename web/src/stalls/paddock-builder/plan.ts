// Where everything in Paddock Builder goes (specs/stalls/w04-paddock-builder.md §2, specs/stalls/w04-fair-shops.md FR-03). One unit of the
// drawing is one dp, from the safe corner of the window. Four ways to stand: a low window has its cards beside the field; a high
// wide one has them under it, with Wangari at its left; an unfolded phone has all of that under it, and so has one held upright.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { plateTop } from './fence.ts'
import { allowed, FIELD, RULE, type Pen } from './rounds.ts'
import { extraOf } from './words.ts'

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
  /** PB-07: one of the smallest phones, where the field comes first. */
  readonly small: boolean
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
/** How far out of the corner the grip's middle is, and at level 5, where the middle fence has one as well, how far to the right. */
export const OUT = 7
const OUT_2 = 18
/** PB-20: how far under the paddock the middle fence's own grip hangs, clear of the grass. */
const HANG = 29
export const CLEAR = 8
const REACH = GRIP + OUT
const EDGE = 8
/** Over the field: the fence at the top of a paddock, and the label over that; and at its left: the number of yards. */
const [OVER, LABEL] = [19, 16]
/** "Each square is 1 yard by 1 yard", with the square before it. */
export const KEY = { w: 214, up: 13, down: 5 } as const
const BESIDE = 27
/** At level 5 there may be a face as well. */
const BESIDE_2 = 35
/** How big the letters on the fence are. */
export const lettersOf = (s: number): number => clamp(s * 0.36, 14, 19)
/** PB-20: how far the faces go up over the field. */
const facesUp = (s: number): number => plateTop(s, lettersOf(s))
/** Level 4: the hedge with its length at its left, and under them the end of the rule. */
export const HEDGE = 72

function frame(v: View, shape: Shape): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const way: Way =
    shape === 'tall' ? 'tall' : shape === 'square' ? 'stack' : h < 560 ? 'side' : 'wide'
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const send = submitAt(W, H, safe, 54, 164)
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  const foot = submit.y + submit.h
  const slim = w < 380
  const [across, high] = [w - safe.left, h - safe.top]
  const small = way === 'side' ? across < 700 || high < 380 : way === 'tall' && high < 700
  // Both ways out of the round share the top bar between the game's own two buttons.
  const room = w - 124
  const realW = clamp(room * 0.4, 80, 108)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = 62 + (room - learnW - realW - 8) / 2
  const learnHow = rect(learnX, 5, learnW, 48)
  const forReal = rect(learnX + learnW + 8, 7, realW, 42)
  const next0 = slim ? 126 : 150
  const less = way === 'tall' ? 108 : 118

  if (way === 'side') {
    const left = clamp(w * 0.18, 116, 190)
    const col = rect(w - EDGE - sideCol(w), 0, sideCol(w), h)
    const roomy = Math.min((h - BAR - 116) / 128, left / 78)
    // There what she says may take seven short rows.
    const k = small ? Math.min(roomy, (h - BAR - 154) / 124) : roomy
    const keeper = { x: left / 2, y: h - 5, k, phi: 0.45 }
    // One over the other, in the cards' own column: the field stays as it is.
    const next = rect(col.x + 2, foot - 54, col.w - 6, 54)
    const half = (next.w - 6) / 2
    return {
      way,
      small,
      w,
      h,
      keeper,
      say: {
        ...rect(5, BAR + 2, left - 17, h - 5 - 124 * k - BAR - 14),
        rows: 6,
        size: 17,
        least: 13,
        tail: 'down',
        to: { x: keeper.x, y: h - 5 - 122 * k },
      },
      // Where the math needs that room they are beside each other.
      buttons: small
        ? {
            submit,
            learnHow,
            again: rect(next.x, next.y, half + 2, 54),
            next: rect(next.x + half + 8, next.y, half - 2, 54),
          }
        : { submit, learnHow, next, again: rect(next.x, next.y - 58, next.w, 48) },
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
      small,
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
      small,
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
  const k = slim ? 1.5 : 1.7
  const x = 34.5 * k
  return {
    way,
    small,
    w,
    h,
    keeper: { x, y: h + 40 * k, k, phi: 0.45 },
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
const sideCol = (w: number): number => clamp(w * 0.238, 174, 240)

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
  /** How far out of a paddock's corner the middle of its grip is. */
  readonly out: number
}
/** Level 4's ground: from the hedge at `x` to the rule's end, `foot` its near edge, along which the rule lies. */
export interface Ground {
  readonly x: number
  readonly foot: number
  readonly s: number
}
export interface Plan {
  readonly way: Way
  readonly small: boolean
  readonly view: View
  readonly w: number
  readonly h: number
  readonly keeper: Place['keeper']
  readonly play: Rect
  readonly field: Field
  readonly wall: Rect | null
  /** "Each square is 1 yard by 1 yard": its right end, over the field's edge, or under it where the barn is over it. */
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
/** PB-07: the roll's card where it is only a line or two high. */
const LINE = 46

export function plan(at: Layout, p: Pen): Plan {
  const f = frame(at.view, at.shape)
  const { way, small, w, h, buttons } = f
  const { submit, again } = buttons
  // An open notepad lies over all of this, and nothing makes way for it.
  const { play } = f
  const two = p.job === 'two'
  const wallH =
    p.job === 'wall'
      ? way === 'side'
        ? clamp(h * 0.125, 36, 52)
        : small
          ? 44
          : way === 'tall'
            ? 66
            : 82
      : 0
  const over =
    wallH || LABEL + (two ? 2 + facesUp(way === 'side' ? 40 : way === 'tall' ? 27 : 84) : OVER)
  // How far the grips come out of a paddock, to the right and down.
  const out = two ? OUT_2 : OUT
  const left = two ? BESIDE_2 : BESIDE
  const [right, down] = [GRIP + out, two ? GRIP + HANG : REACH]
  const turned = way === 'tall' && !small && p.job === 'plain'
  const [cols, rows] = turned ? [FIELD.h, FIELD.w] : [FIELD.w, FIELD.h]
  // Where the cards go, and what is left for the field. By the barn there may be the label under it as well, further down than any grip.
  const lay = (under: number): readonly [Rect, Rect, number] => {
    let info: Rect
    let free: Rect
    if (way === 'side') {
      // A field for two is a little smaller, and its cards say more.
      const col = two ? clamp(w * 0.271, 174, 262) : sideCol(w)
      info = rect(w - EDGE - col, BAR + 4, col, submit.y - 10 - BAR - 4)
      free = rect(play.x, BAR, info.x - CLEAR - play.x, h - BAR - 3)
    } else if (way === 'wide') {
      const high = clamp(h * 0.19, 120, 170)
      info = rect(play.x + 10, submit.y + submit.h - high, submit.x - 14 - play.x - 10, high)
      free = rect(play.x, BAR, w - EDGE - play.x, info.y - CLEAR - BAR)
    } else {
      const more = extraOf(p) ? 18 : 0
      const least = small
        ? (two ? 78 + 8 + LINE : 94) + more
        : way === 'stack'
          ? 158
          : (p.job === 'plain' ? 128 : two ? 196 : 160) + more
      const low = Math.min(play.y + play.h, f.say.y - 12)
      const from = way === 'stack' ? f.keeper.x + 34 * f.keeper.k : EDGE
      const wide = Math.min((w - left - right - EDGE) / cols, 84)
      const s = Math.min(wide, (low - least - CLEAR - down - BAR - over - 2 - under) / rows)
      const end = BAR + over + 2 + s * rows + down + CLEAR + under
      // What is left over goes to the cards, as much as they can use, and then round the field.
      const most = way === 'stack' ? 216 : p.job === 'plain' || (small && !two) ? 150 + more : 290
      const high = Math.min(low - end, most)
      info = rect(from, low - high, w - EDGE - from, high)
      free = rect(EDGE, BAR, w - 2 * EDGE, info.y - CLEAR - BAR)
    }
    const s = Math.min(
      (free.w - left - right) / cols,
      (free.h - over - 2 - down - under) / rows,
      84,
    )
    return [info, free, s]
  }
  let under = 0
  let drop = 0
  let [info, free, s] = lay(under)
  // The lower the label has to be, the smaller the field may get, and then the label may have to be a little lower again.
  for (let i = 0; wallH && i < 4; i++) {
    drop = keyDrop(p, s)
    under = Math.max(under, drop + KEY.up + KEY.down - down)
    ;[info, free, s] = lay(under)
  }
  const spare = [free.w - left - right - s * cols, free.h - over - 2 - down - under - s * rows]
  const field: Field = {
    x: free.x + left + (spare[0] ?? 0) / 2,
    y: free.y + over + 2 + (spare[1] ?? 0) * (way === 'side' ? 0.4 : 0.5),
    s,
    cols,
    rows,
    turned,
    out,
  }

  // The cards.
  const gap = 8
  let herds: Rect[]
  let roll: Rect
  if (way === 'side') {
    const low = two ? 90 : 84
    roll = rect(info.x, info.y + info.h - low, info.w, low)
    const each = (info.h - low - gap * (two ? 2 : 1)) / (two ? 2 : 1)
    herds = p.herds.map((_, i) => rect(info.x, info.y + i * (each + gap), info.w, each))
  } else if (way === 'tall' && (small ? two : p.job !== 'plain')) {
    const low = small ? LINE : Math.min(94, info.h * 0.4)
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
  const [hedge, rule, step] = [HEDGE, 34, 58]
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
      const end = BAR + 8 + s1 * (small ? p.side : 12) + rule + step + 12
      const low = Math.min(play.y + play.h, f.say.y - 10)
      const high = Math.max(small ? 158 : 170, Math.min(low - end, 300))
      info = rect(EDGE, low - high, w - 2 * EDGE, high)
      area = rect(free.x, BAR, free.w, info.y - 6 - BAR)
      const cut = small && info.h < 220 ? 46 : clamp(info.h * 0.34, 74, 100)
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
      (area.h - over1 - rule - step - 6) / (small ? p.side : 12),
      44,
    )
    const ex = area.w - hedge - REACH - s1 * RULE
    // In the middle of its room, with its fence.
    const slack = area.h - over1 - rule - step - 6 - s1 * p.side
    const top = area.y + over1 + slack / 2
    ground = { x: area.x + hedge + ex / 2, foot: top + s1 * p.side, s: s1 }
    // The two buttons keep off the cards.
    const mid = small
      ? clamp(ground.x + (RULE * s1) / 2, area.x + 122, area.x + area.w - 122)
      : ground.x + (RULE * s1) / 2
    const y = ground.foot + rule + 6
    count = rect(mid - 62, y, 124, 54)
    less = rect(count.x - 58, y + 1, 50, 50)
    more = rect(count.x + count.w + 8, y + 1, 50, 50)
  }
  const why =
    way === 'side'
      ? rect(info.x, info.y, info.w, again.y - 10 - info.y)
      : way === 'wide'
        ? rect(info.x, info.y, again.x - 16 - info.x, info.h)
        : info
  return {
    way,
    small,
    view: at.view,
    w,
    h,
    keeper: f.keeper,
    play,
    field,
    wall: p.job === 'wall' ? rect(field.x - 10, field.y - wallH, field.cols * s + 20, wallH) : null,
    label: {
      x: field.x + field.cols * s,
      y: !wallH
        ? field.y - (two ? facesUp(s) + 6 : OVER + 5)
        : field.y + field.rows * s + drop + KEY.up,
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
/**
 * PB-18: how far under the field's edge the label is, at its right. By the barn a paddock that goes far to the right isn't deep, so in many
 * rounds no grip ever comes near there.
 */
function keyDrop(p: Pen, s: number): number {
  // Held on past what the fence allows, a grip goes half a yard further.
  const by = OUT + GRIP + Math.max(CLEAR, s / 2 + 5)
  let drop = 6
  for (let c = 1; c <= FIELD.w; c++)
    for (let r = 1; r <= FIELD.h; r++)
      if (allowed(p, c, r) && c * s + by > FIELD.w * s - KEY.w)
        drop = Math.max(drop, r * s + Math.min(by, r < FIELD.h ? by : REACH + CLEAR) - FIELD.h * s)
  return drop
}
/** PB-01: the grip's middle, for a corner so many squares along and down. */
export const gripAt = (f: Field, cols: number, rows: number): Point => ({
  x: f.x + cols * f.s + f.out,
  y: f.y + rows * f.s + OUT,
})
/** PB-20: the middle fence's own, at its end and under the grass. */
export const midGrip = (f: Field, mid: number, rows: number): Point => ({
  x: f.x + mid * f.s,
  y: f.y + rows * f.s + HANG,
})
