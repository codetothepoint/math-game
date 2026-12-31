// The cards beside the field (specs/stalls/w04-paddock-builder.md PB-02, PB-04, PB-19): who is waiting and what each needs, the roll of
// fence with what is left of it, what every paddock has to be, and the shelf of rolls.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, words } from '../shop/look.ts'
import { at, beast } from './beasts.ts'
import { card, roll, ROLL } from './fence.ts'
import { rect } from './plan.ts'
import { NEEDS, type Beast, type Herd, type Pen } from './rounds.ts'
import { EXTRA, herdOf, LEFT, needOf, ofYards, ORDER, PICK, ROUND, yardsOf } from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** Each animal's own color: its neckerchief's, and then its patch's. No two of fourteen are the same. */
export const COLORS = [
  ...['#ffd24d', '#7cc8f7', '#ff93ae', '#c3a0f5', '#ffa45c', '#6fdcbc', '#e9ee6c'],
  ...['#f2b27e', '#a9b6ff', '#ffc4d4', '#9fe07a', '#ffe9a3', '#b9e8f5', '#e8a8e0'],
] as const
export const colorOf = (i: number): string => COLORS[i % COLORS.length] ?? COLORS[0]
/** How wide and high each kind stands, in its own units, and where its middle is. */
const BOX: Readonly<Record<Beast, readonly [w: number, h: number, mid: number]>> = {
  goose: [76, 70, -2],
  pig: [84, 60, -1],
  goat: [82, 86, 7],
  sheep: [80, 64, 6],
  cow: [96, 76, 5],
  pony: [90, 82, 0],
}
export const boxOf = (who: Beast): readonly [number, number, number] => BOX[who]

/** Words as big as they can be in so much room. */
const fitted = (text: string, room: number, most: number, least = 14): number => {
  let s = most
  while (s > least && widthOf(text, s, 700) > room) s -= 0.5
  return s
}

export interface Spot extends Point {
  readonly k: number
}
interface HerdPlan {
  readonly title: Rect
  readonly size: number
  readonly spots: readonly Spot[]
  readonly need: Rect
  readonly cut: string
}
/** The line at a card's foot, and over it. */
const FOOT = 21
/** Where all that is on a herd's card stands. `extra`: PB-04's line is at its foot. */
export function herdPlan(card: Rect, h: Herd, extra = false): HerdPlan {
  const r = extra ? { ...card, h: card.h - FOOT } : card
  const pad = 11
  const [x, y, w, high] = [r.x + pad, r.y + 8, r.w - pad * 2, r.h - 15]
  const flat = r.w > r.h * 1.5 && r.w > 300
  const low = !flat && r.h < 116
  const size = fitted(herdOf(h), low ? w * 0.4 : w * 0.6, clamp(r.h * 0.15, 17, 26), 15)
  let title: Rect
  let pen: Rect
  let need: Rect
  let cut: string
  if (flat) {
    const nw = clamp(w * 0.42, 128, 230)
    title = rect(x, y, w - nw - 14, size * 1.2)
    pen = rect(x, y + size * 1.3, w - nw - 14, high - size * 1.3)
    need = rect(x + w - nw, y, nw, high)
    cut = `M${String(need.x - 8)} ${String(y + 2)}V${String(y + high - 2)}`
  } else if (low && r.h < 66) {
    // The lowest phones: nothing but the words, a row of animals no higher than they are, and no line.
    const [top, tw] = [r.h < 50 ? 16 : 18, widthOf(herdOf(h), size, 700) + 8]
    title = rect(x, r.y + 3, tw, top)
    pen = rect(x + tw, r.y + 3, w - tw, top)
    need = rect(x, r.y + 3 + top, w, r.h - top - 7)
    cut = ''
  } else if (low) {
    const top = high * 0.5
    const tw = widthOf(herdOf(h), size, 700) + 8
    title = rect(x, y, tw, top)
    pen = rect(x + tw, y - 3, w - tw + 3, top)
    need = rect(x, y + top + 6, w, high - top - 6)
    cut = `M${String(x)} ${String(y + top + 1)}h${String(w)}`
  } else {
    const nh = w < 172 ? clamp(high * 0.48, 44, 100) : clamp(high * 0.36, 44, 84)
    title = rect(x, y, w, size * 1.2)
    pen = rect(x, y + size * 1.25, w, high - nh - size * 1.25 - 12)
    need = rect(x, y + high - nh, w, nh)
    cut = `M${String(x)} ${String(need.y - 6)}h${String(w)}`
  }
  // In as few rows as leave them biggest.
  const [bw, bh, mid] = BOX[h.who]
  let best = { k: 0, cols: 1, rows: 1 }
  for (let rows = 1; rows <= 4; rows++) {
    const cols = Math.ceil(h.n / rows)
    // With air between them.
    const k = Math.min(pen.w / cols / (bw * 1.12), pen.h / rows / (bh * 1.04), 1.15)
    if (k > best.k + 0.01) best = { k, cols, rows }
  }
  const { k, cols, rows } = best
  const [cw, ch] = [Math.min(pen.w / cols, bw * k * 1.25), Math.min(pen.h / rows, bh * k * 1.2)]
  const [ox, oy] = [low ? pen.x + (pen.w - cw * cols) / 2 : pen.x, pen.y + (pen.h - ch * rows) / 2]
  return {
    title,
    size,
    spots: Array.from({ length: h.n }, (_, i) => ({
      x: ox + ((i % cols) + 0.5) * cw - mid * k,
      y: oy + (Math.floor(i / cols) + 1) * ch - (ch - bh * k) / 2 - 2 * k,
      k,
    })),
    need,
    cut,
  }
}
/** So many squares of grass, about as high as asked; gives how wide they are. */
export function plots(x: number, y: number, n: number, high: number): { svg: string; w: number } {
  const rows = n > 3 ? 2 : 1
  const cols = Math.ceil(n / rows)
  const u = Math.min(high / 2, 28)
  const top = y + (high - rows * u) / 2
  let s = ''
  for (let i = 0; i < n; i++) {
    const [a, b] = [x + (i % cols) * u, top + Math.floor(i / cols) * u]
    s +=
      box(a, b, u, u, 1, {
        fill: i % 2 === Math.floor(i / cols) % 2 ? '#62bd49' : '#57b13f',
        w: 0,
      }) +
      path(
        `M${(a + u * 0.5).toFixed(1)} ${(b + u * 0.76).toFixed(1)}q${(-u * 0.12).toFixed(1)} ${(-u * 0.12).toFixed(1)} ${(-u * 0.18).toFixed(1)} ${(-u * 0.3).toFixed(1)}m${(u * 0.18).toFixed(1)} ${(u * 0.3).toFixed(1)}v${(-u * 0.42).toFixed(1)}m0 ${(u * 0.42).toFixed(1)}q${(u * 0.12).toFixed(1)} ${(-u * 0.12).toFixed(1)} ${(u * 0.18).toFixed(1)} ${(-u * 0.3).toFixed(1)}`,
        { ink: '#2f7d23', w: 1.7 },
      ) +
      box(a, b, u, u, 1, { ink: '#2f5f1d', w: 2 })
  }
  return { svg: s, w: cols * u }
}
/** One of them, and the squares it needs: in a row with the words beside them, or over them. */
function needArt(b: Rect, h: Herd): string {
  const n = NEEDS[h.who]
  const [bw, bh, mid] = BOX[h.who]
  const [one, two] = needOf(h)
  const row = b.w < b.h * 3.2 && (b.h > 84 || (b.w < 172 && b.h > 62))
  const cols = n > 3 ? Math.ceil(n / 2) : n
  const textW = Math.max(widthOf(one, 14, 700), widthOf(two, 14, 700))
  const under = row ? Math.min(fitted(one, b.w, 19), fitted(two, b.w, 19)) : 0
  let high = row ? Math.min(b.h - under * 2.55, 92) : Math.min(b.h, 58)
  // The words come first: what is drawn beside them gives way.
  const kOf = (h: number): number => Math.min((h * 0.98) / bh, (h * 1.05) / bw, 0.95)
  const artOf = (h: number): number => kOf(h) * bw + 4 + cols * Math.min(h * 0.47, 28)
  while (!row && high > 20 && artOf(high) + 8 + textW * 1.02 > b.w) high -= 1
  while (row && high > 22 && artOf(high) > b.w) high -= 1
  // Where even that is too much there are the squares alone: its name is there twice.
  const least = b.w < 160 ? 13 : 14
  const alone = !row && artOf(high) + 8 + (textW * least) / 14 > b.w + 0.5
  const u = alone
    ? Math.min(b.h * 0.46, 28, (b.w - 8 - (textW * least) / 14) / cols)
    : Math.min(high * 0.47, 28)
  const k = alone ? 0 : kOf(high)
  const art = alone ? cols * u : artOf(high)
  const size = row
    ? under
    : Math.max(least, Math.min(19, (14 * (b.w - art - 8)) / textW, b.h * 0.4))
  const wide = row ? art : art + 8 + (size / 14) * textW
  const x = b.x + Math.max(0, (b.w - wide) / 2) * (row ? 1 : 0)
  if (b.h < 24) return words(b.x, b.y + b.h / 2 + 5, 14, `${String(n)} squares of grass each`)
  const mark = plots(x + bw * k + (alone ? 0 : 4), b.y + (row ? 0 : (b.h - high) / 2), n, u * 2)
  const foot = b.y + (row ? high * 0.99 : (b.h + bh * k) / 2) - 2 * k
  const tx = row ? b.x + b.w / 2 : x + art + 8
  const ty = row ? b.y + high + size * 1.05 : b.y + b.h / 2 - size * 0.24
  const line = (y: number, s: string): string =>
    row
      ? `<text x="${tx.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" text-anchor="middle" fill="${INK}">${s}</text>`
      : words(tx, y, size, s)
  // All of it in the middle of its room.
  const lower = row ? Math.max(0, (b.h - high - size * 2.45) / 2) : 0
  return (
    `<g transform="translate(0 ${lower.toFixed(1)})">` +
    (alone ? '' : at(x + (bw * k) / 2 - mid * k, foot, beast(h.who), k)) +
    `<g transform="translate(0 ${(alone ? (Math.min(b.h, high) - u * 2) / 2 : (high - u * 2) / 2).toFixed(1)})">${mark.svg}</g>` +
    line(ty, one) +
    line(ty + size * 1.2, two) +
    '</g>'
  )
}
/** Who is waiting. `gone`: those who have set off already. `from`: which color the first of them has. */
export function herdCard(
  r: Rect,
  h: Herd,
  from = 0,
  gone: (i: number) => boolean = () => false,
  extra = false,
): string {
  const q = herdPlan(r, h, extra)
  const cut = r.y + r.h - FOOT
  const low = q.cut === '' || q.title.h > q.size * 1.5
  return (
    card(r) +
    (q.cut ? path(q.cut, RULED) : '') +
    words(
      q.title.x,
      q.title.y + (low ? q.title.h / 2 + q.size * 0.35 : q.size * 0.86),
      q.size,
      herdOf(h),
      GIVEN,
    ) +
    q.spots
      .map(({ x, y, k }, i) =>
        gone(i) ? '' : at(x, y, beast(h.who, { scarf: colorOf(from + i) }), k),
      )
      .join('') +
    needArt(q.need, h) +
    (extra
      ? path(`M${String(r.x + 11)} ${String(cut)}h${String(r.w - 22)}`, RULED) +
        words(r.x + (r.w - widthOf(EXTRA, 14, 700)) / 2, cut + 15, 14, EXTRA)
      : '')
  )
}

/**
 * PB-02: the roll, and beside it or under it how much there is still on it. `shake`: it rattles, from -1 to 1. `note`: PB-20's line,
 * after the two others where there is room for it, and else along the foot.
 */
export function rollCard(r: Rect, left: number, all: number, shake = 0, note = ''): string {
  const what = ofYards(left, all)
  // As wide as it can be, so that the letters stay as they are while it is pulled.
  const widest = ofYards(all, all).replace(/\d/g, '0')
  const [high, broad] = [ROLL.up + ROLL.low, ROLL.left + ROLL.right]
  const beside = note !== '' && r.w > widthOf(note, 14, 700) + 118
  const foot = note && !beside ? evenly(note, r.w - 18, 14) : []
  if (r.h < 56) return rollLine(r, left / all, what, widest, note, shake)
  const h = r.h - foot.length * 17 - (foot.length ? 5 : 0)
  const tall = h > r.w * 0.6
  const wide = tall ? r.w - 20 : Math.max(112, r.w * 0.52)
  const b = fitted(widest, wide, tall ? 22 : 26)
  const a = Math.max(14, b * 0.88)
  const words1 = a * 1.1 + b * 1.24
  const k = tall
    ? Math.min((h - words1 - 20) / high, (r.w - 24) / broad, 1.9)
    : Math.min((h - 13) / high, (r.w - wide - 22) / broad, 1.8)
  const tw = Math.max(widthOf(LEFT, a, 700), widthOf(widest, b, 700))
  const x = tall ? r.x + r.w / 2 - 10 * k : r.x + 9 + ROLL.left * k
  const y = tall
    ? r.y + (h - words1 - 10 - high * k) / 2 + 2 + ROLL.up * k
    : r.y + (h - high * k) / 2 + ROLL.up * k
  const tx = tall ? r.x + (r.w - tw) / 2 : r.x + 9 + broad * k + 9
  const ty = tall ? r.y + h - words1 - 7 + a : r.y + h / 2 - (beside ? 14 : 5)
  const [cut, base] = [r.y + h + 1, r.y + h + 15]
  return (
    card(r) +
    at(x, y, roll(left / all), k, shake * 7) +
    words(tx, ty, a, LEFT) +
    words(tx, ty + b * 1.16, b, what, MADE) +
    (beside ? words(tx, ty + b * 1.16 + 21, 14, note) : '') +
    (foot.length ? path(`M${String(r.x + 11)} ${String(cut)}h${String(r.w - 22)}`, RULED) : '') +
    foot.map((t, i) => words(r.x + (r.w - widthOf(t, 14, 700)) / 2, base + i * 17, 14, t)).join('')
  )
}
/** PB-07: the same in a line or two, on a card that is no higher than those. */
function rollLine(
  r: Rect,
  part: number,
  what: string,
  widest: string,
  note: string,
  shake: number,
): string {
  const k = (r.h - 8) / (ROLL.up + ROLL.low)
  const x = r.x + 14 + (ROLL.left + ROLL.right) * k
  const size = fitted(`${LEFT} ${widest}`, r.x + r.w - 10 - x, 17)
  const y = r.y + (note ? r.h / 2 - 4 : r.h / 2 + size * 0.36)
  return (
    card(r) +
    at(r.x + 7 + ROLL.left * k, r.y + 4 + ROLL.up * k, roll(part), k, shake * 7) +
    words(x, y, size, LEFT) +
    words(x + widthOf(`${LEFT} `, size, 700), y, size, what, MADE) +
    (note ? words(x, r.y + r.h - 9, 14, note) : '')
  )
}
const RULED = { ink: '#e4d3b2', w: 2.6 }

/** PB-19: what every paddock has to be, with one square yard to see. */
export function orderCard(r: Rect, p: Pen): string {
  // In the lowest window there is room for the words alone.
  const bare = (r.h < 86 && r.w < 190) || r.h < 56
  const flat = r.w > r.h * 1.25
  const u = flat ? clamp(r.h * 0.42, 30, 58) : clamp(r.h * 0.26, 28, 60)
  const side = u + 46
  const tw = flat && !bare ? r.w - side - 24 : r.w - 24
  const [a, b] = ORDER
  let size = clamp(r.h * 0.17, 14, 22)
  let rows = evenly(a, tw, size)
  while (size > 14 && rows.length > (flat && r.h < 180 ? 2 : 3)) rows = evenly(a, tw, (size -= 0.5))
  const big = fitted(`${String(p.area)} ${b}`, tw, size * 1.55, 15)
  const high = rows.length * size * 1.2 + big * 1.25
  const top = r.y + (flat ? (r.h - high) / 2 : 10)
  const sx = flat ? r.x + r.w - u - 14 : r.x + r.w / 2 - u / 2 + 18
  const sy = flat ? r.y + (r.h - u - 18) / 2 : r.y + r.h - u - 26
  return (
    card(r) +
    rows.map((t, i) => words(r.x + 12, top + size * (0.9 + i * 1.2), size, t)).join('') +
    words(
      r.x + 12,
      top + rows.length * size * 1.2 + big * 0.95,
      big,
      `${String(p.area)} ${b}`,
      '#a3341c',
    ) +
    (bare ? '' : squareYard(sx, sy, u))
  )
}
const squareYard = (sx: number, sy: number, u: number): string =>
  box(sx, sy, u, u, 1, { fill: '#62bd49', w: 0 }) +
  path(
    `M${(sx + u * 0.5).toFixed(1)} ${(sy + u * 0.72).toFixed(1)}q-3 -3 -5 -9m5 9v-13m0 13q3 -3 5 -9`,
    { ink: '#2f7d23', w: 2 },
  ) +
  box(sx, sy, u, u, 1, { ink: INK, w: 2.8 }) +
  words(sx - 7 - widthOf('1 yd', 14, 700), sy + u / 2 + 5, 14, '1 yd') +
  `<text x="${(sx + u / 2).toFixed(1)}" y="${(sy + u + 16).toFixed(1)}" font-size="14" text-anchor="middle" fill="${INK}">1 yd</text>`

/** PB-07: where a finger would have too little of the rolls, their heading gives them its room: the job says it too. */
const titled = (r: Rect): boolean => r.h - 28 - shelfFoot(r) >= 50
/** Where the three rolls stand on their shelf: all that a finger may take of each. */
export function onShelf(r: Rect, n: number): readonly Rect[] {
  const top = titled(r) ? 28 : 6
  const foot = shelfFoot(r)
  const w = (r.w - 12) / n
  return Array.from({ length: n }, (_, i) =>
    rect(r.x + 6 + i * w + 2, r.y + top, w - 4, r.y + r.h - foot - r.y - top),
  )
}
/** In as few rows as it needs, of about the same length. Worked out once for each room. */
function evenly(text: string, room: number, size: number): readonly string[] {
  const key = [text, room, size].join()
  const kept = split.get(key)
  if (kept) return kept
  let rows = wrap(text, room, size)
  const least = rows.length
  for (let w = room - 4; w > 40; w -= 4) {
    const next = wrap(text, w, size)
    if (next.length > least) break
    rows = next
  }
  split.set(key, rows)
  return rows
}
const split = new Map<string, readonly string[]>()
const footSize = (r: Rect): number => (r.w < 190 ? 13 : 14)
const roundRows = (r: Rect): readonly string[] =>
  evenly(ROUND, r.w - (r.w < 190 ? 10 : 20), footSize(r))
const shelfFoot = (r: Rect): number => 9 + 16 * roundRows(r).length
/** One roll with its yards on it, in the room it has. The longer it is, the thicker. */
export function shelfRoll(b: Rect, yards: number, most: number, on = false): string {
  // As on the fence, where the whole word has no room.
  const said = widthOf(yardsOf(yards), 13, 700) > b.w - 9 ? `${String(yards)} yd` : yardsOf(yards)
  const size = fitted(said, b.w - 12, Math.max(13, Math.min(20, b.h * 0.17)), 14)
  const lh = size * 1.5
  const [high, broad] = [ROLL.up + ROLL.low, ROLL.left + ROLL.right]
  // Its label hangs over the front of its board.
  const k = Math.min((b.h - lh + 5) / high, (b.w - 6) / broad, 1.6)
  const x = b.x + b.w / 2 - 10 * k
  const y = b.y + b.h - lh + 6 - ROLL.low * k
  const w = Math.min(b.w - 2, widthOf(said, size, 700) + 14)
  return (
    at(x, y, roll(0.12 + (0.88 * yards) / most), k) +
    box(b.x + b.w / 2 - w / 2, b.y + b.h - lh - 1, w, lh, 7, {
      fill: on ? '#dff0ff' : '#fffef8',
      ink: on ? MADE : '#7a4a20',
      w: 2.6,
    }) +
    `<text x="${(b.x + b.w / 2).toFixed(1)}" y="${(b.y + b.h - lh / 2 - 1 + size * 0.36).toFixed(1)}" font-size="${size.toFixed(1)}" text-anchor="middle" fill="${on ? MADE : GIVEN}">${said}</text>`
  )
}
export function shelfCard(
  r: Rect,
  p: Pen,
  pick: number | null,
  away: number | null = null,
): string {
  const foot = shelfFoot(r)
  const board = r.y + r.h - foot
  const most = Math.max(...p.rolls)
  const spots = onShelf(r, p.rolls.length)
  const size = fitted(PICK, r.w - 20, 19)
  const rows = roundRows(r)
  return (
    card(r) +
    (titled(r)
      ? `<text x="${(r.x + r.w / 2).toFixed(1)}" y="${(r.y + 21).toFixed(1)}" font-size="${size.toFixed(1)}" text-anchor="middle" fill="${INK}">${PICK}</text>`
      : '') +
    spots
      .map((b, i) =>
        i === pick
          ? box(b.x, b.y + 1, b.w, b.h - 2, 12, { fill: '#fff0a8', ink: MADE, w: 3.4 })
          : box(b.x, b.y + 1, b.w, b.h - 2, 12, { fill: '#f7ead0', w: 0 }),
      )
      .join('') +
    spots
      .map((b, i) => (i === away ? '' : shelfRoll(b, p.rolls[i] ?? 0, most, i === pick)))
      .join('') +
    rows
      .map(
        (t, i) =>
          `<text x="${(r.x + r.w / 2).toFixed(1)}" y="${(board + 15 + i * 16).toFixed(1)}" font-size="${String(footSize(r))}" text-anchor="middle" fill="${INK}">${t}</text>`,
      )
      .join('')
  )
}
export const shadow = (x: number, y: number, k: number): string =>
  oval(x, y, 26 * k, 7 * k, { fill: 'rgba(35,70,20,.28)', w: 0 })
