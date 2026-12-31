// Rope and Tailor's lessons: a caterpillar who eats its way along foot rulers and leaves (specs/stalls/w04-rope-and-tailor.md RO-22,
// RO-23), in lengths that no order has (RO-24).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { at, fade, fitted, n, text, wide } from './ink.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const range = (many: number): number[] => Array.from({ length: many }, (_, i) => i)
const BLUE = '#0d4475'
const BIG = ['#e6f3fc', '#a9d4f2'] as const
const LEAF = '#8fce7c'

/** A caterpillar with its nose at 0, 0, so many units long; it stretches and gathers itself as it goes. */
function caterpillar(long: number, hump = 0): string {
  const r = long / 7.4
  let s = ''
  for (let i = 5; i >= 0; i--) {
    const up = Math.sin(((i + 0.5) / 6) * Math.PI) * hump * r * 1.6
    const x = -r * 1.1 - i * r * 1.12
    s +=
      path(
        `M${n(x - r * 0.3)} ${n(-r * 0.4)}v${n(r * 0.55)}M${n(x + r * 0.3)} ${n(-r * 0.4)}v${n(r * 0.55)}`,
        { w: r * 0.26 },
      ) +
      oval(x, -r * 1.05 - up, r * 0.92, r * 0.92, {
        fill: i % 2 ? '#7cc25a' : '#b8e07a',
        ink: '#2f5a23',
        w: r * 0.18,
      })
  }
  const [hx, hy] = [-r * 0.9, -r * 1.35]
  return (
    path(
      `M${n(hx - r * 0.35)} ${n(hy - r * 0.8)}q${n(-r * 0.3)} ${n(-r * 0.8)} ${n(-r * 0.7)} ${n(-r * 0.8)}M${n(hx + r * 0.3)} ${n(hy - r * 0.8)}q${n(r * 0.1)} ${n(-r * 0.8)} ${n(r * 0.6)} ${n(-r * 0.85)}`,
      { w: r * 0.2 },
    ) +
    s +
    oval(hx, hy, r * 1.12, r * 1.08, { fill: '#ffd84d', ink: '#6b4a05', w: r * 0.18 }) +
    oval(hx - r * 0.18, hy - r * 0.15, r * 0.15, r * 0.22, { fill: INK, w: 0 }) +
    oval(hx + r * 0.5, hy - r * 0.15, r * 0.15, r * 0.22, { fill: INK, w: 0 }) +
    path(`M${n(hx - r * 0.12)} ${n(hy + r * 0.35)}q${n(r * 0.3)} ${n(r * 0.32)} ${n(r * 0.6)} 0`, {
      w: r * 0.14,
    }) +
    oval(hx - r * 0.55, hy + r * 0.28, r * 0.2, r * 0.13, { fill: '#f29b7a', w: 0 })
  )
}
const leaf = (k: number): string =>
  at(
    0,
    0,
    path('M0 0Q-4 -26 22 -34Q32 -10 0 0Z', { fill: LEAF, ink: '#2f5a23', w: 3 }) +
      path('M0 0Q10 -14 18 -28', { ink: '#2f5a23', w: 2.4 }),
    k,
  )

/** A big unit's ruler. */
const big = (x: number, y: number, w: number, h: number, name: string, i = 0): string =>
  box(x, y, w, h, 5, { fill: BIG[i % 2] ?? '', ink: '#1f5583', w: 3 }) +
  text(x + w / 2, y + h / 2, fitted(name, h * 0.6, w - 8), name, BLUE)
/** Inches in a row, each one a block of its own; the lit ones come up one by one. */
function inches(
  x: number,
  y: number,
  u: number,
  h: number,
  many: number,
  k: (i: number) => number,
  every: number,
  extra = Infinity,
): string {
  return range(many)
    .map((i) => {
      const name = i + 1 === many || ((i + 1) % every === 0 && (every === 1 || i + 2 < many))
      return fade(
        k(i),
        box(x + i * u, y, u, h, 2, {
          fill: i >= extra ? '#ffd98a' : i % 2 ? '#fbe08c' : '#fff3c4',
          ink: '#8a6114',
          w: 2.4,
        }) +
          (name
            ? text(
                x + (i + 0.5) * u,
                y + h + 15,
                fitted(String(i + 1), 21, u * (every > 1 ? 3 : 1), 14),
                String(i + 1),
                '#4f3606',
              )
            : ''),
      )
    })
    .join('')
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const [cx, left, foot] = [a.x + a.w / 2, a.x + 14, a.y + a.h]
  const w = a.w - 28
  const size = clamp(Math.min(a.w * 0.066, a.h * 0.11), 18, 34)

  if (book === 0) {
    const [feet, extra] = [page === 0 ? 1 : 2, page === 2 ? 1 : 0]
    const all = feet * 12 + extra
    const u = (page === 0 ? Math.min(w, a.h * 1.7) : w) / all
    const x = cx - (u * all) / 2
    const h = clamp(a.h * 0.15, 28, 84)
    const long = u * all
    const cat = Math.min(a.h * 0.42, long * 0.34)
    const top = a.y + (a.h - h * 2 - 26 - cat * 0.42 - (page ? size * 1.6 : 0)) / 2 + cat * 0.42
    const gone = calm ? 1 : clamp((t - 300) / 1900, 0, 1)
    const lit = (i: number): number => clamp(gone * all - i, 0, 1)
    const nose = x + cat + (long - cat) * gone
    const y2 = top + h + 5
    let s = range(feet)
      .map((i) => big(x + i * 12 * u, top, 12 * u, h, '1 foot', i))
      .join('')
    if (extra)
      s += fade(lit(24), box(x + 24 * u, top, u, h, 4, { fill: '#ffd98a', ink: '#8a5208', w: 3 }))
    s += inches(x, y2, u, h, all, lit, page === 0 ? 1 : 6, 24)
    s += at(nose, top - 2, caterpillar(cat, calm ? 0.4 : Math.abs(Math.sin(gone * 22))))
    s += at(x + long - 4, top - 2, leaf(clamp(cat / 90, 0.6, 1.2) * (1 - gone * 0.55)))
    if (page) {
      const sum = page === 1 ? '2 × 12 = 24 inches' : '24 + 1 = 25 inches'
      s += fade(
        step(3),
        text(cx, y2 + h + 26 + size * 0.95, fitted(sum, size * 1.15, w), sum, TERM),
      )
    } else
      s += fade(
        step(3),
        text(
          cx,
          Math.min(foot - 14, y2 + h + 26 + size * 0.7),
          fitted('12 inches', size, w),
          '12 inches',
          TERM,
        ),
      )
    return s
  }

  if (page === 0) {
    // All three to one scale.
    const h = clamp(a.h * 0.14, 26, 54)
    const gap = clamp(a.h * 0.11, 16, 46)
    const y0 = a.y + (a.h - 3 * h - 2 * gap) / 2
    const u = w / 36
    const ts = clamp(size, 17, 28)
    return (
      fade(step(0), big(left, y0, w, h, '1 yard')) +
      fade(
        step(1),
        range(3)
          .map((i) => big(left + i * 12 * u, y0 + h + gap, 12 * u, h, '1 foot', i))
          .join(''),
      ) +
      fade(
        step(2),
        range(36)
          .map((i) =>
            box(left + i * u, y0 + 2 * (h + gap), u, h, 1.5, {
              fill: i % 2 ? '#fbe08c' : '#fff3c4',
              ink: '#8a6114',
              w: 1.8,
            }),
          )
          .join('') +
          text(cx, y0 + 3 * h + 2 * gap + ts * 0.8, ts * 0.86, '36 of 1 inch each', '#4f3606'),
      )
    )
  }
  if (page === 1) {
    const cols = [1, 2, 7]
    const head = Math.max(wide('inches', size), wide('feet', size)) + 26
    const cw = Math.min((w - head - size * 3) / 3, size * 4)
    const h = clamp(a.h * 0.22, 40, 74)
    const x = cx - (head + 3 * cw + size * 2.4) / 2
    const y = a.y + (a.h - 2 * h) / 2
    const cell = (i: number, row: number, t0: string, ink: string): string =>
      box(x + head + i * cw, y + row * h, cw, h, 0, { fill: row ? '#fff3c4' : '#e6f3fc', w: 2.6 }) +
      text(x + head + (i + 0.5) * cw, y + (row + 0.5) * h, size * 1.2, t0, ink)
    return (
      box(x, y, head, h, 0, { fill: '#cfe6f7', w: 2.6 }) +
      box(x, y + h, head, h, 0, { fill: '#f9dc86', w: 2.6 }) +
      text(x + head / 2, y + h / 2, size, 'feet', BLUE) +
      text(x + head / 2, y + h * 1.5, size, 'inches', '#4f3606') +
      cols
        .map(
          (f, i) =>
            cell(i, 0, String(f), BLUE) +
            cell(i, 1, '', INK) +
            fade(step(i), cell(i, 1, String(f * 12), '#4f3606')),
        )
        .join('') +
      fade(
        step(3),
        path(
          `M${n(x + head + 3 * cw + 8)} ${n(y + h * 0.5)}q22 ${n(h * 0.5)} 0 ${n(h)}l1 -12m-1 12l12 -4`,
          { ink: TERM, w: 4 },
        ) + text(x + head + 3 * cw + size * 1.9, y + h, size, '× 12', TERM),
      )
    )
  }
  const h = clamp(a.h * 0.17, 30, 62)
  const y = a.y + a.h * 0.24
  const u = w / 100
  const low = y + h + clamp(a.h * 0.06, 8, 22)
  let marks = ''
  for (let i = 0; i <= 100; i += 1)
    marks += `M${n(left + i * u)} ${n(low)}v${n(h * (i % 10 ? (i % 5 ? 0.26 : 0.4) : 0.56))}`
  const sum = '3 × 100 = 300 centimeters'
  return (
    big(left, y, w, h, '1 meter') +
    fade(
      step(1),
      box(left - 2, low, w + 4, h, 4, { fill: '#ffd9e6', ink: '#7d1f45', w: 3 }) +
        path(marks, { ink: '#7d1f45', w: Math.max(0.9, u * 0.26) }) +
        [20, 40, 60, 80]
          .map((v) =>
            text(left + v * u, low + h * 0.77, clamp(h * 0.36, 14, 20), String(v), '#7d1f45'),
          )
          .join('') +
        text(
          cx,
          low + h + size * 0.8,
          fitted('100 centimeters', size * 0.86, w),
          '100 centimeters',
          '#7d1f45',
        ),
    ) +
    fade(step(3), text(cx, low + h + size * 2.5, fitted(sum, size * 1.05, w), sum, TERM))
  )
}
