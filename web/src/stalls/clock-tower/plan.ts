// Where everything in Clock Tower goes (specs/stalls/w04-clock-tower.md §2 and §3, specs/stalls/w04-octus-shops.md §5): while the
// player works the face has the height of the window; while the clock runs the view steps back, and the little house over it has.
import { lerp, type Point, type View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { spot } from './face.ts'
import { LOFT } from './loft.ts'
import { ROUNDS, type Job } from './rounds.ts'

const BAR = 58
const COLUMN = 232
const BAND: Readonly<Record<Shape, number>> = { wide: 0, square: 236, tall: 256 }
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** The frame's things. As in every shop, but that a wide window's Learn how is over the card, out of the clock's way. */
export function place(v: View, shape: Shape): Place {
  const { dp, safe } = v
  const [l, r, t, b] = [
    v.left + safe.left * dp,
    v.right - safe.right * dp,
    v.top + safe.top * dp,
    v.bottom - safe.bottom * dp,
  ]
  const wide = shape === 'wide'
  const narrow = r - l < 700 * dp
  const [right, y, h] = [r - 14 * dp, b - 68 * dp, 54 * dp]
  // A small window's buttons leave the keeper's face free, or the clock.
  const small = wide ? (narrow ? 0.72 : 1) : r - l < 380 * dp ? 0.84 : 1
  const [big, less] = [150 * dp * small, 118 * dp * small]
  // For real? is beside Learn how, which gives it some of its room where there is little (TS-57).
  const room = r - l - 124 * dp
  const real = wide ? (narrow ? 84 : 100) * dp : Math.max(84 * dp, Math.min(108 * dp, room * 0.4))
  const learn = wide ? (narrow ? 122 : 156) * dp : Math.min(156 * dp, room - real - 8 * dp)
  const learnX = wide ? r - 68 * dp - learn : (l + r - learn - real - 8 * dp) / 2
  const forReal = rect(
    wide ? learnX - 8 * dp - real : learnX + learn + 8 * dp,
    t + 7 * dp,
    real,
    42 * dp,
  )
  // The notepad has the corner, and Submit is at its left (TS-59).
  // On the lowest phones it is no wider than it has to be, for the cog's place right beside it.
  const reach = wide && narrow ? 160 : 164
  const send = submitAt((v.right - v.left) / dp, (v.bottom - v.top) / dp, safe, 54, reach)
  const buttons: Record<Name, Rect> = {
    submit: rect(v.left + send.x * dp, v.top + send.y * dp, send.w * dp, h),
    next: rect(right - big, y, big, h),
    again: rect(right - big - 12 * dp - less, y, less, h),
    learnHow: rect(learnX, t + 5 * dp, learn, 48 * dp),
  }
  const corner = rect(r - 178 * dp, b - 78 * dp, 178 * dp, 78 * dp)
  if (wide) {
    const k = 2.7
    const keeper = { x: l + 112, y: b - 8, k, phi: 0.5 }
    const top = t + BAR * dp
    return {
      play: rect(l + COLUMN, t + 6 * dp, r - 12 - l - COLUMN, b - 9 - t - 6 * dp),
      corner,
      keeper,
      say: {
        ...rect(l + 10, top, COLUMN - 14, keeper.y - 112 * k - top - 12 * dp),
        rows: 6,
        size: Math.max(18 * dp, 24),
        least: 13 * dp,
        tail: 'down',
        to: { x: keeper.x, y: keeper.y - 108 * k },
      },
      buttons,
      forReal,
    }
  }
  const band = BAND[shape]
  const k = shape === 'tall' ? 2.55 : 2.9
  const x = l + (shape === 'tall' ? 84 : 112)
  const low = v.bottom - band
  const from = x + 40 * k
  return {
    play: rect(l + 12, t + (BAR + 2) * dp, r - l - 24, low - t - (BAR + 2) * dp),
    corner,
    keeper: { x, y: v.bottom + 38 * k, k, phi: 0.5 },
    say: {
      ...rect(from, low + 8, r - 12 * dp - from, Math.min(130, y - 4 * dp - low - 14)),
      rows: 3,
      size: Math.max(20 * dp, 28),
      least: 13 * dp,
      tail: 'left',
      to: { x: x + 30 * k, y: low + 74 },
    },
    buttons,
    forReal,
  }
}

/** The clock as it stands: its face, the house over it and the axle at its foot. */
export interface Clock {
  readonly x: number
  readonly y: number
  readonly r: number
  /** The house: its ledge's middle, and its size. */
  readonly ledge: Point
  readonly k: number
  readonly axle: Point & { readonly r: number }
}
export interface Plan {
  readonly shape: Shape
  readonly view: View
  readonly dp: number
  /** The smallest letters there may be (SH-31). */
  readonly least: number
  readonly play: Rect
  /** While the player works, and while the clock runs. */
  readonly near: Clock
  readonly far: Clock
  readonly card: Rect
  readonly after: Rect
  readonly rack: Rect
  readonly slots: readonly Rect[]
  /** How big a cog is on the rack. */
  readonly cog: number
  readonly board: Rect
  readonly boardAfter: Rect
  /** The round window in the wall: the moon is in it at night. */
  readonly pane: Point & { readonly r: number }
  /** How wide a nest is. */
  readonly nest: number
}
export const mix = (a: Rect, b: Rect, t: number): Rect =>
  rect(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.w, b.w, t), lerp(a.h, b.h, t))
export const between = (a: Clock, b: Clock, t: number): Clock => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  r: lerp(a.r, b.r, t),
  ledge: { x: lerp(a.ledge.x, b.ledge.x, t), y: lerp(a.ledge.y, b.ledge.y, t) },
  k: lerp(a.k, b.k, t),
  axle: {
    x: lerp(a.axle.x, b.axle.x, t),
    y: lerp(a.axle.y, b.axle.y, t),
    r: lerp(a.axle.r, b.axle.r, t),
  },
})
/** Where a minute's nest is: on the rim, and a little out of it. */
export const nestAt = (c: Clock, at: number): Point => {
  const [x, y] = spot(at, c.r * 1.03)
  return { x: c.x + x, y: c.y + y }
}
/** The cogs in as few rows as leave them biggest. */
function slotsIn(r: Rect, many: number): { slots: Rect[]; size: number } {
  const ways = [1, 2, many].map((rows) => {
    const cols = Math.ceil(many / rows)
    const [w, h] = [r.w / cols, r.h / rows]
    return { rows, cols, w, h, size: Math.min(w * 0.46, h * 0.46, 82) }
  })
  const best = ways.reduce((a, b) => (b.size > a.size + 0.5 ? b : a))
  return {
    size: best.size,
    slots: Array.from({ length: many }, (_, i) =>
      rect(
        r.x + (i % best.cols) * best.w,
        r.y + Math.floor(i / best.cols) * best.h,
        best.w,
        best.h,
      ),
    ),
  }
}
/** How far the ledge is over the rim, and the house's height over that. */
const DIP = 9
const over = (k: number): number => (LOFT.h + DIP) * k

/** The window is part of the room, so it is where the first round has it whatever is played. */
function paneOf(at: Layout, job: Job): Plan['pane'] | null {
  const first = ROUNDS.pool(1)[0]
  return first && job.kind !== 'ring' ? plan(at, first).pane : null
}
export function plan(at: Layout, job: Job): Plan {
  const { play, view, shape, corner } = at
  const { dp } = view
  const least = 13.2 * dp
  const wide = shape === 'wide'
  const tall = shape === 'tall'
  const nests = job.kind === 'nests'
  const meet = job.kind === 'meet'
  const low = play.y + play.h
  const right = play.x + play.w
  const clock = (
    x: number,
    foot: number,
    r: number,
    k: number,
    way: number,
    part = 0.225,
    out = 1.12,
  ): Clock => {
    const y = foot - r
    const q = r * part
    const far = r + q * out
    return {
      x,
      y,
      r,
      ledge: { x, y: y - r - DIP * k },
      k,
      axle: { x: x + Math.cos(way) * far, y: y + Math.sin(way) * far, r: q },
    }
  }
  const nestW = Math.max(48 * dp, Math.min(84, play.h * 0.13))
  const under = nests ? nestW * 0.42 : 0
  const beside = nests ? nestW * 0.52 : 0
  const four = job.kind === 'ring' ? job.rack.length : 1
  const top = wide ? view.top + (view.safe.top + 60) * dp : play.y

  if (!tall) {
    const least0 = shape === 'square' ? 376 : 430
    const k0 = 0.78
    const r = Math.min(
      (play.h - under - over(k0)) / 2,
      (play.w - least0 - 34 - beside * 2) / 2,
      320,
    )
    const spare = play.w - least0 - 34 - 2 * (r + beside)
    const pw = Math.min(620, least0 + spare)
    const px = right - pw
    const x = play.x + beside + r + 6 + Math.max(0, play.w - pw - 2 * (r + beside) - 30) / 2
    const free = Math.max(0, play.h - under - 2 * r - over(k0))
    // A bigger house where there is height to spare.
    const kn = Math.min(1.25, k0 + (free * 0.6) / LOFT.h)
    const near = clock(
      x,
      low - under - (free - (kn - k0) * LOFT.h) * 0.4,
      r,
      kn,
      0.66,
      0.225,
      nests ? 1.85 : 1.12,
    )
    // The view steps back until the house is as wide as there is room for.
    // Where the card is narrow it takes some of the clock's room, for bigger numbers. Level 4's clock stays where it is.
    const aw = nests ? pw : Math.max(pw, Math.min(play.w * 0.575, 560))
    const ax = right - aw
    const fx = aw > pw ? (play.x + ax - 8) / 2 : x
    const half = Math.min(fx - play.x + 14, ax - fx - 8)
    const k1 = clamp(Math.min((half * 2) / LOFT.w, (play.h * 0.45) / LOFT.h), kn, 2.7)
    // The flag stands out from the rim.
    const r1 = Math.min(r * 0.92, (play.h - under * 0.8 - over(k1)) / 2, half - (meet ? 36 : 0))
    const free1 = Math.max(0, play.h - under * 0.8 - 2 * r1 - over(k1))
    const far = nests ? near : clock(fx, low - under * 0.8 - free1 * 0.4, r1, k1, 0.72, 0.28)
    const bench = wide ? corner.y - 6 : low
    const line = wide ? 78 : 74
    const boardX = Math.max(px, near.axle.x + near.axle.r + 12)
    // In a small window there is no room for the board beside Submit, and in a high one there is more over it.
    const high = play.h > play.w * 0.7
    const enough = high ? 230 : 130
    const tight = wide && !meet && corner.x - 8 - boardX < enough * dp
    const board = tight
      ? rect(Math.max(px, boardX), corner.y - 72, right - Math.max(px, boardX), 64)
      : wide
        ? rect(boardX, low - line - 6, corner.x - 8 - boardX, line)
        : rect(boardX, low - line - 6, right - boardX, line)
    const cardH = meet
      ? Math.min(pw > 520 ? 252 : 340, (bench - top) * 0.66)
      : wide
        ? clamp((bench - top) * 0.44, 132, 190)
        : 138
    const card = rect(px, top, pw, cardH)
    const rackY = top + cardH + 12
    // It ends over the axle, which reaches out under it.
    const rackEnd = Math.min(
      bench,
      meet ? low : board.y - 12,
      meet ? low : near.axle.y - near.axle.r - 8,
    )
    const rack = rect(px, rackY, pw, rackEnd - rackY)
    const { slots, size } = slotsIn(rect(rack.x + 8, rack.y + 10, rack.w - 16, rack.h - 14), four)
    const farX = far.axle.x + far.axle.r + 12
    // Again takes the room beside Next. Where that leaves too little for the board, it goes over them.
    const stop = wide ? right - 300 * dp : right
    const up = wide && !meet && stop - farX < (high ? 330 : 170)
    const ends = up ? corner.y - 102 : wide ? bench : meet ? low : board.y - 12
    const most = job.kind === 'ring' ? clamp(aw * 0.64, 250, 400) : 420
    return {
      shape,
      view,
      dp,
      least,
      play,
      near,
      far,
      card,
      after: rect(ax, top, aw, Math.min(most, ends - top)),
      rack,
      slots,
      cog: size,
      board,
      boardAfter: up
        ? rect(Math.max(px, farX), corner.y - 90, right - Math.max(px, farX), 78)
        : wide
          ? rect(farX, low - 90, stop - farX, 84)
          : { ...board, x: farX, w: right - farX },
      nest: nestW,
      pane: paneOf(at, job) ?? {
        x: Math.min(px - 46, (near.x + (LOFT.w * kn) / 2 + px) / 2 + 6),
        y: wide ? view.top + 74 : near.ledge.y - 60,
        r: 36,
      },
    }
  }
  // A phone held upright: the card, the clock, the board and the rack, one under the other.
  const cardH = meet ? 220 : 138
  const line = 62
  const k0 = 0.8
  const rackH = nests || meet ? 124 : 132
  const boardH = meet ? 0 : line + 8
  const room = play.h - cardH - boardH - rackH - 8 - under - over(k0)
  const r = Math.min(room / 2, play.w / 2 - 14 - beside)
  const free = Math.max(0, room - 2 * r)
  const x = play.x + play.w / 2
  const rack = rect(play.x, low - rackH, play.w, rackH)
  const board = rect(play.x, rack.y - line - 6, play.w * 0.72, line)
  const kn = Math.min(1.1, k0 + (free * 0.6) / LOFT.h)
  const spare = free - (kn - k0) * LOFT.h
  const upright = clock(x, (meet ? rack.y : board.y) - 6 - under - spare * 0.4, r, kn, 0.86)
  // At level 4 its place is among the nests, so it is under them, beside the board.
  const small = 42
  const near: Clock = nests
    ? { ...upright, axle: { x: play.x + play.w - small - 10, y: board.y + 18, r: small } }
    : upright
  const { slots, size } = slotsIn(rect(rack.x + 6, rack.y + 4, rack.w - 12, rack.h - 8), four)
  const afterH = clamp(play.h * 0.31, 236, 330)
  const k1 = clamp(Math.min((play.w - 10) / LOFT.w, ((play.h - afterH) * 0.42) / LOFT.h), kn, 2.6)
  const below = low - line - 14 - under
  const r1 = Math.min(r, (below - play.y - afterH - 12 - over(k1)) / 2)
  // Level 4's clock stays as big as it is, for its nests: it goes down into the room that the owl's perch had.
  const deep = rackH + 2
  const far: Clock = nests
    ? {
        ...near,
        y: near.y + deep,
        ledge: { x: near.ledge.x, y: near.ledge.y + deep },
        axle: { ...near.axle, y: near.axle.y + deep },
      }
    : clock(x, below, r1, k1, 0.86, 0.26)
  return {
    shape,
    view,
    dp,
    least,
    play,
    near,
    far,
    card: rect(play.x, play.y, play.w, cardH),
    after: rect(play.x, play.y, play.w, nests ? cardH + deep - 2 : afterH),
    rack,
    slots,
    cog: size,
    board: { ...board, w: Math.min(board.w, near.axle.x - near.axle.r - 12 - board.x) },
    boardAfter: rect(play.x, low - line - 4, far.axle.x - far.axle.r - 12 - play.x, line),
    nest: nestW,
    // In the corner that the face leaves, under every level's card.
    pane: paneOf(at, job) ?? {
      x: right - 42,
      y: near.y - Math.sqrt(Math.max(0, (r + 42) ** 2 - (right - 42 - x) ** 2)),
      r: 36,
    },
  }
}
