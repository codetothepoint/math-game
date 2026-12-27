// The crates as they stand on Dorothy's rack (specs/stalls/w04-ledger-office.md LO-01, PT-05): a crate, a row of ten on end, a
// layer of a hundred on its edge, and a block of a thousand. They are the same things as shop/tens.ts draws lying down, stood up
// so that nineteen of them fit side by side on one shelf and can be counted.
import { line, oval, path } from '../../town-games/draw.ts'
import { sign } from '../shop/look.ts'
import type { Size } from '../shop/tens.ts'

/** How many crates wide, high and deep each stands. */
const CRATES: Readonly<Record<Size, readonly [number, number, number]>> = {
  0: [1, 1, 1],
  1: [1, 10, 1],
  2: [1, 10, 10],
  3: [10, 10, 10],
}
/** How far right and up one crate of depth goes, as in tens.ts. */
const BACK = [0.34, 0.3] as const
/** As in tens.ts. */
const COLOR = { front: '#e2ac6c', top: '#f2cb92', side: '#bf8648', ink: '#7a4522', line: '#a8703a' }
const n = (v: number): string => String(Math.round(v * 100) / 100)
type P = readonly [number, number]
const quad = (...p: readonly P[]): string => `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`

/** How much room one takes up, with crates of side u. */
export function standing(size: Size, u: number): { readonly w: number; readonly h: number } {
  const [a, b, c] = CRATES[size]
  return { w: (a + c * BACK[0]) * u, h: (b + c * BACK[1]) * u }
}
/** The biggest crates that fit one of them into a place this wide and this high. */
export function sideFor(size: Size, w: number, h: number): number {
  const one = standing(size, 1)
  return Math.min(w / one.w, h / one.h)
}

/** One of them standing up, the middle of its foot at 0, 0. */
export function stand(size: Size, u: number): string {
  const [a, b, c] = CRATES[size]
  const [w, h, dx, dy] = [a * u, b * u, c * BACK[0] * u, c * BACK[1] * u]
  const x = -(w + dx) / 2
  const front = quad([x, 0], [x + w, 0], [x + w, -h], [x, -h])
  const top = quad([x, -h], [x + dx, -h - dy], [x + w + dx, -h - dy], [x + w, -h])
  const side = quad([x + w, 0], [x + w + dx, -dy], [x + w + dx, -h - dy], [x + w, -h])
  let cuts = ''
  if (size === 0)
    // Its boards.
    cuts = `M${n(x + u * 0.14)} ${n(-u * 0.34)}h${n(u * 0.72)}M${n(x + u * 0.14)} ${n(-u * 0.67)}h${n(u * 0.72)}`
  else {
    for (let i = 1; i < a; i++) cuts += `M${n(x + i * u)} 0V${n(-h)}l${n(dx)} ${n(-dy)}`
    for (let i = 1; i < b; i++) cuts += `M${n(x)} ${n(-i * u)}h${n(w)}l${n(dx)} ${n(-dy)}`
    for (let i = 1; i < c; i++)
      cuts += `M${n(x + (dx * i) / c)} ${n(-h - (dy * i) / c)}h${n(w)}v${n(h)}`
  }
  return (
    path(front, { fill: COLOR.front, w: 0 }) +
    path(top, { fill: COLOR.top, w: 0 }) +
    path(side, { fill: COLOR.side, w: 0 }) +
    path(cuts, { ink: COLOR.line, w: Math.max(0.5, Math.min(2.6, u * (size ? 0.13 : 0.08))) }) +
    path(front + top + side, { ink: COLOR.ink, w: size === 0 ? Math.max(1.6, u * 0.09) : 2.4 })
  )
}

/** A steel strap round ten of them, w wide and h high, its foot in the middle at 0, 0. `t` runs from loose to tight. */
export function band(w: number, h: number, t: number): string {
  const out = (1 - t) * 26
  const [x, y] = [-w / 2 - out, -h - out]
  const r = `M${n(x)} ${n(-h * 0.5)}V${n(y + 12)}q0 -12 12 -12H${n(-x - 12)}q12 0 12 12V${n(out - 12)}q0 12 -12 12H${n(x + 12)}q-12 0 -12 -12Z`
  return path(r, { ink: '#22343f', w: 9 }) + path(r, { ink: '#7fd0c6', w: 4 })
}
/** The bang as one bursts, r across, with bits of board flying and how many come of it (LO-03): `t` from 0 to 1. */
export function burst(r: number, t: number): string {
  if (t <= 0 || t >= 1) return ''
  const open = 1 - (1 - t) ** 3
  const star = (k: number, fill: string, ink: string): string => {
    const p: P[] = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + 0.2
      const d = r * k * (i % 2 ? 0.58 : 1) * (0.35 + open * 0.75)
      return [Math.cos(a) * d, Math.sin(a) * d * 0.9]
    })
    return path(line(p), { fill, ink, w: 4 })
  }
  let bits = ''
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.5
    const d = r * (0.5 + open * 1.25)
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d * 0.8 + t * t * r * 0.9]
    const turn = i * 40 + t * 420
    bits += `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})">${path('M-8 -3h16v6h-16Z', { fill: COLOR.top, ink: COLOR.ink, w: 2.5 })}</g>`
  }
  const flash =
    t < 0.72
      ? star(1, '#fff3c4', '#e8973a') +
        star(0.72, '#fffdf4', '#f6c445') +
        sign(0, 0, '10', r * (0.36 + open * 0.3), '#c23b14')
      : ''
  const dust = [0, 1, 2, 3]
    .map((i) =>
      oval((i - 1.5) * r * 0.6 * (0.6 + open), r * 0.35, r * 0.2 * (0.6 + t), r * 0.16, {
        fill: '#f3e2c0',
        w: 0,
      }),
    )
    .join('')
  return `<g opacity="${n(Math.min(1, (1 - t) * 2.4))}">${dust}${flash}</g>${bits}`
}
