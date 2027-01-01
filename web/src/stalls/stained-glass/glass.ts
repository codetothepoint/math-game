// Colored glass and the lead round it, as SVG text (specs/stalls/w04-stained-glass.md SW-01). Each color has a pattern of its own in
// the glass, so that it can be told without its color.
import { box, path } from '../../town-games/draw.ts'
import { n } from '../rope-and-tailor/ink.ts'
import { colorOf, cornerOf, EMPTY, type Color, type Pane } from './panes.ts'

interface Tint {
  readonly name: string
  readonly fill: string
  readonly pale: string
  readonly deep: string
}
export const TINT: Readonly<Record<Color, Tint>> = {
  r: { name: 'red', fill: '#e2483d', pale: '#ff8d7c', deep: '#a92a22' },
  o: { name: 'orange', fill: '#f58b2b', pale: '#ffc07a', deep: '#b85c0c' },
  y: { name: 'yellow', fill: '#ffd23c', pale: '#fff0a3', deep: '#c79410' },
  g: { name: 'green', fill: '#46a957', pale: '#94dc99', deep: '#226f34' },
  b: { name: 'blue', fill: '#3a86d8', pale: '#90c6f8', deep: '#1d559a' },
  v: { name: 'violet', fill: '#8459c4', pale: '#bd9df0', deep: '#55318f' },
  p: { name: 'pink', fill: '#f283b4', pale: '#ffc4dc', deep: '#bb457c' },
}
export const LEAD = '#3a3346'
/** What is seen through a place with no glass in it. */
export const HOLE = '#eef5fa'

/** The pattern in the glass, on a pane 100 wide. */
const GRAIN: Readonly<Record<Color, string>> = {
  r: 'M20 80L80 20M50 86L86 50M14 50L50 14',
  o: 'M50 22v56M22 50h56',
  y: 'M30 30h.1M70 30h.1M50 50h.1M30 70h.1M70 70h.1',
  g: 'M24 76Q30 30 76 24M36 60h20M44 46h20',
  b: 'M14 34q12 -14 24 0t24 0t24 0M14 66q12 -14 24 0t24 0t24 0',
  v: 'M50 20L80 50L50 80L20 50Z',
  p: 'M50 50m-26 0a26 26 0 1 0 52 0a26 26 0 1 0 -52 0',
}
/** Three corners of a pane, by the one that is filled, with the way round its rounded edge. */
const corners = (x: number, y: number, s: number, c: number): (readonly [number, number])[] => {
  const all = [
    [x, y],
    [x + s, y],
    [x + s, y + s],
    [x, y + s],
  ] as const
  return [3, 0, 1].map((d) => all[(c + d) % 4] ?? all[0])
}
/** The shape of a pane in a place `s` wide, so far inside the lead. */
function shape(p: Pane, x: number, y: number, s: number, inset: number): string {
  const c = cornerOf(p)
  const [a, b] = [x + inset, y + inset]
  const w = s - 2 * inset
  const r = Math.min(6, w * 0.12)
  if (c === null)
    return `M${n(a + r)} ${n(b)}h${n(w - 2 * r)}q${n(r)} 0 ${n(r)} ${n(r)}v${n(w - 2 * r)}q0 ${n(r)} ${n(-r)} ${n(r)}h${n(-(w - 2 * r))}q${n(-r)} 0 ${n(-r)} ${n(-r)}v${n(-(w - 2 * r))}q0 ${n(-r)} ${n(r)} ${n(-r)}Z`
  return `M${corners(a, b, w, c)
    .map(([u, v]) => `${n(u)} ${n(v)}`)
    .join('L')}Z`
}
let made = 0
/** One piece of glass in a place `s` wide with its corner at x, y. `lit`: with the sun behind it. */
export function glass(p: Pane, x: number, y: number, s: number, lit = 0, inset = s * 0.055): string {
  if (p === EMPTY) return ''
  const color = colorOf(p)
  const t = TINT[color]
  const d = shape(p, x, y, s, inset)
  const id = `pane${String(made++ % 4000)}`
  const u = s / 100
  return (
    `<clipPath id="${id}"><path d="${d}"/></clipPath>` +
    path(d, { fill: t.fill, ink: t.fill, w: cornerOf(p) === null ? 0 : 1.6 }) +
    `<g clip-path="url(#${id})">` +
    path(
      `M${n(x)} ${n(y)}h${n(s * 0.62)}L${n(x)} ${n(y + s * 0.62)}Z`,
      { fill: t.pale, w: 0, more: 'opacity=".62"' },
    ) +
    `<path d="${GRAIN[color]}" transform="translate(${n(x)} ${n(y)}) scale(${u.toFixed(3)})" fill="none" stroke="${t.deep}" stroke-width="${color === 'y' ? '9' : '5'}" stroke-linecap="round" stroke-linejoin="round" opacity=".34"/>` +
    (lit > 0
      ? box(x, y, s, s, 0, { fill: '#fff6c8', w: 0, more: `opacity="${(lit * 0.24).toFixed(2)}"` })
      : '') +
    '</g>'
  )
}
/** A place with no glass: what is outside shows through it, and the lead throws its shadow in. */
export function hole(x: number, y: number, s: number): string {
  const i = s * 0.055
  const w = s - 2 * i
  return (
    box(x + i, y + i, w, w, Math.min(6, w * 0.12), { fill: HOLE, w: 0 }) +
    path(`M${n(x + i + 2)} ${n(y + s - i - 4)}V${n(y + i + 5)}q0 -3 3 -3H${n(x + s - i - 4)}`, {
      ink: '#c9d6e2',
      w: Math.max(2, s * 0.05),
    })
  )
}
/** All the panes of a window or a picture of one, `s` wide each. */
export const panesOf = (w: readonly Pane[], x: number, y: number, s: number, across: number, lit = 0): string =>
  w
    .map((p, k) => {
      const [a, b] = [x + (k % across) * s, y + Math.floor(k / across) * s]
      return (p === EMPTY || cornerOf(p) !== null ? hole(a, b, s) : '') + glass(p, a, b, s, lit)
    })
    .join('')
/** A small window by itself, as the lessons and the cards have it. */
export const small = (w: readonly Pane[], x: number, y: number, s: number, across: number, lit = 0): string => {
  const [wide, high] = [s * across, (s * w.length) / across]
  const e = Math.max(3, s * 0.12)
  return (
    box(x - e, y - e, wide + 2 * e, high + 2 * e, e * 1.3, { fill: LEAD, w: 0 }) +
    panesOf(w, x, y, s, across, lit)
  )
}
