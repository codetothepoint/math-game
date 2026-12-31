// Where everything is in Science Fair, for any window (specs/stalls/w04-science-fair.md §2, w04-fair-shops.md FR-03): in a low, wide
// window the ribbons are at the left, the plants, the ruler and the line plot in the middle, and the ledger and its buttons at the
// right. In the others the plants are on top. What is dragged goes from one part to the one beside it, over nothing else.
// All in the drawing's units, which are dp but in a window bigger or smaller than the ones it was designed in.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect } from '../shop/kind.ts'
import type { Fair } from './rounds.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const inset = (r: Rect, x: number, y = x): Rect =>
  rect(r.x + x, r.y + y, r.w - 2 * x, r.h - 2 * y)
export const right = (r: Rect): number => r.x + r.w
export const foot = (r: Rect): number => r.y + r.h
export const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

export type Set = 'row' | 'square' | 'tall'
/** What each arrangement was designed in. Smaller windows have it smaller. */
const SIZE: Readonly<Record<Set, readonly [w: number, h: number]>> = {
  row: [900, 392],
  square: [816, 816],
  tall: [360, 776],
}
export const setOf = (w: number, h: number): Set =>
  h < 560 && w > h * 1.25 ? 'row' : w < 600 && h > w * 1.25 ? 'tall' : 'square'
/** How big everything would be drawn, to fill a window as it was designed to. */
function sized(w: number, h: number, safe: Edges): number {
  const [a, b] = SIZE[setOf(w, h)]
  return Math.min((w - safe.left - safe.right) / a, (h - safe.top - safe.bottom) / b)
}
/** SN-07: on the smallest phones it would be too small for a finger. It is no smaller than this there, and stands closer together. */
const SMALLEST = 0.825
const isSmall = (w: number, h: number, safe: Edges): boolean =>
  setOf(w, h) !== 'square' && sized(w, h, safe) < SMALLEST
export function fit(w: number, h: number, safe: Edges): Fit {
  const [W, H] = [w - safe.left - safe.right, h - safe.top - safe.bottom]
  const k = isSmall(w, h, safe) ? SMALLEST : sized(w, h, safe)
  return [W / k, H / k, 0, 0, 0]
}

/** What is the same in every round. */
interface Frame extends Place {
  readonly set: Set
  /** SN-07. */
  readonly small: boolean
  /** All of the window that is safe to use. */
  readonly whole: Rect
  /** The plants and the ruler, or the line plot. */
  readonly scene: Rect
  /** The ribbons' cards; at level 5 the goat. */
  readonly prizes: Rect
  readonly ledger: Rect
  readonly pad: Rect
  /** The ledger and the buttons together: the letters' tray, in the Line plot view. */
  readonly tray: Rect
  /** The scene once the pad has gone, for what came of it. */
  readonly after: Rect
  readonly forReal: Rect
}
/** The height of the two rows of buttons, each with its name over it, and where the whole inches have theirs beside them. */
const PAD = 134
const LOW = 116
/** `sums`: totals are written, of up to 6 inches (level 5). Elsewhere there are only as many as the ruler has, and the ledger has more room. */
export function frameOf(v: View, sums = false): Frame {
  const { dp, safe } = v
  const [ww, wh] = [(v.right - v.left) / dp, (v.bottom - v.top) / dp]
  const set = setOf(ww, wh)
  const [x0, y0] = [v.left + safe.left * dp, v.top + safe.top * dp]
  const W = v.right - v.left - (safe.left + safe.right) * dp
  const H = v.bottom - v.top - (safe.top + safe.bottom) * dp
  const bar = 60 * dp
  /** The big buttons are as high as a finger in the smallest windows too. */
  const tall = Math.max(48, 48 * dp)
  // The notepad's corner is the game's own, and as big on every screen.
  const send = submitAt(ww, wh, safe, tall / dp, set === 'tall' ? 172 : 176)
  const submit = rect(v.left + send.x * dp, v.top + send.y * dp, send.w * dp, tall)
  const low = submit.y
  const r = (x: number, y: number, w: number, h: number): Rect => rect(x0 + x, y0 + y, w, h)
  const pads = sums ? PAD : LOW
  const both = (a: Rect, b: Rect): Rect => rect(a.x, a.y, a.w, foot(b) - a.y)
  const ends = (x: number, to: number): Pick<Record<Name, Rect>, 'again' | 'next'> => {
    const again = Math.min(116, (to - x - 10) * 0.45)
    return {
      again: rect(x, low, again, tall),
      next: rect(x + again + 10, low, to - x - again - 10, tall),
    }
  }
  const small = isSmall(ww, wh, safe)
  /** Under the game's own two buttons, which are as big on every screen. */
  const bare = Math.max(63, 58 * dp)
  if (set === 'row' && small) {
    // The desk is as wide as seven buttons for a finger, and what Percy says is under the scene, at the left of Submit.
    const desk = 378 + Math.max(0, W - 690) * 0.2
    const x = W - 5 - desk
    const learn = clamp(W - bar - x - 116, 150, 176)
    const padY = low - y0 - pads - 5
    const ledger = r(x, bare, desk, padY - 5 - bare)
    const pad = r(x, padY, desk, pads)
    const from = x0 + W - 8 - 280
    return {
      set,
      small,
      whole: r(0, 0, W, H),
      scene: r(4, bare, x - 12, low - y0 - 6 - bare),
      prizes: r(bar + 4, 4, x - bar - 14, bare - 9),
      ledger,
      pad,
      tray: both(ledger, pad),
      after: r(4, bare, W - 9, low - y0 - 8 - bare),
      play: r(4, bare, W - 9, H - bare - 4),
      corner: r(submit.x - x0, low - y0, W - submit.x + x0, H - low + y0),
      keeper: { x: x0 + 40, y: low + 106, k: 0.95, phi: 0.4 },
      say: {
        ...rect(x0 + 82, low - 3, from - 8 - x0 - 82, y0 + H - low + 1),
        rows: 3,
        size: 16,
        least: 13,
        tail: 'left',
        to: { x: x0 + 64, y: low + 34 },
      },
      buttons: { learnHow: r(x, 5, learn, 46), submit, ...ends(from, x0 + W - 8) },
      forReal: r(x + learn + 8, 6, W - bar - 4 - x - learn - 8, 42),
      clears: true,
    }
  }
  if (set === 'row') {
    const desk = 356
    const x = W - 7 - desk
    const learn = clamp(W - bar - x - 116, 150, 176)
    const left = 140
    const padY = low - y0 - pads - 9
    const ledger = r(x, 62, desk, padY - 10 - 62)
    const pad = r(x, padY, desk, pads)
    return {
      set,
      small,
      whole: r(0, 0, W, H),
      scene: r(6 + left + 8, 6, x - 14 - left - 14, H - 12),
      prizes: r(6, H - 132, left, 126),
      ledger,
      pad,
      tray: both(ledger, pad),
      after: r(6 + left + 8, 58, W - left - 22, low - y0 - 58 - 10),
      play: r(6 + left + 8, 6, W - left - 22, H - 12),
      corner: r(submit.x - x0, low - y0, W - submit.x + x0, H - low + y0),
      keeper: { x: x0 + 74, y: y0 + 322, k: 1.45, phi: 0.4, cut: y0 + H - 139 },
      say: {
        ...r(6, 60, left, 108),
        rows: 6,
        size: 16,
        least: 14 * Math.min(1, dp),
        tail: 'down',
        to: { x: x0 + 72, y: y0 + 180 },
      },
      buttons: {
        learnHow: r(x, 5, learn, 46),
        submit,
        ...ends(x0 + W - 8 - 280, x0 + W - 8),
      },
      forReal: r(x + learn + 8, 6, W - bar - 4 - x - learn - 8, 42),
      clears: true,
    }
  }
  const learnW = clamp((W - 2 * bar) * 0.56, 124, 168)
  const realW = clamp((W - 2 * bar) * 0.42 - 8, 84, 116)
  const lx = (W - learnW - realW - 8) / 2
  const top = {
    learnHow: r(lx, 5, learnW, 46),
    forReal: r(lx + learnW + 8, 6, realW, 42),
  }
  if (set === 'square') {
    const desk = 368
    const m = 10
    const x = W - m - desk
    const padY = low - y0 - pads - 12
    const under = low - y0 - PAD - 12 - 10 - 136
    const ledger = r(x, under, desk, padY - 10 - under)
    const pad = r(x, padY, desk, pads)
    const sceneY = 60
    return {
      set,
      small,
      whole: r(0, 0, W, H),
      scene: r(m, sceneY, W - 2 * m, under - sceneY - 12),
      prizes: r(m, under, 232, 132),
      ledger,
      pad,
      tray: both(ledger, pad),
      after: r(m, sceneY, W - 2 * m, under - sceneY - 12 + 100),
      play: r(m, sceneY, W - 2 * m, H - sceneY - m),
      corner: r(submit.x - x0, low - y0, W - submit.x + x0, H - low + y0),
      keeper: { x: x0 + 100, y: y0 + H + 84, k: 2.7, phi: 0.4 },
      say: {
        // Clear of the way that a letter takes from the tray to the plot.
        ...r(190, under + 172, clamp(x - 330, 190, 330), H - under - 172 - 18),
        rows: 6,
        size: 22,
        least: 14,
        tail: 'left',
        to: { x: x0 + 170, y: y0 + H - 110 },
      },
      buttons: { learnHow: top.learnHow, submit, ...ends(x0 + W - m - 290, x0 + W - m) },
      forReal: top.forReal,
      clears: true,
    }
  }
  const m = small ? 4 : 7
  const sayH = small ? 48 : 54
  // As wide as it can be: every job is said in two rows on the smallest phone.
  const say = r(85, low - y0 - (small ? 8 : 10) - sayH, W - 85 - 4, sayH)
  const padY = say.y - y0 - (small ? 6 : 8) - pads
  const ledgerH = small
    ? sums
      ? 108
      : 120
    : clamp((padY + pads - PAD - 118) * 0.3, 112, 132) + PAD - pads
  const ledger = r(m, padY - 6 - ledgerH, W - 2 * m, ledgerH)
  const pad = r(m, padY, W - 2 * m, pads)
  const prizeH = small ? 54 : 56
  const sceneY = bare + prizeH + (small ? 5 : 7)
  return {
    set,
    small,
    whole: r(0, 0, W, H),
    scene: r(m, sceneY, W - 2 * m, ledger.y - y0 - 6 - sceneY),
    prizes: r(m, bare, W - 2 * m, prizeH),
    ledger,
    pad,
    tray: both(ledger, pad),
    after: r(m, bare - 3, W - 2 * m, say.y - y0 - 10 - bare + 3),
    play: r(m, 60, W - 2 * m, H - 64),
    corner: r(submit.x - x0, low - y0, W - submit.x + x0, H - low + y0),
    keeper: { x: x0 + 46, y: y0 + H + 62, k: 1.62, phi: 0.4 },
    say: {
      ...say,
      rows: 3,
      size: 17,
      least: 14,
      tail: 'left',
      to: { x: x0 + 74, y: say.y + 34 },
    },
    buttons: { learnHow: top.learnHow, submit, ...ends(x0 + W - 8 - 250, x0 + W - 8) },
    forReal: top.forReal,
    clears: true,
  }
}
export const place = (v: View): Place => frameOf(v)

// ── a round's own ──
export interface Bench {
  /** The point on the rim's middle where a pot hangs, and how many units an inch is there. */
  readonly rim: Point
  readonly inch: number
  /** Where a pot goes: from over the tallest plant to under the biggest pot. */
  readonly bay: Rect
  /** From over 3 inches to under 0. */
  readonly ruler: Rect
  readonly lens: Rect
  readonly sign: Rect
}
export interface Stand {
  readonly at: Rect
  readonly sign: Rect
  /** Units to an inch there, and each plant's rim. */
  readonly inch: number
  readonly spots: readonly Point[]
  /** The boards they stand on: from x, so wide, at y. */
  readonly steps: readonly Rect[]
}
export interface Plot {
  readonly paper: Rect
  /** The line, from 1 to 3 inches. */
  readonly x: number
  readonly y: number
  readonly step: number
  /** A letter's tile: as broad as an eighth is, and so high that the letter in it is big. */
  readonly w: number
  readonly h: number
  /** No letter stands higher than this, however many there are over a mark. */
  readonly top: number
  /** SN-07: there is no room for its heading. */
  readonly bare: boolean
}
/** How high the plot's heading is. */
export const HEADING = 44
/** How far over the line a letter's tile is, on the point that stands on its mark. */
export const POINT = 11
/** Where a letter is until it is on the plot. */
export interface Cell {
  readonly all: Rect
  readonly tile: Rect
}
export interface Tray {
  readonly all: Rect
  /** The height of its heading. */
  readonly head: number
  /** One for each plant; nothing for those whose letters stand on the plot from the start. */
  readonly cells: readonly (Cell | null)[]
}
export interface Line {
  /** All of it, and its slot. */
  readonly all: Rect
  readonly slot: Rect
  /** The middle of its ribbon, right before its letter. */
  readonly pin: Point
  /** What a finger has of it: where it is low, the lines share all of the book between them. */
  readonly touch: Rect
}
export interface Book {
  readonly all: Rect
  readonly lines: readonly Line[]
  /** Where some are measured already they are in a row of their own, and these are the middles of the two rows' headings. */
  readonly heads: readonly [number, number] | null
}
export interface Sum {
  readonly all: Rect
  /** What a finger has of it. */
  readonly touch: Rect
  readonly slot: Rect
}
export interface Prize {
  /** The card, which two ribbons share where one is over the other. */
  readonly card: Rect
  readonly all: Rect
  /** The middle of the ribbon's rosette, and its size. */
  readonly at: Point
  readonly k: number
}
export interface Plan {
  readonly set: Set
  readonly dp: number
  readonly frame: Frame
  readonly bench: Bench
  readonly stand: Stand
  readonly tabs: readonly [Rect, Rect] | null
  readonly plot: Plot
  readonly book: Book
  readonly tray: Tray | null
  readonly prizes: readonly Prize[]
  readonly sums: readonly Sum[]
  /** The whole inches, as many as can be wanted, and under them the seven parts. */
  readonly keys: readonly (readonly Rect[])[]
  readonly goat: Rect
}
/** A pot's most width and height, and how far a plant's leaves reach, for an inch of 96. */
export const POT = { w: 92, h: 72 } as const
export const REACH = 47
export const BASE = 96

/** How far the pieces of the ruler and what is shown of it larger are apart: room for the lines from one to the other. */
const FAN = 22
/** SN-07: the same on the smallest phones, beside a stand so wide. Where that is low its sign is beside the other, and not under the ruler. */
function closeBench(r: Rect, stand: number, low: boolean): Bench {
  const inch = (r.h - (low ? 80 : 90)) / 3.13
  const [bayW, rulerW, gap] = low ? [54, 45, 13] : [58, 48, 16]
  const lensW = Math.min(80, r.w - 3 - stand - bayW - rulerW - gap)
  const x = right(r) - bayW - rulerW - gap - lensW
  const y = r.y + 12 + 3.13 * inch
  const ruler = rect(x + bayW, r.y, rulerW, y - r.y + 38)
  return {
    rim: { x: x + bayW / 2, y },
    inch,
    bay: rect(x, r.y, bayW, low ? r.h - 28 : r.h),
    ruler,
    lens: rect(
      right(ruler) + gap,
      r.y + 4,
      lensW,
      Math.min(y - r.y + 30, Math.max(140, inch * 2.2)),
    ),
    sign: low
      ? rect(r.x + 112, foot(r) - 25, r.w - 113, 25)
      : rect(ruler.x - 3, foot(ruler) + 3, right(r) - ruler.x + 4, 37),
  }
}
function benchIn(r: Rect): Bench {
  const lensW = clamp(r.w * 0.19, 74, 112)
  const [rulerW, gap] = [clamp(r.w * 0.12, 54, 60), clamp(r.w * 0.05, 18, FAN + 12)]
  // As high as the window lets it be, and no broader than there is room for.
  const inch = Math.min((r.h - 34) / (3.13 + POT.h / BASE), (r.h - 100) / 3.13, 118)
  const bayW = clamp((2 * REACH * inch) / BASE + 6, 78, 124)
  const all = bayW + rulerW + gap + lensW
  const x = r.x + r.w - all
  // Under 0 there is the pot, or the ruler's foot and the sign.
  const drop = Math.max((POT.h * inch) / BASE + 22, 88)
  const high = 3.13 * inch + 12 + drop
  const top = r.y + (r.h - high) / 2
  const y = top + 12 + 3.13 * inch
  const ruler = rect(x + bayW, top, rulerW, y - top + 38)
  const signY = foot(ruler) + 6
  return {
    rim: { x: x + bayW / 2, y },
    inch,
    bay: rect(x, top, bayW, high),
    ruler,
    // Not as high as the ruler, so that it can go up and down with the tip.
    lens: rect(
      right(ruler) + gap,
      top + 4,
      lensW,
      Math.min(y - top + 30, Math.max(140, inch * 2.2)),
    ),
    sign: rect(
      ruler.x + 6,
      signY,
      Math.min(right(r) - ruler.x - 6, 152),
      Math.max(40, top + high - signY),
    ),
  }
}
/** `only`: in so many rows, whatever else would be bigger. */
function standIn(r: Rect, n: number, high: readonly number[], only: number | null = null): Stand {
  // Only who is still to be measured stands there.
  // Its sign hangs from the front of the board, clear of the ruler and of all that is carried there.
  const signW = Math.min(r.w - 8, 107)
  const [top, low] = [r.y + 8, foot(r) - 34]
  const sign = rect(r.x + (r.w < 200 || only === 1 ? 0 : (r.w - signW) / 2), low + 7, signW, 25)
  const ways = [1, 2].map((rows) => {
    const cols = Math.ceil(n / rows)
    const w = Math.min(r.w / cols, 150)
    const h = (low - top) / rows
    // In one row the boards go up in steps; in two, one board is over the other, and they stand on blocks.
    const least = Math.min(h * 0.12, 30)
    const inch = Math.min((w / (POT.w + 4)) * BASE, (h - least - 12) / (3 + POT.h / BASE), 105)
    const lift = Math.min(h - 12 - (3 + POT.h / BASE) * inch, 90)
    return { rows, cols, w, h, lift, inch }
  })
  const best =
    ways.find((q) => q.rows === only) ?? ways.reduce((a, b) => (b.inch > a.inch * 1.4 ? b : a))
  const { cols, w, h, lift, inch } = best
  const spots: Point[] = []
  const steps: Rect[] = []
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols)
    const here = Math.min(cols, n - row * cols)
    const x = r.x + (r.w - here * w) / 2 + ((i % cols) + 0.5) * w
    const board = top + (row + 1) * h - 8
    const y = board - ((high[i] ?? 0) * lift) / 2
    spots.push({ x, y })
    steps.push(rect(x - w / 2 + 2, y, w - 4, board - y))
  }
  return { at: r, sign, inch, spots, steps }
}
/** `head`: what is kept free at the top of the sheet. */
export function plotIn(room: Rect, asks = true, head = HEADING, bare = false): Plot {
  const side = clamp(room.w * 0.05, 17, 40)
  const step = Math.min((room.w - 2 * side) / 16, 54)
  // Two on neighboring marks have room between them, and three on one mark have room for a flag over them.
  const w = clamp(step - Math.max(5.5, step * 0.17), 14, 44)
  // The heading, a flag where letters are brought, three letters, and the line with its numbers.
  const [flags, axis] = [asks && !bare ? 52 : 14, bare ? 84 : 90]
  const h = clamp(Math.min((w + 3) * 1.95, (room.h - head - flags - axis - POINT) / 3 - 2), 26, 62)
  const need = head + flags + 3 * (h + 2) + POINT + axis
  // The sheet is no higher than that takes, and a little more.
  const high = Math.min(room.h, need + 44)
  const paper = rect(room.x, room.y + (room.h - high) / 2, room.w, high)
  return {
    paper,
    x: paper.x + (paper.w - 16 * step) / 2,
    y: foot(paper) - axis - clamp((high - need) * 0.4, 0, 40) + (high < need ? 6 : 0),
    step,
    w,
    h,
    top: paper.y + head,
    bare,
  }
}
/** The letters still to go to the plot, each with its height beside it. */
function trayIn(all: Rect, f: Fair): Tray | null {
  if (f.plot !== 'empty' && f.plot !== 'given') return null
  const from = f.plot === 'given' ? f.given : 0
  const many = f.heights.length - from
  const cols = many > 3 ? 2 : 1
  const rows = Math.ceil(many / cols)
  const head = 38
  const w = (all.w - 16) / cols
  const h = Math.min((all.h - head - 8) / rows, 100)
  const y0 = all.y + head + (all.h - head - 8 - h * rows) / 2
  return {
    all,
    head,
    cells: f.heights.map((_, i) => {
      const k = i - from
      if (k < 0) return null
      const cell = rect(all.x + 8 + Math.floor(k / rows) * w, y0 + (k % rows) * h, w, h)
      const side = clamp(h - 16, 50, cols > 1 ? 52 : 66)
      return {
        all: cell,
        tile: rect(cell.x + (cols > 1 ? 7 : (w - 220) / 2), cell.y + (h - side) / 2, side, side),
      }
    }),
  }
}
/** In hand a plant is as small as on the stand at first, and full size as it comes to the ruler: `t` of the way there. */
export const growing = (t: number, small: number, full: number): number =>
  small + (full - small) * Math.max(0, Math.min(1, t)) ** 2
export const markX = (p: Plot, h: number): number => p.x + (h - 8) * p.step
/** How far the words of the ledger keep from its edges. */
const EDGE = 6
/** The least that a finger wants, in dp. */
const FINGER = 44
function bookIn(all: Rect, f: Fair, dp: number): Book {
  if (f.given && f.level !== 5) return stripsIn(all, f, dp)
  const n = f.heights.length
  const page = all.w / 2
  const per = Math.ceil(n / 2)
  const [head, low] = [21, 9]
  const h = (all.h - head - low) / per
  const lines = f.heights.map((_, i) => {
    const line = rect(
      all.x + (i >= per ? page : 0) + EDGE,
      all.y + head + (i % per) * h,
      page - 2 * EDGE,
      h,
    )
    // "Plant A", the slot and "inches", with even gaps.
    const slotH = Math.min(h - 7, 46)
    const slotW = Math.min(line.w - PLANT - INCHES - 13, 54)
    const gap = (line.w - PLANT - INCHES - slotW) / 2
    return {
      all: line,
      slot: rect(line.x + PLANT + gap, line.y + (h - slotH) / 2, slotW, slotH),
      pin: { x: line.x + PLANT - 24, y: line.y + h / 2 },
      touch:
        h < FINGER * dp
          ? rect(
              all.x + (i >= per ? page : 0),
              all.y + ((i % per) * all.h) / per,
              page,
              all.h / per,
            )
          : line,
    }
  })
  return { all, lines, heads: null }
}
/** How wide "Plant A" and "inches" are, each with what it keeps from the end of its line. */
export const PLANT = 57
const INCHES = 48
/** Levels 3 and 4: who is measured already in one row, and who isn't in another under it, with room for what is written. */
function stripsIn(all: Rect, f: Fair, dp: number): Book {
  const x = all.x + EDGE + 3
  const each = (all.w - 2 * EDGE - 6 - INCHES) / 3
  const [top, head] = [all.y + 7, 18]
  const free = all.h - 7 - 2 * head - 8 - 5
  const [a, b] = [free * 0.4, free * 0.6]
  const two = top + head + a + 5
  const lines = f.heights.map((_, i) => {
    const [k, y, h] = i < f.given ? [i, top + head, a] : [i - f.given, two + head, b]
    const line = rect(x + k * each, y, each - 3, h)
    const slotH = Math.min(h - 6, 48)
    return {
      all: line,
      slot: rect(line.x + 37, y + (h - slotH) / 2, 47, slotH),
      pin: { x: line.x + 7, y: y + h / 2 },
      touch:
        b < FINGER * dp
          ? rect(line.x, i < f.given ? all.y : all.y + all.h / 2, each, all.h / 2)
          : line,
    }
  })
  return { all, lines, heads: [top + head / 2, two + head / 2] }
}
function prizesIn(
  r: Rect,
  f: Fair,
  set: Set,
  ledger: Rect,
  strip: boolean,
  dp: number,
): Pick<Plan, 'prizes' | 'sums'> {
  if (f.level === 5 && set === 'tall') {
    // The ribbon is at the top as at every level, beside the goat, and each team has a whole row.
    const all = rect(right(r) - 236, r.y, 236, r.h)
    const h = (ledger.h - 8) / 2
    return {
      sums: [0, 1].map((i) => {
        const all = rect(ledger.x, ledger.y + i * (h + 8), ledger.w, h)
        const slotH = Math.min(h - 12, 44)
        return {
          all,
          touch:
            h < FINGER * dp
              ? rect(ledger.x, ledger.y + (i * ledger.h) / 2, ledger.w, ledger.h / 2)
              : all,
          slot: rect(all.x + 172, all.y + (h - slotH) / 2, 56, slotH),
        }
      }),
      prizes: [{ card: all, all, at: { x: all.x + 27, y: all.y + all.h / 2 - 6 }, k: 0.64 }],
    }
  }
  if (f.level === 5) {
    const w = ledger.w * 0.572
    const h = (ledger.h - 8) / 2
    const own = rect(ledger.x + w + 8, ledger.y, ledger.w - w - 8, ledger.h)
    return {
      sums: [0, 1].map((i) => {
        const all = rect(ledger.x, ledger.y + i * (h + 8), w, h)
        const slotH = Math.min(h - 12, 44)
        return {
          all,
          touch:
            h < FINGER * dp ? rect(ledger.x, ledger.y + (i * ledger.h) / 2, w, ledger.h / 2) : all,
          slot: rect(all.x + 91, all.y + (h - slotH) / 2, 54, slotH),
        }
      }),
      prizes: [{ card: own, all: own, at: { x: own.x + own.w / 2, y: own.y + 21 }, k: 0.64 }],
    }
  }
  const many = f.ribbons
  // Along the top, beside each other, or one over the other in a corner of the table.
  const upright = set !== 'tall' && !strip
  const w = upright ? r.w : Math.min((r.w - 8 * (many - 1)) / many, 240)
  const x0 = upright ? r.x : r.x + (r.w - w * many - 8 * (many - 1)) / 2
  const h = upright ? r.h / many : r.h
  const cards = Array.from({ length: many }, (_, i) =>
    upright ? rect(r.x, r.y + i * h, w, h) : rect(x0 + i * (w + 8), r.y, w, h),
  )
  const card = rect(x0, r.y, upright ? w : w * many + 8 * (many - 1), r.h)
  // By how much it was won is written on a card in the ledger's place, once every letter is on the plot.
  const slotH = Math.min(ledger.h * 0.42, 58)
  return {
    prizes: cards.map((all) => {
      if (all.h > 100 && all.w < 200)
        return { card, all, at: { x: all.x + all.w / 2, y: all.y + 27 }, k: 0.78 }
      const k = strip ? 0.5 : Math.min(1.5, (all.h - 9) / 73)
      const y = all.y + all.h / 2 - 9.5 * k
      return { card, all, at: { x: all.x + 33 * k + 5, y }, k }
    }),
    sums: f.sums.map(() => ({
      all: ledger,
      touch: ledger,
      slot: rect(ledger.x + ledger.w * 0.44, ledger.y + ledger.h * 0.38 - slotH / 2, 66, slotH),
    })),
  }
}
/** `high`: how many blocks each plant stands on, from 0 to 2 (SN-01). */
export function plan(at: Pick<Layout, 'view'>, f: Fair, high: readonly number[]): Plan {
  const whole = frameOf(at.view, f.level === 5)
  // Held upright, the smallest phones have a higher plot and a lower tray beside it than plants and ledger (SN-07).
  const bare = whole.small && whole.set === 'tall'
  const more = bare && f.level < 5 ? 34 : 0
  const lower = (r: Rect): Rect => rect(r.x, r.y + more, r.w, r.h - more)
  const frame = more ? { ...whole, tray: lower(whole.tray) } : whole
  const { set, small, scene, ledger, pad } = frame
  const { dp } = at.view
  const tabbed = f.plot === 'empty' || f.plot === 'given'
  const strip = set === 'row' && small
  const tabH = strip ? frame.prizes.h : small ? 53 : 48
  const row = set === 'row' && !small
  // In an upright window the ribbon is beside the tabs, and the plants and the plot have all that is under them.
  const over = (set === 'tall' || strip) && tabbed
  // The ruler has the whole height of a wide window, and the tabs are over the plants there.
  const under = rect(scene.x, scene.y + tabH + 6, scene.w, scene.h - tabH - 6)
  const benchR = row || over || !tabbed ? scene : under
  const most = Math.min(scene.w, 900)
  const mid = rect(benchR.x + (benchR.w - most) / 2, benchR.y, most, benchR.h)
  const waiting = f.level === 5 ? 1 : f.heights.length - f.given
  // Room for a finger on each plant there.
  const bench = small ? closeBench(mid, strip ? 108 : waiting * 53.6, !strip) : benchIn(mid)
  const standR = rect(mid.x, benchR.y, bench.bay.x - mid.x - 4, benchR.h)
  const stand = standIn(
    tabbed && row ? rect(standR.x, under.y, standR.w, under.h) : standR,
    waiting,
    high,
    small ? (strip ? 2 : 1) : null,
  )
  const tabW = strip ? 64 : row || over ? 68 : Math.min(150, (scene.w - 6) / 2)
  const tabW2 = strip ? 56 : tabW - (row ? 5 : 0)
  const tx = row ? standR.x - 2 : over ? right(frame.prizes) - tabW - 4 - tabW2 : mid.x
  const paper = tabbed && !over ? under : scene
  const tabY = over ? frame.prizes.y + (small ? 0 : 3) : scene.y
  const top = frame.prizes
  const prizes = over ? { ...top, w: top.w - tabW - tabW2 - (strip ? 10 : 12) } : top
  const wide = Math.min(paper.w, 940)
  // Its heading is left out where three letters over a mark would have no room under it.
  const headless = bare && paper.h + more < 190
  const keyW = Math.min((pad.w - 6 * 1.6) / 7, 52)
  const gap = (pad.w - 7 * keyW) / 6
  const key = (i: number, y: number): Rect => rect(pad.x + i * (keyW + gap), pad.y + y, keyW, 48)
  const keys = (many: number, y: number, from = 0): Rect[] =>
    Array.from({ length: many }, (_, i) => key(from + i, y))
  return {
    set,
    dp,
    frame,
    bench,
    stand,
    tabs: tabbed ? [rect(tx, tabY, tabW, tabH), rect(tx + tabW + 4, tabY, tabW2, tabH)] : null,
    plot: plotIn(
      rect(paper.x + (paper.w - wide) / 2, paper.y, wide, paper.h + more),
      f.level < 5,
      headless ? 8 : HEADING,
      headless,
    ),
    book: bookIn(ledger, f, dp),
    ...prizesIn(prizes, f, set, f.level === 5 ? ledger : lower(ledger), strip, dp),
    tray: trayIn(frame.tray, f),
    // 0 to 3 stand over the last four of the parts, with their name at their left.
    keys: f.level === 5 ? [keys(7, 17), keys(7, 84)] : [keys(4, 2, 3), keys(7, 68)],
    goat: frame.prizes,
  }
}
