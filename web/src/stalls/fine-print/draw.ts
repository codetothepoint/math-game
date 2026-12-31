// What stands in the street, as SVG text (specs/stalls/w09-fine-print.md FP-02, FP-40): the house with its broken windows, the van,
// the price tags, and the strip on which the bill adds itself up. Where they go is plan.ts.
import { C } from '../../places/world-09/colors.js'
import { MEANS, tick } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, fitted, oval, path, put, see, text, wide } from '../shop/pen.ts'
import { script } from '../shop/script.ts'
import { GOLD, GOLDEN, INK, MISS, PAPER } from '../shop/world-09.ts'
import { dollars, stays, type House, type Ink, type Step } from './bill.ts'
import {
  BLANK,
  CHIPS,
  clear,
  COLOR,
  lineOf,
  overPoint,
  piecesChip,
  piecesWide,
  stroke,
} from './chips.ts'
import type { Hung, Lot, Pane, Plan, Street } from './plan.ts'
import type { PartId } from './rounds.ts'
import { LABEL } from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const WOOD = '#8b7560'
const DARK = '#4b4458'
const PANE = '#a9dbe0'

/** The sky and the ground, in the scene's own card. All else stands in front of the neighbor or beside them. */
export function street({ scene: s, foot }: Plan): string {
  const cloud = (x: number, y: number, k: number): string =>
    oval(x, y, 58 * k, 14 * k, { fill: '#dcecea' }) +
    oval(x + 34 * k, y - 11 * k, 36 * k, 13 * k, { fill: '#dcecea' })
  const k = clamp(s.w / 520, 0.6, 1.5)
  return (
    box(s.x + 3, s.y + 5, s.w, s.h, 12, { fill: 'rgba(40,25,50,.24)' }) +
    `<clipPath id="sky"><rect x="${f(s.x)}" y="${f(s.y)}" width="${f(s.w)}" height="${f(s.h)}" rx="12"/></clipPath>` +
    '<g clip-path="url(#sky)">' +
    box(s.x, s.y, s.w, s.h, 0, { fill: '#bcd9e0' }) +
    cloud(s.x + 78 * k, s.y + 62 * k, k) +
    box(s.x, foot, s.w, s.y + s.h - foot, 0, { fill: '#e7cfa2' }) +
    path(`M${f(s.x)} ${f(foot)}h${f(s.w)}`, { ink: '#b89a6a', w: 2 }) +
    '</g>'
  )
}
/** The edge of the scene, over all that is cut off by it. */
export const frame = ({ scene: s }: Plan): string =>
  box(s.x, s.y, s.w, s.h, 12, { ink: INK, w: 2.8 })
export const inScene = ({ scene: s }: Plan, inner: string): string =>
  `<clipPath id="scene"><rect x="${f(s.x)}" y="${f(s.y)}" width="${f(s.w)}" height="${f(s.h)}" rx="12"/></clipPath><g clip-path="url(#scene)">${inner}</g>`

// ── the house ──
function bricks({ x, y, w, h }: Rect): string {
  let s = ''
  const n = Math.round((w * h) / 5200)
  for (let i = 0; i < n; i++)
    s += box(
      x + 6 + ((i * 73) % Math.max(1, w - 34)),
      y + h - 16 - ((i * 53) % Math.max(1, h - 24)),
      22,
      8,
      2,
      { fill: '#eadbc4' },
    )
  return s
}
const TILE = 'rgba(90,51,70,.3)'
function roof(l: number, r: number, y: number, h: number, lean = 0.6): string {
  const over = 13
  const d = Math.min(24, h * lean)
  let lines = ''
  for (let x = l + 26; x < r - 8; x += 40)
    lines += `M${f(x + 5)} ${f(y - h + 2)}L${f(x - 5)} ${f(y - 1)}`
  return (
    path(
      `M${f(l - over)} ${f(y)}L${f(l - over + d)} ${f(y - h)}H${f(r + over - d)}L${f(r + over)} ${f(y)}z`,
      { fill: C.clay, ink: '#5a3346', w: 2.4 },
    ) + path(lines, { ink: TILE, w: 1.6 })
  )
}
/** At level 2 the roof is steep, and high enough for windows. */
function attic(l: number, r: number, y: number, h: number): string {
  let lines = ''
  for (let at = y - h + 18; at < y - 6; at += 18) lines += `M${f(l + 6)} ${f(at)}H${f(r - 6)}`
  return (
    path(`M${f(l - 9)} ${f(y)}L${f(l + 6)} ${f(y - h)}H${f(r - 6)}L${f(r + 9)} ${f(y)}z`, {
      fill: C.clay,
      ink: '#5a3346',
      w: 2.4,
    }) +
    path(lines, { ink: 'rgba(90,51,70,.18)', w: 1.6 }) +
    box(l - 12, y - 4, r - l + 24, 7, 3, { fill: '#dccdb8', ink: '#5a3346', w: 2 })
  )
}
/** What the windows are cleaned with: a ladder that stands by itself, and a bucket with a sponge. */
function gear({ x, y, w, h }: Rect): string {
  const foot = y + h - 1
  const [top, left, right] = [x + w * 0.24, x + 4, x + w * 0.6]
  const step = w * 0.2
  const railAt = (v: number): number => left + (top - left) * v
  const beam = (d: string, wide_: number): string =>
    path(d, { ink: C.woodI, w: wide_ }) + path(d, { ink: C.wood, w: wide_ - 3.4 })
  let steps = ''
  for (const v of [0.25, 0.5, 0.75]) steps += `M${f(railAt(v))} ${f(foot - h * v)}h${f(step)}`
  const rails = [0, step]
    .map((d) => `M${f(left + d)} ${f(foot)}L${f(top + d)} ${f(y + 4)}`)
    .join('')
  const [bx, bw, bh] = [x + w * 0.68, w * 0.32, h * 0.4]
  const rim = foot - bh
  return (
    path(`M${f(top + step)} ${f(y + 5)}L${f(right)} ${f(foot)}`, { ink: C.woodI, w: 4 }) +
    beam(steps, 6.4) +
    beam(rails, 6.8) +
    box(top - 5, y, step + 10, 7, 2, { fill: C.wood, ink: C.woodI, w: 1.8 }) +
    path(
      `M${f(bx + 2)} ${f(rim)}Q${f(bx + bw / 2)} ${f(rim - bh * 1.2)} ${f(bx + bw - 2)} ${f(rim)}`,
      { ink: INK, w: 2 },
    ) +
    box(bx + bw * 0.24, rim - bh * 0.24, bw * 0.46, bh * 0.4, 3, { fill: GOLD, ink: INK, w: 1.8 }) +
    path(`M${f(bx)} ${f(rim)}h${f(bw)}L${f(bx + bw * 0.86)} ${f(foot)}H${f(bx + bw * 0.14)}z`, {
      fill: C.steel,
      ink: INK,
      w: 2,
    })
  )
}
export function house(p: Plan, it: Street): string {
  const { wall: w, shed } = it
  // Beside the van it goes on past the edge.
  const right = p.beside && !shed ? w.x + w.w + 40 : w.x + w.w
  const small = it.panes.some((q) => q.kin === 'small')
  let s = box(w.x, w.y, right - w.x, w.h, 1, { fill: '#f3e8d6', ink: '#5c4a5e', w: 2.4 })
  s += bricks(w)
  s += small ? attic(w.x, right, w.y, it.roof) : roof(w.x, right, w.y + 1, it.roof)
  if (shed) {
    s +=
      box(shed.x, shed.y, shed.w, shed.h, 1, { fill: '#c9a57c', ink: C.woodI, w: 2.4 }) +
      path(
        Array.from(
          { length: Math.floor(shed.w / 24) },
          (_, i) => `M${f(shed.x + (i + 1) * 24)} ${f(shed.y + 3)}v${f(shed.h - 5)}`,
        ).join(''),
        { ink: 'rgba(77,47,56,.22)', w: 1.6 },
      ) +
      path(
        `M${f(shed.x - 5)} ${f(shed.y + 2)}V${f(shed.y - 8)}H${f(shed.x + shed.w + 5)}V${f(shed.y + 2)}z`,
        { fill: C.wood2, ink: C.woodI, w: 2.2 },
      )
  }
  if (it.gear) s += gear(it.gear)
  return s
}

/** A window: broken, or with its new glass in as far as `whole`. */
export function pane({ box: b, kin }: Pane, whole: number, calm = false): string {
  const { x, y, w, h } = b
  const [cx, k] = [x + w / 2, clamp(w / 86, 0.4, 1.4)]
  const [ex, ey] = [7 * k, 7 * k]
  const [l, t, iw, ih] = [x + ex, y + ey, w - 2 * ex, h - 2 * ey]
  const at = (u: number, v: number): string => `${f(l + u * iw)} ${f(t + v * ih)}`
  let s =
    box(x, y, w, h, 4 * k, { fill: WOOD, ink: INK, w: 2.2 }) +
    box(l, t, iw, ih, 2, { fill: DARK, ink: INK, w: 1.8 })
  if (whole < 1)
    s += path(
      `M${at(0, 0)}L${at(1, 0)}L${at(1, 0.33)}L${at(0.78, 0.22)}L${at(0.7, 0.48)}L${at(0.48, 0.24)}L${at(0.37, 0.42)}L${at(0.2, 0.18)}L${at(0, 0.37)}z` +
        `M${at(0, 1)}L${at(0, 0.74)}L${at(0.24, 0.87)}L${at(0.44, 0.7)}L${at(0.67, 0.91)}L${at(1, 0.72)}L${at(1, 1)}z`,
      { fill: PANE, ink: '#5b8d96', w: 1.6 },
    )
  if (whole > 0) {
    const g =
      box(l, t, iw, ih, 2, { fill: PANE, ink: INK, w: 1.8 }) +
      path(`M${at(0.19, 0.31)}L${at(0.44, 0.1)}`, { ink: 'rgba(255,255,255,.8)', w: 4 * k }) +
      path(`M${at(0.31, 0.44)}L${at(0.69, 0.12)}`, { ink: 'rgba(255,255,255,.6)', w: 3 * k })
    s += see(whole, g)
  }
  s +=
    path(`M${f(cx)} ${f(t)}v${f(ih)}M${f(l)} ${f(t + ih / 2)}h${f(iw)}`, { ink: WOOD, w: 4 * k }) +
    box(x - 5 * k, y + h - 2, w + 10 * k, 8 * clamp(k, 0.6, 1), 3, {
      fill: '#dccdb8',
      ink: INK,
      w: 2,
    })
  // The new glass flashes once.
  if (!calm && whole > 0 && whole < 1) s += see(1 - whole, box(l, t, iw, ih, 2, { fill: '#fff' }))
  return kin === 'more' ? see(0.42, s) : s
}
/** A page of the calendar: which year it is. `lit`: that year's cleaning is being added, or what is owed grows in it. */
export function page({ box: b, at }: Pane, lit: boolean): string {
  const { x, y, w, h } = b
  const top = h * 0.3
  return (
    box(x + 2, y + 3, w, h, 4, { fill: 'rgba(40,25,50,.25)' }) +
    box(x, y, w, h, 4, { fill: lit ? '#ffe9ae' : PAPER, ink: INK, w: 2 }) +
    path(`M${f(x + 1)} ${f(y + top)}V${f(y + 4)}q0 -3 3 -3h${f(w - 8)}q3 0 3 3V${f(y + top)}z`, {
      fill: MEANS.times,
    }) +
    path(`M${f(x + w * 0.3)} ${f(y - 2)}v5M${f(x + w * 0.7)} ${f(y - 2)}v5`, { ink: INK, w: 2.4 }) +
    text(x + w / 2, y + top + (h - top) / 2, clamp(h * 0.52, 12, 22), LABEL.year(at), {
      fill: MEANS.times,
    })
  )
}
export function van(x: number, y: number, k: number): string {
  let rack = ''
  for (let i = 0; i < 5; i++) rack += `M${String(18 + i * 15)} 8v6`
  const wheel = (cx: number): string =>
    dot(cx, 80, 13, { fill: DARK, ink: INK, w: 2.2 }) +
    dot(cx, 80, 5, { fill: '#cfc6d6', ink: INK, w: 1.8 })
  return put(
    x,
    y,
    k,
    path('M10 14H86M10 8H86', { ink: '#c9a36a', w: 4 }) +
      path(rack, { ink: '#c9a36a', w: 3 }) +
      path('M8 30Q8 16 20 16H92Q104 16 112 34L126 40Q134 44 134 54V78H8z', {
        fill: C.plum,
        ink: INK,
        w: 2.4,
      }) +
      path('M88 24H93Q99 24 105 38H88z', { fill: '#cfe6ea', ink: INK, w: 1.8 }) +
      path('M10 58H132', { ink: 'rgba(255,255,255,.35)', w: 3 }) +
      path('M36 34l16 -10M44 40l16 -10', { ink: '#e9dff0', w: 4 }) +
      wheel(36) +
      wheel(106),
  )
}
export const shadow = (x: number, y: number, k: number): string =>
  oval(x, y + 2, 24 * k, 4 * k, { fill: 'rgba(50,30,50,.18)' })

// ── the tags ──
/** What a price that stays is written on. */
const FIXED = '#e9dccb'
const glowOf = ({ box: { w, h }, size }: Hung, lit: number): string =>
  lit > 0 ? see(lit, box(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, size * 0.7, { fill: GOLD })) : ''
/** `k`: how far it is crossed off. `lit`: what it says is being added, or a finger is on it. `ring`: look here. */
export function tag(t: Hung, k: number, lit: number, ring = 0): string {
  const { x, y, w, h } = t.box
  const [cx, cy] = [x + w / 2, y + h / 2]
  const { size, bare } = t
  const chip = piecesWide(t.text, size)
  const gap = (h - size * CHIPS) / 2 + 1.5
  if (stays(t.part)) {
    // FP-04: nothing on it to press, only its name and its price in plain ink, on what looks like part of the street.
    const price = script(
      lineOf(t.text),
      (bare ? -w / 2 : w / 2 - gap - chip) + size * 0.4,
      0.3,
      size,
      { ink: INK },
    )
    return put(
      cx,
      cy,
      1 + 0.05 * lit,
      glowOf(t, lit) +
        box(-w / 2, -h / 2, w, h, size * 0.22, { fill: FIXED, ink: '#9c8b86', w: 1.4 }) +
        (bare ? '' : text(-w / 2 + size * 0.5, 0.2, size, t.label, { at: 'start' })) +
        price,
    )
  }
  const own = bare
    ? piecesChip(-w / 2, 0, size, t.text, t.ink)
    : box(-w / 2, -h / 2, w, h, size * 0.5, { fill: PAPER, ink: INK, w: 2 }) +
      text(-w / 2 + size * 0.5, 0.2, size, t.label, { at: 'start' }) +
      piecesChip(w / 2 - gap - chip, 0, size, t.text, t.ink)
  // Crossed off it is pale, and what it says stands in front of the stroke.
  const pale = box(-w / 2, -h / 2, w, h, size * 0.45, { fill: BLANK, ink: '#a99db0', w: 1.8 })
  const from = (bare ? -w / 2 : w / 2 - gap - chip) + size * 0.4
  const said =
    overPoint(t.text, from, 0, size) +
    clear(
      (bare
        ? ''
        : text(-w / 2 + size * 0.5, 0.2, size, t.label, { fill: '#5d4d6b', at: 'start' })) +
        script(lineOf(t.text), from, 0.3, size, { ink: COLOR[t.ink] }),
      size,
    )
  const glow =
    glowOf(t, lit) +
    (ring > 0
      ? see(
          ring,
          box(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, size * 0.7, {
            ink: MISS,
            w: 2.6,
            more: 'stroke-dasharray="6 5"',
          }),
        )
      : '')
  const off =
    k > 0
      ? see(k, pale) +
        stroke(-w / 2 - 4, -h * 0.46, w + 8, h * 0.92, k, clamp(size * 0.17, 2.2, 3)) +
        see(k, said)
      : ''
  return put(cx, cy, 1 + 0.05 * lit, glow + see(1 - k, own) + off)
}
/** A string from a tag to what it is about. */
export const string = (x: number, y0: number, y1: number): string =>
  path(`M${f(x)} ${f(y0)}V${f(y1)}`, { ink: INK, w: 1.6 })
/** The line round all that the multiplier is on, which goes when that is crossed off. */
export const everything = (r: Rect, k: number): string =>
  see(
    1 - 0.75 * k,
    box(r.x, r.y, r.w, r.h, 12, { ink: 'rgba(255,250,240,.8)', w: 5 }) +
      box(r.x, r.y, r.w, r.h, 12, { ink: MEANS.every, w: 2.6, more: 'stroke-dasharray="9 7"' }),
  )
/** "n windows", from the first to nobody knows where. */
export function howMany({ x, y, w, k: size }: NonNullable<Street['sign']>): string {
  const half = wide(LABEL.windows, size) / 2 + 8
  const [l, r] = [x - w / 2, x + w / 2]
  const ink = MEANS.times
  return (
    path(
      `M${f(x - half)} ${f(y)}H${f(l)}M${f(l + 7)} ${f(y - 5)}L${f(l)} ${f(y)}l7 5M${f(x + half)} ${f(y)}H${f(r)}M${f(r - 7)} ${f(y - 5)}L${f(r)} ${f(y)}l-7 5`,
      { ink, w: 2.6 },
    ) + text(x, y, size, LABEL.windows, { fill: ink })
  )
}

// ── the bill adds itself up (§3) ──
export interface Sum {
  readonly steps: readonly Step[]
  readonly inks: ReadonlyMap<string, Ink>
  /** What the whole bill is multiplied by at the end. */
  readonly times: number
  readonly goal: number
  /** How many of the steps are in, with a part of the next one. */
  readonly at: number
  /** How much is seen of how it ends. */
  readonly met: number
}
/** The most it is on the way, or the goal where that is more. */
const mostOf = ({ steps, goal }: Pick<Sum, 'steps' | 'goal'>): number =>
  Math.max(goal, 1, ...steps.map((s) => s.total))
/** As wide as the bar of glass and labor is where it is cut short. */
const STUB = 46
const sizesOf = (r: Rect): readonly [size: number, small: number] =>
  r.h > 36 ? [20, 15] : [15, 12.5]
const wordsWide = (small: number, size: number): number =>
  Math.max(wide(LABEL.under(100), small), wide(LABEL.over(100), small), size + 4)
export interface Bars {
  /** The room for all of them, and where in it the first is broken. */
  readonly room: Rect
  readonly broken: number
  /** Dollars of the glass and labor that are left out, and how wide each other dollar is. */
  readonly cut: number
  readonly unit: number
  /** Each amount that is in, as far as it is. */
  readonly bars: readonly (Rect & { readonly part: PartId })[]
  readonly end: number
  readonly flag: number
}
/** §3: the first bar is the glass and labor, and so many dollars of it are left out. All else is to one scale. */
export function barsOf(r: Rect, it: Pick<Sum, 'steps' | 'times' | 'goal' | 'at'>): Bars {
  const { steps, goal, times, at } = it
  const [size, small] = sizesOf(r)
  const most = mostOf(it)
  const amounts = [most, steps.at(-1)?.total ?? 0, goal]
  const left = r.x + 20 + Math.max(...amounts.map((v) => wide(dollars(v), size)))
  const w = r.x + r.w - 20 - wordsWide(small, size) - left
  const h = Math.min(r.h * 0.42, r.h - FLAG - 6)
  const room = { x: left, y: r.y + Math.max(FLAG, (r.h - h) / 2 + 3), w, h }
  const least = (steps[0]?.adds ?? 0) * Math.min(1, times)
  const stub = Math.min(STUB, w * 0.22)
  const unit = (w - stub) / (most - least)
  const cut = least - stub / unit
  // A multiplier of the whole bill changes all of them at once.
  const k = steps.reduce(
    (v, s, i) => (s.place === 'whole' ? 1 + (times - 1) * clamp(at - i, 0, 1) : v),
    1,
  )
  let x = left
  const bars = steps.flatMap((s, i) => {
    const seen = clamp(at - i, 0, 1)
    if (s.place === 'whole' || seen <= 0) return []
    const bar = { ...room, x, w: (s.adds * k - (i === 0 ? cut : 0)) * unit * seen, part: s.part }
    x += bar.w
    return [bar]
  })
  const flag = left + (goal - cut) * unit
  return { room, broken: left + stub / 2, cut, unit, bars, end: x, flag }
}
/** From the strip's top to its bar: there is the flag, with letters of 13 on it. */
const FLAG = 17
export function strip(r: Rect, it: Sum): string {
  const { steps, goal, met } = it
  const big = r.h > 36
  const [size, small] = sizesOf(r)
  const { room, broken, bars, end: x, flag: gx } = barsOf(r, it)
  const { x: l, y, w: track, h } = room
  const words = wordsWide(small, size)
  const total = steps.at(-1)?.total ?? 0
  const mid = y + h / 2
  // It counts up as the bar grows.
  const now = steps.reduce((v, s, i) => {
    const seen = clamp(it.at - i, 0, 1)
    return seen > 0 ? Math.round(s.total - s.adds * (1 - seen)) : v
  }, 0)
  // A slanted gap through it, and through the track behind it.
  const [low, high] = [mid + h / 2 + 4, mid - h / 2 - 4]
  const slit = (dx: number): string => {
    const at = broken + dx
    return `M${f(at - 4)} ${f(low)}L${f(at + 4)} ${f(high)}`
  }
  const gap =
    path(`${slit(-3)}h6l-8 ${f(low - high)}z`, { fill: PAPER }) +
    path(slit(-3) + slit(3), { ink: INK, w: 1.8 })
  const off = total - goal
  const right = off === 0
  // The flag flies to the right, or where that would be over the words at the end, to the left.
  const fw = wide(LABEL.goal, 13) + 9
  const fx = gx + fw > l + track + 6 ? gx - fw : gx
  const flag =
    path(`M${f(gx)} ${f(mid + h / 2 + 2)}V${f(r.y + 3)}`, { ink: INK, w: 2.4 }) +
    box(fx, r.y + 1.5, fw, FLAG - 2.5, 2, { fill: GOLD, ink: INK, w: 1.5 }) +
    text(fx + fw / 2, r.y + 8, 13, LABEL.goal)
  let out =
    box(r.x + 2, r.y + 3, r.w, r.h, 8, { fill: 'rgba(40,25,50,.24)' }) +
    box(r.x, r.y, r.w, r.h, 8, { fill: PAPER, ink: INK, w: 2.2 }) +
    text(l - 10, mid - (big ? 2 : 1), size, dollars(now), {
      at: 'end',
      fill: met > 0 ? (right ? GOLDEN : MISS) : INK,
    }) +
    box(l, y, track, h, 1.5, { fill: '#eadfce' }) +
    bars
      .map((b) =>
        box(b.x, y, b.w, h, 1.5, {
          fill: COLOR[it.inks.get(b.part) ?? 'ink'],
          ink: INK,
          w: 1.4,
        }),
      )
      .join('') +
    gap
  if (met > 0 && !right) {
    // By how much it missed, between where it ended and the flag.
    const [a, b] = [Math.min(x, gx), Math.max(x, gx)]
    out += see(
      met,
      box(a, mid - h / 2, b - a, h, 1, {
        fill: off < 0 ? '#fff' : 'rgba(255,250,240,.62)',
        ink: MISS,
        w: 2.2,
        more: 'stroke-dasharray="4 3"',
      }),
    )
  }
  if (met > 0 && right)
    out += see(met, box(l - 2, mid - h / 2 - 2, x - l + 4, h + 4, 3, { ink: GOLD, w: 3 }))
  out += flag
  const at = r.x + r.w - 10 - words / 2
  if (met > 0)
    out += see(
      met,
      right
        ? tick(at, r.y + r.h / 2, big ? 12 : 9)
        : text(at, r.y + r.h / 2, small, off < 0 ? LABEL.under(-off) : LABEL.over(off), {
            fill: MISS,
          }),
    )
  return out
}

// ── level 3's three houses ──
/** `seen`: how much of it has come up. `less`: and of what is written under it. */
export function lot(
  l: Lot,
  h: House,
  {
    seen,
    less,
    right,
  }: {
    readonly seen: number
    readonly less: number
    /** Nothing until it is known. */
    readonly right: boolean | null
  },
  { ink, each, price }: { readonly ink: Ink; readonly each: boolean; readonly price: string },
): string {
  if (seen <= 0) return ''
  const { wall: w } = l
  let s =
    box(w.x, w.y, w.w, w.h, 1, { fill: '#f3e8d6', ink: '#5c4a5e', w: 2.4 }) +
    path(
      `M${f(w.x - 7)} ${f(w.y + 1)}L${f(w.x + 5)} ${f(w.y - l.roof)}H${f(w.x + w.w - 5)}L${f(w.x + w.w + 7)} ${f(w.y + 1)}z`,
      { fill: C.clay, ink: '#5a3346', w: 2.4 },
    )
  const [u = w] = l.panes
  for (const q of l.panes)
    s +=
      box(q.x, q.y, q.w, q.h, 2, { fill: PANE, ink: INK, w: 1.8 }) +
      path(`M${f(q.x + q.w / 2)} ${f(q.y)}v${f(q.h)}M${f(q.x)} ${f(q.y + q.h / 2)}h${f(q.w)}`, {
        ink: WOOD,
        w: 2.4,
      })
  // Where the part was paid: at every window, or once.
  const mark = (x: number, y: number, k: number): string => {
    const [mw, mh] = [u.w * 0.94, u.w * 0.54]
    return see(
      k,
      box(x - mw / 2, y - mh / 2, mw, mh, mh * 0.3, { fill: BLANK, ink: COLOR[ink], w: 2 }) +
        stroke(x - mw / 2 - 2, y - mh * 0.36, mw + 4, mh * 0.72, k, 2.4) +
        (mh * 0.74 >= 12
          ? clear(text(x, y, mh * 0.74, price, { fill: COLOR[ink] }), mh * 0.74)
          : ''),
    )
  }
  if (each)
    l.panes.forEach((q, i) => {
      s += mark(
        q.x + q.w / 2,
        q.y + q.h * 0.62,
        clamp(less * 1.6 - (0.6 * i) / l.panes.length, 0, 1),
      )
    })
  else s += mark(l.x, w.y - l.roof * 0.5, less)
  const cell = fitted([LABEL.house(h)], clamp((l.less - l.names) * 0.72, 12.5, 18), 12, l.w)
  s += text(l.x, l.names, cell, LABEL.house(h), { fill: MEANS.times })
  const words = LABEL.less(h)
  const z = fitted([words], cell + 0.5, 12, l.w - cell)
  const cw = wide(words, z) + z * 0.9
  s += see(
    less,
    box(l.x - cw / 2, l.less - z * 0.7, cw, z * 1.4, z * 0.42, {
      fill: right ? GOLD : '#fff',
      ink: INK,
      w: 2,
    }) + text(l.x, l.less, z, words, { fill: right === false ? MISS : INK }),
  )
  return seen >= 1 ? s : see(seen, s)
}

// ── the pen ──
/** With its point at x, y: it leans up and to the right, or to the left at the edge of the window, so that a finger on the point hides little of it. */
export const pen = (x: number, y: number, lean: 1 | -1): string =>
  put(
    x,
    y,
    1,
    path('M-5 -13H5L0 0z', { fill: '#f0d183', ink: INK, w: 2 }) +
      path('M-2 -4.6h4L0 0z', { fill: '#d23b2f' }) +
      box(-6, -66, 12, 53, 2, { fill: '#d23b2f', ink: INK, w: 2.2 }) +
      path('M-1.6 -62v46', { ink: 'rgba(255,255,255,.5)', w: 2.4 }) +
      box(-6, -74, 12, 9, 3, { fill: '#e9a98a', ink: INK, w: 2 }),
    32 * lean,
  )
