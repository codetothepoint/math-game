// The Pizza Counter's lessons in chocolate bars (specs/stalls/w04-pizza-counter.md PZ-21 to PZ-23), which are never on the
// counter: fifths, tenths and twentieths, which no round has.
import { path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { bar, frac, LIT, sign, TERM, WARM } from '../shop/look.ts'
import { stepper } from '../shop/lesson.ts'

const CHOC = '#8a5a3a'
export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const w = Math.min(a.w - 30, 460)
  const h = Math.min(a.h * 0.2, 96)
  const x = cx - w / 2
  const size = Math.min(34, a.h * 0.13)
  const [y1, y2] = [a.y + a.h * 0.12, a.y + a.h * 0.55]
  /** A bar with its name under the part that counts. */
  const named = (y: number, parts: number, on: number, fill: string, k = 1): string =>
    bar({ x, y, w, h }, parts, on * k, { fill }) +
    `<g opacity="${String(k)}">${frac(x + (w * on) / parts / 2, y + h + size * 1.15, [on, parts], size, fill)}</g>`
  if (book === 0) {
    if (page === 0) return named(y1, 5, 1, CHOC, step(0)) + named(y2, 10, 1, WARM, step(1))
    if (page === 1) return named(y1, 5, 2, CHOC, step(0)) + named(y2, 5, 4, WARM, step(1))
    if (page === 2) {
      const cut = step(1)
      const extra = Array.from(
        { length: 5 },
        (_, i) => `M${String(x + (w * (i + 0.5)) / 5)} ${String(y1 - 6)}v${String((h + 12) * cut)}`,
      )
      return (
        bar({ x, y: y1, w, h }, 5, 3, { fill: CHOC }) +
        path(extra.join(''), { ink: TERM, w: 4 }) +
        frac(x + w * 0.2, y1 + h + size * 1.15, [3, 5], size, CHOC) +
        `<g opacity="${String(cut)}">${sign(x + w * 0.31, y1 + h + size * 1.15, '=', size)}${frac(x + w * 0.43, y1 + h + size * 1.15, [6, 10], size, TERM)}</g>` +
        named(y2, 10, 7, WARM, step(2))
      )
    }
    const line = `M${String(cx)} ${String(y1 - 14)}V${String(y2 + h + 14)}`
    return (
      named(y1, 5, 2, CHOC, step(0)) +
      named(y2, 10, 6, WARM, step(1)) +
      `<g opacity="${String(step(2))}">${path(line, { ink: TERM, w: 5, more: 'stroke-dasharray="10 8"' })}${frac(cx + 26, (y1 + h + y2) / 2 + 4, [1, 2], size * 0.9, TERM)}</g>`
    )
  }
  const mid = a.y + a.h * 0.8
  const big = Math.min(54, a.h * 0.17, a.w * 0.13)
  if (page === 0)
    return (
      bar({ x, y: a.y + a.h * 0.1, w, h: h * 0.85 }, 10, 3 * step(0), { fill: WARM }) +
      bar({ x, y: a.y + a.h * 0.1 + h * 1.2, w, h: h * 0.85 }, 5, 2 * step(0), { fill: CHOC }) +
      frac(cx - big * 1.9, mid, [3, 10], big, WARM) +
      sign(cx, mid, '<', big * 1.3, TERM) +
      frac(cx + big * 1.9, mid, [2, 5], big, CHOC)
    )
  if (page === 1)
    return (
      bar({ x, y: a.y + a.h * 0.1, w, h: h * 0.85 }, 10, 3, { fill: WARM }) +
      bar(
        { x, y: a.y + a.h * 0.1 + h * 1.2, w, h: h * 0.85 },
        step(0) > 0.5 ? 10 : 5,
        step(0) > 0.5 ? 4 : 2,
        { fill: CHOC },
      ) +
      frac(cx - big * 2.7, mid, [3, 10], big, WARM) +
      sign(cx - big * 1.35, mid, '<', big, TERM) +
      frac(cx, mid, [4, 10], big, CHOC) +
      sign(cx + big * 1.35, mid, '=', big) +
      frac(cx + big * 2.7, mid, [2, 5], big, CHOC)
    )
  const rows = [
    [1, 5],
    [2, 10],
    [4, 20],
  ] as const
  const rh = Math.min(h * 0.8, a.h * 0.17)
  return (
    rows
      .map(
        ([on, parts], i) =>
          `<g opacity="${String(step(i))}">${bar({ x, y: a.y + a.h * 0.08 + i * rh * 1.35, w, h: rh }, parts, on, { fill: LIT })}</g>`,
      )
      .join('') +
    rows
      .map(
        ([on, parts], i) =>
          `<g opacity="${String(step(i))}">${i ? sign(cx + (i - 1.5) * big * 2.4, mid + 6, '=', big) : ''}${frac(cx + (i - 1) * big * 2.4, mid + 6, [on, parts], big, LIT)}</g>`,
      )
      .join('')
  )
}
