// The Produce Scale's lessons in a long-jump pit (specs/stalls/w04-produce-scale.md PS-21, PS-22), with nothing to weigh in them.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM, WARM } from '../shop/look.ts'

const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const f = (v: number): string => v.toFixed(1)

/** A pit of sand a meter long with its tenths marked, and a jump into it as far as `to`. */
function pit(
  x: number,
  y: number,
  w: number,
  to: number,
  colour: string,
  k: number,
  names = true,
): string {
  let ticks = ''
  for (let i = 0; i <= 10; i++)
    ticks += `M${f(x + (w * i) / 10)} ${f(y + 30)}v${i % 5 ? '-7' : '-12'}`
  const end = x + w * to
  const at = x + (end - x) * k
  const high = Math.min(74, w * 0.2)
  const by = y - Math.sin(k * Math.PI) * high
  return (
    box(x - 34, y - 6, 34, 36, 4, { fill: '#c98d52', w: 4 }) +
    box(x, y, w + 14, 30, 5, { fill: '#f6dfa6', w: 4 }) +
    path(ticks, { ink: '#8a6a3a', w: 3 }) +
    path(`M${f(x)} ${f(y - 6)}Q${f((x + end) / 2)} ${f(y - high * 2 - 6)} ${f(end)} ${f(y - 2)}`, {
      ink: colour,
      w: 3.5,
      more: 'stroke-dasharray="3 9"',
    }) +
    (k >= 1 ? path(`M${f(end - 11)} ${f(y + 5)}q11 10 22 0`, { ink: '#a07a3a', w: 5 }) : '') +
    `<g transform="translate(${f(at)} ${f(by - 3)})">` +
    path(k < 1 ? 'M-3 -13L10 -4M3 -14L17 -11' : 'M-4 -13L-6 0M4 -13L7 0', { w: 6 }) +
    box(-9, -36, 18, 26, 8, { fill: colour, w: 4 }) +
    path(k < 1 ? 'M4 -30L18 -38' : 'M5 -28L15 -20', { w: 5 }) +
    oval(1, -46, 11, 11, { fill: '#b9794a', w: 4 }) +
    path('M-10 -50q2 -12 14 -10q8 2 8 9q-10 -4 -22 1Z', { fill: '#3a2620', w: 3 }) +
    '</g>' +
    (names ? sign(x, y + 48, '0', 19) + sign(x + w, y + 48, '1 m', 19) : '')
  )
}
/** A number with one of its digits in a frame. */
function digits(
  x: number,
  y: number,
  text: string,
  size: number,
  lit: (i: number) => string | null,
): string {
  const wide = [...text].map((c) => (c === '.' ? 0.34 : 0.64) * size)
  const all = wide.reduce((a, b) => a + b, 0)
  let at = x - all / 2
  return [...text]
    .map((c, i) => {
      const w = wide[i] ?? 0
      const mid = at + w / 2
      at += w
      const colour = lit(i)
      return (
        (colour
          ? box(mid - w * 0.52, y - size * 0.6, w * 1.04, size * 1.2, 7, {
              fill: '#fff6dc',
              ink: colour,
              w: 4,
            })
          : '') + sign(mid, y, c, size, colour ?? INK)
      )
    })
    .join('')
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.min(46, a.h * 0.15, a.w * 0.11)
  const x = a.x + Math.max(46, a.w * 0.16)
  const w = a.w - (x - a.x) - 46
  const ey = a.y + a.h - size * 1.1
  if (book === 0 && page === 0)
    return (
      pit(x, a.y + a.h * 0.3, w, 0.6, LIT, step(0, 0, 700), false) +
      pit(x, a.y + a.h * 0.61, w, 0.4, WARM, step(1, 620, 700)) +
      fade(
        step(2),
        digits(cx - size * 1.8, ey, '0.6', size, (i) => (i === 2 ? LIT : null)) +
          sign(cx, ey, '>', size) +
          digits(cx + size * 1.8, ey, '0.4', size, (i) => (i === 2 ? WARM : null)),
      )
    )
  if (book === 0 && page === 1) {
    const big = Math.min(66, a.h * 0.155, a.w * 0.16)
    const [y1, y2] = [a.y + a.h * 0.7, a.y + a.h * 0.9]
    const left = cx + big * 0.1
    const row = (y: number, text: string, colour: string): string => {
      // The two line up at their points.
      const all = [...text].reduce((s, c) => s + (c === '.' ? 0.34 : 0.64) * big, 0)
      return digits(left - big * 1.3 + all / 2, y, text, big, (i) => (i === 2 ? colour : null))
    }
    return (
      pit(x, a.y + a.h * 0.26, w, 0.6, LIT, 1, false) +
      pit(x, a.y + a.h * 0.5, w, 0.58, WARM, step(0, 0, 700), false) +
      fade(step(1), row(y1, '0.6', LIT)) +
      fade(step(1), row(y2, '0.58', WARM))
    )
  }
  if (book === 0 && page === 2) {
    const big = Math.min(92, a.h * 0.24, a.w / 6.1)
    const y = a.y + a.h * 0.36
    const k = step(0)
    const [one, two] = [cx - big * 1.62, cx + big * 1.62]
    const lit = step(1) > 0.5
    return (
      digits(one, y, '0.60', big, (i) => (i > 1 && lit ? LIT : null)) +
      (k < 1
        ? box(one + big * 0.45, y - big * 0.62, big * 0.7, big * 1.24, 8, {
            fill: '#d9f0ea',
            w: 0,
            more: `opacity="${(1 - k).toFixed(2)}"`,
          })
        : '') +
      digits(two, y, '0.58', big, (i) => (i > 1 && lit ? WARM : null)) +
      fade(step(2), sign(cx, y, '>', big * 0.7, TERM)) +
      fade(
        step(2),
        sign(cx - big * 0.95, y + big * 1.55, '60', big * 0.8, LIT) +
          sign(cx, y + big * 1.55, '>', big * 0.7, TERM) +
          sign(cx + big * 0.95, y + big * 1.55, '58', big * 0.8, WARM),
      )
    )
  }
  if (page === 3 || (book === 1 && page === 2)) {
    // Marks in a row: the middle one is looked at, and half of the rest is forgotten.
    const counts = book === 0 ? [3] : [7, 3, 1]
    const gap = Math.min(book === 0 ? 120 : 54, a.w / (book === 0 ? 3.4 : 8.8))
    const r = gap * (book === 0 ? 0.3 : 0.36)
    const flag = (fx: number, fy: number, colour: string, k: number): string =>
      fade(
        k,
        path(`M${f(fx)} ${f(fy + r * 1.4)}V${f(fy - r * 1.8)}`, { w: 5 }) +
          path(
            `M${f(fx)} ${f(fy - r * 1.8)}l${f(r * 1.5)} ${f(r * 0.6)}l${f(-r * 1.5)} ${f(r * 0.6)}Z`,
            { fill: colour, w: 4 },
          ),
      )
    if (book === 0) {
      const y = a.y + a.h * 0.46
      return (
        box(cx - gap * 1.7, y + r * 1.2, gap * 3.4, 26, 6, { fill: '#f6dfa6', w: 4 }) +
        [-1, 0, 1]
          .map((i) =>
            flag(
              cx + i * gap,
              y,
              i === 0 ? '#ffd23f' : '#b9c9d8',
              i === -1 ? 1 - 0.75 * step(1) : 1,
            ),
          )
          .join('') +
        fade(step(0), oval(cx + 6, y - r * 0.4, r * 2.1, r * 2.5, { ink: TERM, w: 5 })) +
        fade(
          step(1),
          path(
            `M${f(cx - gap - r)} ${f(y - r * 1.4)}l${f(r * 2.4)} ${f(r * 2.4)}m0 ${f(-r * 2.4)}l${f(-r * 2.4)} ${f(r * 2.4)}`,
            { ink: TERM, w: 6 },
          ),
        )
      )
    }
    return counts
      .map((n, row) => {
        const y = a.y + a.h * (0.2 + row * 0.3)
        const from = row === 0 ? 0 : row === 1 ? 4 : 4
        const marks = Array.from({ length: n }, (_, i) => {
          const at = cx + (from + i - 2.5) * gap
          const mid = i === (n - 1) / 2
          return oval(at, y, r, r, { fill: mid ? '#ffd23f' : '#cfe0ea', w: 4 })
        }).join('')
        return fade(
          row === 0 ? 1 : step(row - 1),
          marks + sign(cx - gap * 3.6, y, String(n), size * 0.9, TERM),
        )
      })
      .join('')
  }
  if (page === 0) {
    const y = a.y + a.h * 0.5
    const to = (v: number): number => a.x + a.w * (0.1 + ((v - 0.55) / 0.12) * 0.8)
    let ticks = ''
    for (let i = 0; i <= 12; i++) ticks += `M${f(to(0.55 + i / 100))} ${f(y - 9)}v18`
    const mark = (v: number, text: string, colour: string, k: number, up: number): string =>
      fade(
        k,
        path(`M${f(to(v))} ${f(y)}V${f(y - up)}`, { ink: colour, w: 5 }) +
          oval(to(v), y, 9, 9, { fill: colour, w: 4 }) +
          box(to(v) - 40, y - up - 38, 80, 40, 9, { fill: '#fffaf0', ink: colour, w: 4 }) +
          sign(to(v), y - up - 18, text, 27, colour),
      )
    return (
      path(`M${f(a.x + a.w * 0.06)} ${f(y)}H${f(a.x + a.w * 0.94)}`, { w: 5 }) +
      path(ticks, { w: 3 }) +
      mark(0.58, '0.58', WARM, step(0), 38) +
      mark(0.64, '0.64', WARM, step(0), 38) +
      mark(0.6, '0.6', LIT, 1, 92) +
      fade(step(1), sign(cx, ey - size * 0.4, '0.58 < 0.6 < 0.64', size * 0.92, TERM))
    )
  }
  // From 0.5 to 0.6, made bigger.
  const [y1, y2] = [a.y + a.h * 0.24, a.y + a.h * 0.68]
  const [lx, lw] = [a.x + a.w * 0.09, a.w * 0.82]
  const rule = (y: number, names: (i: number) => string, k = 1, size2 = 22): string => {
    let ticks = ''
    let words = ''
    for (let i = 0; i <= 10; i++) {
      const tx = lx + (lw * i) / 10
      ticks += `M${f(tx)} ${f(y - (names(i) ? 13 : 8))}v${names(i) ? '26' : '16'}`
      words += names(i) ? sign(tx, y + 30, names(i), size2) : ''
    }
    return fade(
      k,
      path(`M${f(lx - 8)} ${f(y)}H${f(lx + lw + 8)}`, { w: 5 }) + path(ticks, { w: 3.5 }) + words,
    )
  }
  const k = step(0)
  const seen = Math.round(9 * step(1, 620, 900))
  let dots = ''
  for (let i = 1; i <= seen; i++) dots += oval(lx + (lw * i) / 10, y2, 7, 7, { fill: LIT, w: 3 })
  return (
    rule(
      y1,
      (i) => (i === 0 ? '0' : i === 10 ? '1' : i === 5 ? '0.5' : i === 6 ? '0.6' : ''),
      1,
      20,
    ) +
    box(lx + lw * 0.5, y1 - 18, lw * 0.1, 36, 6, { ink: WARM, w: 5 }) +
    fade(
      k,
      path(
        `M${f(lx + lw * 0.5)} ${f(y1 + 48)}L${f(lx)} ${f(y2 - 24)}M${f(lx + lw * 0.6)} ${f(y1 + 48)}L${f(lx + lw)} ${f(y2 - 24)}`,
        { ink: WARM, w: 3.5, more: 'stroke-dasharray="8 8"' },
      ),
    ) +
    rule(y2, (i) => (i === 0 ? '0.5' : i === 10 ? '0.6' : ''), k, 24) +
    fade(k, dots) +
    fade(
      step(2, 760),
      sign(lx + lw * 0.1, y2 - 28, '0.51', Math.min(20, lw * 0.056), LIT) +
        sign(lx + lw * 0.25, y2 - 28, '0.52', Math.min(20, lw * 0.056), LIT),
    )
  )
}
