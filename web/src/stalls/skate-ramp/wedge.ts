// The wedges of Skate Ramp, the rock, and the tags on them (specs/stalls/w04-skate-ramp.md §2), as SVG text.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { n, text } from '../rope-and-tailor/ink.ts'
import { boxOf, tagHigh, tipOf, type Mark } from './tags.ts'

export type Colors = readonly [fill: string, pale: string, edge: string]
/** One for each place in the rack, so that a wedge is known again by its color. */
export const WOOD: readonly Colors[] = [
  ['#f5ae4b', '#ffd28a', '#8f5208'],
  ['#56bdb4', '#9be3dc', '#125e57'],
  ['#f2806a', '#ffb7a6', '#8f2d1a'],
  ['#a98be0', '#d3c2f7', '#4f3390'],
  ['#8fca5b', '#c5eb9f', '#3d6d14'],
  ['#6fa8ea', '#b3d4fb', '#1d4f91'],
]
export const STONE: Colors = ['#aab1ba', '#d3d8de', '#4c545e']
export const wood = (i: number): Colors => WOOD[i % WOOD.length] ?? STONE
export const BLUE = '#1463a8'
export const RED = '#c8322a'
export const GREEN = '#1f7f38'

/** A wedge as it is now: its point, how long it is, the angle under it, and which way it opens (between the two as it turns over). */
export interface Pose {
  readonly x: number
  readonly y: number
  readonly r: number
  readonly from: number
  readonly way: number
}
const turn = (a: number): number => (a * Math.PI) / 180
/** So far out at so many degrees from the ground. */
export const out = (
  { x, y, way }: Pick<Pose, 'x' | 'y' | 'way'>,
  r: number,
  angle: number,
): readonly [number, number] => [x + way * r * Math.cos(turn(angle)), y - r * Math.sin(turn(angle))]

/** A slice from the one angle to the other. */
export function slice(p: Pick<Pose, 'x' | 'y' | 'way'>, r: number, a: number, b: number): string {
  const [[x0, y0], [x1, y1]] = [out(p, r, a), out(p, r, b)]
  const wide1 = Math.max(0.1, r * Math.abs(p.way))
  return `M${n(p.x)} ${n(p.y)}L${n(x0)} ${n(y0)}A${n(wide1)} ${n(r)} 0 ${b - a > 180 ? '1' : '0'} ${p.way < 0 ? '1' : '0'} ${n(x1)} ${n(y1)}Z`
}
const arc = (p: Pose, r: number, a: number, b: number): string => {
  const [[x0, y0], [x1, y1]] = [out(p, r, a), out(p, r, b)]
  return `M${n(x0)} ${n(y0)}A${n(Math.max(0.1, r * Math.abs(p.way)))} ${n(r)} 0 0 ${p.way < 0 ? '1' : '0'} ${n(x1)} ${n(y1)}`
}
/** A wooden wedge of so many degrees. */
export function slab(p: Pose, w: number, [fill, pale, edge]: Colors): string {
  const [a, b] = [p.from, p.from + w]
  const gap = Math.min(3, w * 0.12)
  const line = Math.max(2.6, Math.min(4.6, p.r * 0.032))
  return (
    path(slice(p, p.r, a, b), { fill, w: 0 }) +
    // The grain of the wood goes round its point.
    path([0.42, 0.62, 0.82].map((k) => arc(p, p.r * k, a + gap * 1.6, b - gap * 1.6)).join(''), {
      ink: edge,
      w: line * 0.5,
      more: 'opacity=".38"',
    }) +
    // Its upper face, which is rolled on, catches the light.
    path(
      `M${out(p, p.r * 0.2, b - gap)
        .map(n)
        .join(' ')}L${out(p, p.r * 0.95, b - gap)
        .map(n)
        .join(' ')}`,
      { ink: pale, w: line * 1.1 },
    ) +
    path(slice(p, p.r, a, b), { ink: edge, w: line })
  )
}
/** SK-21: a rock, as long as a wedge and flat on top, with a rough edge. */
export function rock(p: Pose, w: number): string {
  const [fill, pale, edge] = STONE
  const steps = 5
  const rim = Array.from({ length: steps + 1 }, (_, i) =>
    out(p, p.r * (i === 0 || i === steps ? 1 : i % 2 ? 1.035 : 0.975), (w * i) / steps),
  )
  const line = Math.max(3, Math.min(4.8, p.r * 0.034))
  const shape = `M${n(p.x)} ${n(p.y)}L${rim.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`
  const crack = (r: number, a: number, dr: number, da: number): string =>
    `M${out(p, p.r * r, w * a)
      .map(n)
      .join(' ')}L${out(p, p.r * (r + dr), w * (a + da))
      .map(n)
      .join(' ')}L${out(p, p.r * (r + dr * 1.7), w * (a + da * 0.4))
      .map(n)
      .join(' ')}`
  return (
    path(shape, { fill, w: 0 }) +
    path(
      `M${out(p, p.r * 0.3, w * 0.86)
        .map(n)
        .join(' ')}L${out(p, p.r * 0.93, w * 0.9)
        .map(n)
        .join(' ')}`,
      { ink: pale, w: line * 1.5 },
    ) +
    path(crack(0.5, 0.25, 0.08, 0.3) + crack(0.76, 0.55, 0.06, -0.3), {
      ink: edge,
      w: line * 0.55,
      more: 'opacity=".6"',
    }) +
    path(shape, { ink: edge, w: line })
  )
}
/** SK-02: the quarter of a circle that the ramp goes in. */
export const quarter = (p: Pose): string =>
  path(slice(p, p.r, 0, 90), {
    fill: 'rgba(255,255,255,.5)',
    ink: '#5d7382',
    w: 3.4,
    more: 'stroke-dasharray="8 9"',
  })
/** SK-04: where the wedge that is held would lie. */
export const lit = (p: Pose, w: number): string =>
  path(slice(p, p.r, p.from, p.from + w), {
    fill: 'rgba(255,214,79,.72)',
    ink: '#b37a00',
    w: 4,
    more: 'stroke-dasharray="9 8"',
  })
/** SK-03: what is left in the rack of one that is on a ramp. */
export const gone = (p: Pose, w: number): string =>
  path(slice(p, p.r, 0, w), {
    fill: 'rgba(70,38,12,.16)',
    ink: 'rgba(70,38,12,.5)',
    w: 2.8,
    more: 'stroke-dasharray="6 7"',
  })

/** A tag in as many rows as there is room for, its middle at x, y. */
export function sign(
  x: number,
  y: number,
  rows: readonly string[],
  size: number,
  edge: string,
): string {
  const [w, h] = boxOf(rows, size)
  return (
    box(x - w / 2, y - h / 2, w, h, size * 0.44, { fill: '#fffdf4', ink: edge, w: 2.8 }) +
    rows.map((t, i) => text(x, y + (i - (rows.length - 1) / 2) * size * 1.08, size, t)).join('')
  )
}
/** What a wedge says. */
export const tag = (x: number, y: number, words: string, size: number, edge = INK): string =>
  sign(x, y, [words], size, edge)
/** SK-04: in the rack, where the wedge was that is on a ramp: a tap brings it back. */
export function back(x: number, y: number, size: number, [, pale, edge]: Colors): string {
  const [w, h, s] = [size * 2, tagHigh(size), size * 0.3]
  return (
    box(x - w / 2, y - h / 2, w, h, size * 0.44, { fill: pale, ink: edge, w: 2.8 }) +
    path(
      `M${n(x - s * 1.5)} ${n(y - s * 0.55)}H${n(x + s * 0.7)}a${n(s * 0.85)} ${n(s * 0.85)} 0 0 1 0 ${n(s * 1.7)}H${n(x - s * 0.7)}M${n(x - s * 0.5)} ${n(y - s * 1.5)}L${n(x - s * 1.5)} ${n(y - s * 0.55)}L${n(x - s * 0.5)} ${n(y + s * 0.4)}`,
      { ink: edge, w: Math.max(2.6, size * 0.16) },
    )
  )
}
/** SK-15: one of the two lines from the ramp's point, as much of it as is there yet. */
export function line(p: Pose, m: Mark, ink: string, k: number, dashed: boolean): string {
  const [x0, y0] = out(p, p.r * 0.05, m.angle)
  const [x1, y1] = tipOf(
    { ...p, R: p.r },
    { angle: m.angle, long: Math.max(p.r * 0.06, m.long * k) },
  )
  const d = `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`
  return (
    path(d, { ink: '#fff', w: dashed ? 8 : 6.6 }) +
    path(d, { ink, w: dashed ? 4.6 : 3.2, ...(dashed ? { more: 'stroke-dasharray="11 8"' } : {}) })
  )
}
/** What a line says, in its own color. */
export const sayAt = ({ tag: r, rows }: Mark, size: number, ink: string): string =>
  rows.length ? sign(r.x + r.w / 2, r.y + r.h / 2, rows, size, ink) : ''
/** The point where all of them meet. */
export const pin = (p: Pose): string =>
  oval(p.x, p.y, Math.max(4, p.r * 0.035), Math.max(4, p.r * 0.035), { fill: '#fffdf4', w: 3 })
