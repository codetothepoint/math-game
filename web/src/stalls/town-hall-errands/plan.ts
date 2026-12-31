// Where everything of the Harvest Festival is in a window (specs/stalls/w04-town-hall-errands.md §3): who is coming, the purse, the
// lawn, and the market's shelf, which leaves the buttons' corner free. The numbers are in the drawing's own units.
import type { Layout, Rect } from '../shop/kind.ts'
import type { Job } from './rounds.ts'

export interface Plan {
  readonly job: Job
  /** Who is coming, or who can be invited. Not there where the shelf has the guests. */
  readonly who: Rect | null
  /** Side by side in it, or one under another. */
  readonly across: boolean
  readonly purse: Rect | null
  readonly lawn: Rect
  readonly shelf: Rect
  /** Where the result has its reasons, clear of Again and Next. */
  readonly why: Rect
  /** Letters: the smallest, and those of a heading. */
  readonly small: number
  readonly big: number
  readonly dp: number
}
const GAP = 10
/** Again and Next, from the window's safe edge, in dp: the frame puts them there. */
const BUTTONS = 298

export function plan({ shape, play, corner, view }: Layout, job: Job): Plan {
  // A little air between it and what the keeper says.
  const p = shape === 'wide' ? { ...play, x: play.x + 8, w: play.w - 8 } : play
  const { dp } = view
  const small = Math.max(shape === 'wide' ? 18 : 19, 12.6 * dp)
  const big = small * 1.16
  const base = { job, small, big, dp }
  const foot = p.y + p.h
  if (shape === 'wide') {
    const high = Math.min(p.h * 0.4, Math.max(150, small * 7.6))
    const y = foot - high
    const right = corner.x - GAP
    const col = Math.min(p.w * 0.28, Math.max(230, small * 11.6))
    // The purse is beside the market, or in a narrow window at the head of the first column.
    const beside = right - p.x > small * 34
    const purseW = Math.max(150, small * 8.4)
    const top = { y: p.y, h: y - GAP - p.y }
    const why = {
      x: p.x,
      y,
      w: view.right - (view.safe.right + BUTTONS) * dp - p.x,
      h: high,
    }
    if (job === 'invite')
      return {
        ...base,
        who: null,
        across: false,
        purse: null,
        lawn: { x: p.x, ...top, w: p.w },
        shelf: { x: p.x, y, w: right - p.x, h: high },
        why,
      }
    const purse = beside
      ? { x: p.x, y, w: purseW, h: high }
      : { x: p.x, y: p.y, w: col, h: small * 3.4 }
    const from = beside ? p.x + purseW + GAP : p.x
    const under = beside ? p.y : p.y + purse.h + GAP
    return {
      ...base,
      who: { x: p.x, y: under, w: col, h: y - GAP - under },
      across: false,
      purse,
      lawn: { x: p.x + col + GAP, ...top, w: p.w - col - GAP },
      shelf: { x: from, y, w: right - from, h: high },
      why,
    }
  }
  // Upright: one under another, and all as wide as there is room for. The buttons have a row of their own under it.
  const tall = shape === 'tall'
  const high = Math.min(p.h * 0.32, Math.max(tall ? 200 : 176, small * 9))
  const shelf = { x: p.x, y: foot - high, w: p.w, h: high }
  const rest = { ...base, across: true, shelf, why: shelf }
  const lawn = (y: number): Rect => ({ x: p.x, y, w: p.w, h: shelf.y - GAP - y })
  if (job === 'invite') return { ...rest, who: null, purse: null, lawn: lawn(p.y) }
  const whoH = Math.min(p.h * 0.25, Math.max(150, small * (tall ? 9.4 : 7.8)))
  if (tall) {
    const purseH = Math.max(70, small * 3)
    return {
      ...rest,
      who: { x: p.x, y: p.y, w: p.w, h: whoH },
      purse: { x: p.x, y: p.y + whoH + GAP, w: p.w, h: purseH },
      lawn: lawn(p.y + whoH + purseH + GAP * 2),
    }
  }
  const purseW = Math.max(200, p.w * 0.26)
  return {
    ...rest,
    who: { x: p.x, y: p.y, w: p.w - purseW - GAP, h: whoH },
    purse: { x: p.x + p.w - purseW, y: p.y, w: purseW, h: whoH },
    lawn: lawn(p.y + whoH + GAP),
  }
}

/** So many boxes in a row, each as wide as its share. */
export function row({ x, y, w, h }: Rect, shares: readonly number[], gap = GAP): Rect[] {
  const all = shares.reduce((a, b) => a + b, 0)
  let at = x
  return shares.map((s) => {
    const wide = ((w - gap * (shares.length - 1)) * s) / all
    const r = { x: at, y, w: wide, h }
    at += wide + gap
    return r
  })
}
/** What is left of a card under its heading. */
export const under = ({ x, y, w, h }: Rect, head: number): Rect => ({
  x: x + 10,
  y: y + head,
  w: w - 20,
  h: h - head - 10,
})
export interface Spots {
  /** One for each ware, where they are for sale. */
  readonly wares: readonly Rect[]
  readonly loads: readonly Rect[]
}
/** Where each thing to tap has its card. */
export function spots(p: Plan, wares: readonly number[], loads: number): Spots {
  const head = p.big * 1.5
  const inside = under(p.shelf, head)
  if (p.job === 'invite') return { wares: [], loads: row(inside, Array(loads).fill(1) as number[]) }
  const sale = row(inside, wares)
  if (p.job === 'shop' || !p.who) return { wares: sale, loads: [] }
  const room = under(p.who, head)
  if (p.across) return { wares: sale, loads: row(room, Array(loads).fill(1) as number[]) }
  const h = (room.h - GAP * (loads - 1)) / loads
  return {
    wares: sale,
    loads: Array.from({ length: loads }, (_, i) => ({ ...room, y: room.y + i * (h + GAP), h })),
  }
}
