// Where everything is at Garden Plots, for any window (specs/stalls/w04-octus-shops.md SH-30, specs/stalls/w04-garden-plots.md §4):
// the trays and their numbers, the plots, the strip by the fence, the planter and the shelf.
import type { Layout, Rect, Shape } from '../shop/kind.ts'
import type { Grid } from './garden.ts'
import { turned, type Bed, type Garden } from './rounds.ts'

/** A tray, its number, and the player's math beside that. */
export interface Block {
  readonly tray: Rect
  readonly sign: Rect
  readonly math: Rect
  /** GP-01: there is only room for its number, on its front, and not for who is in it. `sign` is where the tray is then. */
  readonly tag?: boolean
}
export interface Spot {
  readonly block: Block
  readonly plot: Grid
}
export interface Plan {
  readonly shape: Shape
  readonly dp: number
  readonly play: Rect
  /** The smallest letters may be. */
  readonly least: number
  /** Where the fence stands. */
  readonly foot: number
  readonly spots: readonly Spot[]
  readonly strip: Rect | null
  /** How far from a bed its strings lie, and how big their numbers are. */
  readonly off: number
  readonly size: number
  /** Level 4: the five trays, the planter and its trailer. */
  readonly trays: readonly Rect[]
  readonly planter: Rect
  readonly trailer: Rect
  /** Level 5. */
  readonly plantIt: Rect
  readonly shelf: Rect
  /** GP-10: where a bed is counted, and the board with the math. */
  readonly why: { readonly area: Rect; readonly board: Rect }
  /** All that is under the bar and clear of the keeper and the buttons, once Again is there. */
  readonly open: Rect
}

const NONE: Rect = { x: 0, y: 0, w: 0, h: 0 }
export const inset = (r: Rect, x: number, y = x): Rect => ({
  x: r.x + x,
  y: r.y + y,
  w: r.w - x * 2,
  h: r.h - y * 2,
})
/** A plot as big as goes in a space, in the middle of it, with room for its strings and for the spade. */
export function gridIn(
  r: Rect,
  size: Bed,
  off: number,
  most = 96,
  top = false,
  foot = Math.max(8, off * 0.5),
): Grid {
  const end = Math.max(8, off * 0.5)
  const c = Math.min(most, (r.w - off - end) / size.cols, (r.h - off - foot) / size.rows)
  const [w, h] = [c * size.cols, c * size.rows]
  return {
    ...size,
    c,
    x: r.x + off + Math.max(0, (r.w - off - end - w) / 2),
    y: r.y + off + (top ? 0 : Math.max(0, (r.h - off - foot - h) / 2)),
  }
}
/** A tray over its number and the math, or beside them where the space is low. */
export function blockIn(r: Rect, least: number, math = true): Block {
  const low = r.w > r.h * 1.9
  if (low) {
    const w = Math.min(r.w * 0.36, Math.max(r.h * 0.8, least * 5))
    const h = math ? (r.h - 8) / 2 : Math.min(r.h, w * 0.7)
    const x = r.x + r.w - w
    const y = math ? r.y : r.y + (r.h - h) / 2
    return {
      tray: { x: r.x, y: r.y, w: r.w - w - 10, h: r.h },
      sign: { x, y, w, h },
      math: { x, y: y + h + 8, w, h },
    }
  }
  const h = Math.min(r.h * 0.34, r.w * 0.24, 84)
  const y = r.y + r.h - h
  const w = math ? (r.w - 10) * 0.42 : r.w * 0.6
  return {
    tray: { x: r.x, y: r.y, w: r.w, h: r.h - h - 10 },
    sign: { x: math ? r.x : r.x + (r.w - w) / 2, y, w, h },
    math: { x: r.x + w + 10, y, w: r.w - 10 - w, h },
  }
}
export function planFor(at: Layout, g: Garden): Plan {
  const { corner, shape, view } = at
  const { dp } = view
  // What the keeper says comes right up to a wide window's play; a string's number needs room at an upright one's edge.
  const [edge, end] = shape === 'wide' ? [16, 0] : [7, 4]
  const play: Rect = { ...at.play, x: at.play.x + edge, w: at.play.w - edge - end }
  const least = 13.4 * dp
  const wide = shape === 'wide'
  const size = Math.max(least * 1.12, wide ? 24 : 22)
  const off = size * 1.05
  const [x0, x1, y0, y1] = [play.x, play.x + play.w, play.y, play.y + play.h]
  // In a wide window Submit has the corner, and later Again stands beside it.
  const biteX = wide ? corner.x - 6 : x1
  const biteY = wide ? corner.y - 4 : y1
  const again = wide ? view.right - view.safe.right * dp - 300 * dp : x1
  const cell = 96 * Math.max(1, dp * 0.7)
  // What is beside a plot or under it keeps clear of its spade, wherever that stands, and a string's number sticks out to the left.
  const most = Math.max(20 * dp, 30) / 25
  const beside = (SPADE.r - 15 * SPADE.over) * most + 3
  const below = (SPADE.r - 15 * SPADE.under) * most + 3
  const label = size * 0.66 + 3

  /** One tray and one plot, beside each other or one over the other. */
  const pair = (top: number, right = wide ? again : x1): Spot => {
    const h = y1 - top
    if (shape === 'tall') {
      const deep = play.w * 0.62
      let plot = gridIn({ x: x0, y: top, w: play.w, h: h * 0.62 }, g.plot, off, cell, true)
      const free = y1 - 4 - deep - below - plot.y - plot.c * plot.rows
      plot = { ...plot, y: plot.y + Math.max(0, free * 0.4) }
      const low = plot.y + plot.c * plot.rows + below
      const block = blockIn(
        { x: x0 + 6, y: low, w: play.w - 12, h: Math.min(y1 - low - 4, deep) },
        least,
      )
      return { plot, block }
    }
    const side = wide ? Math.max(x1 - right - 16, 252) : play.w * 0.33
    const area: Rect = { x: x0, y: top, w: play.w - side - 26, h }
    let plot = gridIn(area, g.plot, off, cell, true)
    const spare = area.w - plot.cols * plot.c - off - 12
    // Where the plot is narrow the tray comes nearer, and both stand in the middle.
    const w = Math.min(side + spare * 0.6, 470)
    const over = Math.max(0, side + spare - w) / 2
    const spareY = Math.max(0, h - off - 10 - plot.rows * plot.c - (wide ? 90 * dp : 0))
    const down = Math.min(110, spareY * 0.4)
    plot = { ...plot, x: x0 + off + over * 0.7, y: plot.y + down }
    const bx = Math.min(x1 - w - 2, plot.x + plot.cols * plot.c + 34 + over * 0.3)
    const high = Math.min((wide ? biteY : y1) - top - 4, w * 0.95, 460)
    const free = (wide ? biteY : y1) - top - 4 - high
    const y = top + Math.min(down + (wide ? 0 : off * 0.6), free)
    return { plot, block: blockIn({ x: bx, y, w, h: high }, least) }
  }

  const strip: Rect | null =
    g.fence || g.job === 'shelf' ? { x: x0, y: y0 + 2, w: play.w - (wide ? 4 : 0), h: 62 } : null
  const under = strip ? strip.y + strip.h + 18 : y0 + (wide ? 12 : 8)

  /** Three of them in a wide window, where it is low: nothing but the numbers under each, so that its squares are as big as can be. */
  const three = (): Spot[] => {
    const gap = Math.max(16, label)
    const w = (x1 - x0 - gap * 2) / 3
    const row = 48 * dp
    const c = Math.min(
      cell,
      (w - off - beside) / g.plot.cols,
      (biteY - 2 - row - below - off - under) / g.plot.rows,
    )
    return Array.from({ length: 3 }, (_, i): Spot => {
      const x = x0 + i * (w + gap)
      const plot: Grid = { ...g.plot, c, x: x + off, y: under + off }
      const y = plot.y + plot.rows * c + below
      const sw = (w - 10) * 0.46
      const tray = { x: x + 2, y, w: sw, h: row }
      const math = { x: x + sw + 12, y, w: w - 14 - sw, h: row }
      return { plot, block: { tray, sign: tray, math, tag: true } }
    })
  }
  /**
   * Two or three plots side by side, each with its tray under it, and its numbers beside it or between the two: whichever leaves
   * the squares bigger.
   */
  const across = (count: number): Spot[] => {
    const gap = Math.max(18, label)
    const w = (x1 - x0 - gap * (count - 1)) / count
    // Two trays go to the bottom, no wider than there is room for beside Submit; three stay over it.
    const low = count === 2 ? y1 : biteY
    const last = x0 + (count - 1) * (w + gap)
    const tw = Math.min(w, low > biteY ? biteX - 10 - last : w) - 4
    const side = Math.max(78, least * 3.7)
    const row = Math.max(48, least * 2.5)
    const h = low - under
    const deepest = Math.min(tw * 0.62, 300)
    const squares = (aside: number, over: number): number =>
      Math.min(
        cell,
        (w - aside - off) / g.plot.cols,
        (h - off - below - 4 - over - Math.max(84, Math.min(h * 0.27, deepest))) / g.plot.rows,
      )
    const aside = squares(side + beside + 3, 0)
    const between = squares(beside, row + 12)
    const c = Math.max(aside, between)
    const free = h - off - below - 4 - c * g.plot.rows - (between > aside ? row + 12 : 0) - deepest
    const top = under + Math.max(0, Math.min(70, free * 0.4))
    return Array.from({ length: count }, (_, i): Spot => {
      const x = x0 + i * (w + gap)
      const wide = plotWide(c) + off
      const plot: Grid = {
        ...g.plot,
        c,
        x: x + off + (between > aside ? Math.max(0, (w - wide - beside) / 2) : 0),
        y: top + off,
      }
      const foot = plot.y + plot.rows * c + below
      if (between > aside) {
        const y = foot + row + 10
        const sw = (w - 14) * 0.42
        return {
          plot,
          block: {
            tray: { x: x + 2, y, w: tw, h: Math.min(low - y - 4, deepest) },
            sign: { x: x + 2, y: foot, w: sw, h: row },
            math: { x: x + sw + 12, y: foot, w: w - 14 - sw, h: row },
          },
        }
      }
      const sx = plot.x + plot.cols * c + beside + 3
      const sw = Math.min(x + w - sx, 150)
      const deep = Math.min(plot.rows * c * 0.46, 84, sw * 0.9)
      const mid = plot.y + (plot.rows * c) / 2
      return {
        plot,
        block: {
          tray: { x: x + 2, y: foot, w: tw, h: Math.min(low - foot - 4, deepest) },
          sign: { x: sx, y: mid - deep - 5, w: sw, h: deep },
          math: { x: sx, y: mid + 5, w: sw, h: deep },
        },
      }
    })
  }
  const plotWide = (c: number): number => c * g.plot.cols
  const down = (count: number): Spot[] => {
    const gap = 16
    const h = (y1 - under - gap * (count - 1)) / count
    return Array.from({ length: count }, (_, i): Spot => {
      const y = under + i * (h + gap)
      if (count > 2) {
        const side = play.w * 0.32
        const from = side + 6 + label
        // The next plot's string and its number are right under this one's spade.
        const foot = below + label - gap
        const plot = gridIn(
          { x: x0 + from, y, w: play.w - from, h },
          g.plot,
          off,
          cell,
          false,
          foot,
        )
        return {
          plot,
          block: blockIn({ x: x0 + 2, y: y + 6, w: side, h: Math.min(h - 12, side * 1.2) }, least),
        }
      }
      const plot = gridIn({ x: x0, y, w: play.w, h: h * 0.7 }, g.plot, off, cell, true)
      const low = plot.y + plot.rows * plot.c + below
      return {
        plot,
        block: blockIn(
          { x: x0 + 6, y: low, w: play.w - 12, h: Math.min(y + h - low - 4, 150) },
          least,
        ),
      }
    })
  }

  let spots: readonly Spot[] = []
  let [plantIt, shelf] = [NONE, NONE]
  if (g.job === 'beds') {
    const count = g.trays.length
    if (count === 1) spots = [pair(under)]
    else if (shape === 'tall') spots = down(count)
    else {
      spots = across(count)
      const bare = count === 3 && wide ? three() : []
      if ((bare[0]?.plot.c ?? 0) > (spots[0]?.plot.c ?? 0) * 1.1) spots = bare
    }
  }
  if (g.job === 'shelf') {
    const deep = wide ? Math.max(118, 74 * dp) : shape === 'tall' ? 236 : 150
    shelf = { x: x0, y: y1 - deep, w: (wide ? biteX : x1) - x0, h: deep }
    const press = { w: 150 * dp, h: 50 * dp }
    if (shape === 'tall') {
      const plot = gridIn(
        {
          x: x0,
          y: under,
          w: play.w,
          h: Math.min(400, shelf.y - under - Math.max(press.h, least * 7) - 46 - below),
        },
        g.plot,
        off,
        cell,
      )
      const y = plot.y + plot.rows * plot.c + below
      const h = Math.min(230, shelf.y - y - 16)
      const block = blockIn({ x: x0 + 4, y, w: play.w - press.w - 26, h }, least)
      spots = [{ plot, block }]
      plantIt = { x: x1 - press.w - 4, y: y + (h - press.h) / 2, w: press.w, h: press.h }
      // GP-19: a long bed has bigger squares standing up. Then the shelf is one row, and all the rest is beside the plot.
      const deep1 = 102
      const low = y1 - deep1
      const bw = 150 * dp
      const up = gridIn(
        { x: x0, y: under, w: play.w - bw - 22, h: low - 14 - under },
        turned(g.plot),
        off,
        cell,
        true,
        below - 12,
      )
      if (up.c > plot.c * 1.02) {
        shelf = { x: x0, y: low, w: play.w, h: deep1 }
        const room = play.w - bw - 22 - off - up.cols * up.c - 12
        const aside: Rect = { x: x1 - bw - 4 - room * 0.4, y: under + off, w: bw, h: 0 }
        const grid = { ...up, x: x0 + off + room * 0.3 }
        const row = 48 * dp
        const deep = Math.min(low - 14 - aside.y - row * 2 - press.h - 48, bw * 1.25)
        const at = (k: number): number => aside.y + deep + 12 + k * (row + 10)
        spots = [
          {
            plot: grid,
            block: {
              tray: { ...aside, h: deep },
              sign: { ...aside, y: at(0), h: row },
              math: { ...aside, y: at(1), h: row },
            },
          },
        ]
        plantIt = { x: aside.x, y: at(2) + 14, w: press.w, h: press.h }
      }
    } else {
      const side = Math.max(press.w + 20, play.w * (wide ? 0.22 : 0.27))
      const low = shelf.y - 20
      const area: Rect = { x: x0, y: under, w: play.w - side - 24, h: low - under }
      let plot = gridIn(area, g.plot, off, cell, false, below - 12)
      // The plot and the tray together are in the middle.
      const long = off + plot.cols * plot.c + 44
      const sw = Math.min(play.w - long - 4, 400)
      const left = x0 + (play.w - long - sw) / 2
      plot = { ...plot, x: left + off }
      const bx = left + long
      const floor = wide ? Math.min(biteY, low + 12) : low
      const block = blockIn(
        { x: bx, y: under + 2, w: sw, h: Math.min(floor - under - press.h - 18, side) },
        least,
      )
      const by = Math.max(block.math.y + block.math.h, block.sign.y + block.sign.h) + 14
      plantIt = { x: bx + (sw - press.w) / 2, y: by, w: press.w, h: press.h }
      spots = [{ plot, block }]
    }
  }

  // Level 4: the trays in a row under the fence, and the planter with its trailer below them.
  let trays: Rect[] = []
  let [planter, trailer] = [NONE, NONE]
  if (g.job === 'planter') {
    const gap = 12
    const tall = shape === 'tall'
    const each = tall ? 3 : 5
    const w = (play.w - gap * (each - 1)) / each
    const h = Math.min(w * 0.95, play.h * (tall ? 0.19 : 0.37))
    trays = g.trays.map((_, i): Rect => {
      const row = Math.floor(i / each)
      const inRow = row === 0 ? each : g.trays.length - each
      const shift = (play.w - inRow * w - (inRow - 1) * gap) / 2
      return { x: x0 + shift + (i % each) * (w + gap), y: y0 + 2 + row * (h + gap), w, h }
    })
    const top = y0 + 2 + Math.ceil(5 / each) * (h + gap) + 14
    if (tall) {
      const deep = (y1 - top - 14) / 2
      planter = { x: x0, y: top, w: play.w, h: deep }
      trailer = { x: x0, y: top + deep + 14, w: play.w, h: deep }
    } else {
      const right = (wide ? biteX : x1) - 4
      const pw = Math.min(430, (right - x0) * 0.44, g.row * 50 + 84)
      const high = Math.min(y1 - top, 330)
      const y = top + (y1 - top - high) * 0.45
      planter = { x: x0, y, w: pw, h: high }
      trailer = { x: x0 + pw, y, w: right - x0 - pw, h: high }
    }
  }

  // The reason: a bed at the left and the board at its right, as at level 1; in an upright window one over the other.
  const open: Rect = {
    x: x0,
    y: y0,
    w: play.w,
    h: (wide ? view.bottom - (view.safe.bottom + 84) * dp : y1) - y0,
  }
  const deep = y1 - under
  const why =
    shape === 'tall'
      ? {
          area: { x: x0, y: under, w: play.w, h: deep * 0.6 },
          board: { x: x0 + 8, y: under + deep * 0.62, w: play.w - 16, h: deep * 0.37 },
        }
      : wide
        ? {
            area: { x: x0, y: under, w: again - x0, h: deep },
            board: {
              x: again + 12,
              y: under + 4,
              w: x1 - again - 14,
              h: open.y + open.h - under - 14,
            },
          }
        : {
            area: { x: x0, y: under, w: play.w * 0.6, h: deep },
            board: { x: x0 + play.w * 0.62, y: under + off, w: play.w * 0.37, h: deep * 0.8 },
          }
  return {
    shape,
    dp,
    play,
    least,
    foot: y0 - 9,
    spots,
    strip,
    off,
    size,
    trays,
    planter,
    trailer,
    plantIt,
    shelf,
    why,
    open,
  }
}
/** The biggest a round sign may be on a phone, and the least: a finger's width either way (SH-31). */
export const grip = (q: Plan, c: number): number => Math.max(20 * q.dp, Math.min(30, c * 0.42)) / 25
/** How far a spade reaches from where it stands, its round grip and its handle over that; and how far in from the plot's edges it stops. */
const SPADE = { r: 27.4, up: 64, over: 0.6, under: 0.3 }
/** Where a spade `k` big stands: just off its bed's corner, and never off the plot. */
export function cornerOf(g: Grid, b: Bed, k: number): { readonly x: number; readonly y: number } {
  const off = 15 * k
  return {
    x: Math.min(g.x + b.cols * g.c + off, g.x + g.cols * g.c - off * SPADE.over),
    y: Math.min(g.y + b.rows * g.c + off, g.y + g.rows * g.c - off * SPADE.under),
  }
}
/** All that a spade at a bed's corner covers. */
export function spadeBox(q: Plan, g: Grid, b: Bed): Rect {
  const k = grip(q, g.c)
  const { x, y } = cornerOf(g, b, k)
  return {
    x: x - SPADE.r * k,
    y: y - SPADE.up * k,
    w: SPADE.r * 2 * k,
    h: (SPADE.up + SPADE.r) * k,
  }
}
