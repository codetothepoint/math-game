// What Fourfair's games are drawn with up close: its lawn, its lanes and its four tents behind them (specs/town-games.md TG-28), all
// paler than what is played with; and the shape of a drawing for each kind of window.
import { box as rect, INK, line, oval, path, word } from './draw.ts'
import { fill, sky, trees } from './scene.ts'
import type { Edges, Fit, View } from './stage.ts'

export const n = (v: number): string => v.toFixed(1)
const across = (v: View): [x: number, w: number] => [v.left - 10, v.right - v.left + 20]

/** `wide`: a phone on its side, with the game between the two corner buttons; `roomy`: a tablet; `tall`: a phone upright. */
export type Shape = 'wide' | 'roomy' | 'tall'
export interface Sheet {
  readonly shape: Shape
  readonly w: number
  readonly h: number
}
const between = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** The drawing for a window: as near to the window's own shape as its kind allows, so that little of it is left over. */
export function sheetFor(w: number, h: number, safe: Edges): { sheet: Sheet; fit: Fit } {
  const [iw, ih] = [w - safe.left - safe.right, h - safe.top - safe.bottom]
  const low = ih < 480 && iw > ih
  const [beside, over] = low ? [60, 5] : [8, 58]
  const [rw, rh] = [iw - 2 * beside, ih - over - 6]
  const shape: Shape = rw / rh > 1.62 ? 'wide' : rw / rh > 0.84 ? 'roomy' : 'tall'
  const sheet: Sheet =
    shape === 'wide'
      ? { shape, w: between((474 * rw) / rh, 930, 1300), h: 474 }
      : shape === 'roomy'
        ? { shape, w: between((800 * rw) / rh, 800, 1300), h: between((800 * rh) / rw, 800, 950) }
        : { shape, w: 640, h: between((640 * rh) / rw, 960, 1320) }
  return { sheet, fit: [sheet.w, sheet.h, beside, over, 6] }
}

/** The mown lawn from `y` down, in its two greens, with daisies. */
export function lawn(v: View, y: number): string {
  const [x, w] = across(v)
  const step = 150
  const some = (i: number, by: number): number => (i * by) % 1
  if (v.bottom <= y) return ''
  return (
    fill(v, '#c4e8a8', y) +
    Array.from({ length: Math.ceil(w / step / 2) + 2 }, (_, i) => {
      const at = x + (i * 2 - 1) * step
      const lean = (v.bottom - y) * 0.35
      return path(`M${n(at + lean)} ${n(y)}h${n(step)}L${n(at + step)} ${n(v.bottom + 10)}h${n(-step)}Z`, { fill: '#b7e09b', w: 0 }) // prettier-ignore
    }).join('') +
    Array.from({ length: 26 }, (_, i) => {
      const [tx, ty] = [x + some(i, 0.618) * w, y + 22 + some(i, 0.7548) * (v.bottom - y - 22)]
      return i % 3
        ? path(`M${n(tx)} ${n(ty)}l-5 -11M${n(tx)} ${n(ty)}v-14M${n(tx)} ${n(ty)}l6 -10`, { ink: '#97cd7e', w: 4 }) // prettier-ignore
        : oval(tx, ty, 6, 6, { fill: '#fffdf4', w: 0 }) +
            oval(tx, ty, 2.4, 2.4, { fill: '#f7d774', w: 0 })
    }).join('')
  )
}

/** A sandy lane right across, its cream edges marked like a measuring tape: every third mark longer. */
export function lane(v: View, y: number, high: number): string {
  const [x, w] = across(v)
  const edge = (at: number, way: 1 | -1): string =>
    rect(x, at - 9, w, 18, 0, { fill: '#fff8e4', w: 0 }) +
    path(
      Array.from({ length: Math.ceil(w / 34) }, (_, i) => {
        const long = i % 3 ? 7 : 14
        return `M${n(x + i * 34)} ${n(at + 9 * way)}v${String(-long * way)}`
      }).join(''),
      { ink: '#dcbf8c', w: 4 },
    )
  return rect(x, y, w, high, 0, { fill: '#f7e2b4', w: 0 }) + edge(y, 1) + edge(y + high, -1)
}

/** A big striped tent standing on `y`, `cx` its middle. */
function tent(
  cx: number,
  y: number,
  wide: number,
  high: number,
  colour: string,
  edge: string,
  top: 'one' | 'two' | 'long',
): string {
  // prettier-ignore
  const cream = '#fffaee'
  const half = wide / 2
  const eave = y - high * 0.46
  const peak = y - high * (top === 'two' ? 0.8 : 1)
  const ridge = top === 'long' ? half * 0.56 : 0
  const parts = 8
  const at = (t: number, up: number): string => {
    // the roof hangs a little between its poles
    const [bx, tx] = [cx - half * 1.12 + t * wide * 1.12, cx - ridge + t * 2 * ridge]
    return `${n(bx + (tx - bx) * up)} ${n(eave + (peak - eave) * up ** 1.35)}`
  }
  const wall = Array.from({ length: parts }, (_, i) =>
    rect(cx - half + (i * wide) / parts, eave - 2, wide / parts + 0.6, y - eave + 6, 0, {
      fill: i % 2 ? cream : colour,
      w: 0,
    }),
  ).join('')
  const roof = Array.from({ length: parts }, (_, i) => {
    const [a, b] = [i / parts, (i + 1) / parts]
    return path(`M${at(a, 0)}L${at(a, 0.35)}L${at(a, 0.7)}L${at(a, 1)}L${at(b, 1)}L${at(b, 0.7)}L${at(b, 0.35)}L${at(b, 0)}Z`, { fill: i % 2 ? colour : cream, ink: i % 2 ? colour : cream, w: 1 }) // prettier-ignore
  }).join('')
  const scallop = Array.from({ length: parts }, (_, i) => {
    const w = (wide * 1.12) / parts
    return path(`M${n(cx - half * 1.12 + i * w)} ${n(eave - 2)}h${n(w)}v7a${n(w / 2)} ${n(w * 0.32)} 0 0 1 ${n(-w)} 0Z`, { fill: i % 2 ? colour : cream, ink: edge, w: 2.5 }) // prettier-ignore
  }).join('')
  const flag = (fx: number, fy: number): string =>
    path(`M${n(fx)} ${n(fy + 4)}v-34`, { ink: '#c0a07a', w: 5 }) +
    path(`M${n(fx)} ${n(fy - 30)}l30 9l-30 10Z`, { fill: colour, w: 0 })
  const flap = path(`M${n(cx - 8)} ${n(eave + 12)}Q${n(cx - 12)} ${n(y - 20)} ${n(cx - wide * 0.13)} ${n(y + 4)}H${n(cx + wide * 0.13)}Q${n(cx + 12)} ${n(y - 20)} ${n(cx + 8)} ${n(eave + 12)}Z`, { fill: '#d8b98e', w: 0 }) // prettier-ignore
  return (
    wall +
    flap +
    roof +
    scallop +
    (top === 'two'
      ? `<g transform="translate(0 ${n(-high * 0.32)})">${tent(cx, y - high * 0.27, wide * 0.42, high * 0.42, colour, edge, 'one')}</g>`
      : top === 'long'
        ? flag(cx - ridge, peak) + flag(cx + ridge, peak)
        : flag(cx, peak))
  )
}
/** The four tents of the fair with trees and sky behind them, standing on `y`. `size`: how big they are. */
export function tents(v: View, y: number, size = 1): string {
  const [x, w] = across(v)
  const at = (f: number): number => x + w * f
  const s = (d: number): number => d * size
  return (
    sky(v, y) +
    trees(v, y, 1.05 * size) +
    tent(at(0.4), y - s(6), s(250), s(150), '#a9c9ea', '#dfe6ea', 'long') +
    tent(at(0.86), y, s(230), s(185), '#a8dcd4', '#d5e8e2', 'one') +
    tent(at(0.12), y + s(4), s(270), s(170), '#f3b1a3', '#eed9cd', 'one') +
    tent(at(0.64), y + s(6), s(170), s(270), '#fce09a', '#efdfbb', 'two')
  )
}

/** Little flags on a string from side to side, hanging a little: red, yellow, teal, blue. */
export function bunting(x: number, y: number, w: number, sag: number, pale = true): string {
  const many = Math.max(3, Math.round(w / 52))
  const colours = pale
    ? ['#f6b9ab', '#fde3a0', '#a8dcd4', '#b3cdea']
    : ['#e4573d', '#fbc231', '#2f9c93', '#3f7fcb']
  const cord = pale ? '#d3bfa2' : '#8a6a5c'
  const low = (t: number): number => y + sag * 4 * t * (1 - t)
  return (
    path(`M${n(x)} ${n(y)}Q${n(x + w / 2)} ${n(y + sag * 2)} ${n(x + w)} ${n(y)}`, { ink: cord, w: 4 }) + // prettier-ignore
    Array.from({ length: many }, (_, i) => {
      const t = (i + 0.5) / many
      return path(`M${n(x + w * t - 14)} ${n(low(t))}h28l-14 28Z`, { fill: colours[i % 4] ?? '', ink: cord, w: 2.5 }) // prettier-ignore
    }).join('')
  )
}

/** How big letters are to be at the least, in the drawing's units, so that they can be read: 13 dp, and a hair more. */
export const legible = (dp: number): number => 13.2 * dp

/** A card of paper, pinned up, for a count and its name (TG-29). */
export const card = (x: number, y: number, w: number, h: number): string =>
  rect(x, y + 5, w, h, 14, { fill: '#c79a62', w: 4.5 }) +
  rect(x, y, w, h, 14, { fill: '#fffaf0', w: 4.5 }) +
  oval(x + w / 2, y + 3, 6, 6, { fill: '#e4573d', w: 3.5 })

export const text = (
  x: number,
  y: number,
  size: number,
  words: string,
  ink: string = INK,
  from: 'start' | 'middle' | 'end' = 'middle',
): string =>
  from === 'middle'
    ? word(x, y, size, words, ink)
    : `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${from}" fill="${ink}">${words}</text>`

/** A blue ribbon with a rosette, for whatever has won. */
export function rosette(x: number, y: number, k = 1): string {
  const petals = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    const r = i % 2 ? 17 : 21
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(3)})">${
    path('M-11 8L-17 44L-6 36L0 45L6 36L17 44L11 8Z', { fill: '#2a62a6', w: 4 }) +
    path(line(petals), { fill: '#4b8fdc', w: 4 }) +
    oval(0, 0, 11, 11, { fill: '#fffaf0', w: 3 }) +
    path('M-5 0l4 5l7 -9', { ink: '#2a62a6', w: 3.5 })
  }</g>`
}

/** Draws a group again only where what is in it has changed. */
export function redrawn(): (g: Element, inner: string) => void {
  const drawn = new Map<Element, string>()
  return (g, inner) => {
    if (drawn.get(g) !== inner) g.innerHTML = inner
    drawn.set(g, inner)
  }
}
