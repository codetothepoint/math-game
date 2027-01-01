// Where everything in the Kite Shop goes, for any window (specs/stalls/w04-kite-shop.md §2): the wall of kites, the board with the
// questions, Gertrude and the child. The drawing's units are the window's own pixels.
import type { Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { clamp, foot, rect, right } from './pen.ts'
import type { Job } from './rounds.ts'

const BAR = 58
interface Base {
  readonly u: number
  readonly small: boolean
  readonly place: Place
  readonly wall: Rect
  readonly board: Rect
  /** The child's feet, and how big it is. */
  readonly child: Point & { readonly k: number }
  /** What the child says, and where its kite is once it holds one. */
  readonly says: Rect
  /** Where the questions are on their board, and the words over them. */
  readonly list: Rect
  readonly head: Rect
  /** Where the wall says how many are left, where that isn't on the wall itself. */
  readonly sign: Rect | null
  readonly cols: 1 | 2
  readonly floor: number
}
export function base(v: View, shape: Shape): Base {
  const { safe } = v
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const [l, r, t, b] = [
    v.left + safe.left,
    v.right - safe.right,
    v.top + safe.top,
    v.bottom - safe.bottom,
  ]
  const [w0, h0] = [r - l, b - t]
  const isWide = shape === 'wide'
  const u = isWide
    ? clamp(Math.min(h0 / 400, w0 / 927), 0.8, 1.45)
    : shape === 'square'
      ? clamp(Math.min(h0 / 830, w0 / 830) * 1.12, 0.85, 1.35)
      : clamp(Math.min(h0 / 860, w0 / 400), 0.8, 1.4)
  const small = isWide ? h0 < 370 || w0 < 700 : h0 < 700
  const top = t + BAR + (small ? 2 : 5)
  const gap = small ? 6 : 9
  // Both ways out of the round share the top bar, as in every shop.
  const room = w0 - 124
  const realW = isWide && small ? 76 : clamp(room * 0.4, 80, 112)
  const learnW = isWide && small ? 98 : Math.min(156, room - realW - 8)
  // In a wide window the two counts stand in the top bar too, each over what it counts.
  const learnX = l + 62 + (isWide ? 0 : (room - learnW - realW - 8) / 2)
  const column = isWide ? clamp(w0 * 0.275, 226, 370) : 0
  const [big, less] = isWide
    ? [(column - 8) * 0.52, (column - 8) * 0.48]
    : w0 < 350
      ? [112, 108]
      : [shape === 'tall' ? 138 : 150, 124]
  // Submit begins where the board does, and ends at the notepad's button.
  const at = submitAt(W, H, safe, 54, isWide ? column + 10 : 192)
  const send = rect(v.left + at.x, v.top + at.y, at.w, at.h)
  const feet = b - 68
  const buttons: Record<Name, Rect> = {
    submit: send,
    next: rect(r - 10 - big, feet, big, 54),
    again: rect(r - 18 - big - less, feet, less, 54),
    learnHow: rect(learnX, t + 5, learnW, 48),
  }
  const forReal = rect(learnX + learnW + 8, t + 7, realW, 42)
  const corner = rect(r - 18 - big - less, b - 78, 18 + big + less, 78)
  const common = { u, small, floor: 0 }
  const title = (small ? 20 : 27) * Math.max(1, u * 0.95)
  if (isWide) {
    const left = clamp(w0 * 0.222, 118, 300)
    const board = rect(r - 10 - column, top, column, send.y - (small ? 6 : 9) - top)
    const wall = rect(l + 10 + left + gap, top, board.x - gap - (l + 10 + left + gap), b - 8 - top)
    const ground = b - 9
    const mark = Math.max(wall.x, learnX + learnW + 8 + realW + 8)
    const head = board.x
    const words = small ? (h0 < 340 ? 88 : 92) : 76 * u
    const k = clamp(Math.min((ground - top - words - 20) / 118, left / 142), 0.5, 3.4)
    const childK = small
      ? clamp((ground - top - words) / 210, 0.55, 1)
      : clamp(Math.min(k * 0.72, left / 190), 0.5, 2.2)
    const cx = small ? l + 10 + left * 0.5 : l + 8 + left - 50 * childK
    const headTop = ground - 126 * childK
    const gx = l + 8 + 42 * k
    const mine = small
      ? rect(l + 8, top + words + 14, left + 2, headTop - 14 - (top + words + 14))
      : rect(
          gx + 22 * k,
          top + words + 8,
          l + 10 + left - gx - 22 * k,
          headTop - 11 - (top + words + 8),
        )
    return {
      ...common,
      wall,
      board,
      cols: (board.h - 10) / 5 < 47 ? 2 : 1,
      head: rect(head, t + 11, Math.min(right(board), r - 62) - head, top - t - 11),
      sign: rect(mark, t + 11, right(wall) - mark, top - t - 11),
      list: rect(board.x + 5, board.y + 4.5, board.w - 10, board.h - 9),
      child: { x: cx, y: ground, k: childK },
      says: mine,
      floor: ground - 34 * u,
      place: {
        play: rect(l + 10, top, w0 - 20, b - 8 - top),
        corner,
        // In a low window there is only room for the child, and she is out of sight.
        keeper: small
          ? { x: l - 400, y: ground, k: 0.5, phi: 0 }
          : { x: gx, y: ground, k, phi: 0.5 },
        say: {
          ...rect(l + 8, top, left + 2, words),
          ...{ rows: 6, size: (small ? 14 : 17) * u, least: small ? 11.5 : 13, tail: 'down' },
          to: { x: small ? cx : gx, y: top + words + 10 },
        },
        buttons,
        forReal,
      },
    }
  }
  // Gertrude is at the bottom left, with what she says beside her over the button.
  const band =
    shape === 'tall'
      ? clamp(h0 * 0.18, small ? 112 : 130, 200) * (u < 0.95 && !small ? 0.94 : 1)
      : clamp(h0 * 0.19, 140, 210)
  // All of her is in sight, and her chair.
  const k = clamp((band - 8) / 112, 0.9, 2)
  const [x, ground] = [l + 6 + 42 * k, b - 7]
  const from = x + 44 * k + 10
  const over = b - band
  const tall = shape === 'tall'
  const width = w0 - 16
  const chip = small ? (h0 < 600 ? 44 : 46) : Math.max(48, 54 * u)
  const strip = tall ? (h0 < 600 ? 62 : small ? 74 : 96 * u) : 0
  const high = tall ? strip + 3 * (chip + 5) + 12 : title + 3 * (chip + 6) + 14
  const board = rect(l + 8, over - 5 - high, width, high)
  const wall = rect(l + 8, top, width, board.y - gap - top)
  const childK = tall ? (strip - 6) / 132 : Math.min((high - 24) / 136, 1.6)
  const cx = board.x + (tall ? 50 * childK + 6 : 54 * childK + 10)
  const side = tall ? 0 : 100 * childK + clamp(width * 0.17, 128, 190)
  const list = tall
    ? rect(board.x + 7, board.y + strip + 3, width - 14, high - strip - 9)
    : rect(board.x + side + 12, board.y + 5 + title, width - side - 20, high - title - 12)
  return {
    ...common,
    wall,
    board,
    cols: 2,
    list,
    sign: null,
    head: tall
      ? rect(cx + 50 * childK, board.y + 4, right(board) - 10 - cx - 50 * childK, title)
      : rect(list.x, board.y + 5, list.w, title),
    child: { x: cx, y: tall ? board.y + strip : foot(board) - 9, k: childK },
    says: tall
      ? rect(
          cx + 50 * childK + 12,
          board.y + 5 + title,
          right(board) - 10 - cx - 50 * childK - 12,
          strip - title - 6,
        )
      : rect(cx + 48 * childK + 12, board.y + 14, list.x - 10 - (cx + 48 * childK + 12), high - 28),
    place: {
      play: rect(l + 8, top, width, over - 6 - top),
      corner,
      keeper: { x, y: ground, k, phi: 0.5 },
      say: {
        ...rect(from, over + 4, Math.min(r - 10 - from, 420 * u), send.y - over - 14),
        ...{ rows: 4, size: (tall ? 17 : 19) * u, least: small ? 11.5 : 13, tail: 'left' },
        to: { x: x + 26 * k, y: ground - 74 * k },
      },
      buttons,
      forReal,
    },
  }
}
export const place = (v: View, shape: Shape): Place => base(v, shape).place

/** One kite's card: all of it, and the part that the kite has. */
export interface Card {
  readonly r: Rect
  /** The line it hangs from. */
  readonly line: number
  readonly kite: Rect
  readonly tail: number
  /** KS-27: where its name goes, or nothing. */
  readonly name: (Point & { readonly size: number; readonly w: number }) | null
}
export interface Plan extends Omit<Base, 'place' | 'sign'> {
  readonly shape: Shape
  readonly cards: readonly Card[]
  readonly chips: readonly Rect[]
  /** Where the wall says how many are left, and whether that stands over it. */
  readonly sign: Rect
  readonly over: boolean
}
export function plan({ shape, view }: Pick<Layout, 'shape' | 'view'>, job: Job): Plan {
  const q = base(view, shape)
  const { wall, list, cols, u, small } = q
  const many = job.kites.length
  const head = (small ? 22 : 29) * Math.max(1, u * 0.95)
  const pad = small ? 5 : 9
  const sign = q.sign ?? rect(wall.x + pad + 2, wall.y + 2, wall.w - 2 * pad - 4, head)
  const from0 = q.sign ? wall.y + (small ? 5 : 9) : foot(sign) + 2
  const room = rect(wall.x + pad, from0, wall.w - 2 * pad, foot(wall) - pad - from0)
  const size = job.named ? (small ? clamp(11 * u, 9.5, 12) : clamp(14 * u, 14, 20)) : 0
  const g = small ? 4 : 7
  const pegs = small ? 5 : 7
  // On the smallest phones the longest name has two rows.
  const broken = (cw: number): boolean => small && cw < size * 6.7 + 7
  const label = (cw: number): number => size * (size && broken(cw) ? 2.1 : 1.15)
  // As many in a row as makes the kites biggest.
  const sized = (c: number) => {
    const rows = Math.ceil(many / c)
    const cw = (room.w - g * (c - 1)) / c
    const ch = (room.h - g * 0.6 * (rows - 1)) / rows - pegs
    const edge = small ? 4 : size ? 5 : 8
    const tail = clamp(ch * (size ? 0.13 : 0.2), 7, 50)
    const kh = ch - 2 * edge - tail - label(cw) - 3
    return { c, rows, cw, ch, edge, tail, k: Math.min(cw - 2 * edge, kh * 1.12) }
  }
  const named = (c: number): boolean =>
    !size || sized(c).cw > size * (small ? 5 : 6.7) + 7 || c === 1
  const best = Array.from({ length: many }, (_, i) => sized(i + 1))
    .filter((s) => named(s.c) && Math.min(s.cw, s.ch) >= 44)
    .sort((a, b) => b.k - a.k)[0]
  const s = best ?? sized(Math.ceil(Math.sqrt(many)))
  const cw = Math.min(s.cw, s.ch * (size ? 1.9 : 1.3))
  const step = Math.min(cw + g * 3, (room.w - cw) / Math.max(1, s.c - 1))
  const ch = Math.min(s.ch, cw * 1.55)
  const down = s.rows > 1 ? Math.min(ch + pegs + g * 3, (room.h - ch - pegs) / (s.rows - 1)) : 0
  const y0 = room.y + pegs + (room.h - pegs - ch - down * (s.rows - 1)) / 2
  // No row has more than one kite fewer than another.
  const inRow = Array.from(
    { length: s.rows },
    (_, i) => Math.floor(many / s.rows) + (i < many % s.rows ? 1 : 0),
  )
  const cards: Card[] = inRow.flatMap((c, row) =>
    Array.from({ length: c }, (_, i) => {
      const x = room.x + room.w / 2 - cw / 2 + (i - (c - 1) / 2) * step
      const r = rect(x, y0 + row * down, cw, ch)
      const { edge } = s
      // A tail may hang from a corner at the side.
      const inset = size ? 2 : cw * 0.045
      const kh = ch - 2 * edge - s.tail - label(s.cw) - 3
      return {
        r,
        line: r.y - pegs * 0.35,
        kite: rect(x + edge + inset, r.y + edge + 4, cw - 2 * (edge + inset), kh),
        tail: s.tail,
        name: size ? { x: x + cw / 2, y: foot(r) - 3 - label(s.cw) * 0.48, size, w: cw - 7 } : null,
      }
    }),
  )
  const lines = Math.ceil(job.asks.length / cols)
  const between = small ? 2 : shape === 'wide' ? 2.6 : 6
  const chipH = Math.min((list.h - between * (lines - 1)) / lines, 104)
  const every = lines > 1 ? Math.min(chipH + 14, (list.h - chipH) / (lines - 1)) : 0
  const chipW = (list.w - 6 * (cols - 1)) / cols
  const from = list.y + (list.h - chipH - every * (lines - 1)) / 2
  const chips = job.asks.map((_, i) =>
    rect(list.x + (i % cols) * (chipW + 6), from + Math.floor(i / cols) * every, chipW, chipH),
  )
  return { ...q, shape, cards, chips, sign, over: q.sign !== null }
}
