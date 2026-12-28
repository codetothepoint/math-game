// Where everything is in the Savings Office, for any window (specs/stalls/w09-savings-office.md §6): the stacks in a dark panel
// with the slider under it, or at level 4 the three cards on the desk with the ribbon under them.
import type { View } from '../../town-games/stage.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { pillWide } from '../shop/hollow.ts'
import { fitted, wide } from '../shop/pen.ts'
import { splitOf, type Split } from '../shop/split.ts'
import { outcome } from './compound.ts'
import { rateAt, type OffersRound, type RateRound } from './rounds.ts'
import { SIGN } from './words.ts'

export type Plan = Split
export const planOf = (view: View, shape: Shape): Plan => splitOf(view, shape)

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const words = (t: string): string[] => t.split(' ')

// ── the stacks ──
export interface Track {
  /** All of it, for a finger. */
  readonly strip: Rect
  readonly left: number
  readonly right: number
  readonly y: number
  /** The middle of the numbers, which are over the track, where a finger doesn't hide them. */
  readonly numbers: number
  /** Every so many notches have their number. */
  readonly every: number
  /** Little height: the words over it and its numbers are close together. */
  readonly tight: boolean
  /** The words beside the track in two rows, or over it in one. */
  readonly label: { readonly x: number; readonly y: number; readonly rows: readonly string[] }
}
export interface Stacks {
  readonly panel: Rect
  /** What the stacks stand on, and how high the highest may be. */
  readonly base: number
  readonly high: number
  /** The left edge of each stack. */
  readonly xs: readonly number[]
  readonly w: number
  readonly gap: number
  /** The letters of the rates on the arrows. They are between the stacks, or in a row under them (`under`: its middle). */
  readonly rate: number
  readonly under: number | null
  /** Under each stack, in as many rows. */
  readonly names: readonly (readonly string[])[]
  readonly namesAt: number
  readonly small: number
  /** SO-22: the middle of the year's bar at level 3. */
  readonly year: number
  /** The goal's amount is left of its line; without room for that it is in the frame. */
  readonly beside: boolean
  /** The row over the stacks, for what a result says. */
  readonly band: number
  /** How big the thing on the first stack is, or 0 where there is no room for it. */
  readonly thing: number
  /** Where why it went past is written: in the band, or where there is no room for it there, in place of the slider's words. */
  readonly why: { readonly x: number; readonly y: number; readonly w: number; readonly on: boolean }
  readonly track: Track
}
export const KNOB = 16
const SMALL = 14
/** The smallest letters in a stack. */
export const LEAST = 12
export const ROW = 15.5
/** How high the thing on the first stack is, more than what a result takes over the stacks. */
const THING = 14

interface Names {
  readonly rows: string[][]
  readonly size: number
}
/** What each time is called: in one row, in two, or where the panel is low without "after". */
function namesOf(r: RateRound, room: number, low: boolean): Names {
  const all = Array.from({ length: r.times + 1 }, (_, k) => SIGN.after(r, k))
  const one = all.map((t) => [t])
  const short = all.map((t) => [t.replace('after ', '')])
  const two = all.map((t) => (t.startsWith('after ') ? ['after', t.slice(6)] : [t]))
  const fits = (rows: string[][]): boolean => rows.flat().every((t) => wide(t, SMALL) <= room)
  if (fits(one)) return { rows: one, size: SMALL }
  if (!low && fits(two)) return { rows: two, size: SMALL }
  const size = fitted(short.flat(), SMALL, 12, room)
  // Four quarters on the lowest phone of all: every other one, which the year's bar makes plain enough.
  const some = r.times === 4 && short.flat().some((t) => wide(t, size) > room + 3)
  return { rows: some ? short.map((t, k) => (k % 2 ? [] : t)) : short, size }
}
/** The widest amount there can be in a stack, whatever the slider says, in the smallest letters there are. */
export function widest(r: RateRound): number {
  const all = Array.from({ length: r.slider.notches }, (_, i) => rateAt(r.slider, i)).flatMap((p) =>
    outcome(r, p).stacks.flatMap((s, k) => [
      ...(k === 0 || r.level === 5 ? [s.text] : []),
      SIGN.change(r, s.change?.text ?? ''),
    ]),
  )
  return Math.max(...all.map((t) => wide(t, LEAST)))
}
export function stacksOf({ scene, shape }: Split, r: RateRound): Stacks {
  const over = scene.w < 520
  const gapY = 4
  const tight = scene.h < 280
  const strip = over ? (tight ? 77 : 84) : 62
  const panel = rect(scene.x, scene.y, scene.w, scene.h - strip - gapY)
  const n = r.times + 1
  const margin = scene.w < 420 ? 12 : 26
  const inner = scene.w - 2 * margin
  const rate = scene.w < 420 ? 15 : 20
  const chip = pillWide('+88%', rate)
  // The arrows need room for the rate over them. Without it they go under the stacks, which are wider then.
  let part = 1.1
  let w = inner / (n + r.times * part)
  if (w * part < chip + 5) {
    part = (chip + 8) / Math.max(1, (inner - r.times * (chip + 8)) / n)
    w = inner / (n + r.times * part)
  }
  // The amounts stand in the stacks (SO-02), so where the widest has no room there they are wider too.
  const need = Math.max(44, widest(r) + 5)
  const between = w >= need
  for (const closer of between ? [] : [0.5, 0.35, 0.2]) {
    part = closer
    w = inner / (n + r.times * part)
    if (w >= need) break
  }
  w = Math.min(w, shape === 'wide' ? 112 : 132)
  const gap = Math.min((inner - n * w) / r.times, between ? 150 : 60)
  const all = n * w + r.times * gap
  const x0 = scene.x + (scene.w - all) / 2
  const xs = Array.from({ length: n }, (_, k) => x0 + k * (w + gap))
  const low = panel.h < (r.level === 3 ? 228 : 200)
  const names = namesOf(r, Math.min(w + gap - 5, 2 * (x0 - scene.x) + w - 6), low)
  const rows = Math.max(...names.rows.map((t) => t.length))
  const foot = rows * ROW + 9
  const bottom = panel.y + panel.h
  const under = between ? null : bottom - foot - (low ? 13 : 15)
  // At level 3 the year's own bar is under the stacks, and in a low panel the rates are on it.
  const base =
    bottom -
    foot -
    (between ? 0 : low ? 28 : 31) -
    (r.level === 3 && (between || !low) ? (low ? 11 : 16) : 0)
  const band = panel.y + (low ? 15 : 21)
  // What gets cheaper stands on what it is worth now.
  const on = r.thing && panel.h >= 220 ? THING : 0
  const high = base - band - (low ? 28 : 33) - on
  const goal = outcome(r, r.percent).goal
  const beside = wide(goal, 17) + 14 <= gap
  // The slider.
  const label = SIGN.slider(r)
  const y0 = panel.y + panel.h + gapY
  const said = words(label)
  const half = said.length > 3 ? 2 : 1
  const labels = over ? [label] : [said.slice(0, half).join(' '), said.slice(half).join(' ')]
  const aside = over ? 0 : Math.max(...labels.map((t) => wide(t, 15.5))) + 16
  const left = scene.x + aside + KNOB + 6
  const right = scene.x + scene.w - KNOB - 6
  const apart = (right - left) / (r.slider.notches - 1)
  const every = [1, 2, 3, 4, 5, 6].find((k) => k * apart >= wide('88%', SMALL) + 8) ?? 6
  const top = over ? y0 + (tight ? 21 : 25) : y0
  const track: Track = {
    strip: rect(scene.x, over ? y0 + 14 : y0, scene.w, strip - (over ? 14 : 0)),
    left,
    right,
    numbers: top + 12,
    y: top + 39,
    every,
    tight,
    label: { x: scene.x + 4, y: over ? y0 + 11 : y0 + 23, rows: labels },
  }
  const last = xs[n - 1] ?? x0
  return {
    panel,
    base,
    high,
    xs,
    w,
    gap,
    rate,
    under,
    names: names.rows,
    small: names.size,
    year: between || !low ? base + (low ? 7 : 9.5) : (under ?? 0),
    namesAt: bottom - foot + 11,
    beside,
    band,
    thing: on ? Math.min(1.05, w / 84) : 0,
    why: over
      ? { x: scene.x + 4, y: y0 + 11, w: scene.w - 8, on: false }
      : { x: panel.x + 10, y: band, w: last - 20 - panel.x, on: true },
    track,
  }
}
export const notchX = (t: Track, r: RateRound, at: number): number =>
  t.left + ((t.right - t.left) * at) / (r.slider.notches - 1)
/** The highest there is to draw while the knob still moves: the goal, or the first stack with the most on it. */
export const tallest = (r: RateRound): number =>
  r.level === 5
    ? 1
    : Math.max(outcome(r, r.percent).goalTall, 1 + rateAt(r.slider, r.slider.notches - 1) / 100)

// ── the offers ──
export interface Card {
  readonly box: Rect
  /** Where a tap gives it the ribbon. */
  readonly head: Rect
  readonly letter: readonly [x: number, y: number]
  /** The middle of the rate, and of the first row of how often it pays. */
  readonly rate: { readonly x: number; readonly y: number; readonly size: number }
  readonly clock: { readonly y: number; readonly size: number; readonly rows: readonly string[] }
  readonly dial: { readonly x: number; readonly y: number; readonly r: number }
  /** Under the dial. */
  readonly label: number
  readonly ribbon: readonly [x: number, y: number]
}
export interface Desk {
  readonly panel: Rect
  readonly cards: readonly Card[]
  /** Where the ribbon lies until it is given. */
  readonly home: readonly [x: number, y: number]
  /** The ribbon's own radius. */
  readonly r: number
}
/** Under a dial, as much of it as goes on the card. */
export const dialWords = (w: number): string =>
  wide(SIGN.dial, 14) <= w - 8 ? SIGN.dial : SIGN.each
/** `every four months` in as few rows as fit. */
function clockRows(t: string, w: number, size: number): string[] {
  if (wide(t, size) <= w) return [t]
  const [a = '', ...rest] = words(t)
  if (wide(rest.join(' '), size) <= w) return [a, rest.join(' ')]
  return [a, ...rest]
}
/** From the middle of a dial to the edge of its plate, for a radius of 1, and down to the middle of the words under it. */
const PLATE = 1.26
export const digitOf = (r: number): number => clamp(r * 0.32, 14, 19)
const below = (r: number): number => r * 0.9 + digitOf(r) * 0.95 + 8
/** All that a dial takes from its top to the foot of its words. */
const dialHigh = (r: number): number => r * PLATE + below(r) + (r < 40 ? 12 : 14)
/** The biggest dial, up to `most`, that goes in a height. */
function dialFor(high: number, most: number): number {
  let r = most
  while (r > 24 && dialHigh(r) > high) r -= 0.5
  return r
}
export function deskOf({ scene: s }: Split, r: OffersRound): Desk {
  const small = s.w < 420 || s.h < 230
  const tray = s.h < 260 ? 43 : 52
  const pad = small ? 8 : 12
  const gap = small ? 6 : 12
  const [iw, ih] = [s.w - 2 * pad, s.h - tray - pad]
  const top = s.y + pad
  const texts = r.offers.map((o) => SIGN.offer(o))
  // Side by side, or in a high window one under another.
  const cw = (iw - 2 * gap) / 3
  const size = small ? 14 : 16
  const rows = Math.max(...texts.map(([, t]) => clockRows(t, cw - 12, size).length))
  const rateSize = small ? 23 : clamp(ih * 0.13, 26, 40)
  const headHigh = 10 + rateSize * 1.1 + rows * size * 1.15 + 4
  const inRow = dialFor(ih - headHigh, Math.min((cw - 8) / (2 * PLATE), 92))
  const each = (ih - 2 * gap) / 3
  const inColumn = dialFor(each - 12, 92)
  const across = s.w > s.h || inColumn < inRow * 0.85
  const cards = r.offers.map((_, i): Card => {
    const [rate = '', clock = ''] = texts[i] ?? []
    if (across) {
      const high = Math.min(ih, headHigh + dialHigh(inRow) + (small ? 26 : 44))
      const box = rect(s.x + pad + i * (cw + gap), top + (ih - high) / 2, cw, high)
      const mid = box.x + cw / 2
      const spare = high - headHigh - dialHigh(inRow)
      const y = box.y + (small ? 13 : 9) + spare * 0.3 + rateSize * 0.55
      const dial = { x: mid, y: box.y + headHigh + spare * 0.65 + inRow * PLATE, r: inRow }
      return {
        box,
        head: rect(box.x, box.y, cw, headHigh + spare * 0.45),
        letter: small ? [mid, box.y + 1] : [box.x + 19, box.y + 19],
        rate: { x: mid, y, size: rateSize },
        clock: {
          y: y + rateSize * 0.55 + size * 0.62,
          size,
          rows: clockRows(clock, cw - 12, size),
        },
        dial,
        label: dial.y + below(inRow),
        ribbon: [box.x + cw - (small ? 7 : 18), box.y + (small ? 7 : 16)],
      }
    }
    const box = rect(s.x + pad, top + i * (each + gap), iw, each)
    const left = iw - 2 * PLATE * inColumn - 20
    const big = clamp(each * 0.27, 24, 44)
    const at = wide(rate, big) < left - 60 ? big : 26
    const letters = clamp(each * 0.13, 15, 20)
    const its = clockRows(clock, left - 16, letters)
    const total = at * 1.1 + its.length * letters * 1.15
    const y = box.y + each / 2 - total / 2 + at * 0.55
    const dial = {
      x: box.x + iw - PLATE * inColumn - 10,
      y: box.y + (each - dialHigh(inColumn)) / 2 + PLATE * inColumn + 1,
      r: inColumn,
    }
    return {
      box,
      head: rect(box.x, box.y, left, each),
      letter: [box.x + 20, box.y + 20],
      rate: { x: box.x + left / 2, y, size: at },
      clock: { y: y + at * 0.55 + letters * 0.7, size: letters, rows: its },
      dial,
      label: dial.y + below(inColumn),
      ribbon: [box.x + left - 14, box.y + 24],
    }
  })
  return {
    panel: s,
    cards,
    home: [s.x + s.w / 2 - wide(SIGN.ribbon, 16) / 2 - 8, s.y + s.h - tray / 2 - 5],
    r: tray < 50 || small ? 15 : 18,
  }
}
/** The angle of a dial's number from straight up, in degrees: like the knob of a radio, from low on the left round to the right. */
export const angleOf = (at: number): number => -150 + 60 * at
/** The number nearest to where a finger is on a dial, or null right on its middle. */
export function dialAt({ dial }: Card, x: number, y: number): number | null {
  const [dx, dy] = [x - dial.x, y - dial.y]
  if (Math.hypot(dx, dy) < dial.r * 0.2) return null
  const turn = (Math.atan2(dx, -dy) * 180) / Math.PI
  return clamp(Math.round((turn + 150) / 60), 0, 5)
}
