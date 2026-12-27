// The Fabric Shop's lessons in a paper strip of nine parts (specs/stalls/w04-fabric-shop.md FB-21 to FB-23), which are never a
// scarf in the shop. The whole strip is there wherever a part of it is (SH-09).
import { box, INK } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { bar, frac, LIT, sign, sum, sumWide, TERM, WARM } from '../shop/look.ts'

const BLUE = '#4f86c6'
const NINTHS = 9
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
/** A strip of ninths with some pieces laid along it from its start, each so many parts long. */
function strip(
  x: number,
  y: number,
  w: number,
  h: number,
  pieces: readonly (readonly [parts: number, fill: string])[],
): string {
  const u = w / NINTHS
  let at = x
  return (
    bar({ x, y, w, h }, NINTHS, 0) +
    pieces
      .map(([n, fill]) => {
        const s = bar({ x: at, y: y - 4, w: n * u, h: h + 8 }, n, n, { fill })
        at += n * u
        return s
      })
      .join('')
  )
}
export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const w = Math.min(a.w - 24, 480)
  const u = w / NINTHS
  const x = cx - w / 2
  const h = Math.min(a.h * 0.17, 78)
  const size = Math.min(34, a.h * 0.115, a.w * 0.085)
  const line = (y: number, parts: readonly number[], fill = LIT): string => {
    const wide = sumWide(parts, NINTHS, size) + size * 2.6
    const s = sum(cx - wide / 2 + size * 2.6, y, parts, NINTHS, size, fill)
    return (
      frac(cx - wide / 2 + size * 0.7, y, [4, NINTHS], size) +
      sign(cx - wide / 2 + size * 1.95, y, '=', size) +
      s.svg
    )
  }
  /** So much space over it that what is drawn stands in the middle. */
  const from = (tall: number): number => a.y + Math.max(8, (a.h - tall) / 2)
  if (book === 0) {
    if (page === 0) {
      const n = [0, 1, 2, 3].reduce((k, i) => k + step(i, 420), 0)
      const y = from(h + size * 4.4) + size * 1.7
      return (
        bar({ x, y, w, h }, NINTHS, n) +
        [0, 1, 2, 3]
          .map((i) =>
            fade(
              step(i, 420),
              frac(
                x + (i + 0.5) * u,
                y - size * 0.95,
                [1, NINTHS],
                Math.min(size * 0.72, u * 0.5),
                TERM,
              ),
            ),
          )
          .join('') +
        fade(step(4, 420), frac(x + 2 * u, y + h + size * 1.5, [4, NINTHS], size * 1.2, LIT))
      )
    }
    const sums = size * 2.4
    if (page === 1) {
      const y = from(h * 2.5 + sums)
      return (
        strip(x, y, w, h, [[4, LIT]]) +
        fade(
          step(1, 700),
          strip(x, y + h * 1.5, w, h, [
            [1, WARM],
            [3, BLUE],
          ]) + line(y + h * 2.5 + size * 1.4, [1, 3], TERM),
        )
      )
    }
    const each = h + sums + size * 0.3
    const y = from(each * 2 - size * 0.3)
    return [
      [1, 3],
      [2, 2],
    ]
      .map(([p = 0, q = 0], i) =>
        fade(
          step(i, 900),
          strip(x, y + i * each, w, h, [
            [p, WARM],
            [q, BLUE],
          ]) + line(y + i * each + h + size * 1.4, [p, q], TERM),
        ),
      )
      .join('')
  }
  if (page === 0) {
    const y = from(h + size * 2.6)
    return (
      bar({ x, y, w, h }, NINTHS, 0) +
      [0, 1, 2, 3]
        .map((i) =>
          fade(step(i, 420), bar({ x: x + i * u + 2, y: y - 4, w: u - 4, h: h + 8 }, 1, 1)),
        )
        .join('') +
      fade(step(4, 420), line(y + h + size * 1.6, [1, 1, 1, 1]))
    )
  }
  if (page === 1) {
    // Two strips: the first is full, and two parts of the next.
    const side = size * 1.7
    const y = from(h * 2.4 + size * 3)
    const strips = (i: number, n: number, fill: string): string =>
      strip(x, y + i * h * 1.4, w - side, h, [[n, fill]]) +
      frac(x + w - side * 0.42, y + i * h * 1.4 + h / 2, [n, NINTHS], size * 0.95, fill)
    const foot = y + h * 2.4 + size * 1.8
    return (
      strips(0, 9, LIT) +
      fade(step(1), strips(1, 2, WARM)) +
      fade(
        step(2),
        frac(cx - size * 2.3, foot, [11, NINTHS], size * 1.2) +
          sign(cx - size * 0.5, foot, '=', size * 1.2) +
          sign(cx + size * 0.9, foot, '1', size * 1.7, LIT) +
          frac(cx + size * 2, foot, [2, NINTHS], size * 1.2, WARM),
      )
    )
  }
  // How many ways there are, a slip for each: how they are cut stays the player's to find (TS-35).
  const table = [2, 3, 5, 7, 11]
  const col = a.w / table.length
  const v = Math.min(26, (a.h - 130) / 11)
  const foot = a.y + a.h - 108
  return table
    .map((n, i) => {
      const mid = a.x + col * (i + 0.5)
      const wide = col * 0.7
      const slips = Array.from({ length: n }, (_, j) =>
        box(mid - wide / 2, foot - (j + 1) * v, wide, v * 0.76, 4, {
          fill: [LIT, WARM, BLUE][i % 3] ?? LIT,
          ink: INK,
          w: 2.5,
        }),
      ).join('')
      return fade(
        step(i, 450),
        slips +
          sign(mid, foot + 28, String(n), 34, TERM) +
          `<circle cx="${String(mid)}" cy="${String(foot + 74)}" r="19" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
          sign(mid, foot + 74, String(i + 2), 24),
      )
    })
    .join('')
}
