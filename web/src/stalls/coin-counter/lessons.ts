// The Coin Counter's lessons in a paper square of ten strips and a hundred boxes (specs/stalls/w04-coin-counter.md CC-21 to
// CC-23), with no coins until Learn more says what they are worth.
import { box, INK, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { coin, frac, LIT, sign, TERM, WARM } from '../shop/look.ts'

const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
/** The square: so many whole strips lit and so many boxes after them, cut into boxes as far as `boxes` says. */
function square(
  x: number,
  y: number,
  s: number,
  strips: number,
  ones: number,
  boxes: number,
): string {
  const u = s / 10
  let lit = ''
  if (strips > 0) lit += box(x, y, strips * u, s, 0, { fill: LIT, w: 0 })
  for (let i = 0; i < ones; i++)
    lit += box(x + strips * u, y + s - (i + 1) * u, u, u, 0, { fill: WARM, w: 0 })
  let down = ''
  let across = ''
  for (let i = 1; i < 10; i++) {
    down += `M${(x + i * u).toFixed(1)} ${y.toFixed(1)}v${s.toFixed(1)}`
    across += `M${x.toFixed(1)} ${(y + i * u).toFixed(1)}h${s.toFixed(1)}`
  }
  return (
    box(x, y, s, s, 4, { fill: '#fffdf6', w: 0 }) +
    lit +
    fade(boxes, path(across, { ink: 'rgba(60,60,90,.45)', w: 1.6 })) +
    path(down, { ink: 'rgba(43,34,48,.75)', w: 2.6 }) +
    box(x, y, s, s, 4, { ink: INK, w: 4 })
  )
}
export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.min(34, a.h * 0.1, a.w * 0.085)
  const s = Math.min(a.w * 0.72, a.h - size * 4.6)
  const x = cx - s / 2
  const y = a.y + Math.max(12, (a.h - s - size * 3.9) / 2)
  const ey = y + s + size * 2
  if (book === 0) {
    if (page === 0) {
      const k = step(1)
      return (
        square(x, y, s, 1, 0, k) +
        fade(k, box(x + s * 0.9, y + s * 0.9, s / 10, s / 10, 0, { fill: WARM, ink: INK, w: 3 })) +
        frac(x + s * 0.16, ey, [1, 10], size, LIT) +
        fade(k, frac(x + s * 0.84, ey, [1, 100], size, WARM))
      )
    }
    if (page === 1) {
      const n = Math.round(10 * step(0))
      let counted = ''
      const u = s / 10
      for (let i = 0; i < n; i++)
        counted += sign(x + u / 2, y + s - (i + 0.5) * u, String(i + 1), u * 0.62, '#fff')
      return (
        square(x, y, s, 1, 0, 1) +
        counted +
        frac(cx - size * 2.1, ey, [1, 10], size, LIT) +
        fade(
          step(1),
          sign(cx - size * 0.3, ey, '=', size) + frac(cx + size * 1.7, ey, [10, 100], size, TERM),
        )
      )
    }
    return (
      square(x, y, s, Math.round(6 * step(0)), step(1) > 0.5 ? 1 : 0, 1) +
      frac(cx - size * 4.2, ey, [6, 10], size, LIT) +
      sign(cx - size * 2.5, ey, '+', size) +
      fade(
        step(1),
        frac(cx - size * 0.6, ey, [1, 100], size, WARM) +
          sign(cx + size * 1.4, ey, '=', size) +
          frac(cx + size * 3.4, ey, [61, 100], size, TERM),
      )
    )
  }
  if (page === 0) {
    // A dollar note, ten dimes and a hundred pennies, each row as wide as the one over it.
    const w = Math.min(a.w * 0.84, 440)
    const x0 = cx - w / 2
    const h = Math.min(w * 0.3, a.h * 0.2)
    const y0 = a.y + a.h * 0.07
    const r = w / 20
    const dy = y0 + h + a.h * 0.07 + r
    const py = dy + r + a.h * 0.06
    let pennies = ''
    const q = w / 25
    for (let i = 0; i < 100; i++)
      pennies += `<circle cx="${(x0 + (i % 25) * q + q / 2).toFixed(1)}" cy="${(py + Math.floor(i / 25) * q + q / 2).toFixed(1)}" r="${(q * 0.42).toFixed(1)}" fill="#e09a63" stroke="#8a4a22" stroke-width="1.4"/>`
    const f = Math.min(size, a.h * 0.075)
    const fy = Math.min(a.y + a.h - f * 1.5, py + q * 4 + f * 1.9)
    return (
      box(x0, y0, w, h, 10, { fill: '#a9d8a5', ink: '#2f6a3a', w: 4 }) +
      box(x0 + 12, y0 + 10, w - 24, h - 20, 6, { ink: '#5f9a63', w: 3 }) +
      sign(cx, y0 + h / 2, '$1', h * 0.55, '#2f6a3a') +
      fade(
        step(0),
        Array.from({ length: 10 }, (_, i) =>
          coin(x0 + (i + 0.5) * 2 * r, dy, r * 0.94, 'dime'),
        ).join(''),
      ) +
      fade(step(1), pennies) +
      fade(
        step(0),
        coin(cx - f * 5.2, fy, f * 0.8, 'dime') +
          sign(cx - f * 3.8, fy, '=', f) +
          frac(cx - f * 2.4, fy, [1, 10], f, LIT),
      ) +
      fade(
        step(1),
        coin(cx + f * 1.2, fy, f * 0.8, 'penny') +
          sign(cx + f * 2.6, fy, '=', f) +
          frac(cx + f * 4.4, fy, [1, 100], f, WARM),
      )
    )
  }
  if (page === 1) {
    const big = Math.min(size * 1.7, a.w * 0.12)
    const S = Math.min(s * 0.72, a.h * 0.46)
    const X = cx - S / 2
    const Y = a.y + a.h * 0.08
    return (
      square(X, Y, S, 6, 0, step(0)) +
      frac(cx - big * 1.7, Y + S + big * 1.9, [6, 10], big, LIT) +
      fade(
        step(0),
        sign(cx, Y + S + big * 1.9, '=', big) +
          frac(cx + big * 1.9, Y + S + big * 1.9, [60, 100], big, TERM),
      )
    )
  }
  const rows: readonly ((x: number, y: number, z: number) => string)[] = [
    (px, py, z) => frac(px, py, [61, 100], z * 0.9, TERM),
    (px, py, z) => sign(px, py, '0.61', z * 1.3, TERM),
    (px, py, z) => sign(px, py, '$0.61', z * 1.3, TERM),
    (px, py, z) => sign(px, py, '61¢', z * 1.3, TERM),
  ]
  const z = Math.min(46, a.w * 0.1, a.h * 0.12)
  return rows
    .map((row, i) => {
      const [px, py] = [cx + (i % 2 ? 1 : -1) * a.w * 0.22, a.y + a.h * (i < 2 ? 0.29 : 0.71)]
      const [w, h] = [a.w * 0.36, a.h * 0.3]
      return fade(
        step(i, 500),
        box(px - w / 2, py - h / 2, w, h, 16, { fill: '#fffdf6', ink: INK, w: 3.5 }) +
          row(px, py, z),
      )
    })
    .join('')
}
