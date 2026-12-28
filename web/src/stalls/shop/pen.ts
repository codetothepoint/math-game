// The pen of the shops of Halflife Hollow, as SVG text: lines, rounds, boxes and words (specs/design/world-09/look.md §3).
import { CHALK, widthOf } from '../bakery/view/writing.js'
import { INK } from './world-09.ts'

export const f = (v: number): string => String(Math.round(v * 10) / 10)
export const f2 = (v: number): string => String(Math.round(v * 100) / 100)

export interface Line {
  readonly fill?: string
  readonly ink?: string
  readonly w?: number
  readonly more?: string
}
const look = ({ fill = 'none', ink, w = 2.4, more = '' }: Line): string =>
  `fill="${fill}"${ink ? ` stroke="${ink}" stroke-width="${f2(w)}" stroke-linejoin="round" stroke-linecap="round"` : ''}${more ? ` ${more}` : ''}`
export const path = (d: string, l: Line = {}): string => `<path d="${d}" ${look(l)}/>`
export const oval = (x: number, y: number, rx: number, ry: number, l: Line = {}): string =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" ${look(l)}/>`
export const dot = (x: number, y: number, r: number, l: Line = {}): string => oval(x, y, r, r, l)
export const box = (x: number, y: number, w: number, h: number, r: number, l: Line = {}): string =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" rx="${f(r)}" ${look(l)}/>`
/** Only as much of it as `k`, from nothing at 0 to all of it at 1. */
export const see = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${f2(k)}">${inner}</g>`
export const put = (x: number, y: number, k: number, inner: string, turn = 0): string =>
  `<g transform="translate(${f(x)} ${f(y)})${turn ? ` rotate(${f(turn)})` : ''}${k === 1 ? '' : ` scale(${f2(k)})`}">${inner}</g>`
interface Words {
  readonly fill?: string
  readonly at?: 'start' | 'middle' | 'end'
  readonly hand?: boolean
  /** An edge round the letters, where they stand on something busy. */
  readonly halo?: string
}
/** The game's letters have no ≈, so it is drawn, as wide as the ruler has it. */
const about = (x: number, y: number, size: number, ink: string): string => {
  const [w, mid] = [wide('≈', size), size * 0.2]
  const wave = (dy: number): string =>
    `M${f(x + w * 0.1)} ${f(y + dy)}q${f(w * 0.2)} ${f(-mid)} ${f(w * 0.4)} 0t${f(w * 0.4)} 0`
  return path(wave(-size * 0.1) + wave(size * 0.14), { ink, w: Math.max(1.6, size * 0.1) })
}
/** Words with their middle at the height y. */
export function text(
  x: number,
  y: number,
  size: number,
  words: string,
  { fill = INK, at = 'middle', hand = false, halo }: Words = {},
): string {
  const from = words.indexOf('≈')
  const said = from < 0 ? words : words.replaceAll('≈', '<tspan fill="none">≈</tspan>')
  const start = x - (at === 'middle' ? wide(words, size) / 2 : at === 'end' ? wide(words, size) : 0)
  const place = `x="${f(x)}" y="${f(y + size * (hand ? 0.33 : 0.35))}" font-size="${f(size)}" text-anchor="${at}"${hand ? ` font-family='${CHALK}'` : ''}`
  return (
    (halo
      ? `<text ${place} fill="${halo}" stroke="${halo}" stroke-width="${f(size * 0.26)}" stroke-linejoin="round" aria-hidden="true">${said}</text>`
      : '') +
    `<text ${place} fill="${fill}">${said}</text>` +
    (from < 0 ? '' : about(start + wide(words.slice(0, from), size), y, size, fill))
  )
}
export const wide = (words: string, size: number, hand = false): number =>
  widthOf(words, size, 700, hand ? CHALK : undefined)
/** The size at which words fit, from `most` down to `least`. */
export const fitted = (words: readonly string[], most: number, least: number, w: number): number =>
  Math.max(least, Math.min(most, ...words.map((s) => (most * w) / Math.max(1, wide(s, most)))))
