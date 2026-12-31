// What Rope and Tailor draws with: words, rope and ribbon, and the buttons (specs/stalls/w04-rope-and-tailor.md §2).
import { box, INK, path } from '../../town-games/draw.ts'
import { CHALK, widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { frac, fracWide, MADE } from '../shop/look.ts'
import type { Job, Order } from './rounds.ts'
import { says, unitName } from './words.ts'

export const n = (v: number): string => String(Math.round(v * 10) / 10)
export { MADE }
/** What the order gives, and what is not there yet. */
export const GIVEN = '#8a3b12'
export const GOOD = '#1f8f43'
export const SHORT = '#c8322a'
export const PAPER = '#fffaf0'

export const wide = (text: string, size: number): number => widthOf(text, size, 700)
/** The size at which words fit in so much room. */
export const fitted = (text: string, most: number, w: number, least = 14): number =>
  Math.max(least, Math.min(most, (most * w) / Math.max(1, wide(text, most))))
/** Words with their middle at the height y. */
export function text(
  x: number,
  y: number,
  size: number,
  words: string,
  fill = INK,
  at: 'start' | 'middle' | 'end' = 'middle',
  hand = false,
): string {
  return `<text x="${n(x)}" y="${n(y + size * (hand ? 0.33 : 0.355))}" font-size="${n(size)}" text-anchor="${at}" fill="${fill}"${hand ? ` font-family='${CHALK}'` : ''}>${words}</text>`
}
export const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${k.toFixed(2)}">${inner}</g>`
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`

/** Rope or ribbon along any line, so thick. */
export function strand(d: string, thick: number, unit: Job['unit']): string {
  if (unit === 'centimeter')
    return (
      path(d, { ink: '#7d1f45', w: thick + 5 }) +
      path(d, { ink: '#ec5f92', w: thick }) +
      path(d, { ink: '#ffc0d6', w: thick * 0.24 })
    )
  return (
    path(d, { ink: '#6b4019', w: thick + 5 }) +
    path(d, { ink: '#e9bd7c', w: thick }) +
    `<path d="${d}" fill="none" stroke="#b67c3c" stroke-width="${n(thick)}" stroke-dasharray="${n(thick * 0.22)} ${n(thick * 0.62)}"/>`
  )
}
/** A rope lying straight, with its twist. Its left end goes on under what it comes from, unless it is cut there too. */
export function lying(x0: number, x1: number, y: number, thick: number, unit: Job['unit']): string {
  const [w, t] = [x1 - x0, thick]
  if (w < 2) return ''
  const body = (fill: string): string =>
    box(x0, y - t / 2, w, t, Math.min(3, w / 2), { fill, w: 0 })
  const edge = box(x0, y - t / 2, w, t, Math.min(3, w / 2), {
    ink: unit === 'inch' ? '#6b4019' : '#7d1f45',
    w: 2.8,
  })
  if (unit === 'centimeter')
    return body('#ec5f92') + box(x0, y - t * 0.12, w, t * 0.24, 0, { fill: '#ffc0d6', w: 0 }) + edge
  let twist = ''
  for (let x = x0 + t * 0.35; x < x1 - t * 0.55; x += t * 0.62)
    twist += `M${n(x)} ${n(y + t * 0.42)}Q${n(x + t * 0.08)} ${n(y - t * 0.05)} ${n(x + t * 0.5)} ${n(y - t * 0.42)}`
  return body('#ecc184') + path(twist, { ink: '#b67c3c', w: t * 0.15 }) + edge
}

/** A button of the shop's own: honey like the notepad's. One that can't be pressed has lost its color. */
export function button(
  r: Rect,
  inner: string,
  on = true,
  fill = '#f6c04d',
  edge = '#a8691c',
): string {
  const [face, side] = on ? [fill, edge] : ['#d3ab79', '#94683c']
  return (
    box(r.x, r.y + 5, r.w, r.h - 5, 14, { fill: side, ink: on ? INK : '#6e4a2a', w: 3 }) +
    box(r.x, r.y, r.w, r.h - 5, 14, { fill: face, ink: on ? INK : '#6e4a2a', w: 3 }) +
    path(`M${n(r.x + 13)} ${n(r.y + 6)}H${n(r.x + r.w - 13)}`, {
      ink: `rgba(255,255,255,${on ? '.6' : '.25'})`,
      w: 3,
    }) +
    (on ? inner : `<g opacity=".55">${inner}</g>`)
  )
}
/** A plate that something is written on. */
export const plate = (r: Rect, edge = INK, fill = PAPER): string =>
  box(r.x, r.y, r.w, r.h, 12, { fill, ink: edge, w: 3 })

/** Scissors that point right, their screw at 0, 0. `open` from 0 to 1. */
export function scissors(open = 0.6): string {
  const turn = 6 + open * 20
  const half = (s: number): string =>
    `<g transform="rotate(${n(s * turn)})">` +
    path(`M-6 ${n(s * -4)}L30 ${n(s * -1.5)}L32 ${n(s * 1.5)}L-4 ${n(s * 3.4)}Z`, {
      fill: '#dfe6ec',
      w: 2.6,
    }) +
    path(`M-4 0L-13 ${n(s * 3)}`, { ink: INK, w: 8 }) +
    path(`M-4 0L-13 ${n(s * 3)}`, { ink: '#e4573d', w: 3.6 }) +
    `<ellipse cx="-20" cy="${n(s * 6)}" rx="8.4" ry="6.4" fill="none" stroke="${INK}" stroke-width="7"/>` +
    `<ellipse cx="-20" cy="${n(s * 6)}" rx="8.4" ry="6.4" fill="none" stroke="#e4573d" stroke-width="3.2"/>` +
    '</g>'
  return half(1) + half(-1) + `<circle r="2.6" fill="#8b97a3" stroke="${INK}" stroke-width="1.8"/>`
}

// ── an order in words, with its halves as they are written ──
interface Bit {
  readonly w: number
  draw(x: number, y: number): string
}
function bits(o: Order, size: number, fill: string): Bit[] {
  return o.parts.map((p, i) => {
    const space = i ? size * 0.3 : 0
    if (Number.isInteger(p.n) || p.n < 1) {
      const t = p.n < 1 ? says({ parts: [p], long: 0 }) : `${String(p.n)} ${unitName(p.n, p.unit)}`
      const w = wide(t, size)
      return { w: w + space, draw: (x, y) => text(x + space, y, size, t, fill, 'start') }
    }
    const [t, whole] = [unitName(p.n, p.unit), String(Math.floor(p.n))]
    const small = Math.max(14, size * 0.74)
    const [part, air] = [fracWide(1, 2, small), size * 0.2]
    const from = wide(whole, size) + air
    const num = from + part + size * 0.3
    return {
      w: space + num + wide(t, size),
      draw: (x, y) =>
        text(x + space, y, size, whole, fill, 'start') +
        frac(x + space + from + part / 2, y, [1, 2], small, fill) +
        text(x + space + num, y, size, t, fill, 'start'),
    }
  })
}
/** How wide it is, in one row or with a row for each of its parts. */
export const orderWide = (o: Order, size: number, rows = 1): number => {
  const all = bits(o, size, '').map((b) => b.w)
  return rows > 1
    ? Math.max(...all.map((w, i) => w - (i ? size * 0.3 : 0)))
    : all.reduce((a, b) => a + b, 0)
}
/** With its middle at x, y. */
export function orderSvg(
  x: number,
  y: number,
  o: Order,
  size: number,
  rows = 1,
  fill = INK,
): string {
  const all = bits(o, size, fill)
  if (rows > 1 && all.length > 1)
    return all
      .map((b, i) => {
        const w = b.w - (i ? size * 0.3 : 0)
        return b.draw(x - w / 2 - (i ? size * 0.3 : 0), y + (i - (all.length - 1) / 2) * size * 1.1)
      })
      .join('')
  let from = x - orderWide(o, size) / 2
  return all
    .map((b) => {
      const out = b.draw(from, y)
      from += b.w
      return out
    })
    .join('')
}
