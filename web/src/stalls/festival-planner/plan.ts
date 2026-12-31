// Where everything stands in Festival Planner (specs/stalls/w04-festival-planner.md §2), in the drawing's units.
import { widthOf } from '../bakery/view/writing.js'
import { rowsOf, type Bit } from '../shop/board.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { wordsOf } from './amount.ts'
import { mostOf, type Job, type Work } from './job.ts'
import { nameOf } from './names.ts'
import { LEAST, SMALL, type Face, type Style } from './ticket.ts'
import { betweenOf, cardOf, signOf, SLATE } from './words.ts'

export interface BoardAt {
  /** The whole of it, with what it stands on. */
  readonly all: Rect
  /** Where the tickets go. */
  readonly in: Rect
  readonly sign: Rect
  /** The sign's words, in one row or two. */
  readonly rows: readonly (readonly [text: string, limit: boolean])[][]
  readonly size: number
  /** Another is right beside it: what is written under it stays under it. */
  readonly apart?: boolean
}
export interface BetweenAt extends Rect {
  /** `under`: one board is over the other, and this in a row of its own between them. On the smallest phones it is under both. */
  readonly under: boolean
  /** Its place is needed for the result, so it goes on its way. */
  readonly leaves: boolean
  /** Its picture: the middle of its foot, and how big it is. */
  readonly art: { readonly x: number; readonly y: number; readonly k: number }
  /** What is written, in rows: its name first, or all in one row. */
  readonly rows: readonly string[]
  readonly size: number
  /** The middle of the plate those are on, or of the times' plate alone. */
  readonly plate: { readonly x: number; readonly y: number }
}
export interface CardAt extends Rect {
  readonly words: readonly Bit[]
  readonly size: number
}
export interface Plan {
  readonly dp: number
  /** `low`: the card is beside the board. `one` and `two`: it is over it, with the tickets in a row, or in two. */
  readonly how: 'low' | 'one' | 'two'
  /** FV-06: on the smallest phones nothing is said twice, and everything is close together. */
  readonly snug: boolean
  readonly boards: readonly BoardAt[]
  /** Where they go for a result, if anywhere else. */
  readonly after: readonly BoardAt[] | null
  /** So many go on one of them. */
  readonly most: number
  /** Between two tickets on one. */
  readonly gap: number
  readonly card: CardAt | null
  /** Where the math of a result is, beside the boards (`low`). */
  readonly sum: Rect
  readonly slate: Rect & { readonly rows: readonly string[]; readonly size: number }
  /** What comes between the boards at level 2, with its name and its two times (FV-16). */
  readonly between: BetweenAt | null
  readonly heading: {
    readonly x: number
    readonly y: number
    readonly size: number
    readonly mid: boolean
  }
  /** Each ticket's own place. */
  readonly homes: readonly Rect[]
  readonly style: Style
  readonly faces: readonly Face[]
  readonly pin: Face | null
  /** What a result has for itself: all but the buttons' corner. */
  readonly floor: number
  readonly corner: { readonly x: number; readonly y: number }
}

/** In dp: round the tickets on a board, under them, and between two. */
const RIM = 9
const BASE = 17
export const GAP = 7
/** Between two tickets in their own places. */
const SPACE = 5
/** A drag keeps so far from everything else (FR-03). */
const CLEAR = 8

/** The least a ticket is high where the card is over the boards. With less room there is no card (FV-06). */
const LOWEST = 73
/** All that is ever written under a board in a result: two rows of times and what is over. */
const UNDER = 77
/** From the row of buttons to the sign on a board, in a low window. */
const BELOW = 9

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

function facesOf(j: Job): Face[] {
  return j.tickets.map((t, i) => ({
    i,
    who: t.who,
    name: nameOf(t.who),
    words: wordsOf(j.unit, t),
  }))
}
const pinOf = (j: Job): Face | null =>
  j.pin && {
    i: null,
    who: j.pin.who,
    name: nameOf(j.pin.who),
    words: wordsOf('min', { n: j.pin.n, way: 'small' }),
  }
const styleOf = (
  faces: readonly Face[],
  w: number,
  dp: number,
  snug: Style['snug'] = null,
): Style => ({
  dp,
  faces,
  snug,
  close: new Map(),
  most: {
    name: clamp(w * 0.135, LEAST * dp, 18 * dp),
    amount: clamp(w * 0.19, LEAST * dp, 25 * dp),
  },
  known: new Map(),
})

/** A sign's words over a board so wide. */
function signFor(
  j: Job,
  b: number,
  wide: number,
  dp: number,
): Pick<BoardAt, 'rows' | 'size'> & { readonly w: number; readonly h: number } {
  const [name, limit] = signOf(j, b)
  const pad = 24 * dp
  const one = (size: number, of = [name, limit]): number => widthOf(of.join(' '), size, 700) + pad
  // Two signs are in one row both, or in two.
  const most = (size: number): number =>
    Math.max(...j.boards.map((_, c) => one(size, [...signOf(j, c)])))
  for (let size = 19 * dp; size >= 15.5 * dp; size -= 0.5 * dp)
    if (most(size) <= wide)
      return {
        rows: [
          [
            [name, false],
            [limit, true],
          ],
        ],
        size,
        w: one(size),
        h: size * 1.62,
      }
  const size = 15.5 * dp
  return {
    rows: [[[name, false]], [[limit, true]]],
    size,
    w: Math.max(widthOf(name, size, 700), widthOf(limit, size, 700)) + pad,
    h: size * 2.66,
  }
}
/** The slate's words in rows that break only at the sign. */
function slateRows(j: Job, wide: number, size: number): readonly string[] {
  const all = SLATE[j.unit]
  if (widthOf(all, size, 700) <= wide) return [all]
  const [a = '', b = ''] = all.split(' = ')
  if (widthOf(`= ${b}`, size, 700) <= wide) return [a, `= ${b}`]
  const words = b.split(' ')
  return [a, `= ${words.slice(0, 1).join(' ')}`, words.slice(1).join(' ')]
}
/** The largest letters with which the card's words fit. */
function cardSize(words: readonly Bit[], w: number, h: number, dp: number, most: number): number {
  let size = most
  while (size > LEAST * dp + 0.01 && rowsOf(words, w, size).length * size * 1.36 > h)
    size -= 0.5 * dp
  return size
}
export const CARD_PAD = 12
/** What comes between two stages that are beside each other: its picture, its name, and its times under that. */
function upright(j: Job, r: Rect, dp: number): BetweenAt {
  const [name = '', from = '', to = ''] = betweenOf(j)
  const size = 14.5 * dp
  const one = `${from} to ${to}`
  const times = widthOf(one, size, 700) + size <= r.w ? [one] : [`${from} to`, to]
  const high = times.length * size * 1.2 + 6 * dp
  const words = 21 * dp + high
  const k = Math.min(r.w / 100, (r.h - words - 6 * dp) / 126)
  // All of it in the middle of the gap.
  const y = r.y + (r.h + 126 * k - words) / 2
  return {
    ...r,
    under: false,
    leaves: false,
    art: { x: r.x + r.w / 2, y, k },
    rows: [name, ...times],
    size,
    plate: { x: r.x + r.w / 2, y: y + 21 * dp + high / 2 },
  }
}
/** And where one is over the other: all in one row. */
function inRow(j: Job, r: Rect, dp: number): BetweenAt {
  const [name = '', from = '', to = ''] = betweenOf(j)
  const size = 15.5 * dp
  const row = `${name}, ${from} to ${to}`
  const wide = widthOf(row, size, 700) + size
  const k = r.h / 120
  const x = r.x + r.w / 2
  return {
    ...r,
    under: true,
    leaves: true,
    art: { x: x - wide / 2 - 2 * dp, y: r.y + r.h, k },
    rows: [row],
    size,
    plate: { x: x + 24 * dp, y: r.y + r.h / 2 },
  }
}

export function plan({ view, play: all, shape }: Layout, j: Job): Plan {
  const { dp } = view
  // What the keeper says comes up to the edge of it.
  const play = { ...all, x: all.x + 6 * dp, w: all.w - 5 * dp }
  const d = (v: number): number => v * dp
  const [W, H] = [play.w / dp, play.h / dp]
  const n = j.tickets.length
  const two = j.boards.length > 1
  const faces = facesOf(j)
  const pin = pinOf(j)
  const corner = {
    x: view.right - (view.safe.right + 174) * dp,
    y: view.bottom - (view.safe.bottom + 82) * dp,
  }
  const right = play.x + play.w
  const bottom = play.y + play.h
  const make = (
    rows: number,
    cols: number,
    wide: number,
    high: number,
  ): readonly [w: number, h: number] => {
    const w = Math.min(154, (wide - (cols - 1) * SPACE) / cols)
    return [w, clamp(high, 75, w * (rows > 1 ? 1.3 : 1.46))]
  }
  const board = (
    b: number,
    x: number,
    y: number,
    w: number,
    th: number,
    sh: number,
    rim = RIM,
    base = BASE,
  ): BoardAt => {
    const s = signFor(j, b, rim < RIM ? w - d(56) : w - d(8), dp)
    const all = { x, y: y + sh, w, h: th + d(rim * 2 + base) }
    // A sign over half a stage is in its middle; over a whole one it is at its left.
    const sx = two && w < d(330) ? x + (w - s.w) / 2 : x + d(10)
    // A track's start and its finish are at the two ends of what goes on it.
    const [start, finish] = j.kind === 'race' ? [12, 22] : [0, 0]
    return {
      all,
      in: {
        x: x + d(rim + start),
        y: all.y + d(rim + 1),
        w: w - d(rim * 2 + start + finish),
        h: th,
      },
      sign: { x: sx, y: all.y - s.h + d(rim < RIM ? 0 : 2), w: s.w, h: s.h },
      rows: s.rows,
      size: s.size,
    }
  }
  const row = (
    x: number,
    y: number,
    cols: number,
    tw: number,
    th: number,
    wide: number,
    k: number,
  ): Rect => {
    const [c, r] = [k % cols, Math.floor(k / cols)]
    const here = Math.min(cols, n - r * cols)
    const x0 = x + (wide - here * tw - (here - 1) * SPACE) / 2
    return { x: x0 + c * (tw + SPACE), y: y + r * (th + 10), w: tw, h: th }
  }
  const scaled = (r: Rect): Rect => ({
    x: play.x + d(r.x),
    y: play.y + d(r.y),
    w: d(r.w),
    h: d(r.h),
  })
  const headingSize = d(16)
  const ROOMY = { snug: false, after: null, most: mostOf(j), gap: d(GAP) } as const

  // ── the smallest phones (FV-06) ──
  /** A board there, with a sign no wider than it. */
  const close = (b: number, r: Rect, letters: number): BoardAt => {
    const all = signOf(j, b)
    const [name, limit] = all
    const size = d(letters)
    const wide = (t: string): number => widthOf(t, size, 700) + d(14)
    const rows: BoardAt['rows'] = two
      ? [[[name, false]], [[limit, true]]]
      : [
          [
            [name, false],
            [limit, true],
          ],
        ]
    const w = two ? Math.max(wide(name), wide(limit)) : wide(all.join(' '))
    const high = size * (two ? 2.5 : 1.62)
    const { rim, base } = closely
    const [start, finish] = j.kind === 'race' ? [12, 22] : [0, 0]
    return {
      all: { ...r, y: r.y + high, h: r.h - high },
      in: {
        x: r.x + d(rim + start),
        y: r.y + high + d(rim + 1),
        w: r.w - d(rim * 2 + start + finish),
        h: r.h - high - d(rim * 2 + base),
      },
      sign: {
        x: two ? r.x + (r.w - w) / 2 : r.x + d(8),
        y: r.y + d(1),
        w,
        h: high,
      },
      rows,
      size,
      apart: two,
    }
  }
  const closely = { rim: two ? 3 : 5, base: j.kind === 'race' ? 19 : 13 }
  /** All of a board but its tickets, and a sign's letters. */
  const [SIGN, SIGN_2] = [15.5, 14]
  const round = closely.rim * 2 + closely.base + (two ? SIGN_2 * 2.5 : SIGN * 1.62)
  // So many of the round's right choices have three on one stage, and none has more.
  const CLOSE = { snug: true, most: two ? 3 : mostOf(j), gap: d(two ? 1.5 : 4) } as const
  const line = (x: number, y: number, wide: number | null): Plan['slate'] => {
    const size = d(14)
    const w = wide ?? widthOf(SLATE[j.unit], size, 700) + d(22)
    return { x, y, w, h: d(24), rows: [SLATE[j.unit]], size }
  }
  /** Held sideways: the boards over all of it, the tickets under them, and what those are at the left of Submit. */
  function beside(): Plan {
    const [vw, vh] = [(view.right - view.left) / dp, (view.bottom - view.top) / dp]
    const send = submitAt(vw, vh, view.safe, 54, 164)
    const foot = view.top + d(send.y - CLEAR)
    const top = play.y + d(3)
    const th = ((foot - top) / dp - round - CLEAR) / 2
    const tw = (W - (n - 1) * SPACE) / n
    const gate = two ? 82 : 0
    const bw = d((W - gate) / (two ? 2 : 1))
    const boards = j.boards.map((_, b) =>
      close(
        b,
        { x: play.x + b * (bw + d(gate)), y: top, w: bw, h: d(round + th) },
        two ? 14 : 15.5,
      ),
    )
    // For a result they leave the right to the math, and room under them for what is written there.
    const side = d(two ? 150 : 146)
    const less = play.w - side - d(CLEAR)
    const rw = two ? (less - d(5)) / 2 : less
    const lower = d(two ? 13 * 2.5 : SIGN * 1.62) + d(closely.rim * 2 + closely.base)
    const rh = Math.min(d(th), foot - top - lower - d(UNDER))
    const after = j.boards.map((_, b) =>
      close(b, { x: play.x + b * (rw + d(5)), y: top, w: rw, h: lower + rh }, two ? 13 : 15.5),
    )
    const [a] = boards
    const y = top + d(round + th + CLEAR)
    const row = foot + d(CLEAR)
    return {
      dp,
      how: 'low',
      ...CLOSE,
      boards,
      after,
      card: null,
      sum: { x: right - side, y: top + d(1), w: side, h: foot - top - d(1) },
      slate: line(play.x, row + d(24), null),
      between:
        a && two
          ? {
              ...upright(
                j,
                { x: play.x + bw + d(3), y: top, w: d(gate - 6), h: d(round + th) },
                dp,
              ),
              leaves: true,
            }
          : null,
      heading: { x: play.x, y: row + d(9), size: d(14.5), mid: false },
      homes: faces.map((_, k) => ({
        x: play.x + d(k * (tw + SPACE)),
        y,
        w: d(tw),
        h: d(th),
      })),
      style: styleOf(faces, d(tw), dp, 'bare'),
      faces,
      pin,
      floor: bottom,
      corner,
    }
  }
  /** Held upright: the slate in one row, two stages side by side with what comes between in a row under them, and the tickets. */
  function upon(): Plan {
    const [x, wide] = [view.left + d(view.safe.left + 5), view.right - view.left]
    const all = wide / dp - view.safe.left - view.safe.right - 10
    const cols = (all - (n - 1) * SPACE) / n >= SMALL ? n : Math.ceil(n / 2)
    const lines = Math.ceil(n / cols)
    const [strip, words, pass] = [24 + 6, 25, two ? 30 : 4]
    const th = Math.min(118, (H - 1 - strip - round - pass - words - (lines - 1) * 7) / (1 + lines))
    const spare = Math.max(
      0,
      H - 1 - strip - round - pass - words - (lines - 1) * 7 - th * (1 + lines),
    )
    const air = spare / 3
    const top = play.y + d(strip + air)
    // So close together that three tickets on one are as broad as a finger.
    const aisle = 3.5
    const bw = d(two ? (all - aisle) / 2 : all)
    const boards = j.boards.map((_, b) =>
      close(b, { x: x + b * (bw + d(aisle)), y: top, w: bw, h: d(round + th) }, two ? 14 : 15.5),
    )
    const under = top + d(round + th)
    const y = under + d(pass + air)
    const tw = Math.min(154, (all - (cols - 1) * SPACE) / cols)
    return {
      dp,
      how: 'two',
      ...CLOSE,
      boards,
      after: null,
      card: null,
      sum: play,
      slate: line(x, play.y, d(all)),
      between: two ? inRow(j, { x, y: under + d(3), w: d(all), h: d(pass - 6) }, dp) : null,
      heading: { x: x + d(all / 2), y: y + d(11), size: d(14.5), mid: true },
      homes: faces.map((_, k) => {
        const r = Math.floor(k / cols)
        const here = Math.min(cols, n - r * cols)
        const from = (all - here * tw - (here - 1) * SPACE) / 2
        return {
          x: x + d(from + (k % cols) * (tw + SPACE)),
          y: y + d(words + r * (th + 7)),
          w: d(tw),
          h: d(th),
        }
      }),
      style: styleOf(faces, d(tw), dp, 'named'),
      faces,
      pin,
      floor: bottom,
      corner,
    }
  }

  if (shape === 'wide' && H < 480) {
    // The card stands beside the boards, over the buttons, and the tickets are at the left of those.
    const side = clamp(W * 0.212, 146, 170)
    const main = W - side - CLEAR - 5
    const tray = Math.min(main, (corner.x - play.x) / dp - 2)
    const gate = two ? 84 : 0
    const bw = two ? (main - gate) / 2 : main
    const sh = Math.max(...j.boards.map((_, b) => signFor(j, b, d(bw - 8), dp).h)) / dp - 2
    const spare = H - BELOW - sh - (RIM * 2 + BASE) - 28 - 2
    const [tw, th] = make(1, n, tray, spare / 2)
    // No name has room on a ticket so narrow.
    if (tw < SMALL) return beside()
    const top = Math.max(BELOW, (H - (sh + RIM * 2 + BASE + 28 + 2 * th + 2)) / 2)
    const boards = j.boards.map((_, b) =>
      board(b, play.x + d(b * (bw + gate)), play.y + d(top), d(bw), d(th), d(sh)),
    )
    const [first] = boards
    const under = top + sh + th + RIM * 2 + BASE
    const homes = faces.map((_, k) => scaled(row(0, under + 27, n, tw, th, tray, k)))
    const slateSize = d(15)
    const slate = slateRows(j, d(side - 16), slateSize)
    const slateH = slate.length * slateSize * 1.24 + d(15)
    const most = corner.y - play.y - d(6) - slateH - d(8)
    const sizeOf = (text: readonly Bit[]): number =>
      cardSize(text, d(side - 2 * CARD_PAD), most - d(2 * CARD_PAD), dp, d(17.5))
    // All of it, if that doesn't make it small.
    const words = cardOf(j, sizeOf(cardOf(j)) < d(15))
    const size = sizeOf(words)
    const cardH = Math.min(
      most,
      rowsOf(words, d(side - 2 * CARD_PAD), size).length * size * 1.36 + d(2 * CARD_PAD),
    )
    const x = right - d(side)
    const y = play.y + d(4)
    return {
      dp,
      how: 'low',
      ...ROOMY,
      sum: { x, y, w: d(side), h: corner.y - y - d(6) },
      boards,
      card: { x, y, w: d(side), h: cardH, size, words },
      slate: { x, y: y + cardH + d(8), w: d(side), h: slateH, rows: slate, size: slateSize },
      between:
        two && first
          ? upright(
              j,
              { x: play.x + d(bw + 4), y: first.all.y, w: d(gate - 8), h: first.all.h },
              dp,
            )
          : null,
      heading: { x: play.x + d(4), y: play.y + d(under + 14), size: headingSize, mid: false },
      homes,
      style: styleOf(faces, d(tw), dp),
      faces,
      pin,
      floor: bottom,
      corner,
    }
  }

  // The card is over the boards, with the slate in it at its right.
  const cols = W < 560 ? Math.ceil(n / 2) : n
  const lines = Math.ceil(n / cols)
  const stacked = two && W < 560
  const slateSize = d(W < 560 ? 14.5 : 17)
  const slateW = Math.min(
    W * 0.44,
    // In an upright window it is narrow, so that the card has the room.
    Math.max(
      ...slateRows(j, d(W < 560 ? 122 : W * 0.4), slateSize).map((r) => widthOf(r, slateSize, 700)),
    ) /
      dp +
      20,
  )
  const slate = slateRows(j, d(slateW - 16), slateSize)
  const slateH = (slate.length * slateSize * 1.24) / dp + 16
  const cardW = W - slateW - 10
  const size = W < 560 ? d(15) : d(19)
  // Upright, two stages leave the card less room: what the keeper says is not said twice.
  const words = cardOf(j, stacked)
  const said = rowsOf(words, d(cardW - 2 * CARD_PAD), size).length
  const cardH = Math.max(slateH, (said * size * 1.36) / dp + 2 * CARD_PAD - (W < 560 ? 8 : 0))
  const gate = two && !stacked ? 128 : 0
  const bw = two && !stacked ? (W - gate) / 2 : W
  const sh =
    Math.max(...j.boards.map((_, b) => signFor(j, b, d(stacked ? bw - 56 : bw - 8), dp).h)) / dp - 2
  const deep = stacked ? 2 : 1
  const [rim, base] = stacked ? [7, 14] : [RIM, BASE]
  const frame = sh + rim * 2 + base
  const between = stacked ? 33 : 0
  const fixed = cardH + 9 + deep * frame + between + 29 + (lines - 1) * 10 + 4
  // The tickets keep over the row of buttons, where that is in the way.
  const low = Math.min(H, shape === 'wide' ? (corner.y - play.y) / dp - 4 : H)
  const each = (low - fixed) / (deep + lines)
  if (W < 560 && each < LOWEST) return upon()
  const [tw, th] = make(lines, cols, W, each)
  const spare = Math.max(0, low - fixed - (deep + lines) * th)
  const air = Math.min(24, spare / 4)
  const top = Math.max(0, (spare - air * 2) / 2)
  const by = top + cardH + 9 + air
  const boards = j.boards.map((_, b) =>
    board(
      b,
      play.x + (stacked ? 0 : d(b * (bw + gate))),
      play.y + d(by + (stacked ? b * (frame + th + between) : 0)),
      d(bw),
      d(th),
      d(sh),
      rim,
      base,
    ),
  )
  const under = by + deep * (frame + th) + between + air
  const [a, b] = boards
  return {
    dp,
    how: lines > 1 ? 'two' : 'one',
    ...ROOMY,
    sum: play,
    boards,
    card: { x: play.x, y: play.y + d(top), w: d(cardW), h: d(cardH), size, words },
    slate: {
      x: play.x + d(cardW + 10),
      y: play.y + d(top + (cardH - slateH) / 2),
      w: d(slateW),
      h: d(slateH),
      rows: slate,
      size: slateSize,
    },
    between:
      a && b
        ? stacked
          ? inRow(
              j,
              {
                x: a.all.x,
                y: a.all.y + a.all.h + d(4),
                w: a.all.w,
                h: b.sign.y - a.all.y - a.all.h - d(7),
              },
              dp,
            )
          : upright(j, { x: a.all.x + a.all.w + d(6), y: a.all.y, w: d(gate - 12), h: a.all.h }, dp)
        : null,
    heading: { x: play.x + play.w / 2, y: play.y + d(under + 15), size: headingSize, mid: true },
    homes: faces.map((_, k) => scaled(row(0, under + 29, cols, tw, th, W, k))),
    style: styleOf(faces, d(tw), dp),
    faces,
    pin,
    floor: bottom,
    corner,
  }
}

/** Where so many tickets stand on a board, all as wide and evenly over all of it (FV-03), and what is pinned there with them. */
export function spots(
  p: Plan,
  j: Job,
  b: number,
  count: number,
  before: number,
): { readonly at: readonly Rect[]; readonly pin: Rect | null } {
  const at = p.boards[b]
  const home = p.homes[0]
  if (!at || !home) return { at: [], pin: null }
  const { gap } = p
  const { x, y, w, h } = at.in
  /** So many side by side, each in the middle of its share of the room: what is left over is the same round all of them. */
  const even = (from: number, room: number, wide: readonly number[]): Rect[] => {
    const air = (room + gap - wide.reduce((sum, v) => sum + v + gap, 0)) / wide.length
    let next = from
    return wide.map((v) => {
      const r = { x: next + air / 2, y, w: v, h }
      next += v + gap + air
      return r
    })
  }
  const line = (from: number, room: number): Rect[] => {
    const wide = Math.min(home.w, (room + gap) / Math.max(1, count) - gap)
    return even(from, room, Array<number>(count).fill(wide))
  }
  if (!j.pin) return { at: line(x, w), pin: null }
  const least = (SMALL + 8) * p.dp
  const pw = p.snug ? least : Math.min(home.w, Math.max(least, w * 0.2))
  const rest = w - pw - gap
  if (j.pin.at === 'start') return { at: line(x + pw + gap, rest), pin: { x, y, w: pw, h } }
  if (j.pin.at === 'end') return { at: line(x, rest), pin: { x: x + w - pw, y, w: pw, h } }
  // In the middle, where it stays, with each side set out evenly.
  const after = count - before
  const side = (rest - gap) / 2
  const wide = Math.min(home.w, (side + gap) / Math.max(1, before, after) - gap)
  const of = (many: number): number[] => Array<number>(many).fill(wide)
  const mid = x + side + gap
  return {
    at: [...even(x, side, of(before)), ...even(mid + pw + gap, side, of(after))],
    pin: { x: mid, y, w: pw, h },
  }
}
/** A board can't hold more than this, wherever they are. */
export const fits = (p: Plan, w: Work, b: number, i: number): boolean => {
  const row = w.on[b] ?? []
  return row.includes(i) || row.length < p.most
}
