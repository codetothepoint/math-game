// What the seven shops draw with, as SVG text (specs/stalls/w04-octus-shops.md SH-03, SH-32): written math, rooms, and the
// pictures their lessons share.
import { fracSvg } from '../bakery/view/writing.js'
import { box, INK, line, oval, path, word } from '../../town-games/draw.ts'
import type { View } from '../../town-games/stage.ts'
import type { Rect } from './kind.ts'

/** What the job gave is in one ink, and what the player made in another (EQ-27). */
export const GIVEN = '#3a2c3f'
export const MADE = '#1463a8'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export const move = (x: number, y: number, inner: string, more = ''): string =>
  `<g transform="translate(${n(x)} ${n(y)})${more}">${inner}</g>`
/** A stacked fraction with its middle at x, y. */
export const frac = (
  x: number,
  y: number,
  [top, bottom]: readonly [number | string, number | string],
  size: number,
  fill = GIVEN,
): string => move(x, y, fracSvg(top, bottom, { size, fill, bar: size * 0.11 }))
/** A sign or a number with its middle at x, y. */
export const sign = (x: number, y: number, text: string, size: number, fill = GIVEN): string =>
  word(x, y + size * 0.35, size, text.replace('<', '&lt;').replace('>', '&gt;'), fill)
/** Words that start at x. */
export const words = (x: number, y: number, size: number, text: string, fill = INK): string =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" fill="${fill}">${text}</text>`

export interface Paint {
  readonly wall: string
  readonly stripe: string
  readonly panel: string
  readonly groove: string
  readonly floor: string
}
/** A striped wall over panelling, down to the floor at `y`. */
export function wall(v: View, y: number, c: Paint, panel = 90): string {
  const [l, w] = [v.left - 10, v.right - v.left + 20]
  const top = y - panel
  let stripes = ''
  for (let x = Math.floor(l / 80) * 80; x < v.right; x += 80)
    stripes += `M${n(x)} ${n(v.top - 10)}h40V${n(top)}h-40Z`
  let grooves = ''
  for (let x = Math.floor(l / 52) * 52; x < v.right; x += 52)
    grooves += `M${n(x)} ${n(top + 18)}V${n(y - 6)}`
  return (
    box(l, v.top - 10, w, y - v.top + 10, 0, { fill: c.wall, w: 0 }) +
    path(stripes, { fill: c.stripe, w: 0 }) +
    box(l, top, w, panel, 0, { fill: c.panel, w: 0 }) +
    path(grooves, { ink: c.groove, w: 4 }) +
    box(l, top - 8, w, 18, 0, { fill: '#d9a566', ink: '#8a5426', w: 4 }) +
    box(l, y, w, Math.max(0, v.bottom - y) + 10, 0, { fill: c.floor, ink: '#6e4a2a', w: 4 })
  )
}
/** A table seen from a little above: its top, and its front where there is room under it. */
const grooves = (l: number, r: number, t: number, b: number): string => {
  let d = ''
  for (let x = l + 60; x < r - 20; x += 104) d += `M${n(x)} ${n(t)}V${n(b)}`
  return d
}
export function table(
  r: Rect,
  bottom: number,
  top = '#fbd9a4',
  front = '#c98546',
  edge = '#6e3c17',
): string {
  return (
    (bottom > r.y + r.h
      ? box(r.x + 8, r.y + r.h - 10, r.w - 16, bottom - r.y - r.h + 30, 6, {
          fill: front,
          ink: edge,
        }) +
        path(grooves(r.x, r.x + r.w, r.y + r.h, bottom + 20), { ink: 'rgba(90,45,15,.35)', w: 5 })
      : '') +
    box(r.x, r.y, r.w, r.h, 14, { fill: top, ink: edge }) +
    path(`M${n(r.x + 16)} ${n(r.y + 10)}h${n(r.w - 32)}`, { ink: '#fff3da', w: 6 }) +
    path(
      [0.3, 0.55, 0.8]
        .map(
          (k, i) =>
            `M${n(r.x + 40 + i * 90)} ${n(r.y + r.h * k)}h${n(Math.max(20, r.w * 0.5 - i * 60))}`,
        )
        .join(''),
      { ink: '#efc588', w: 4 },
    )
  )
}
/** Words on a board that hangs on the wall. */
export const plaque = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill = '#fffaf0',
  ink = '#8a5426',
): string =>
  box(x + 4, y + 6, w, h, 14, { fill: 'rgba(80,40,30,.22)', w: 0 }) +
  box(x, y, w, h, 14, { fill, ink })

/** Something that can be pressed, like the cutter: the same green edge as the big buttons has, in its own colour. */
export const cap = (r: Rect, fill: string, edge: string, inner: string, on = true): string =>
  `<g opacity="${on ? '1' : '.45'}">` +
  box(r.x, r.y + 6, r.w, r.h, 16, { fill: edge, w: 0 }) +
  box(r.x, r.y, r.w, r.h, 16, { fill, w: 0 }) +
  path(`M${n(r.x + 14)} ${n(r.y + 7)}h${n(r.w - 28)}`, { ink: 'rgba(255,255,255,.45)', w: 4 }) +
  inner +
  '</g>'

// ── the lessons' pictures ──
/** The lessons' colours: the parts that count, and the words worth knowing. */
export const LIT = '#1fa08f'
export const WARM = '#e8628f'
export const TERM = '#c23b14'
/** Parts of a bar, from the left. `on` counts the coloured ones. */
export function bar(
  r: Rect,
  parts: number,
  on: number,
  { fill = LIT, from = 0, names = false }: { fill?: string; from?: number; names?: boolean } = {},
): string {
  const w = r.w / parts
  let s = box(r.x, r.y, r.w, r.h, 6, { fill: '#fffdf6', w: 0 })
  for (let i = from; i < from + on; i++) {
    const k = Math.min(1, from + on - i)
    s += box(r.x + i * w, r.y, w * k, r.h, 0, { fill, w: 0 })
    if (names && k === 1 && w > 26)
      s += frac(r.x + (i + 0.5) * w, r.y + r.h / 2, [1, parts], Math.min(24, w * 0.42), '#fff')
  }
  let cuts = ''
  for (let i = 1; i < parts; i++) cuts += `M${n(r.x + i * w)} ${n(r.y)}v${n(r.h)}`
  return s + path(cuts, { ink: '#456175', w: 2.5 }) + box(r.x, r.y, r.w, r.h, 6, { ink: INK, w: 4 })
}
/** A number line from `from` to `to`, a tick at each step, with names under the ones `name` gives one. */
export function numberLine(
  x: number,
  y: number,
  w: number,
  steps: number,
  name: (i: number) => string,
  size = 18,
  long: (i: number) => boolean = () => false,
): string {
  let ticks = ''
  let names = ''
  for (let i = 0; i <= steps; i++) {
    const tx = x + (w * i) / steps
    const h = long(i) ? 15 : 9
    ticks += `M${n(tx)} ${n(y - h)}v${n(h * 2)}`
    names += name(i) ? word(tx, y + 20 + size, size, name(i)) : ''
  }
  return path(`M${n(x - 12)} ${n(y)}h${n(w + 24)}`, { w: 5 }) + path(ticks, { w: 3.5 }) + names
}
/** A dime or a penny. */
export function coin(x: number, y: number, r: number, kind: 'dime' | 'penny', name = true): string {
  const [face, rim, ink] =
    kind === 'dime' ? ['#dfe7ee', '#a9b8c6', '#40505f'] : ['#e09a63', '#b8683a', '#6b3112']
  return (
    oval(x, y + r * 0.1, r, r, { fill: rim, ink, w: Math.max(2, r * 0.12) }) +
    oval(x, y, r * 0.8, r * 0.8, { fill: face, ink: rim, w: Math.max(1, r * 0.08) }) +
    (name ? sign(x, y, kind === 'dime' ? '10¢' : '1¢', r * 0.7, ink) : '')
  )
}
/** A ring round something. */
export const ring = (x: number, y: number, rx: number, ry = rx, ink = TERM): string =>
  oval(x, y, rx, ry, { ink, w: 5 })
export const arrow = (x0: number, y0: number, x1: number, y1: number, ink = INK, w = 5): string => {
  const a = Math.atan2(y1 - y0, x1 - x0)
  const at = (d: number): readonly [number, number] => [
    x1 + Math.cos(a + d) * 15,
    y1 + Math.sin(a + d) * 15,
  ]
  return (
    path(
      line(
        [
          [x0, y0],
          [x1, y1],
        ],
        false,
      ),
      { ink, w },
    ) + path(line([at(2.6), [x1, y1], at(-2.6)], false), { ink, w })
  )
}

/** A whole and a part beside each other, or a stacked fraction where there is no whole; `x` is its middle. */
export function mixed(
  x: number,
  y: number,
  n0: number,
  d: number,
  size: number,
  fill = GIVEN,
): string {
  const [whole, rest] = [Math.floor(n0 / d), n0 % d]
  if (whole === 0) return frac(x, y, [n0, d], size, fill)
  if (rest === 0) return sign(x, y, String(whole), size * 1.35, fill)
  return (
    sign(x - size * 0.62, y, String(whole), size * 1.35, fill) +
    frac(x + size * 0.5, y, [rest, d], size, fill)
  )
}
/** How wide a stacked fraction is, and a sum of some. */
export const fracWide = (n0: number, d: number, size: number): number =>
  size * (Math.max(String(n0).length, String(d).length) * 0.56 + 0.6)
/** A sum of parts of one size, from x on. Gives where it ends. */
export function sum(
  x: number,
  y: number,
  parts: readonly number[],
  d: number,
  size: number,
  fill = MADE,
): { svg: string; end: number } {
  let svg = ''
  let at = x
  parts.forEach((p, i) => {
    if (i) {
      svg += sign(at + size * 0.4, y, '+', size * 0.95, GIVEN)
      at += size * 0.8
    }
    const w = fracWide(p, d, size)
    svg += frac(at + w / 2, y, [p, d], size, fill)
    at += w
  })
  return { svg, end: at }
}
export const sumWide = (parts: readonly number[], d: number, size: number): number =>
  parts.reduce((w, p) => w + fracWide(p, d, size), 0) + (parts.length - 1) * size * 0.8
/** Bits of paper falling through a box w wide and h high, its foot in the middle at 0, 0. */
export const confetti = (t: number, w: number, h: number): string =>
  Array.from({ length: 22 }, (_, i) => {
    const x = ((i * 67) % 100) / 100
    const y = (((i * 41) % 100) / 100 + t * 0.6) % 1
    return box(x * w - w / 2, -h + y * h, 7, 5, 1, {
      fill: ['#e8628f', '#ffd23f', '#5b9bd5', '#1fa08f', '#8d63c9'][i % 5] ?? '',
      w: 0,
      more: `transform="rotate(${String((i * 47 + Math.round(t * 200)) % 360)} ${(x * w - w / 2).toFixed(1)} ${(-h + y * h).toFixed(1)})"`,
    })
  }).join('')
