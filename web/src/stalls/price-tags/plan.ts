// Where everything in Price Tags goes (specs/stalls/w04-price-tags.md PT-01, SH-30): in a tall window three shelves, one over the
// other; in a wide one three things side by side on one counter, with their tags hanging down its front; and in a square one the same
// with the things on a shelf over it. While the player works the stamps take their room; once the shop is open the shelves have
// all of it (PT-10).
import { lerp, type Point } from '../../town-games/stage.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import type { Shelf } from './rounds.ts'
import { TAG } from './tags.ts'

export interface Spot {
  /** The top edge of the shelf where its worth stands, and of the one where it does itself: mostly the same one. */
  readonly edge: number
  readonly stand: number
  /** What belongs to this thing: a tag let go in here goes to it. */
  readonly cell: Rect
  /** The thing's middle and its size. */
  readonly thing: { readonly x: number; readonly k: number }
  /** What it is worth, standing on the shelf: while the player works, and as squares. */
  readonly card: Rect
  /** The middle of its squares, and how big one is. */
  readonly mid: number
  readonly side: number
  /** From where to where there is room over its square to say what the square is: clear of who buys the thing (PT-10). */
  readonly over: readonly [from: number, to: number]
  /** The tag's middle and its size, and the hook its string is on. */
  readonly tag: { readonly x: number; readonly y: number; readonly k: number }
  readonly hook: Point
}
export interface Plan {
  readonly tall: boolean
  /** The things have a shelf of their own over the counter. */
  readonly high: boolean
  readonly spots: readonly Spot[]
  /** The letters by a square, and the ones on the slip under it, with how high that is. */
  readonly label: number
  readonly write: number
  readonly slip: number
  readonly tray: Rect
  readonly stamp: (d: number) => Rect
}
export const BOARD = 26
/** Between two dollars beside each other. */
export const BETWEEN = 10
/** A thing's room: about as wide as it is high, with a handle sticking out. */
const ONE_THING = 114

/** The tray of stamps, as deep as two rows of them where one would have them smaller than a finger. */
function stamps(at: Layout) {
  const { play, corner, shape, view } = at
  const finger = 49 * view.dp
  const x = play.x + (shape === 'tall' ? -4 : 0)
  const w = (shape === 'wide' ? corner.x - 14 : play.x + play.w) - x + (shape === 'tall' ? 4 : 0)
  const rows = (w - 16) / 10 - 6 >= finger ? 1 : 2
  const each = (w - 16) / (10 / rows)
  const high = Math.max(finger, rows === 1 ? 82 : 70)
  const deep = rows * (high + 8) + 14
  const tray: Rect = { x, y: play.y + play.h - deep, w, h: deep }
  const stamp = (d: number): Rect => ({
    x: x + 8 + (d % (10 / rows)) * each + 3,
    y: tray.y + 10 + Math.floor(d / (10 / rows)) * (high + 8),
    w: each - 6,
    h: high,
  })
  return { tray, stamp }
}

function shelves(at: Layout, round: Shelf, open: boolean, tray: Rect | null): Spot[] {
  const { play, view } = at
  const label = labelOf(at)
  const slip = slipOf(writeOf(at))
  const top = play.y + 2
  const bottom = tray && !open ? tray.y - 4 : play.y + play.h - 2
  const n = round.things.length
  const high = (bottom - top) / n
  const under = tray && !open ? BOARD + 12 : slip + 8
  const room = high - under - 8
  const right = play.x + play.w
  const small = round.over && open
  const tagK = small ? 0.8 : 0.97
  const k = small ? 0.84 : Math.min(1.36, room / 116)
  const thing = { x: play.x + 2 + 57 * k, k }
  const tagX = right - (TAG.w / 2) * tagK - 6
  const [from, to] = [thing.x + 57 * k + 6, tagX - (TAG.w / 2) * tagK - 6]
  const two = round.over ? 2 : 1
  const side = Math.min(
    room - label - 4,
    (to - from - BETWEEN * (two - 1)) / two,
    round.over ? 160 : 190,
  )
  const cardW = Math.min(to - from, round.over ? 200 : 158)
  const cardH = Math.min(room - 6, 150)
  return round.things.map((_, i) => {
    const y = top + high * i
    const edge = y + high - under
    const mid = (from + to) / 2
    const tall = Math.max(side / 2, (TAG.h / 2) * tagK + 32)
    const tag = {
      x: tagX,
      y: edge - Math.min(tall, room - (TAG.h / 2) * tagK - 14),
      k: tagK,
    }
    return {
      edge,
      stand: edge,
      cell: { x: view.left, y, w: view.right - view.left, h: high },
      thing,
      card: { x: mid - cardW / 2, y: edge - cardH, w: cardW, h: cardH },
      mid,
      side,
      over: [thing.x + 50 * k, tag.x - (TAG.w / 2 - 26) * tagK - 10],
      tag,
      hook: {
        x: tag.x - (TAG.w / 2 - 26) * tagK,
        y: Math.max(y + 8, tag.y - (TAG.h / 2) * tagK - 34),
      },
    }
  })
}

/** Room at the counter's end for the mouse who sleeps there (PT-06). */
const BED = 68
function counter(at: Layout, round: Shelf, open: boolean, tray: Rect | null): Spot[] {
  const { play, corner, shape } = at
  const wide = shape === 'wide'
  const label = labelOf(at)
  const slip = slipOf(writeOf(at))
  const n = round.things.length
  const w = (play.w - BED) / n
  const top = play.y + 4
  const floor = wide ? corner.y - 4 : play.y + play.h - 10
  const tagK = Math.min(1, (w - 16) / TAG.w)
  const tagH = TAG.h * tagK
  const small = round.over && open
  // A sum on a card wants more room than the thing beside it.
  const k = small ? 0.78 : Math.min(1.34, (w * (round.over ? 0.36 : 0.42)) / ONE_THING)
  // Under the edge: the slip, the tag, and what is said about it. The squares are as big as that lets them be.
  const after = slip + 14 + tagH + label + 14
  const two = round.over ? 2 : 1
  const side = Math.min(
    floor - after - top - label - 6,
    (w - ONE_THING * k - 14 - BETWEEN * (two - 1)) / two,
    200,
  )
  const spare = floor - after - top - label - 6 - side
  const last = floor - after - Math.max(0, spare) * 0.42
  const before = tray && !open ? tray.y - 8 : floor
  const edge = open ? last : Math.min(last, before - tagH - BOARD - 22)
  const tagY = open
    ? edge + slip + 14 + tagH / 2
    : edge + BOARD + 12 + tagH / 2 + Math.max(0, Math.min(16, before - edge - BOARD - 22 - tagH))
  const cardW = Math.min(w - ONE_THING * k - 14, round.over ? 200 : 170)
  const cardH = Math.min(edge - top - 4, 158, Math.max(cardW, 130))
  // A customer's head is as wide as this on each side of a thing, there and at the next one.
  const head = 30 * Math.min((108 * k + 62) / 106, (edge - play.y - 2) / 112) + 4
  return round.things.map((_, i) => {
    const x = play.x + i * w
    const all = ONE_THING * k + 6 + (side * two + BETWEEN * (two - 1))
    const pad = Math.max(0, (w - all) / 2 - 2)
    const from = x + pad + ONE_THING * k + 6
    const mid = from + (side * two + BETWEEN * (two - 1)) / 2
    const tag = { x: x + w / 2, y: tagY, k: tagK }
    return {
      edge,
      stand: edge,
      cell: { x, y: play.y, w: w + (i === n - 1 ? BED : 0), h: floor - play.y },
      thing: { x: x + pad + (ONE_THING * k) / 2, k },
      card: {
        x: Math.min(mid - cardW / 2, x + w - cardW - 3),
        y: edge - cardH,
        w: cardW,
        h: cardH,
      },
      mid,
      side,
      over: [x + pad + (ONE_THING * k) / 2 + head, x + w + pad + (ONE_THING * k) / 2 - head],
      tag,
      hook: { x: tag.x - (TAG.w / 2 - 26) * tagK, y: edge + BOARD * 0.5 },
    }
  })
}
/** Where there is height enough: the things on a shelf, and what they are worth on the counter under it. */
function bays(at: Layout, round: Shelf, open: boolean, tray: Rect | null): Spot[] {
  const { play, corner, shape } = at
  const label = labelOf(at)
  const slip = slipOf(writeOf(at))
  const n = round.things.length
  const w = play.w / n
  const top = play.y + 2
  const floor = shape === 'wide' ? corner.y - 4 : play.y + play.h - 10
  const tagK = Math.min(1.15, (w - 24) / TAG.w)
  const tagH = TAG.h * tagK
  const after = slip + 14 + tagH + label + 14
  const over = label + 14 + BOARD
  const k = Math.min(1.36, Math.max(0.9, (floor - top - after - over - 230) / 116))
  // A head shows over a thing when it is sold.
  const thing = ONE_THING * k + 54
  const two = round.over ? 2 : 1
  const room = floor - top - after - over - thing
  const side = Math.min(room, (w - 22 - BETWEEN * (two - 1)) / two, 230)
  const spare = Math.max(0, room - side)
  const last = floor - after - spare * 0.4
  const chewed = tray !== null
  const before = tray && !open ? tray.y - 8 : floor
  const edge = open || !chewed ? last : Math.min(last, before - tagH - BOARD - 22)
  const cardH = Math.min(edge - top - BOARD - ONE_THING * k - 18, 158)
  const cardW = Math.min(w - 30, round.over ? 206 : 170)
  const stand = edge - (open || !chewed ? side + over : cardH + 14 + BOARD)
  return round.things.map((_, i) => {
    const x = play.x + i * w
    const mid = x + w / 2
    const tag = {
      x: mid,
      y: open ? edge + slip + 14 + tagH / 2 : edge + BOARD + 14 + tagH / 2,
      k: tagK,
    }
    return {
      edge,
      stand,
      cell: { x, y: play.y, w, h: floor - play.y },
      thing: { x: mid, k },
      card: { x: mid - cardW / 2, y: edge - cardH, w: cardW, h: cardH },
      mid,
      side,
      over: [x + 14, x + w - 14],
      tag,
      hook: { x: tag.x - (TAG.w / 2 - 26) * tagK, y: edge + BOARD * 0.5 },
    }
  })
}
const labelOf = (at: Layout): number => Math.max(20, 13.2 * at.view.dp)
/** Bigger on the slip, where a window has the height for it. */
const writeOf = (at: Layout): number =>
  Math.max(labelOf(at), at.shape === 'wide' && at.play.h < 600 ? 21 : at.play.h > 900 ? 27 : 23)
const slipOf = (write: number): number => write * 2.12 + 12

/** `open`: from 0, the player at work, to 1, the shop open. */
export function plan(at: Layout, round: Shelf, open: number): Plan {
  const chewed = round.tags.some((t) => t.hole !== null)
  const { tray, stamp } = stamps(at)
  const tall = at.shape === 'tall'
  const high = !tall && at.play.h - (at.shape === 'wide' ? at.corner.h : 0) > 540
  const place = tall ? shelves : high ? bays : counter
  const write = writeOf(at)
  const spots = (yes: boolean): Spot[] => place(at, round, yes, chewed ? tray : null)
  const more = { tall, high, label: labelOf(at), write, slip: slipOf(write), tray, stamp }
  if (open === 0 || open === 1) return { ...more, spots: spots(open === 1) }
  const [a, b] = [spots(false), spots(true)]
  return { ...more, spots: a.flatMap((s, i) => (b[i] ? between(s, b[i], open) : [])) }
}
function between(a: Spot, b: Spot, t: number): Spot {
  const n = (x: number, y: number): number => lerp(x, y, t)
  const rect = (p: Rect, q: Rect): Rect => ({
    x: n(p.x, q.x),
    y: n(p.y, q.y),
    w: n(p.w, q.w),
    h: n(p.h, q.h),
  })
  return {
    edge: n(a.edge, b.edge),
    stand: n(a.stand, b.stand),
    cell: rect(a.cell, b.cell),
    thing: { x: n(a.thing.x, b.thing.x), k: n(a.thing.k, b.thing.k) },
    card: rect(a.card, b.card),
    mid: n(a.mid, b.mid),
    side: n(a.side, b.side),
    over: [n(a.over[0], b.over[0]), n(a.over[1], b.over[1])],
    tag: { x: n(a.tag.x, b.tag.x), y: n(a.tag.y, b.tag.y), k: n(a.tag.k, b.tag.k) },
    hook: { x: n(a.hook.x, b.hook.x), y: n(a.hook.y, b.hook.y) },
  }
}
