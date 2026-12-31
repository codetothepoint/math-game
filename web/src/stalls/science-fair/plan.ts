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
export function fit(w: number, h: number, safe: Edges): Fit {
  const [W, H] = [w - safe.left - safe.right, h - safe.top - safe.bottom]
  const [a, b] = SIZE[setOf(w, h)]
  const k = Math.min(W / a, H / b)
  return [W / k, H / k, 0, 0, 0]
}

/** What is the same in every round. */
interface Frame extends Place {
  readonly set: Set
  /** All of the window that is safe to use. */
  readonly whole: Rect
  /** The plants and the ruler, or the line plot. */
  readonly scene: Rect
  /** The ribbons' cards; at level 5 the goat. */
  readonly prizes: Rect
  readonly ledger: Rect
  readonly pad: Rect
  /** The scene once the pad has gone, for what came of it. */
  readonly after: Rect
  readonly forReal: Rect
}
/** The height of the two rows of buttons with their names over them. */
const PAD = 134
export function frameOf(v: View): Frame {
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
  const ends = (x: number, to: number): Pick<Record<Name, Rect>, 'again' | 'next'> => {
    const again = Math.min(116, (to - x - 10) * 0.45)
    return {
      again: rect(x, low, again, tall),
      next: rect(x + again + 10, low, to - x - again - 10, tall),
    }
  }
  if (set === 'row') {
    const desk = 352
    const x = W - 8 - desk
    const learn = clamp(W - bar - x - 116, 150, 176)
    const left = 140
    const padY = low - y0 - PAD - 9
    return {
      set,
      whole: r(0, 0, W, H),
      scene: r(6 + left + 8, 6, x - 10 - left - 14, H - 12),
      prizes: r(6, H - 132, left, 126),
      ledger: r(x, 62, desk, padY - 10 - 62),
      pad: r(x, padY, desk, PAD),
      after: r(6 + left + 8, 58, W - left - 22, low - y0 - 58 - 10),
      play: r(6 + left + 8, 6, W - left - 22, H - 12),
      corner: r(submit.x - x0, low - y0, W - submit.x + x0, H - low + y0),
      keeper: { x: x0 + 74, y: y0 + 322, k: 1.45, phi: 0.4, cut: y0 + H - 128 },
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
    const padY = low - y0 - PAD - 12
    const ledger = r(x, padY - 10 - 136, desk, 136)
    const sceneY = 60
    const under = ledger.y - y0
    return {
      set,
      whole: r(0, 0, W, H),
      scene: r(m, sceneY, W - 2 * m, under - sceneY - 12),
      prizes: r(m, under, 290, 132),
      ledger,
      pad: r(x, padY, desk, PAD),
      after: r(m, sceneY, W - 2 * m, under - sceneY - 12 + 100),
      play: r(m, sceneY, W - 2 * m, H - sceneY - m),
      corner: r(submit.x - x0, low - y0, W - submit.x + x0, H - low + y0),
      keeper: { x: x0 + 100, y: y0 + H + 84, k: 2.7, phi: 0.4 },
      say: {
        ...r(190, under + 144, x - 190 - 14, H - under - 144 - 30),
        rows: 6,
        size: 23,
        least: 14,
        tail: 'left',
        to: { x: x0 + 170, y: y0 + H - 110 },
      },
      buttons: { learnHow: top.learnHow, submit, ...ends(x0 + W - m - 290, x0 + W - m) },
      forReal: top.forReal,
      clears: true,
    }
  }
  const m = 4
  const sayH = 54
  const say = r(88, low - y0 - 10 - sayH, W - 88 - 8, sayH)
  const padY = say.y - y0 - 8 - PAD
  const ledgerH = clamp((padY - 118) * 0.3, 112, 132)
  const ledger = r(m, padY - 6 - ledgerH, W - 2 * m, ledgerH)
  const sceneY = 63 + 56 + 7
  return {
    set,
    whole: r(0, 0, W, H),
    scene: r(m, sceneY, W - 2 * m, ledger.y - y0 - 6 - sceneY),
    prizes: r(m, 63, W - 2 * m, 56),
    ledger,
    pad: r(m, padY, W - 2 * m, PAD),
    after: r(m, 60, W - 2 * m, say.y - y0 - 10 - 60),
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
  /** A letter's tile. */
  readonly w: number
  readonly h: number
}
export interface Line {
  /** All of it, and its letter and its slot. */
  readonly all: Rect
  readonly letter: Rect
  readonly slot: Rect
}
export interface Book {
  readonly all: Rect
  readonly head: number
  readonly lines: readonly Line[]
}
export interface Sum {
  readonly all: Rect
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
  readonly prizes: readonly Prize[]
  readonly sums: readonly Sum[]
  /** Two rows of seven, the whole inches and the parts. */
  readonly keys: readonly (readonly Rect[])[]
  readonly goat: Rect
}
/** A pot's most width and height, and how far a plant's leaves reach, for an inch of 96. */
export const POT = { w: 92, h: 72 } as const
export const REACH = 47
export const BASE = 96

function benchIn(r: Rect): Bench {
  const lensW = clamp(r.w * 0.2, 84, 112)
  const [rulerW, gap] = [clamp(r.w * 0.12, 46, 58), 7]
  // As high as the window lets it be, and no broader than there is room for.
  const inch = Math.min((r.h - 32) / (3.13 + POT.h / BASE), (r.h - 88) / 3.13, 118)
  const bayW = clamp((2 * REACH * inch) / BASE + 6, 84, 124)
  const all = bayW + rulerW + gap + lensW
  const x = r.x + r.w - all
  // Under 0 there is the pot, or the ruler's foot and the sign.
  const drop = Math.max((POT.h * inch) / BASE + 20, 76)
  const high = 3.13 * inch + 12 + drop
  const top = r.y + (r.h - high) / 2
  const y = top + 12 + 3.13 * inch
  const ruler = rect(x + bayW, top, rulerW, y - top + 26)
  const signY = foot(ruler) + 6
  return {
    rim: { x: x + bayW / 2, y },
    inch,
    bay: rect(x, top, bayW, high),
    ruler,
    lens: rect(right(ruler) + gap, top + 4, lensW, Math.min(y - top + 16, lensW * 3.3)),
    sign: rect(ruler.x + 8, signY, right(r) - ruler.x - 8, Math.max(40, top + high - signY)),
  }
}
function standIn(r: Rect, n: number, high: readonly number[]): Stand {
  // Only who is still to be measured stands there.
  // Its sign hangs from the front of the board, clear of the ruler and of all that is carried there.
  const signW = Math.min(r.w - 8, 122)
  const [top, low] = [r.y + 8, foot(r) - 34]
  const sign = rect(r.x + (r.w < 200 ? 0 : (r.w - signW) / 2), low + 4, signW, 26)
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
  const best = ways.reduce((a, b) => (b.inch > a.inch * 1.08 ? b : a))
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
export function plotIn(paper: Rect): Plot {
  const side = clamp(paper.w * 0.055, 17, 40)
  const step = Math.min((paper.w - 2 * side) / 16, 52)
  const w = clamp(step - 1.5, 17, 34)
  return {
    paper,
    x: paper.x + (paper.w - 16 * step) / 2,
    // Where a sheet has more room than six letters need one on another, the line is a little higher.
    y: foot(paper) - 66 - clamp((paper.h - 300) * 0.5, 0, 70),
    step,
    w,
    h: clamp(w * 1.22, 22, 36),
  }
}
/** In hand a plant is as small as on the stand at first, and full size as it comes to the ruler: `t` of the way there. */
export const growing = (t: number, small: number, full: number): number =>
  small + (full - small) * Math.max(0, Math.min(1, t)) ** 2
export const markX = (p: Plot, h: number): number => p.x + (h - 8) * p.step
function bookIn(all: Rect, f: Fair): Book {
  const n = f.heights.length
  const page = all.w / 2
  const per = n > 4 ? 3 : 2
  const head = 22
  const h = (all.h - head - 4) / per
  const lines = f.heights.map((_, i) => {
    const x = all.x + (i >= per ? page : 0)
    const y = all.y + head + (i % per) * h
    const line = rect(x + 7, y, page - 14, h)
    const mid = y + h / 2
    const slotH = Math.min(h - 1.5, 40)
    // "Plant", the letter, the slot and "inches", with even gaps.
    const [letterW, slotW] = [22, clamp(line.w - 41 - 22 - 45 - 14, 44, 60)]
    const gap = (line.w - 41 - letterW - slotW - 45) / 3
    const lx = line.x + 41 + gap
    return {
      all: line,
      letter: rect(lx, mid - Math.min(28, h - 5) / 2, letterW, Math.min(28, h - 5)),
      slot: rect(lx + letterW + gap, mid - slotH / 2, slotW, slotH),
    }
  })
  return { all, head, lines }
}
function prizesIn(r: Rect, f: Fair, set: Set, ledger: Rect): Pick<Plan, 'prizes' | 'sums'> {
  if (f.level === 5) {
    const w = ledger.w * 0.605
    const h = (ledger.h - 8) / 2
    const own = rect(ledger.x + w + 8, ledger.y, ledger.w - w - 8, ledger.h)
    return {
      sums: [0, 1].map((i) => {
        const all = rect(ledger.x, ledger.y + i * (h + 8), w, h)
        return { all, slot: rect(all.x + 91, all.y + 7, 56, h - 14) }
      }),
      prizes: [{ card: own, all: own, at: { x: own.x + own.w / 2, y: own.y + 19 }, k: 0.64 }],
    }
  }
  const many = f.level === 2 || f.level === 4 ? 2 : 1
  const upright = set !== 'tall'
  const each = (r.w - 8 * (many - 1)) / many
  const w = upright ? r.w : Math.min(each, 226)
  const x0 = set === 'tall' ? r.x + (r.w - w * many - 8 * (many - 1)) / 2 : r.x
  // One under the other, the second at level 4 has a slot in it, and is higher.
  const cut = many === 1 ? r.h : f.level === 4 ? (set === 'row' ? 52 : 62) : r.h / 2
  const apart = f.level === 4 ? 6 : 0
  const cards = Array.from({ length: many }, (_, i) =>
    upright
      ? rect(r.x, r.y + i * (cut + apart), w, i ? r.h - cut - apart : cut)
      : rect(x0 + i * (w + 8), r.y, w, r.h),
  )
  const whole = rect(cards[0]?.x ?? 0, r.y, upright ? w : 2 * w + 8, r.h)
  const prize = (all: Rect): Prize => {
    if (all.h > 100) return { card: all, all, at: { x: all.x + all.w / 2, y: all.y + 27 }, k: 0.92 }
    const k = all.h > 80 ? 1.4 : 0.74
    const shared = f.level === 2
    return {
      card: shared ? whole : all,
      all,
      at: { x: all.x + 28 * k + 4, y: all.y + all.h / 2 - 12 * k },
      k,
    }
  }
  if (f.level !== 4) return { prizes: cards.map(prize), sums: [] }
  const [one, two] = cards as [Rect, Rect]
  // Under the slot are one or two rows of words.
  const said = two.w < 150 ? 35 : set === 'tall' ? 25 : 28
  const slotH = Math.min(two.h - said, 48)
  const slotW = Math.min(44, two.w - 104)
  return {
    prizes: [prize(one)],
    sums: [
      {
        all: two,
        slot: rect(
          two.x + (two.w - slotW) / 2 + 3,
          two.y + Math.max(said > 30 ? 5 : 4, (two.h - slotH - 26) / 2),
          slotW,
          slotH,
        ),
      },
    ],
  }
}
/** `high`: how many blocks each plant stands on, from 0 to 2 (SN-01). */
export function plan(at: Pick<Layout, 'view'>, f: Fair, high: readonly number[]): Plan {
  const frame = frameOf(at.view)
  const { set, scene, ledger, pad } = frame
  const { dp } = at.view
  const tabbed = f.plot === 'empty' || f.plot === 'given'
  const tabH = 48
  const row = set === 'row'
  // The ruler has the whole height of a wide window, and the tabs are over the plants there.
  const under = rect(scene.x, scene.y + tabH + 6, scene.w, scene.h - tabH - 6)
  const benchR = row || !tabbed ? scene : under
  const most = Math.min(scene.w, 900)
  const mid = rect(benchR.x + (benchR.w - most) / 2, benchR.y, most, benchR.h)
  const bench = benchIn(mid)
  const standR = rect(mid.x, benchR.y, bench.bay.x - mid.x - 4, benchR.h)
  const stand = standIn(
    tabbed && row ? rect(standR.x, under.y, standR.w, under.h) : standR,
    f.level === 5 ? 1 : f.heights.length - f.given,
    high,
  )
  const tabW = row ? (standR.w - 14) / 2 : Math.min(150, (scene.w - 6) / 2)
  const tx = row ? standR.x : mid.x
  const paper = tabbed ? under : scene
  // In an upright window the ribbons are right over the plants and the plot, with the tabs over them.
  const over = set === 'tall' && tabbed
  const tabY = over ? frame.prizes.y - 3 : scene.y
  const prizes = over ? { ...frame.prizes, y: tabY + tabH + 12, h: 53 } : frame.prizes
  const wide = Math.min(paper.w, 940)
  const keyW = Math.min((pad.w - 6 * 2.4) / 7, 52)
  const gap = (pad.w - 7 * keyW) / 6
  return {
    set,
    dp,
    frame,
    bench,
    stand,
    tabs: tabbed ? [rect(tx, tabY, tabW, tabH), rect(tx + tabW + 4, tabY, tabW, tabH)] : null,
    plot: plotIn(rect(paper.x + (paper.w - wide) / 2, paper.y, wide, paper.h)),
    book: bookIn(ledger, f),
    ...prizesIn(prizes, f, set, ledger),
    keys: [0, 1].map((k) =>
      Array.from({ length: 7 }, (_, i) =>
        rect(pad.x + i * (keyW + gap), pad.y + 17 + k * 67, keyW, 48),
      ),
    ),
    goat: frame.prizes,
  }
}
