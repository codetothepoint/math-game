// Festival Planner's lessons (specs/stalls/w04-festival-planner.md FV-23, FV-24): a train whose cars are as long as they take, a clock,
// and what a thousand small ones make. No round has these numbers.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, frac, LIT, TERM, WARM } from '../shop/look.ts'
import { at } from './critter.ts'
import { goodOf } from './goods.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : `<g opacity="${n(Math.min(1, k))}">${inner}</g>`
const HOUR = '#2f82c4'
const wheels = (xs: readonly number[], y: number, r: number): string =>
  xs
    .map(
      (x) =>
        oval(x, y, r, r, { fill: '#fbc231', w: 3.4 }) +
        oval(x, y, r * 0.3, r * 0.3, { fill: INK, w: 0 }),
    )
    .join('')
/** A car so many minutes long, each of them to be seen. */
function car(
  x: number,
  y: number,
  minutes: number,
  u: number,
  h: number,
  fill: string,
  label: string,
  size: number,
): string {
  const w = minutes * u
  let marks = ''
  for (let i = 1; i < minutes; i++)
    marks += `M${n(x + i * u)} ${n(y)}v${n(i % 10 ? -h * 0.13 : -h * 0.26)}`
  const r = Math.min(h * 0.16, w * 0.14)
  return (
    wheels(w > h * 1.6 ? [x + r * 2, x + w - r * 2] : [x + w / 2], y + r * 0.7, r) +
    box(x + 1.5, y - h, w - 3, h, 7, { fill, w: 3.6 }) +
    path(marks, { ink: 'rgba(255,255,255,.85)', w: Math.max(1.4, u * 0.28) }) +
    (widthOf(label, size, 700) < w - 6
      ? word(x + w / 2, y - h * 0.52 + size * 0.2, size, label, '#fff')
      : '')
  )
}
/** The engine, its back at x, facing right. */
const engine = (x: number, y: number, h: number): string => {
  const k = h / 70
  return at(
    x,
    y,
    wheels([22, 58, 80], 8, 11) +
      path('M4 0V-70H40V-44H78Q92 -44 92 -30V0Z', { fill: '#d9402f', w: 3.8 / k }) +
      box(11, -61, 21, 22, 4, { fill: '#cdeefb', w: 3 / k }) +
      path('M66 -44V-62H60V-70H82V-62H76V-44Z', { fill: '#3b3358', w: 3.4 / k }) +
      oval(92, -22, 5, 7, { fill: '#ffe27a', w: 2.8 / k }) +
      path('M-6 -10H4', { w: 7 / k }) +
      at(
        66,
        -76,
        oval(4, -4, 8, 7, { fill: '#fff', ink: '#b9c7cf', w: 2.6 }) +
          oval(-8, -14, 6, 5, { fill: '#fff', ink: '#b9c7cf', w: 2.4 }),
      ),
    k,
  )
}
/** A bracket over or under a stretch, with what it is. */
const span = (
  x0: number,
  x1: number,
  y: number,
  text: string,
  size: number,
  fill: string,
  under = false,
): string => {
  const d = under ? 1 : -1
  return (
    path(`M${n(x0 + 2)} ${n(y - d * 7)}V${n(y)}H${n(x1 - 2)}V${n(y - d * 7)}`, {
      ink: fill,
      w: 4,
    }) + word((x0 + x1) / 2, under ? y + size * 1.12 : y - size * 0.45, size, text, fill)
  )
}
/** A clock's face. `parts`: how much of it is colored, in minutes from the top. */
export function face(
  x: number,
  y: number,
  r: number,
  hour: number,
  minute: number,
  inside = '',
  names = true,
): string {
  let marks = ''
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const long = i % 3 ? 0.86 : 0.8
    marks += `M${n(x + Math.sin(a) * r * long)} ${n(y - Math.cos(a) * r * long)}L${n(x + Math.sin(a) * r * 0.93)} ${n(y - Math.cos(a) * r * 0.93)}`
  }
  const hand = (turn: number, long: number, w: number): string =>
    path(
      `M${n(x)} ${n(y)}L${n(x + Math.sin(turn * Math.PI * 2) * r * long)} ${n(y - Math.cos(turn * Math.PI * 2) * r * long)}`,
      { w },
    )
  return (
    oval(x, y, r, r, { fill: '#fffdf4', w: Math.max(3, r * 0.07) }) +
    inside +
    path(marks, { w: Math.max(2, r * 0.045) }) +
    (names
      ? [12, 3, 6, 9]
          .map((h, i) =>
            word(
              x + ([0, 0.62, 0, -0.62][i] ?? 0) * r,
              y + ([-0.55, 0.12, 0.76, 0.12][i] ?? 0) * r,
              r * 0.27,
              String(h),
            ),
          )
          .join('')
      : '') +
    hand((hour + minute / 60) / 12, 0.45, Math.max(4, r * 0.1)) +
    hand(minute / 60, 0.72, Math.max(3, r * 0.07)) +
    oval(x, y, r * 0.08, r * 0.08, { fill: '#e4573d', w: 2.4 })
  )
}
/** A slice of a face, from one minute to another. */
const slice = (x: number, y: number, r: number, from: number, to: number, fill: string): string => {
  if (to - from >= 59.99) return oval(x, y, r, r, { fill, w: 0 })
  const p = (m: number): string =>
    `${n(x + Math.sin((m / 30) * Math.PI) * r)} ${n(y - Math.cos((m / 30) * Math.PI) * r)}`
  return to <= from
    ? ''
    : path(`M${n(x)} ${n(y)}L${p(from)}A${n(r)} ${n(r)} 0 ${to - from > 30 ? 1 : 0} 1 ${p(to)}Z`, {
        fill,
        w: 0,
      })
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = clamp(Math.min(a.w * 0.05, a.h * 0.115), 16, 30)
  const h = clamp(Math.min(a.h * 0.3, a.w * 0.16), 44, 100)
  const nose = h * 1.36

  if (book === 0 && page === 0) {
    const u = Math.min((a.w - nose - 8) / 70, 9)
    const x = cx - (70 * u + nose) / 2
    const y = a.y + a.h * 0.56
    return (
      car(x, y, 60, u, h, HOUR, '60 minutes', size) +
      car(x + 60 * u, y, 10, u, h, WARM, '10', size * 0.9) +
      engine(x + 70 * u + 6, y, h) +
      fade(step(0), span(x, x + 60 * u, y - h - 9, '1 hour', size, HOUR)) +
      fade(step(1), span(x + 60 * u, x + 70 * u, y - h - 9, '10 minutes', size, '#c23b6b')) +
      fade(
        step(2),
        span(x, x + 70 * u, y + h * 0.36 + 10, '60 + 10 = 70 minutes', size * 1.1, INK, true),
      )
    )
  }
  if (book === 0 && page === 1) {
    const u = Math.min((a.w - nose - 8) / 95, 7)
    const x = cx - (95 * u + nose) / 2
    const y = a.y + a.h * 0.56
    const come = (1 - step(1, 620, 520)) * 40
    return (
      car(x, y, 70, u, h, HOUR, '70 minutes', size) +
      engine(x + 95 * u + 6, y, h) +
      fade(step(1), car(x + 70 * u, y - come, 25, u, h, WARM, '25', size)) +
      fade(
        step(2),
        span(x, x + 95 * u, y + h * 0.36 + 10, '70 + 25 = 95 minutes', size * 1.1, INK, true),
      )
    )
  }
  if ((book === 0 && page === 2) || (book === 1 && page === 2)) {
    const side = a.w > a.h * 1.35
    const r = Math.min(a.h * (side ? 0.44 : 0.32), a.w * (side ? 0.26 : 0.34))
    // What is written under it.
    const text = size * (book ? 3.6 : 5.6)
    const x = side ? cx - r * 1.35 : cx
    const y = side ? a.y + a.h / 2 : a.y + Math.max(8, (a.h - 2 * r - text) / 2) + r
    if (book === 0) {
      // Once round, and 35 more.
      const m = calm ? 95 : 95 * clamp((t - 450) / 1500, 0, 1)
      const once = slice(x, y, r * 0.95, 0, Math.min(m, 60), '#bfe0f7')
      const more = slice(x, y, r * 0.95, 0, Math.max(0, m - 60), '#f9b9cd')
      const tx = side ? x + r + 26 : a.x + a.w / 2 - Math.min(a.w * 0.45, size * 6.4)
      const row = size * 1.55
      const y0 = side ? y - row * 1.05 : y + r + 14 + size
      const line = (i: number, time: string, text: string, fill: string): string =>
        fade(
          step(i, 700),
          `<text x="${n(tx)}" y="${n(y0 + i * row)}" font-size="${n(size * 1.1)}" fill="${INK}">${time}</text><text x="${n(tx + size * 3)}" y="${n(y0 + i * row)}" font-size="${n(size)}" fill="${fill}">${text}</text>`,
        )
      return (
        face(x, y, r, 2 + m / 60, m % 60, once + more) +
        line(0, '2:00', 'the start', '#6a5f70') +
        line(1, '3:00', '1 hour later', HOUR) +
        line(2, '3:35', '35 minutes more', '#c23b6b')
      )
    }
    const parts = [0, 1, 2]
    const tx = side ? x + r + 40 : cx
    const ty = side ? y : y + r + 14 + size * 1.5
    return (
      face(
        x,
        y,
        r,
        12,
        45,
        parts
          .map((i) =>
            fade(
              step(i),
              slice(
                x,
                y,
                r * 0.95,
                i * 15,
                i * 15 + 15,
                ['#c6ebe4', '#9fd9ce', '#bfe7df'][i] ?? '',
              ),
            ),
          )
          .join(''),
        false,
      ) +
      parts
        .map((i) =>
          fade(
            step(i),
            word(
              x + ([0.66, 0.24, -0.62][i] ?? 0) * r,
              y + ([-0.1, 0.78, 0.3][i] ?? 0) * r,
              size,
              String(15 * (i + 1)),
              '#0f5b52',
            ),
          ),
        )
        .join('') +
      fade(
        step(3),
        frac(side ? tx : tx - size * 3.2, ty, [3, 4], size * 1.15, LIT) +
          `<text x="${n(side ? tx + size * 1.2 : tx - size * 2)}" y="${n(ty + size * 0.4)}" font-size="${n(size * 1.1)}" fill="${INK}">= 45 minutes</text>`,
      )
    )
  }
  if (page === 0) {
    const w = Math.min(a.w * 0.84, a.h * 2.2)
    const x = cx - w / 2
    const y = a.y + a.h * 0.68
    const at1 = (m: number): number => x + (w * m) / 95
    const high = Math.min(a.h * 0.42, w * 0.2)
    const jump = (from: number, to: number, k: number, fill: string, text: string): string => {
      const [x0, x1] = [at1(from), at1(to)]
      return fade(
        k,
        path(
          `M${n(x0)} ${n(y - 8)}Q${n((x0 + x1) / 2)} ${n(y - high * 1.7)} ${n(x1 - 4)} ${n(y - 13)}`,
          { ink: fill, w: 5 },
        ) +
          arrow(x1 - 9, y - 23, x1 - 2, y - 10, fill, 5) +
          word((x0 + x1) / 2, y - high * 0.98 - size * 0.2, size, text, fill),
      )
    }
    return (
      path(
        `M${n(x - 10)} ${n(y)}H${n(x + w + 10)}M${n(at1(0))} ${n(y - 10)}v20M${n(at1(60))} ${n(y - 10)}v20M${n(at1(95))} ${n(y - 10)}v20`,
        { w: 5 },
      ) +
      word(at1(0), y + 14 + size * 1.1, size * 1.05, '2:00') +
      fade(step(1), word(at1(60), y + 14 + size * 1.1, size * 1.05, '3:00')) +
      fade(step(2), word(at1(95), y + 14 + size * 1.1, size * 1.05, '3:35')) +
      jump(0, 60, step(0), HOUR, '1 hour') +
      jump(60, 95, step(1), '#c23b6b', '35 minutes')
    )
  }
  // A thousand of each.
  const rows = [
    {
      big: goodOf('oat'),
      one: '1 kilogram',
      many: '1,000 grams',
      drop: path('M-13 5H8a6 6 0 0 0 0 -12H-9a4 4 0 0 0 0 8H7', { ink: '#5b7fae', w: 3 }),
      small: '1 gram: about one paper clip',
    },
    {
      big: goodOf('vase'),
      one: '1 liter',
      many: '1,000 milliliters',
      drop: path('M0 -13Q11 2 0 8Q-11 2 0 -13Z', { fill: '#ffe25a', w: 3 }),
      small: '1 milliliter: about 20 drops',
    },
  ]
  const high = a.h / 2
  const k = Math.min(high * 0.72, a.w * 0.2) / 100
  const w = Math.min(a.w, 100 * k + size * 17)
  const x0 = cx - w / 2
  return rows
    .map((q, i) => {
      const y = a.y + high * (i + 0.5)
      const tx = x0 + 112 * k + 12
      return fade(
        step(i),
        at(x0 + 50 * k, y + 44 * k, q.big, k) +
          `<text x="${n(tx)}" y="${n(y - size * 0.1)}" font-size="${n(size * 1.05)}" fill="${INK}">${q.one} = <tspan fill="${TERM}">${q.many}</tspan></text>` +
          at(tx + 14, y + size * 1.05, q.drop, 0.85) +
          `<text x="${n(tx + 34)}" y="${n(y + size * 1.3)}" font-size="${n(Math.max(14, size * 0.8))}" fill="#6a5f70">${q.small}</text>`,
      )
    })
    .join('')
}
