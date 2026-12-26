// Bulk Bins' lessons: a frog hops along a log in sevenths (specs/stalls/w04-bulk-bins.md BB-21, BB-22), and nobody wants oats.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { frac, LIT, sign, TERM, WARM } from '../shop/look.ts'

const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const f = (v: number): string => v.toFixed(1)
const D = 7

/** A log cut into sevenths, `on` of them lit. */
function log(x: number, y: number, w: number, on: number, colour = LIT, h = 34): string {
  const u = w / D
  let cuts = ''
  for (let i = 1; i < D; i++) cuts += `M${f(x + i * u)} ${f(y + 3)}v${f(h - 6)}`
  return (
    box(x - 5, y, w + 10, h, 12, { fill: '#b9854f', w: 4 }) +
    (on > 0 ? box(x, y + 3, u * on, h - 6, 3, { fill: colour, w: 0 }) : '') +
    path(cuts, { ink: 'rgba(60,30,10,.75)', w: 3 }) +
    oval(x + w + 3, y + h / 2, 7, h / 2 - 1, { fill: '#e8c795', w: 4 })
  )
}
/** The frog, sitting on x, y. */
const frog = (x: number, y: number, k: number, up: boolean): string =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(2)})">` +
  path(up ? 'M-14 -8L-30 6M14 -8L-4 8' : 'M-16 -10Q-32 -10 -26 0H-10M16 -10Q32 -10 26 0H10', {
    w: 9,
  }) +
  path(up ? 'M-14 -8L-30 6M14 -8L-4 8' : 'M-16 -10Q-32 -10 -26 0H-10M16 -10Q32 -10 26 0H10', {
    ink: '#6fbb63',
    w: 3.5,
  }) +
  oval(0, -14, 20, 14, { fill: '#6fbb63', w: 4 }) +
  oval(-9, -28, 8, 8, { fill: '#fff', w: 3.5 }) +
  oval(9, -28, 8, 8, { fill: '#fff', w: 3.5 }) +
  oval(-7, -27, 3, 4, { fill: INK, w: 0 }) +
  oval(11, -27, 3, 4, { fill: INK, w: 0 }) +
  path('M-9 -11q9 7 18 0', { w: 3.5 }) +
  '</g>'
/** So many hops of `n` parts from the log's start: `t` counts the hops made. */
function hops(
  x: number,
  y: number,
  u: number,
  count: number,
  n: number,
  t: number,
  colour: string,
  names = true,
): string {
  const high = Math.min(58, u * n * 0.62 + 12)
  let s = ''
  for (let i = 0; i < Math.min(count, Math.ceil(t)); i++) {
    const [a, b] = [x + i * n * u, x + (i + 1) * n * u]
    s += path(`M${f(a)} ${f(y - 3)}Q${f((a + b) / 2)} ${f(y - high * 2)} ${f(b)} ${f(y - 3)}`, {
      ink: colour,
      w: 4,
      more: 'stroke-dasharray="4 9"',
    })
    if (names && t >= i + 1) s += sign((a + b) / 2, y - high - 13, String(i + 1), 21, colour)
  }
  const done = Math.min(count, t)
  const part = done - Math.floor(done)
  return (
    s +
    frog(
      x + done * n * u,
      y - 2 - Math.sin(part * Math.PI) * high,
      Math.min(1, u / 34),
      part > 0.02 && part < 0.98,
    )
  )
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.min(36, a.h * 0.115, a.w * 0.085)
  const [x, w] = [a.x + a.w * 0.1, a.w * 0.78]
  const u = w / D
  const ey = a.y + a.h - size * 1.6
  const count = (n: number): number => {
    let done = 0
    for (let i = 0; i < n; i++) done += step(i, 520, 420)
    return done
  }
  if (book === 0 && page < 2) {
    const [n, k] = page === 0 ? [4, 1] : [3, 2]
    const colour = page === 0 ? LIT : WARM
    const y = a.y + a.h * 0.5
    const done = count(n)
    return (
      log(x, y, w, Math.min(n * k, done * k), colour) +
      hops(x, y, u, n, k, done, page === 0 ? '#0f6d61' : '#a8325e') +
      fade(
        step(n, 540),
        sign(cx - size * 3.3, ey, String(n), size * 1.35) +
          sign(cx - size * 2.1, ey, '×', size * 1.2) +
          frac(cx - size * 0.9, ey, [k, D], size, colour) +
          sign(cx + size * 0.7, ey, '=', size) +
          frac(cx + size * 2.2, ey, [n * k, D], size, TERM),
      )
    )
  }
  if (book === 0) {
    // Three logs end to end, 15 parts along them.
    const w3 = a.w * 0.86
    const x3 = a.x + a.w * 0.06
    const one = w3 / 3
    const y = a.y + a.h * 0.46
    const done = count(5)
    const on = done * 3
    return (
      [0, 1, 2]
        .map((i) =>
          log(x3 + i * one, y, one, Math.max(0, Math.min(D, on - i * D)), i === 2 ? WARM : LIT, 30),
        )
        .join('') +
      hops(x3, y, one / D, 5, 3, done, '#0f6d61') +
      fade(
        step(5, 540),
        sign(cx - size * 4.2, ey, '5', size * 1.35) +
          sign(cx - size * 3.1, ey, '×', size * 1.2) +
          frac(cx - size * 2, ey, [3, D], size, LIT) +
          sign(cx - size * 0.6, ey, '=', size) +
          frac(cx + size * 0.9, ey, [15, D], size, LIT) +
          sign(cx + size * 2.3, ey, '=', size) +
          sign(cx + size * 3.4, ey, '2', size * 1.35, TERM) +
          frac(cx + size * 4.4, ey, [1, D], size, TERM),
      )
    )
  }
  if (page === 0) {
    const s = Math.min(58, a.h * 0.2, a.w * 0.12)
    const y = a.y + a.h * 0.46
    const k = step(0)
    const ringed = (rx: number, ry: number, colour: string, wide = 0.5): string =>
      box(rx - s * wide, ry - s * 0.56, s * wide * 2, s * 1.12, 10, {
        fill: '#fff6dc',
        ink: colour,
        w: 4,
      })
    return (
      fade(
        k,
        ringed(cx - s * 2.6, y, LIT, 0.55) +
          ringed(cx - s * 0.55, y - s * 0.66, LIT) +
          ringed(cx + s * 2.2, y - s * 0.66, LIT),
      ) +
      fade(
        step(1),
        ringed(cx - s * 0.55, y + s * 0.66, WARM) + ringed(cx + s * 2.2, y + s * 0.66, WARM),
      ) +
      sign(cx - s * 2.6, y, '3', s * 1.2, LIT) +
      sign(cx - s * 1.6, y, '×', s) +
      frac(cx - s * 0.55, y, [2, D], s) +
      sign(cx + s * 0.85, y, '=', s * 0.9) +
      frac(cx + s * 2.2, y, [6, D], s)
    )
  }
  if (page === 1) {
    const y = a.y + a.h * 0.3
    const [y1, y2] = [a.y + a.h * 0.6, a.y + a.h * 0.84]
    return (
      [0, 1, 2]
        .map((i) =>
          fade(
            step(i),
            box(x + i * 2 * u, y, u * 2, 34, 6, { fill: [LIT, WARM, '#8d63c9'][i] ?? '', w: 4 }) +
              path(`M${f(x + (i * 2 + 1) * u)} ${f(y + 3)}v28`, { ink: 'rgba(0,0,0,.4)', w: 3 }),
          ),
        )
        .join('') +
      [0, 1, 2]
        .map((i) =>
          fade(
            step(i),
            frac(cx + (i - 1) * size * 2.6, y1, [2, D], size, [LIT, WARM, '#8d63c9'][i]) +
              (i ? sign(cx + (i - 1.5) * size * 2.6, y1, '+', size) : ''),
          ),
        )
        .join('') +
      fade(
        step(3),
        sign(cx - size * 1.5, y2, '3', size * 1.35, TERM) +
          sign(cx - size * 0.4, y2, '×', size * 1.2) +
          frac(cx + size * 0.8, y2, [2, D], size, TERM),
      )
    )
  }
  const y = a.y + a.h * 0.34
  const n = Math.min(6, Math.floor(count(6) + 0.02))
  let ones = ''
  for (let i = 0; i < n; i++)
    ones += frac(x + (i + 0.5) * u, y + 72, [1, D], Math.min(22, u * 0.5), LIT)
  return (
    log(x, y, w, n) +
    ones +
    fade(
      step(6, 520),
      frac(cx - size * 2.9, ey, [6, D], size, TERM) +
        sign(cx - size * 1.2, ey, '=', size) +
        sign(cx + size * 0.1, ey, '6', size * 1.35) +
        sign(cx + size * 1.3, ey, '×', size * 1.2) +
        frac(cx + size * 2.5, ey, [1, D], size, LIT),
    )
  )
}
