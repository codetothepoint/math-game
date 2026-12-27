// The Produce Scale's drawings (specs/stalls/w04-produce-scale.md §2, §3): a crate and what is left of it when something heavier
// comes down on it, the cart, the juice, and the butterfly.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { GIVEN, move, sign } from '../shop/look.ts'
import type { Good } from './goods.ts'
import { LABEL } from './words.ts'

const f = (v: number): string => v.toFixed(1)
const WOOD = '#6e3c17'
/** How wide a number is, in its own size: a point is narrow. */
export const numberWide = (text: string): number =>
  [...text].reduce((w, c) => w + (c === '.' ? 0.3 : 0.62), 0)

/** How a crate is built: across, up to its edge, and how much of what is in it shows between it and the next one. */
export interface Build {
  readonly w: number
  readonly h: number
  readonly peek: number
  /** The least a letter on it can be. */
  readonly least: number
}
/** A crate standing on y = 0. `high` is how much of its height is left: 1, until something flattens it. */
export function crate(
  { w, h, peek, least }: Build,
  weight: string,
  good: Good,
  high = 1,
  lit = false,
): string {
  const H = h * high
  const flat = 1 - high
  // What was as high as it was goes out at the sides.
  const out = flat * w * 0.13
  const k = peek / 45
  const n = Math.max(3, Math.min(5, Math.round((w * 0.92) / (86 * k))))
  const gap = (w * 0.9) / n
  const pressed = Math.max(0.2, 1 - flat * 1.5)
  let s = ''
  for (let i = 0; i < n; i++)
    s += move(
      (i - (n - 1) / 2) * gap * (1 + flat * 0.12),
      -H + 4 - 30 * k * pressed,
      good.art,
      ` scale(${(k * (1 + flat * 0.3)).toFixed(3)} ${(k * pressed).toFixed(3)})`,
    )
  const [l, r] = [-w / 2, w / 2]
  s +=
    path(
      `M${f(l + 5)} ${f(-H)}H${f(r - 5)}Q${f(r + out * 2)} ${f(-H / 2)} ${f(r - 4)} 0H${f(l + 4)}Q${f(l - out * 2)} ${f(-H / 2)} ${f(l + 5)} ${f(-H)}Z`,
      { fill: '#e0ac6a', ink: WOOD, w: 5 },
    ) +
    path(`M${f(l + 5)} ${f(-H * 0.67)}H${f(r - 5)}M${f(l + 5)} ${f(-H * 0.34)}H${f(r - 5)}`, {
      ink: '#a8713a',
      w: 4,
    }) +
    path(
      `M${f(l + 16)} ${f(-H + 3)}Q${f(l + 16 - out)} ${f(-H / 2)} ${f(l + 16)} -3M${f(r - 16)} ${f(-H + 3)}Q${f(r - 16 + out)} ${f(-H / 2)} ${f(r - 16)} -3`,
      { ink: WOOD, w: 4 },
    )
  // A board has sprung where it gave.
  if (flat > 0.2)
    s += path(
      `M${f(l + 24)} ${f(-H * 0.67)}l12 ${f(H * 0.2)}l8 ${f(-H * 0.12)}l12 ${f(H * 0.22)}M${f(r - 24)} ${f(-H * 0.67)}l-10 ${f(H * 0.2)}l-9 ${f(-H * 0.1)}l-10 ${f(H * 0.2)}`,
      { ink: WOOD, w: 3.5 },
    )
  // Not from one that only gives a little under what may stand on it.
  if (flat > 0.16) s += ooze(w, H, Math.min(1, (flat - 0.16) / 0.26), good)
  // Its weight. The label gives way last, so that it can still be read.
  const tall = Math.max(H * 0.72, Math.min(H - 6, h * 0.52))
  const wide = w * 0.64
  const own = numberWide(weight)
  const size = Math.min(
    46,
    Math.max(least, tall * (flat > 0.2 ? 0.8 : 0.7)),
    (wide - 24 - least) / own,
  )
  const unit = Math.max(least, size * 0.56)
  const all = size * (own + 0.16) + unit * 0.95
  s +=
    box(-wide / 2, -H / 2 - tall / 2, wide, tall, 9, {
      fill: lit ? '#fff1c4' : '#fffaf0',
      ink: WOOD,
      w: 4,
    }) +
    sign(-all / 2 + (size * own) / 2, -H / 2, weight, size) +
    sign(all / 2 - unit * 0.47, -H / 2 + (size - unit) * 0.2, LABEL.unit, unit, '#8a6a4a')
  if (lit) s += box(l - 7, -H - 7, w + 14, H + 14, 12, { ink: '#2f8fd6', w: 6 })
  return s
}
/** The juice that runs down over a flat crate's edge and out at its corners. */
function ooze(w: number, H: number, t: number, { juice: [fill, ink] }: Good): string {
  const long = [0.5, 0.22, 0.4, 0.16, 0.24, 0.42, 0.2, 0.52]
  const each = (w + 16) / long.length
  let d = `M${f(-w / 2 - 8)} ${f(-H - 7)}`
  for (const part of long) {
    const down = H * part * t
    d += `v${f(down)}q0 ${f(each * 0.42)} ${f(each * 0.3)} ${f(each * 0.42)}t${f(each * 0.3)} ${f(-each * 0.42)}V${f(-H + 4)}h${f(each * 0.4)}`
  }
  d += `V${f(-H - 7)}Z`
  const side = (s: number): string =>
    path(
      `M${f((s * w) / 2)} ${f(-H * 0.66)}q${f(s * 26 * t)} -12 ${f(s * 30 * t)} 8q${f(s * 3)} ${f(H * 0.3)} ${f(-s * 8 * t)} ${f(H * 0.34)}q${f(-s * 9)} 3 ${f(-s * 22 * t)} ${f(-H * 0.12)}Z`,
      { fill, ink, w: 4 },
    )
  return side(-1) + side(1) + path(d, { fill, ink, w: 4 })
}

/** What is thrown out of both sides, `t` of the way along: drops, and some of what was in the crate, whole and head over heels. */
export function spray(t: number, w: number, reach: number, k: number, good: Good): string {
  if (t <= 0 || t >= 1) return ''
  const [fill, ink] = good.juice
  let s = ''
  const fly = (i: number, high: number): readonly [x: number, y: number] => {
    const [a, b] = [((i * 37) % 100) / 100, ((i * 61) % 100) / 100]
    return [
      (i % 2 ? 1 : -1) * (w * 0.44 + (0.35 + a * 0.75) * reach * t),
      -(0.5 + b) * reach * high * t + reach * (high + 1) * t * t,
    ]
  }
  for (let i = 0; i < 24; i++) {
    const [x, y] = fly(i, 1.6)
    const r = 6 + ((i * 29) % 11)
    s += oval(x, y, r * (1 - t * 0.3), r * (1 + t * 0.35), { fill, ink, w: 3.5 })
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = fly(i + 5, 2.6)
    s += move(
      x,
      y,
      good.art,
      ` rotate(${f((i % 2 ? 1 : -1) * t * (420 + i * 130))}) scale(${k.toFixed(2)})`,
    )
  }
  return s
}
/** What stays on the wall for a while. */
export function splats(w: number, reach: number, { juice: [fill, ink] }: Good): string {
  return (
    [
      [-0.4, -0.5, 1.3],
      [0.42, -0.62, 1.5],
      [-0.85, -0.05, 0.75],
      [0.95, -0.1, 0.9],
      [0.85, -1, 0.6],
    ] as const
  )
    .map(([x, y, k]) =>
      move(
        Math.sign(x) * w * 0.46 + x * reach,
        y * reach,
        path(
          'M-22 -6q-14 -10 -4 -18q8 -4 12 5q2 -20 14 -18q10 4 3 17q14 -8 21 2q4 11 -11 13q8 6 5 13q-3 5 -9 2q2 22 -4 23t-6 -20q-6 10 -14 5q-6 -6 2 -13q-12 1 -9 -11Z',
          { fill, ink, w: 4 / k },
        ) + path('M-6 -8q2 -7 9 -8', { ink: 'rgba(255,255,255,.65)', w: 4 }),
        ` scale(${String(k)})`,
      ),
    )
    .join('')
}

/** The cart the crates stand on: its deck's top is y = 0. `turn` is how far its wheels have gone round, in degrees. */
export function cart(w: number, r: number, turn: number): string {
  const wheel = (x: number): string =>
    `<g transform="translate(${f(x)} ${f(r * 0.7 + 16)}) rotate(${f(turn)})">` +
    oval(0, 0, r, r, { fill: '#4b5661', ink: '#20282f', w: 5 }) +
    path(`M${f(-r * 0.62)} 0H${f(r * 0.62)}M0 ${f(-r * 0.62)}V${f(r * 0.62)}`, {
      ink: '#8b98a5',
      w: 4,
    }) +
    oval(0, 0, r * 0.36, r * 0.36, { fill: '#cfd8df', ink: '#20282f', w: 3 }) +
    '</g>'
  const l = -w / 2 - 14
  const bar = `M${f(l + 8)} 8Q${f(l - 30)} 2 ${f(l - 32)} -60V-172q0 -14 -14 -14h-12`
  return (
    path(bar, { ink: '#5d1d16', w: 16 }) +
    path(bar, { ink: '#e8766c', w: 7 }) +
    path(`M${f(l - 44)} -186h-14`, { ink: '#2b2230', w: 18 }) +
    wheel(-w * 0.36) +
    wheel(w * 0.36) +
    box(l, 0, w + 28, 17, 8, { fill: '#d9534a', ink: '#5d1d16', w: 5 })
  )
}
/** How high the cart stands: from the floor to its deck. */
export const cartHigh = (r: number): number => r * 1.7 + 16

/** A butterfly with its feet at the origin; `open` is how far its wings are, from 0 to 1. */
export function butterfly(open: number): string {
  const wing = (s: number): string =>
    `<g transform="scale(${(s * (0.18 + 0.82 * open)).toFixed(3)} 1)">` +
    path('M2 -22Q10 -58 40 -56Q56 -48 42 -28Q32 -16 2 -20Z', { fill: '#ff9f45', w: 4 }) +
    path('M2 -20Q34 -20 36 -4Q30 12 14 4Q4 -4 2 -18Z', { fill: '#ffc94d', w: 4 }) +
    oval(32, -43, 6, 6, { fill: '#fff6e0', w: 0 }) +
    oval(24, -6, 4, 4, { fill: '#e4572e', w: 0 }) +
    '</g>'
  return (
    wing(-1) +
    wing(1) +
    path('M-2 -34Q-6 -48 -14 -50M2 -34Q6 -48 14 -50', { w: 3 }) +
    oval(0, -17, 5, 17, { fill: INK, w: 0 }) +
    oval(0, -34, 6, 6, { fill: INK, w: 0 })
  )
}

/** The least there is to see of a bar's color, or of its white, inside its frame. */
const EDGE = 3
/** PS-10: a crate's weight as a part of its pounds, in tenths, with hundredths in the tenth where it ends. */
export function pounds(
  r: { readonly x: number; readonly y: number; readonly w: number; readonly h: number },
  worth: number,
  of: 1 | 2,
  t: number,
  colour: string,
  fine: boolean,
): string {
  // Two pounds are two wholes, side by side.
  const gap = of === 2 ? 9 : 0
  const one = (r.w - gap) / of
  const u = one / 10
  const x = (v: number): number => r.x + Math.floor(v / 100) * (one + gap) + ((v % 100) * u) / 10
  let s = ''
  for (let p = 0; p < of; p++) {
    const px = r.x + p * (one + gap)
    const part = Math.max(0, Math.min(100, worth * t - p * 100))
    s += box(px, r.y, one, r.h, 5, { fill: '#fffdf6', w: 0 })
    // Inside its frame, with a little of the color, and of the white, wherever there is any: 0.99 isn't a pound, and 1.01 is more.
    const least = 2 + EDGE
    const ink =
      part <= 0 ? 0 : part >= 100 ? one : Math.min(one - least, Math.max(least, (part / 100) * one))
    if (ink > 0) s += box(px, r.y, ink, r.h, 4, { fill: colour, w: 0 })
    let tenths = ''
    for (let i = 1; i < 10; i++) tenths += `M${f(px + i * u)} ${f(r.y)}v${f(r.h)}`
    s += path(tenths, { ink: 'rgba(43,34,48,.55)', w: Math.min(2.4, u * 0.14) })
    s += box(px, r.y, one, r.h, 5, { ink: INK, w: 4 })
  }
  if (fine && worth % 10) {
    const from = x(worth - (worth % 10))
    let marks = ''
    for (let i = 1; i < 10; i++)
      marks += `M${f(from + (i * u) / 10)} ${f(r.y + r.h * 0.6)}v${f(r.h * 0.38)}`
    s += path(marks, { ink: 'rgba(43,34,48,.85)', w: Math.min(1.8, u * 0.05) })
  }
  // Where it ends stands out over and under it, so that ends a hundredth apart can be told from each other.
  if (t >= 1) s += path(`M${f(x(worth))} ${f(r.y - 7)}v${f(r.h + 14)}`, { ink: INK, w: 4 })
  return s
}
/** A chain of numbers from the bottom crate up, in one line or more, with the sign that is so between each two. */
export function chain(
  r: { readonly x: number; readonly y: number; readonly w: number; readonly h: number },
  weights: readonly string[],
  compare: (at: number) => '>' | '<' | '=',
  lines: number,
  most: number,
): { svg: string; size: number; first: number; last: number } {
  const SIGN = 1.45
  const each = Math.ceil(weights.length / lines)
  const rows = Array.from({ length: lines }, (_, i) =>
    weights.slice(i * each, (i + 1) * each).map((w, j) => ({ w, at: i * each + j })),
  )
  // Every sign but the last of all ends its line.
  const wide = (row: (typeof rows)[number]): number =>
    row.reduce((sum, { w, at }) => sum + numberWide(w) + (at < weights.length - 1 ? SIGN : 0), 0)
  const size = Math.min(most, r.w / Math.max(...rows.map(wide)), (r.h / lines) * 0.8)
  let svg = ''
  let under = ''
  /** The middle of the first number, and of the last. */
  let [first, last] = [0, 0]
  rows.forEach((row, i) => {
    const y = r.y + (r.h * (i + 0.5)) / lines
    let x = r.x + (r.w - wide(row) * size) / 2
    for (const { w, at } of row) {
      const own = numberWide(w) * size
      last = x + own / 2
      if (at === 0) first = last
      svg += sign(last, y, w, size, GIVEN)
      if (at < weights.length - 1) {
        const c = compare(at)
        const mid = x + own + (SIGN * size) / 2
        if (c === '<')
          under += oval(mid, y, size * 0.56, size * 0.56, {
            fill: '#ffe1d6',
            ink: '#c23b14',
            w: 3.5,
          })
        svg += sign(mid, y, c, size, c === '<' ? '#c23b14' : '#1f7030')
      }
      x += own + SIGN * size
    }
  })
  return { svg: under + svg, size, first, last }
}
