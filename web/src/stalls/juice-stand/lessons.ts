// The Juice Stand's lessons in rain tanks of twelve parts (specs/stalls/w04-juice-stand.md JC-21, JC-22), which no jug here has.
import { box, INK, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, frac, sign, TERM, WARM } from '../shop/look.ts'

const RAIN = '#4f9ad0'
const D = 12
/** A tank with its marks: `fill` goes from the bottom, colour by colour, in parts. */
function tank(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: readonly (readonly [number, string])[],
  line?: number,
): string {
  const u = h / D
  let at = 0
  let s = box(x, y, w, h, 8, { fill: '#fffdf6', w: 0 })
  for (const [n, colour] of fill) {
    s += box(x, y + h - (at + n) * u, w, n * u, 0, { fill: colour, w: 0 })
    at += n
  }
  let marks = ''
  for (let i = 1; i < D; i++) marks += `M${String(x)} ${(y + i * u).toFixed(1)}h${String(w)}`
  s += path(marks, { ink: 'rgba(60,80,100,.55)', w: 2 }) + box(x, y, w, h, 8, { ink: INK, w: 5 })
  if (line !== undefined)
    s += path(`M${String(x - 16)} ${(y + h - line * u).toFixed(1)}h${String(w + 32)}`, {
      ink: TERM,
      w: 5,
      more: 'stroke-dasharray="10 7"',
    })
  return s
}
export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.min(34, a.h * 0.115, a.w * 0.085)
  const h = Math.min(a.h - size * 4.4, a.w * 0.95, 380)
  const w = Math.min(h * 0.52, a.w * 0.3)
  const y = a.y + Math.max(12, (a.h - h - size * 3.6) / 2)
  const u = h / D
  const ey = y + h + size * 1.9
  const f = (x: number, n: number, colour: string): string => frac(x, ey, [n, D], size, colour)
  const fade = (k: number, s: string): string => `<g opacity="${k.toFixed(2)}">${s}</g>`
  if (book === 0) {
    if (page === 0)
      return (
        tank(cx - w / 2, y, w, h, [
          [4, RAIN],
          [3 * step(0), WARM],
        ]) +
        f(cx - size * 3.8, 4, RAIN) +
        sign(cx - size * 2, ey, '+', size) +
        f(cx, 3, WARM) +
        fade(step(1), sign(cx + size * 1.9, ey, '=', size) + f(cx + size * 3.7, 7, TERM))
      )
    if (page === 1) {
      const n = 4 * step(0)
      const x = cx - w / 2
      return (
        tank(
          x,
          y,
          w,
          h,
          [
            [5, RAIN],
            [n, WARM],
          ],
          9,
        ) +
        [1, 2, 3, 4]
          .map((i) =>
            fade(
              n >= i ? 1 : 0,
              sign(x + w + 34, y + h - (5 + i - 0.5) * u, String(i), Math.min(28, u * 1.05), TERM),
            ),
          )
          .join('') +
        fade(step(1), f(cx, 4, WARM))
      )
    }
    if (page === 2) {
      const gap = w * 0.55
      return (
        tank(cx - w - gap / 2, y, w, h, [[12 * step(0), RAIN]]) +
        tank(cx + gap / 2, y, w, h, [[2 * step(1), WARM]]) +
        sign(cx - w / 2 - gap / 2, ey, '1', size * 1.6, RAIN) +
        fade(step(1), f(cx + w / 2 + gap / 2, 2, WARM))
      )
    }
    const n = 11 - 5 * step(0)
    return (
      tank(cx - w / 2, y, w, h, [[n, RAIN]], 6) +
      arrow(cx + w / 2 + 34, y + h - 11 * u, cx + w / 2 + 34, y + h - 6.2 * u, WARM, 6) +
      sign(cx + w / 2 + 66, y + h - 8.5 * u, '5', 32, WARM) +
      f(cx - size * 3.8, 11, RAIN) +
      sign(cx - size * 2, ey, '-', size * 1.2) +
      f(cx, 5, WARM) +
      fade(step(1), sign(cx + size * 1.9, ey, '=', size) + f(cx + size * 3.7, 6, TERM))
    )
  }
  if (page === 0) {
    const s2 = Math.min(size, a.w * 0.062)
    const row = (
      mid: number,
      x: number,
      op: string,
      y0: number,
      n: readonly [number, number, number],
      word: string,
    ): string =>
      frac(mid - s2 * 3.6, y0, [n[0], D], s2, RAIN) +
      sign(mid - s2 * 1.9, y0, op, s2 * 1.1) +
      frac(mid - s2 * 0.1, y0, [n[1], D], s2, WARM) +
      sign(mid + s2 * 1.65, y0, '=', s2) +
      frac(mid + s2 * 3.3, y0, [n[2], D], s2, TERM) +
      sign(x, y0 + s2 * 2.3, word, s2 * 0.95, TERM)
    const [y1, y2] = [a.y + a.h * 0.24, a.y + a.h * 0.68]
    return (
      fade(step(0), row(cx, cx + s2 * 3.3, '+', y1, [4, 3, 7], 'sum')) +
      fade(step(1), row(cx, cx + s2 * 3.3, '-', y2, [7, 3, 4], 'difference'))
    )
  }
  if (page === 1) {
    const big = Math.min(size * 1.6, a.w * 0.11)
    const my = a.y + a.h * 0.42
    const xs = [cx - big * 2.9, cx, cx + big * 2.9]
    return (
      frac(xs[0] ?? 0, my, [4, D], big, RAIN) +
      sign(cx - big * 1.45, my, '+', big) +
      frac(xs[1] ?? 0, my, [3, D], big, WARM) +
      sign(cx + big * 1.45, my, '=', big) +
      fade(step(0), frac(xs[2] ?? 0, my, [7, D], big, TERM)) +
      fade(
        step(1),
        xs
          .map(
            (x) =>
              `<ellipse cx="${x.toFixed(1)}" cy="${(my + big * 0.57).toFixed(1)}" rx="${(big * 0.85).toFixed(1)}" ry="${(big * 0.58).toFixed(1)}" fill="none" stroke="${TERM}" stroke-width="5"/>`,
          )
          .join(''),
      )
    )
  }
  const gap = w * 0.75
  const k = step(1)
  return (
    tank(cx - w - gap / 2, y, w, h, [[12, k > 0.5 ? WARM : RAIN]]) +
    tank(cx + gap / 2, y, w, h, [[2, WARM]]) +
    fade(
      1 - k * 0.55,
      sign(cx - size * 2.9, ey, '1', size * 1.6, RAIN) + f(cx - size * 1.6, 2, WARM),
    ) +
    fade(
      k,
      sign(cx + size * 0.4, ey, '=', size) + frac(cx + size * 2.4, ey, [14, D], size * 1.15, TERM),
    )
  )
}
