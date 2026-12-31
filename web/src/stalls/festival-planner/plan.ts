// Where everything stands in Festival Planner (specs/stalls/w04-festival-planner.md §2), in the drawing's units.
import { widthOf } from '../bakery/view/writing.js'
import { rowsOf } from '../shop/board.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { BREAK, wordsOf } from './amount.ts'
import { mostOf, type Job, type Work } from './job.ts'
import { nameOf } from './names.ts'
import { fitted, LEAST, nameRows, SMALL, type Face, type Style } from './ticket.ts'
import { cardOf, signOf, SLATE } from './words.ts'

export interface BoardAt {
  /** The whole of it, with what it stands on. */
  readonly all: Rect
  /** Where the tickets go. */
  readonly in: Rect
  readonly sign: Rect
  /** The sign's words, in one row or two. */
  readonly rows: readonly (readonly [text: string, limit: boolean])[][]
  readonly size: number
}
export interface CardAt extends Rect {
  readonly size: number
  readonly heading: boolean
}
export interface Plan {
  readonly dp: number
  /** `low`: the card is beside the board. `one` and `two`: it is over it, with the tickets in a row, or in two. */
  readonly how: 'low' | 'one' | 'two'
  readonly boards: readonly BoardAt[]
  readonly card: CardAt
  readonly slate: Rect & { readonly rows: readonly string[]; readonly size: number }
  /** What comes between the boards at level 2: its foot in the middle at x, y, and what is written with it. */
  readonly between: (Rect & { readonly beside: boolean }) | null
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
const SPACE = 7
/** A drag keeps so far from everything else (FR-03). */
const CLEAR = 8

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
/** Letters as big as they go on tickets of a size, the same on all of them. */
function styleOf(all: readonly Face[], w: number, h: number, dp: number): Style {
  const room = w - 5 * dp
  let name = clamp(w * 0.135, LEAST * dp, 18 * dp)
  while (
    name > LEAST * dp &&
    all.some((f) => nameRows(f.name, room, name).length > (h > w * 1.25 ? 2 : 1))
  )
    name -= 0.5 * dp
  const rows = Math.max(...all.map((f) => nameRows(f.name, room, name).length))
  const left = h * 0.5 - rows * name * 1.1 - 9 * dp
  const most = clamp(w * 0.19, LEAST * dp, 25 * dp)
  // One that has no place to part in stays in one row, as long as that goes.
  const high1 = Math.max(left, 32 * dp)
  const sets = all.map((f) => {
    const flat = f.words.includes(BREAK) ? null : fitted(f.words, w - 5 * dp, high1, most, dp, 1)
    return flat ?? fitted(f.words, w - 5 * dp, high1, most, dp)
  })
  const amount = Math.max(LEAST * dp, Math.min(...sets.map((s) => s?.size ?? LEAST * dp)))
  const high = Math.max(...all.map((f) => fitted(f.words, w - 5 * dp, 1e6, amount, dp)?.h ?? 0))
  return { dp, name, names: all.map((f) => f.name), rows, amount, room: high }
}

/** A sign's words over a board so wide. */
function signFor(
  j: Job,
  b: number,
  wide: number,
  dp: number,
): Pick<BoardAt, 'rows' | 'size'> & { readonly w: number; readonly h: number } {
  const [name, limit] = signOf(j, b)
  const pad = 24 * dp
  const one = (size: number): number => widthOf(`${name} ${limit}`, size, 700) + pad
  for (let size = 19 * dp; size >= 15.5 * dp; size -= 0.5 * dp)
    if (one(size) <= wide)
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
function cardSize(j: Job, w: number, h: number, dp: number, most: number): number {
  let size = most
  while (size > LEAST * dp + 0.01 && rowsOf(cardOf(j), w, size).length * size * 1.36 > h)
    size -= 0.5 * dp
  return size
}
export const CARD_PAD = 12
/** Upright, two stages leave the card less room: what the keeper says is not said twice. */
export const brief = (p: Pick<Plan, 'how' | 'boards'>): boolean =>
  p.how === 'two' && p.boards.length > 1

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
    return [w, clamp(high, 78, w * (rows > 1 ? 1.3 : 1.46))]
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
    return {
      all,
      in: { x: x + d(rim), y: all.y + d(rim + 1), w: w - d(rim * 2), h: th },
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

  if (shape === 'wide' && H < 480) {
    // The card stands beside the boards, over the buttons, and the tickets are at the left of those.
    const side = clamp(W * 0.23, 146, 176)
    const main = W - side - CLEAR - 5
    const tray = Math.min(main, (corner.x - play.x) / dp - 2)
    const gate = two ? 74 : 0
    const bw = two ? (main - gate) / 2 : main
    const sh = Math.max(...j.boards.map((_, b) => signFor(j, b, d(bw - 8), dp).h)) / dp - 2
    const spare = H - sh - (RIM * 2 + BASE) - 28 - 2
    const [tw, th] = make(1, n, tray, spare / 2)
    const top = Math.max(0, (H - (sh + RIM * 2 + BASE + 28 + 2 * th + 2)) / 2)
    const boards = j.boards.map((_, b) =>
      board(b, play.x + d(b * (bw + gate)), play.y + d(top), d(bw), d(th), d(sh)),
    )
    const [first] = boards
    const under = top + sh + th + RIM * 2 + BASE
    const homes = faces.map((_, k) => scaled(row(0, under + 27, n, tw, th, tray, k)))
    const slateSize = d(15)
    const slate = slateRows(j, d(side - 16), slateSize)
    const slateH = slate.length * slateSize * 1.24 + d(15)
    const most = corner.y - play.y - d(top + 6) - slateH - d(8)
    const size = cardSize(j, d(side - 2 * CARD_PAD), most - d(2 * CARD_PAD), dp, d(17.5))
    const cardH = Math.min(
      most,
      rowsOf(cardOf(j), d(side - 2 * CARD_PAD), size).length * size * 1.36 + d(2 * CARD_PAD),
    )
    const x = right - d(side)
    const y = play.y + d(top + 4)
    return {
      dp,
      how: 'low',
      boards,
      card: { x, y, w: d(side), h: cardH, size, heading: false },
      slate: { x, y: y + cardH + d(8), w: d(side), h: slateH, rows: slate, size: slateSize },
      between:
        two && first
          ? {
              x: play.x + d(bw + 5),
              y: first.all.y,
              w: d(gate - 10),
              h: first.all.h,
              beside: false,
            }
          : null,
      heading: { x: play.x + d(4), y: play.y + d(under + 14), size: headingSize, mid: false },
      homes,
      style: styleOf(faces, d(tw), d(th), dp),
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
    Math.max(...slateRows(j, d(W * 0.4), slateSize).map((r) => widthOf(r, slateSize, 700))) / dp +
      20,
  )
  const slate = slateRows(j, d(slateW - 16), slateSize)
  const slateH = (slate.length * slateSize * 1.24) / dp + 16
  const cardW = W - slateW - 10
  const size = W < 560 ? d(15) : d(19)
  const words = rowsOf(cardOf(j, stacked), d(cardW - 2 * CARD_PAD), size).length
  const cardH = Math.max(slateH, (words * size * 1.36) / dp + 2 * CARD_PAD - (W < 560 ? 8 : 0))
  const gate = two && !stacked ? 104 : 0
  const bw = two && !stacked ? (W - gate) / 2 : W
  const sh =
    Math.max(...j.boards.map((_, b) => signFor(j, b, d(stacked ? bw - 56 : bw - 8), dp).h)) / dp - 2
  const deep = stacked ? 2 : 1
  const [rim, base] = stacked ? [7, 14] : [RIM, BASE]
  const frame = sh + rim * 2 + base
  const between = stacked ? 9 : 0
  const fixed = cardH + 9 + deep * frame + between + 29 + (lines - 1) * 10 + 4
  // The tickets keep over the row of buttons, where that is in the way.
  const low = Math.min(H, shape === 'wide' ? (corner.y - play.y) / dp - 4 : H)
  const [tw, th] = make(lines, cols, W, (low - fixed) / (deep + lines))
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
    boards,
    card: { x: play.x, y: play.y + d(top), w: d(cardW), h: d(cardH), size, heading: false },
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
          ? {
              x: right - d(50),
              y: a.all.y + a.all.h + d(3),
              w: d(46),
              h: b.all.y - a.all.y - a.all.h - d(5),
              beside: true,
            }
          : { x: a.all.x + a.all.w + d(6), y: a.all.y, w: d(gate - 12), h: a.all.h, beside: false }
        : null,
    heading: { x: play.x + play.w / 2, y: play.y + d(under + 15), size: headingSize, mid: true },
    homes: faces.map((_, k) => scaled(row(0, under + 29, cols, tw, th, W, k))),
    style: styleOf(faces, d(tw), d(th), dp),
    faces,
    pin,
    floor: bottom,
    corner,
  }
}

/** Where so many tickets stand on a board, all as wide, and what is pinned there with them. */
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
  const gap = GAP * p.dp
  const { x, y, w, h } = at.in
  const line = (from: number, room: number, many: number, end = false): Rect[] => {
    const wide = Math.min(home.w, (room - gap * (many - 1)) / Math.max(1, many))
    const start = end ? from + room - many * wide - (many - 1) * gap : from
    return Array.from({ length: many }, (_, i) => ({ x: start + i * (wide + gap), y, w: wide, h }))
  }
  if (!j.pin) return { at: line(x, w, count), pin: null }
  const pw = Math.min(home.w, Math.max((SMALL + 1) * p.dp, w * 0.2))
  if (j.pin.at === 'start')
    return { at: line(x + pw + gap, w - pw - gap, count), pin: { x, y, w: pw, h } }
  if (j.pin.at === 'end')
    return { at: line(x, w - pw - gap, count), pin: { x: x + w - pw, y, w: pw, h } }
  // In the middle, but where one side needs more than half it makes way.
  const after = count - before
  const each = (w - pw - gap * count) / Math.max(1, count)
  const need = (many: number): number => many * (Math.min(home.w, each) + gap)
  const cramped = Math.max(need(before), need(after)) > (w - pw) / 2
  const side = !cramped ? (w - pw) / 2 : before > after ? w - pw - need(after) : need(before)
  const mid = x + side
  return {
    at: [...line(x, side - gap, before), ...line(mid + pw + gap, w - side - pw - gap, after)],
    pin: { x: mid, y, w: pw, h },
  }
}
/** A board can't hold more than this, wherever they are. */
export const fits = (j: Job, w: Work, b: number, i: number): boolean => {
  const row = w.on[b] ?? []
  return row.includes(i) || row.length < mostOf(j)
}
export { SMALL }
