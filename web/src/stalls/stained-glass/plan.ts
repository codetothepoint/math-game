// Where everything in Stained Glass goes (specs/stalls/w04-stained-glass.md §2, FR-03). One unit of the drawing is one dp, from the
// safe corner of the phone's window. In a wide one Vivienne is at the left, the glass window in the middle and the tray at the
// right; the unfolded phone has her under it, and a phone held upright has the tray under it too.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { wide } from '../rope-and-tailor/ink.ts'
import { N, type Fold } from './panes.ts'
import { halves, type Job } from './rounds.ts'
import { LABELS, staysEmpty } from './words.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const right = (r: Rect): number => r.x + r.w
export const foot = (r: Rect): number => r.y + r.h
export const fit = (w: number, h: number, safe: Edges): Fit => [
  w - safe.left - safe.right,
  h - safe.top - safe.bottom,
  0,
  0,
  0,
]

export type Way = 'side' | 'stack' | 'tall'
/** What is where whatever the round is. */
export interface Frame {
  readonly way: Way
  /** SW-09: one of the smallest phones. */
  readonly small: boolean
  readonly w: number
  readonly h: number
  readonly keeper: Place['keeper']
  readonly say: Place['say']
  readonly buttons: Readonly<Record<Name, Rect>>
  readonly forReal: Rect
  /** The room that the window has, with its line and its knob. */
  readonly stand: Rect
  /** Where the tray may be, and what stands there beside a result. */
  readonly tray: Rect
  readonly why: Rect
  /** Where the floor begins. */
  readonly floor: number
  /** The chameleon's feet, and how big it is. */
  readonly lizard: { readonly x: number; readonly y: number; readonly k: number } | null
}
const BAR = 58
const EDGE = 8
/** The button reaches so far from the right edge: "Let the sun in" is longer than most. */
const SEND = 204

export function frameOf(v: View, shape: Shape): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const way: Way = shape === 'tall' ? 'tall' : shape === 'square' ? 'stack' : 'side'
  const small = way === 'side' ? w < 700 || h < 370 : way === 'tall' && h < 700
  const narrow = w < 380 || (way === 'side' && w < 700)
  const send = submitAt(
    v.right - v.left,
    v.bottom - v.top,
    safe,
    way === 'side' && small ? 48 : 54,
    narrow ? 186 : SEND,
  )
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  const base = foot(submit)
  const high = submit.h

  if (way === 'side') {
    const left = clamp(w * 0.19, 96, 204)
    const col = clamp(w * 0.29, 170, 304)
    const x = w - EDGE - col
    // A little in from the edge, so that glass on its way to the top row of the window has room to pass.
    const from = x + (small ? 0 : 14)
    const room = w - 62 - from
    const realW = clamp(room * 0.42, 54, 112)
    const learnHow = rect(from, 5, room - realW - 6, 48)
    const forReal = rect(from + room - realW, 7, realW, 42)
    const half = (col - 8) / 2
    const k = Math.min((left - 14) / 78, (h - BAR - (small ? 150 : 128)) / 128, 2.6)
    const keeper = { x: left / 2 - 2, y: h - 9, k, phi: 0.45 }
    const tray = rect(x, BAR + 6, col, submit.y - 12 - BAR - 6)
    const size = clamp((submit.x - x + 48) / 148, 0.6, 1.3)
    return {
      ...{ way, small, w, h, keeper, forReal, tray },
      say: {
        ...rect(small ? 7 : 11, BAR + 2, left - (small ? 8 : 14), h - 6 - 124 * k - BAR - 14),
        rows: 8,
        size: clamp(left * 0.108, 15, 22),
        least: small ? 11 : 13,
        tail: 'down',
        to: { x: keeper.x, y: h - 6 - 122 * k },
      },
      buttons: {
        submit,
        learnHow,
        again: rect(x, base - high, half, high),
        next: rect(x + half + 8, base - high, half, high),
      },
      stand: rect(left + 2, 2, x - 6 - left - 2, h - 4),
      why: rect(x - 4, tray.y, col + 4, base - high - 9 - tray.y),
      floor: h * 0.43,
      lizard: small ? null : { x: submit.x - 10 - 70 * size, y: h - 12, k: size },
    }
  }
  const room = w - 124
  const realW = clamp(room * 0.4, 80, 108)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = 62 + (room - learnW - realW - 8) / 2
  const learnHow = rect(learnX, 5, learnW, 48)
  const forReal = rect(learnX + learnW + 8, 7, realW, 42)
  const [big, less] = narrow ? [106, 106] : way === 'tall' ? [130, 114] : [156, 128]
  const next = rect(w - 14 - big, base - high, big, high)
  const again = rect(next.x - 10 - less, base - high, less, high)
  const buttons = { submit, learnHow, next, again }
  const stack = way === 'stack'
  // She stands at the bottom left, with what she says beside her over the button.
  const band = small ? 126 : clamp(h * (stack ? 0.175 : 0.172), 130, stack ? 190 : 200)
  const k = clamp(band / 84, 1.1, narrow ? 1.3 : 2.4)
  const keeper = { x: 36 * k, y: h + 30 * k, k, phi: 0.45 }
  const from = keeper.x + (small ? 31 * k + 7 : 34 * k + 10)
  const over = h - band
  const say: Place['say'] = {
    ...rect(from, over + 4, Math.min(w - 10 - from, stack ? 440 : 400), submit.y - over - 12),
    rows: 4,
    size: stack ? 20 : 17,
    least: small ? 11 : 13,
    tail: 'left',
    to: { x: keeper.x + 24 * k, y: keeper.y - 80 * k },
  }
  if (stack) {
    const col = clamp(w * 0.25, 180, 270)
    const x = w - EDGE - col
    const tray = rect(x, BAR + 8, col, submit.y - 16 - BAR - 8)
    return {
      ...{ way, small, w, h, keeper, say, buttons, forReal, tray },
      // On the floor under the tray.
      lizard: { x: x + col / 2 + 2, y: submit.y - 24, k: col / 158 },
      stand: rect(4, BAR + 4, x - 10, over - BAR - 4),
      why: rect(x - 8, tray.y, col + 8, again.y - 14 - tray.y),
      floor: h * 0.5,
    }
  }
  const deep = small ? 114 : clamp(h * 0.262, 150, 290)
  const tray = rect(EDGE, over - 4 - deep, w - 2 * EDGE, deep)
  return {
    ...{ way, small, w, h, keeper, say, buttons, forReal, tray },
    lizard: null,
    stand: rect(2, small ? BAR - 2 : BAR, w - 4, tray.y - 4 - BAR),
    why: tray,
    floor: tray.y - (tray.y - BAR) * 0.3,
  }
}

/** The glass window: its panes from x, y on, `k` wide each, and round them the stone. */
export interface Glazing {
  readonly x: number
  readonly y: number
  readonly k: number
  /** SW-02: how much more lead there is in the middle, both ways, for a line that lies there. */
  readonly gap: number
  readonly size: number
  /** How thick the stone is. */
  readonly stone: number
  readonly cx: number
  readonly cy: number
  /** SW-05: how big the knob is, where there is one. */
  readonly knob: number | null
  /** How big the line's name is written. */
  readonly tag: number
}
/** The knob lies on the stone's outer part, so far from the panes. */
const lip = (stone: number): number => Math.max(5, stone * 0.5)
export interface Plan extends Frame {
  readonly pane: Glazing
  readonly slots: readonly Rect[]
  /** The tray as high as what is on it, and where it says what it says. */
  readonly card: Rect
  /** How high its title is, how its glass gets into the window (under that), and what else it says (at its foot). */
  readonly head: number
  readonly how: { readonly rows: readonly string[]; readonly size: number; readonly high: number }
  readonly note: number | null
}
/** So far off the stone is a level line's name, and how wide that is. */
export const OFF = 11
export const nameW = (tag: number): number => wide('Fold', tag) + 13
/** SW-03: how glass gets into the window, in one row where there is room for that. */
function howTo(j: Job, room: number, small: boolean): Plan['how'] {
  const [most, least] = small ? [12.5, 10] : [16, 13.5]
  const fits = (rows: readonly string[]): number =>
    Math.min(most, room / Math.max(...rows.map((t) => wide(t, 1))))
  const all = halves(j) ? LABELS.tap : LABELS.drag
  const one = fits([all])
  const rows = one >= least ? [all] : all.split(/(?<=\.) /)
  const size = fits(rows)
  return { rows, size, high: rows.length * size * 1.22 + (small ? 5 : 10) }
}
export function plan({ view, shape }: Pick<Layout, 'view' | 'shape'>, job: Job): Plan {
  const f = frameOf(view, shape)
  const { stand, tray, small } = f
  const turns = job.start !== null
  const stone = clamp(Math.min(stand.w, stand.h) * 0.032, 8, 18)
  const most = clamp(Math.min(stand.w, stand.h) * 0.06, 28, 38)
  const knob = turns ? (small ? 21 : stand.w < 440 && f.way === 'tall' ? 23 : most) : null
  const tag = small ? 13 : clamp(Math.min(stand.w, stand.h) * 0.04, 14, 18)
  // A level line's name is beside the window, well off it and off what is next to it.
  const beside = knob === null && job.folds.includes(90) ? stone + OFF + nameW(tag) + 8 : stone + 12
  const out = knob === null ? stone + 30 : lip(stone) + 2 * knob + 3
  const both = knob === null ? Math.max(2 * out, stone + 17 + beside) : 2 * out
  const over = knob === null ? stone + tag * 1.6 + 5 : out + 1
  const under = stone + (small ? 8 : 14)
  // A line that lies between panes has lead of its own there, so that it covers none of them.
  const more = turns || job.folds.some((f) => f % 90 === 0) ? 0.12 : 0
  const k = Math.floor((Math.min(stand.w - both, stand.h - over - under) / (N + more)) * 2) / 2
  const gap = Math.floor(k * more * 2) / 2
  const size = k * N + gap
  const middle = stand.x + (stand.w - size) / 2
  const x = knob === null ? Math.min(middle, right(stand) - beside - size) : middle
  const slack = stand.h - over - under - size
  const y = stand.y + over + slack * (f.way === 'side' ? 0.62 : 0.5)
  const pane = {
    ...{ x, y, k, gap, size, stone, knob, tag },
    cx: x + size / 2,
    cy: y + size / 2,
  }

  // ── the tray ──
  const n = job.hand.length
  const pad = small ? 7 : 12
  const space = small ? 6 : f.way === 'side' ? 10 : 14
  const head = small ? 26 : clamp(tray.w * 0.15, 36, f.way === 'tall' ? 38 : 44)
  const how = howTo(job, tray.w - 2 * (small ? 10 : 15), small)
  const note = staysEmpty(job) ? (small ? 18 : 28) : 0
  const top0 = head + how.high
  const [iw, ih] = [tray.w - 2 * pad, tray.h - top0 - note - pad - 2]
  // As big as they can be, or nearly; then with no row half empty; then in as few rows as there can be.
  const ways = Array.from({ length: n }, (_, i) => {
    const across = i + 1
    const rows = Math.ceil(n / across)
    const q = Math.min((iw + space) / across - space, (ih + space) / rows - space, k)
    return { across, q, spare: across * rows - n }
  })
  const largest = Math.max(...ways.map((w) => w.q))
  const [best = { across: 1, q: 0 }] = ways
    .filter((w) => w.q > largest * 0.93)
    .sort((a, b) => a.spare - b.spare || b.across - a.across)
  const { across, q } = best
  const rows = Math.ceil(n / across)
  const need = top0 + rows * (q + space) - space + note + pad + 2
  const card = rect(
    tray.x,
    f.way === 'tall' ? foot(tray) - Math.min(tray.h, need + 6) : tray.y,
    tray.w,
    Math.min(tray.h, need + 6),
  )
  const top = card.y + top0 + 2
  const slots = job.hand.map((_, i) => {
    const row = Math.floor(i / across)
    const many = Math.min(across, n - row * across)
    const wide = many * (q + space) - space
    return rect(
      tray.x + (tray.w - wide) / 2 + (i % across) * (q + space),
      top + row * (q + space),
      q,
      q,
    )
  })
  // On a phone held upright it has whatever floor there is between the window and the tray.
  const floor = card.y - (y + size + stone + 12)
  const lizard =
    f.way === 'tall' && !small && floor > 54
      ? { x: f.w - 100, y: card.y - 7, k: clamp((floor - 8) / 86, 0.5, 1.05) }
      : f.lizard
  return {
    ...f,
    lizard,
    pane,
    slots,
    card,
    head,
    how,
    note: note ? foot(card) - note / 2 - (small ? 3 : 4) : null,
  }
}
export const place = (v: View, shape: Shape): Place => {
  const { keeper, say, buttons, forReal, tray } = frameOf(v, shape)
  const { submit } = buttons
  return {
    play: tray,
    corner: rect(submit.x, submit.y, v.right - submit.x, v.bottom - submit.y),
    ...{ keeper, say, buttons, forReal },
  }
}

// ── the fold line ──
/** The bar is turned from level on the left, over the top, to level on the right: -90 to 90. */
export const barOf = (fold: Fold): number => (fold === 135 ? -45 : fold)
export const foldAt = (bar: number): Fold => {
  const near = Math.round(bar / 45) * 45
  return near === -45 ? 135 : near === -90 ? 90 : (near as Fold)
}
/** A point so far from the middle of the window, at so many degrees from straight up. */
export const polar = ({ cx, cy }: Glazing, far: number, deg: number): Point => {
  const a = (deg * Math.PI) / 180
  return { x: cx + far * Math.sin(a), y: cy - far * Math.cos(a) }
}
/** How far out something goes that keeps off the stone, all round its corners. */
const round = (to: number, deg: number): number => {
  const a = (deg * Math.PI) / 180
  return to / (Math.abs(Math.sin(a)) ** 20 + Math.abs(Math.cos(a)) ** 20) ** 0.05
}
export const knobAt = (g: Glazing, bar: number): Point =>
  polar(g, round(g.size / 2 + lip(g.stone) + (g.knob ?? 0), bar), bar)
/** SW-05: where the knob can come to rest. */
export const STOPS = [-90, -45, 0, 45, 90] as const
/** Where the bar ends without a knob. */
export const endAt = (g: Glazing, bar: number): Point =>
  polar(
    g,
    round(g.size / 2 + g.stone + 9, bar) + (Math.abs(bar % 90) > 20 ? g.stone * 0.5 : 0),
    bar,
  )
/** The place of a pane. Those past the middle are as much farther as there is more lead there. */
export function cellAt(g: Glazing, k: number): Rect {
  const at = (i: number): number => i * g.k + (i * 2 < N ? 0 : g.gap)
  return rect(g.x + at(k % N), g.y + at(Math.floor(k / N)), g.k, g.k)
}
