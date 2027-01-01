// Stained Glass's lessons (specs/stalls/w04-stained-glass.md SW-32, SW-33): a paper shirt, two letters, and a window of 4 by 4 panes, which no
// round has.
import { oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { at, fade, fitted, n, text } from '../rope-and-tailor/ink.ts'
import type { Rect } from '../shop/kind.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { small } from './glass.ts'
import type { Pane } from './panes.ts'
import { clamp } from './plan.ts'
import { hinged, type Middle } from './window.ts'

const dashes = (x0: number, y0: number, x1: number, y1: number, w = 4): string =>
  path(`M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`, { ink: '#fff', w: w + 4 }) +
  path(`M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`, { w, more: 'stroke-dasharray="10 9"' })
/** A line through a middle, so far each way, so many degrees from straight up. */
const through = ({ cx, cy }: Middle, far: number, deg: number, w = 4): string => {
  const a = (deg * Math.PI) / 180
  const [dx, dy] = [Math.sin(a) * far, Math.cos(a) * far]
  return dashes(cx - dx, cy + dy, cx + dx, cy - dy, w)
}
/** Open, then shut, then half open again, over and over while the page is looked at. */
const swing = (t: number, calm: boolean): number => {
  if (calm) return 0.36
  const k = (t / 1000) % 4.4
  const ease = (v: number): number => v * v * (3 - 2 * v)
  return k < 0.8
    ? 0
    : k < 1.9
      ? ease((k - 0.8) / 1.1)
      : k < 2.8
        ? 1
        : k < 3.8
          ? 1 - ease(k - 2.8)
          : 0
}
const SHIRT = 'M-20 -48Q0 -34 20 -48L56 -26L42 -4L30 -12V46H-30V-12L-42 -4L-56 -26Z'
/** The letter A, with its hole. */
const A = 'M-12 -50H12L44 48H22L15 26H-15L-22 48H-44ZM-9 8H9L0 -22Z'
const S = 'M26 -30C18 -48 -28 -50 -28 -24C-28 4 28 -6 28 24C28 50 -20 50 -28 28'

/** A window of four by four with some glass in it. */
const EMPTY16: readonly Pane[] = Array.from({ length: 16 }, () => '.')
const with4 = (...some: readonly (readonly [number, Pane])[]): Pane[] => {
  const w = [...EMPTY16]
  for (const [k, p] of some) w[k] = p
  return w
}
interface Pic extends Middle {
  readonly x: number
  readonly y: number
  readonly k: number
}
const spot = (w: Pic, c: number): { x: number; y: number } => ({
  x: w.x + ((c % 4) + 0.5) * w.k,
  y: w.y + (Math.floor(c / 4) + 0.5) * w.k,
})
/** From one pane to its match, straight over the line. */
function leap(w: Pic, a: number, b: number, k: number, steps: string): string {
  if (k <= 0) return ''
  const [p, q] = [spot(w, a), spot(w, b)]
  const d = Math.hypot(q.x - p.x, q.y - p.y)
  const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d]
  const r = w.k * 0.3
  const [x0, y0] = [p.x + ux * r, p.y + uy * r]
  const far = (d - 2 * r) * k
  const [x1, y1] = [x0 + ux * far, y0 + uy * far]
  const head = (s: number): string =>
    `${n(x1 - ux * 12 + uy * s * 9)} ${n(y1 - uy * 12 - ux * s * 9)}`
  const line = `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}M${head(1)}L${n(x1)} ${n(y1)}L${head(-1)}`
  return (
    path(line, { ink: '#fff', w: 10 }) +
    path(line, { ink: TERM, w: 5 }) +
    (steps
      ? [-1, 1]
          .map((s) =>
            fade(k, text(w.cx + s * w.k * 1.1, w.y - w.k * 0.42, w.k * 0.36, steps, TERM)),
          )
          .join('')
      : '')
  )
}
const pic = (a: Rect, over = 0.14): Pic => {
  const k = Math.min((a.h * (1 - over)) / 4.5, a.w / 5.2)
  const x = a.x + (a.w - 4 * k) / 2
  const y = a.y + a.h * over * 0.6 + (a.h - 4 * k) / 2
  return { x, y, k, cx: x + 2 * k, cy: y + 2 * k }
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const mid: Middle = { cx: a.x + a.w / 2, cy: a.y + a.h / 2 }
  const fits = Math.min(a.w / 150, a.h / 128)
  if (!book) {
    if (page === 0) {
      const k = fits
      const shirt = at(
        mid.cx,
        mid.cy,
        path(SHIRT, { fill: '#56bdb4', ink: '#17514c', w: 4 }) +
          [-1, 1]
            .map(
              (s) =>
                path(`M${String(s * 30)} -12V6`, { ink: '#17514c', w: 3 }) +
                oval(s * 15, -8, 7, 7, { fill: '#ffd23c', ink: '#7c5a08', w: 3 }),
            )
            .join(''),
        k,
      )
      return hinged(mid, 0, shirt, 8, swing(t, calm)) + through(mid, 60 * k, 0, 4)
    }
    if (page === 1) {
      const w = pic(a)
      return (
        small(
          with4([5, 'y'], [6, 'y'], [8, 'b'], ...(step(1) > 0.5 ? ([[11, 'b']] as const) : [])),
          w.x,
          w.y,
          w.k,
          4,
        ) +
        through(w, w.k * 2.3, 0, 5) +
        leap(w, 8, 11, step(0), '2 steps')
      )
    }
    if (page === 2) {
      const w = pic(a, 0.04)
      return (
        small(
          with4([0, 'r'], [5, 'r'], [2, 'g'], ...(step(1) > 0.5 ? ([[8, 'g']] as const) : [])),
          w.x,
          w.y,
          w.k,
          4,
        ) +
        through(w, w.k * 3.0, -45, 5) +
        leap(w, 2, 8, step(0), '')
      )
    }
    const w = pic(a, 0.04)
    return (
      small(
        with4(
          [4, 'o2'],
          [5, 'o'],
          [6, 'o'],
          ...(step(1) > 0.5 ? ([[7, 'o3']] as const) : []),
          [9, 'v'],
          [10, 'v'],
        ),
        w.x,
        w.y,
        w.k,
        4,
      ) +
      through(w, w.k * 2.3, 0, 5) +
      leap(w, 4, 7, step(0), '')
    )
  }
  if (page === 0) {
    const size = clamp(a.w / 14, 15, 30)
    const k = Math.min(a.w / 120, (a.h - size * 1.8) / 128)
    const c: Middle = { cx: mid.cx, cy: a.y + (a.h - size * 1.6) / 2 }
    return (
      at(
        c.cx,
        c.cy,
        path(A, { fill: '#8459c4', ink: '#43246f', w: 4.4, more: 'fill-rule="evenodd"' }),
        k,
      ) +
      fade(step(0), through(c, 64 * k, 0, 4.4)) +
      fade(
        step(1),
        text(
          mid.cx,
          // Right under the line it is the name of.
          Math.min(a.y + a.h - size * 0.75, c.cy + 64 * k + size * 1.4),
          fitted('line of symmetry', size, a.w * 0.94),
          'line of symmetry',
          TERM,
        ),
      )
    )
  }
  if (page === 1) {
    const side = a.w > a.h * 1.25
    const size = clamp(Math.min(a.w, a.h) / 9, 14, 28)
    const s = side ? Math.min(a.w * 0.17, a.h * 0.34) : Math.min(a.w * 0.2, a.h * 0.17)
    const one: Middle = side
      ? { cx: a.x + a.w * 0.25, cy: mid.cy - size * 0.7 }
      : { cx: mid.cx, cy: a.y + a.h * 0.25 - size * 0.4 }
    const other: Middle = side
      ? { cx: a.x + a.w * 0.74, cy: one.cy }
      : { cx: mid.cx, cy: a.y + a.h * 0.75 - size * 0.4 }
    const shape = (m: Middle, w: number, h: number, fill: string, ink: string): string =>
      path(`M${n(m.cx - w)} ${n(m.cy - h)}h${n(2 * w)}v${n(2 * h)}h${n(-2 * w)}Z`, {
        fill,
        ink,
        w: 4,
      })
    const two = s * 1.25
    return (
      shape(one, s, s, '#90c6f8', '#1d559a') +
      [0, 90, 45, -45]
        .map((d, i) =>
          fade(step(0, 300 + i * 260, 240), through(one, s * (d % 90 ? 1.56 : 1.2), d)),
        )
        .join('') +
      text(one.cx, one.cy + s * 1.24 + size * 0.95, size, '4 lines') +
      shape(other, two, two * 0.5, '#ffe08a', '#8f6204') +
      [0, 90]
        .map((d, i) =>
          fade(
            step(1, 300 + i * 260, 240),
            through(other, d ? two * 1.16 : two * 0.5 + s * 0.22, d),
          ),
        )
        .join('') +
      text(
        other.cx,
        other.cy + (side ? s * 1.24 : two * 0.5 + s * 0.24) + size * 0.95,
        size,
        '2 lines',
      )
    )
  }
  const k = Math.min(a.w / 120, a.h / 126)
  const letter = (edge: string, fill: string): string =>
    at(mid.cx, mid.cy, path(S, { ink: edge, w: 24 }) + path(S, { ink: fill, w: 17 }), k)
  // Its back is paler, so that what sticks out on either side is seen when it is shut. That is what is shown where nothing moves.
  const back = letter('#55318f', '#dccbfa')
  return (
    hinged(mid, 0, letter('#55318f', '#8459c4'), 9, calm ? 1 : swing(t, calm), back) +
    through(mid, 60 * k, 0, 4)
  )
}
