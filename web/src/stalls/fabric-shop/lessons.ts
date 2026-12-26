// The Fabric Shop's lessons in a paper chain of ninths (specs/stalls/w04-fabric-shop.md FB-21 to FB-23), which are never a
// strip in the shop.
import { box, INK } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { bar, frac, LIT, sign, sum, sumWide, TERM, WARM } from '../shop/look.ts'

const BLUE = '#4f86c6'
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
/** Loose pieces in a row, each so many parts long. */
function pieces(
  x: number,
  y: number,
  u: number,
  h: number,
  all: readonly number[],
  fills: readonly string[],
): string {
  let at = x
  return all
    .map((n, i) => {
      const s = bar({ x: at, y, w: n * u, h }, n, n, { fill: fills[i % fills.length] ?? LIT })
      at += n * u + u * 0.35
      return s
    })
    .join('')
}
export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const w = Math.min(a.w - 24, 480)
  const u = w / 9
  const x = cx - w / 2
  const h = Math.min(a.h * 0.2, 92)
  const size = Math.min(34, a.h * 0.12, a.w * 0.085)
  const line = (y: number, parts: readonly number[], fill = LIT): string => {
    const wide = sumWide(parts, 9, size) + size * 2.6
    const s = sum(cx - wide / 2 + size * 2.6, y, parts, 9, size, fill)
    return (
      frac(cx - wide / 2 + size * 0.7, y, [4, 9], size) +
      sign(cx - wide / 2 + size * 1.95, y, '=', size) +
      s.svg
    )
  }
  if (book === 0) {
    if (page === 0) {
      const n = [0, 1, 2, 3].reduce((k, i) => k + step(i, 420), 0)
      const y = a.y + a.h * 0.26
      return (
        bar({ x, y, w, h }, 9, n) +
        [0, 1, 2, 3]
          .map((i) =>
            fade(
              step(i, 420),
              frac(x + (i + 0.5) * u, y - size * 1.1, [1, 9], Math.min(size * 0.72, u * 0.5), TERM),
            ),
          )
          .join('') +
        fade(step(4, 420), frac(x + 2 * u, y + h + size * 1.5, [4, 9], size * 1.3, LIT))
      )
    }
    const all =
      page === 1
        ? [[1, 3]]
        : [
            [1, 3],
            [2, 2],
          ]
    const top = a.y + a.h * (page === 1 ? 0.12 : 0.1)
    const gap = (a.h * 0.84) / (all.length + (page === 1 ? 1 : 0))
    return (
      (page === 1 ? bar({ x: cx - 2 * u * 1.4, y: top, w: 4 * u * 1.4, h: h * 0.9 }, 4, 4) : '') +
      all
        .map((parts, i) => {
          const y = top + (i + (page === 1 ? 1 : 0)) * gap
          const U = u * 1.4
          return fade(
            step(i + 1, 700),
            pieces(cx - (4 * U + 0.35 * U) / 2, y, U, h * 0.9, parts, [WARM, BLUE]) +
              line(y + h * 0.9 + size * 1.25, parts, TERM),
          )
        })
        .join('')
    )
  }
  if (page === 0) {
    const y = a.y + a.h * 0.2
    return (
      pieces(cx - (4 * u * 1.3 + 3 * 0.35 * u * 1.3) / 2, y, u * 1.3, h, [1, 1, 1, 1], [LIT]) +
      fade(step(1), line(y + h + size * 1.7, [1, 1, 1, 1]))
    )
  }
  if (page === 1) {
    const U = Math.min(u * 0.78, (a.w - 40) / 11.5)
    const y = a.y + a.h * 0.2
    const X = cx - (11.35 * U) / 2
    return (
      pieces(X, y, U, h, [9, 2], [LIT, WARM]) +
      frac(X + 4.5 * U, y + h + size * 1.3, [9, 9], size, LIT) +
      frac(X + 10.35 * U, y + h + size * 1.3, [2, 9], size, WARM) +
      fade(
        step(1),
        frac(cx - size * 2.3, y + h + size * 4, [11, 9], size * 1.2) +
          sign(cx - size * 0.5, y + h + size * 4, '=', size * 1.2) +
          sign(cx + size * 0.9, y + h + size * 4, '1', size * 1.7, LIT) +
          frac(cx + size * 2, y + h + size * 4, [2, 9], size * 1.2, WARM),
      )
    )
  }
  // Every way to break up 2, 3 and 4 parts, one piece among them.
  const table = [
    [[2], [1, 1]],
    [[3], [2, 1], [1, 1, 1]],
    [[4], [3, 1], [2, 2], [2, 1, 1], [1, 1, 1, 1]],
  ]
  const col = a.w / 3
  const v = Math.min(col / 6.2, a.h / 14)
  return table
    .map((ways, i) => {
      const mid = a.x + col * (i + 0.5)
      return fade(
        step(i, 600),
        ways
          .map((parts, j) => {
            const wide = parts.reduce((s, p) => s + p * v, 0) + (parts.length - 1) * v * 0.35
            return pieces(mid - wide / 2, a.y + a.h * 0.08 + j * v * 1.95, v, v * 1.3, parts, [
              LIT,
              WARM,
              BLUE,
              '#e0a020',
            ])
          })
          .join('') +
          box(mid - 30, a.y + a.h - 62, 60, 50, 14, { fill: '#fff', ink: INK, w: 3 }) +
          sign(mid, a.y + a.h - 37, String(ways.length), 32, TERM),
      )
    })
    .join('')
}
