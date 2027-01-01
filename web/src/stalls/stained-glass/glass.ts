// Colored glass and the lead round it, as SVG text (specs/stalls/w04-stained-glass.md SW-01). Each color has a pattern of its own in
// the glass, so that it can be told without its color.
import { box, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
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
/** The corners of a pane `w` wide, by the one that a half fills: that one is in the middle. */
const corners = (x: number, y: number, w: number, c: number): (readonly [number, number])[] => {
  const all = [
    [x, y],
    [x + w, y],
    [x + w, y + w],
    [x, y + w],
  ] as const
  return [3, 0, 1].map((d) => all[(c + d) % 4] ?? all[0])
}
/** A half pane's edge, its three corners as round as a whole pane's: the two sharp ones end well inside the place. */
function round(all: readonly (readonly [number, number])[], r: number): string {
  let d = ''
  all.forEach(([x, y], i) => {
    const [a = [0, 0], b = [0, 0]] = [all[(i + 2) % 3], all[(i + 1) % 3]]
    const to = ([u, v]: readonly [number, number]): readonly [number, number] => {
      const far = Math.hypot(u - x, v - y)
      return [(u - x) / far, (v - y) / far]
    }
    const [p, q] = [to(a), to(b)]
    const wide = Math.acos(p[0] * q[0] + p[1] * q[1])
    const cut = r / Math.tan(wide / 2)
    const way = p[0] * q[1] - p[1] * q[0] < 0 ? 1 : 0
    d += `${i ? 'L' : 'M'}${n(x + p[0] * cut)} ${n(y + p[1] * cut)}A${n(r)} ${n(r)} 0 0 ${String(way)} ${n(x + q[0] * cut)} ${n(y + q[1] * cut)}`
  })
  return `${d}Z`
}
/** The edge of a pane in a place `s` wide, so far inside the lead. */
export function edgeOf(p: Pane, x: number, y: number, s: number, inset: number): string {
  const c = cornerOf(p)
  const [a, b, w] = [x + inset, y + inset, s - 2 * inset]
  const r = Math.min(6, w * 0.12)
  if (c !== null) return round(corners(a, b, w, c), r * 0.7)
  return `M${n(a + r)} ${n(b)}h${n(w - 2 * r)}q${n(r)} 0 ${n(r)} ${n(r)}v${n(w - 2 * r)}q0 ${n(r)} ${n(-r)} ${n(r)}h${n(2 * r - w)}q${n(-r)} 0 ${n(-r)} ${n(-r)}v${n(2 * r - w)}q0 ${n(-r)} ${n(r)} ${n(-r)}Z`
}
/** A glint where the sun comes through. */
const spark = (x: number, y: number, r: number, k: number): string =>
  path(
    `M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z`,
    { fill: '#fff', w: 0, more: `opacity="${k.toFixed(2)}"` },
  )
/** One piece of glass in a place `s` wide with its corner at x, y. `lit`: how much sun is behind it. */
export function glass(p: Pane, x: number, y: number, s: number, lit = 0): string {
  if (p === EMPTY) return ''
  const color = colorOf(p)
  const c = cornerOf(p)
  const t = TINT[color]
  const i = s * 0.055
  const d = edgeOf(p, x, y, s, i)
  const w = s - 2 * i
  // The shine lies in the corner of a whole pane, and in the one that a half fills.
  const [sx, sy] = c === null ? [x + i, y + i] : (corners(x + i, y + i, w, c)[1] ?? [x, y])
  const long = w * (c === null ? 0.64 : 0.46)
  const [ux, uy] = [c === 1 || c === 2 ? -long : long, c === 2 || c === 3 ? -long : long]
  const o = w * 0.06
  const [ox, oy] = [Math.sign(ux) * o, Math.sign(uy) * o]
  // And the pattern in the middle of what there is.
  const k = (s / 100) * (c === null ? 1 : 0.5)
  const [gx, gy] =
    c === null
      ? [x, y]
      : [x + s * (c === 1 || c === 2 ? 0.43 : 0.07), y + s * (c === 2 || c === 3 ? 0.43 : 0.07)]
  return (
    path(d, { fill: t.fill, w: 0 }) +
    path(`M${n(sx + ox)} ${n(sy + oy)}H${n(sx + ux)}L${n(sx + ox)} ${n(sy + uy)}Z`, {
      fill: t.pale,
      ink: t.pale,
      w: o,
      more: `opacity="${(0.6 + lit * 0.24).toFixed(2)}"`,
    }) +
    `<path d="${GRAIN[color]}" transform="translate(${n(gx)} ${n(gy)}) scale(${k.toFixed(3)})" fill="none" stroke="${t.deep}" stroke-width="${color === 'y' ? '9' : '5'}" stroke-linecap="round" stroke-linejoin="round" opacity=".36"/>` +
    (lit > 0 && s > 24 ? spark(sx + ux * 0.34, sy + uy * 0.34, s * 0.13, lit) : '')
  )
}
/** A place with no glass: what is outside shows through it, and the lead throws its shadow in. */
export function hole(x: number, y: number, s: number): string {
  const i = s * 0.055
  const w = s - 2 * i
  const e = Math.max(1.4, s * 0.036)
  return (
    box(x + i, y + i, w, w, Math.min(6, w * 0.12), { fill: HOLE, w: 0 }) +
    (s > 15
      ? box(x + i + e * 1.6, y + i + e * 1.6, w - e * 3.2, w - e * 3.2, Math.min(5, w * 0.1), {
          ink: '#aebccb',
          w: e,
          more: `stroke-dasharray="${n(s * 0.1)} ${n(s * 0.11)}"`,
        })
      : '')
  )
}
/** All the panes of a window or a picture of one, `s` wide each, with so much more lead in the middle. */
export const panesOf = (
  w: readonly Pane[],
  x: number,
  y: number,
  s: number,
  across: number,
  lit = 0,
  gap = 0,
): string =>
  w
    .map((p, k) => {
      const [c, r] = [k % across, Math.floor(k / across)]
      const [a, b] = [
        x + c * s + (c * 2 < across ? 0 : gap),
        y + r * s + (r * 2 < across ? 0 : gap),
      ]
      return (p === EMPTY || cornerOf(p) !== null ? hole(a, b, s) : '') + glass(p, a, b, s, lit)
    })
    .join('')
/** A small window by itself, as the lessons and the cards have it. */
export const small = (
  w: readonly Pane[],
  x: number,
  y: number,
  s: number,
  across: number,
  lit = 0,
): string => {
  const [wide, high] = [s * across, (s * w.length) / across]
  const e = Math.max(3, s * 0.12)
  return (
    box(x - e, y - e, wide + 2 * e, high + 2 * e, e * 1.3, { fill: LEAD, w: 0 }) +
    panesOf(w, x, y, s, across, lit)
  )
}
/** FR-04: the place that a piece would go to. */
export const lit = (r: Rect): string =>
  box(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7, {
    fill: 'rgba(120,220,130,.55)',
    ink: '#1f8f43',
    w: 4.4,
  })
