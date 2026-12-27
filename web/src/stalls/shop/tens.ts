// PT-05: a crate, a row of ten, a layer of a hundred and a block of a thousand, as they stand on Port Myriad's quay (its
// port-myriad.md §4). Each is ten of the one before, and the lines on it are where those ten meet.
import { path } from '../../town-games/draw.ts'

/** Which one, by its zeros. */
export type Size = 0 | 1 | 2 | 3
export const SIZES: readonly Size[] = [3, 2, 1, 0]
export const WORTH: readonly number[] = [1, 10, 100, 1000]
/** How many crates wide, high and deep each is. */
const CRATES: readonly (readonly [number, number, number])[] = [
  [1, 1, 1],
  [10, 1, 1],
  [10, 1, 10],
  [10, 10, 10],
]
/** How far right and up one crate of depth goes. */
const BACK = [0.34, 0.3] as const
const COLOR = { front: '#e2ac6c', top: '#f2cb92', side: '#bf8648', ink: '#7a4522', line: '#a8703a' }

const n = (v: number): string => String(Math.round(v * 100) / 100)
const quad = (...p: readonly (readonly [number, number])[]): string =>
  `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`

/** How much room one takes up, with crates of side u. */
export const span = (size: Size, u: number): { readonly w: number; readonly h: number } => {
  const [a, b, c] = CRATES[size] ?? [1, 1, 1]
  return { w: (a + c * BACK[0]) * u, h: (b + c * BACK[1]) * u }
}

/** One of them, its front's lower left corner at x, y, with crates of side u. */
export function load(size: Size, x: number, y: number, u: number): string {
  const [a, b, c] = CRATES[size] ?? [1, 1, 1]
  const [w, h, dx, dy] = [a * u, b * u, c * BACK[0] * u, c * BACK[1] * u]
  const top = quad([x, y - h], [x + dx, y - h - dy], [x + w + dx, y - h - dy], [x + w, y - h])
  const side = quad([x + w, y], [x + w + dx, y - dy], [x + w + dx, y - h - dy], [x + w, y - h])
  const front = quad([x, y], [x + w, y], [x + w, y - h], [x, y - h])
  let cuts = ''
  for (let i = 1; i < a; i++) cuts += `M${n(x + i * u)} ${n(y)}V${n(y - h)}l${n(dx)} ${n(-dy)}`
  for (let i = 1; i < b; i++) cuts += `M${n(x)} ${n(y - i * u)}h${n(w)}l${n(dx)} ${n(-dy)}`
  for (let i = 1; i < c; i++) {
    const [ex, ey] = [(dx * i) / c, (dy * i) / c]
    cuts += `M${n(x + ex)} ${n(y - h - ey)}h${n(w)}v${n(h)}`
  }
  // A single crate has its boards instead.
  if (size === 0 && u > 9)
    cuts = `M${n(x + u * 0.12)} ${n(y - u * 0.34)}h${n(u * 0.76)}M${n(x + u * 0.12)} ${n(y - u * 0.67)}h${n(u * 0.76)}`
  const w0 = Math.max(1, Math.min(4, u * 0.16 + 1))
  return (
    path(front, { fill: COLOR.front, w: 0 }) +
    path(top, { fill: COLOR.top, w: 0 }) +
    path(side, { fill: COLOR.side, w: 0 }) +
    (cuts ? path(cuts, { ink: COLOR.line, w: Math.max(0.6, Math.min(2.4, u * 0.09)) }) : '') +
    path(front + top + side, { ink: COLOR.ink, w: w0 })
  )
}

/** A number as this port writes it (PT-06). */
export const comma = (v: number): string => String(v).replace(/\B(?=(\d{3})+$)/g, ',')
