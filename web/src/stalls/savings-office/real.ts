// The three pictures of "For real?" (specs/stalls/w09-savings-office.md SO-32), as SVG text, each 258 by 150.
import { MEANS } from '../shop/hollow.ts'
import { box, dot, f, path, put, text } from '../shop/pen.ts'
import { GOLD, INK } from '../shop/world-09.ts'

/** A bank card, and a month in which every day has something added to it. */
function daily(): string {
  let s = box(0, 0, 258, 150, 0, { fill: '#cfe0e6' }) + box(0, 122, 258, 28, 0, { fill: '#b08a6c' })
  const month =
    box(-52, -46, 104, 94, 6, { fill: '#fff', ink: INK, w: 2.4 }) +
    path('M-51 -28V-39q0 -6 6 -6H45q6 0 6 6V-28z', { fill: MEANS.every }) +
    path('M-28 -51v11M28 -51v11', { ink: INK, w: 4 })
  let days = ''
  for (let i = 0; i < 28; i++) {
    const [x, y] = [-42 + (i % 7) * 14, -17 + Math.floor(i / 7) * 17]
    // Each a little more than the one before.
    const r = 2.6 + i * 0.13
    days += dot(x, y, r, { fill: GOLD, ink: '#7a4d0b', w: 1.2 })
  }
  s += put(184, 72, 1, month + days, 3)
  s += put(
    76,
    84,
    1,
    box(-52, -31, 108, 68, 8, { fill: 'rgba(40,25,50,.25)' }) +
      box(-54, -34, 108, 68, 8, { fill: '#4f7388', ink: INK, w: 2.6 }) +
      path('M-54 -18H54V-6H-54z', { fill: INK }) +
      box(-42, 4, 20, 15, 3, { fill: GOLD, ink: '#7a4d0b', w: 1.6 }) +
      path('M-42 11h20M-32 4v15', { ink: '#7a4d0b', w: 1.2 }) +
      path('M-10 8H40M-10 18H18', { ink: 'rgba(255,255,255,.75)', w: 4 }),
    -8,
  )
  return s
}
/** Thirteen stacks, each 2% higher than the last, and what twelve times the first step would have been. */
function months(): string {
  let s = box(0, 0, 258, 150, 0, { fill: '#2c5061' })
  const [base, u] = [132, 58]
  // Drawn from 60% of the start up, so that the steps can be seen.
  const high = (v: number): number => (v - 0.6) * u * 1.5
  for (let i = 0; i <= 12; i++) {
    const x = 14 + i * 17.8
    const v = 1.02 ** i
    const [h0, h] = [high(1), high(v)]
    s += box(x, base - h0, 14, h0, 1.5, { fill: '#2f8a83', ink: INK, w: 1.4 })
    if (i > 0) s += box(x, base - h, 14, h - h0, 1.5, { fill: '#d2603f', ink: INK, w: 1.4 })
  }
  const [a, b] = [base - high(1), base - high(1.02 ** 12)]
  return (
    s +
    path(`M8 ${String(base)}H250`, { ink: '#efe6d4', w: 2.6 }) +
    path(
      `M22 ${f(a - 12)}Q120 ${f(b - 30)} 218 ${f(b - 8)}M206 ${f(b - 16)}L218 ${f(b - 8)}L205 ${f(b - 2)}`,
      {
        ink: '#fffaf0',
        w: 3,
      },
    ) +
    text(104, 40, 26, '+ 27%', { fill: '#f4bd4e' })
  )
}
/** Two offers on a pair of scales. */
function scales(): string {
  const tag = (x: number, y: number, fill: string, rows: number): string =>
    put(
      x,
      y,
      1,
      box(-25, -36, 50, 36, 4, { fill: '#fffaf0', ink: INK, w: 2.2 }) +
        box(-18, -29, 22, 9, 3, { fill }) +
        path(
          Array.from(
            { length: rows },
            (_, i) => `M-18 ${String(-14 + i * 7)}h${String(34 - i * 12)}`,
          ).join(''),
          {
            ink: 'rgba(51,41,74,.5)',
            w: 2.6,
          },
        ),
    )
  return (
    box(0, 0, 258, 150, 0, { fill: '#f3e3c4' }) +
    box(0, 128, 258, 22, 0, { fill: '#b08a6c' }) +
    path('M129 128V34', { ink: '#7a4d0b', w: 9 }) +
    path('M129 128V34', { ink: '#e0a53a', w: 5 }) +
    path('M98 130q31 -18 62 0z', { fill: '#e0a53a', ink: '#7a4d0b', w: 2.4 }) +
    path('M54 48L204 28', { ink: '#7a4d0b', w: 9 }) +
    path('M54 48L204 28', { ink: '#e0a53a', w: 5 }) +
    dot(129, 38, 8, { fill: GOLD, ink: '#7a4d0b', w: 2.4 }) +
    path('M54 48L26 100M54 48L82 100M204 28L176 80M204 28L232 80', { ink: '#5d4d6b', w: 2 }) +
    tag(54, 99, MEANS.every, 2) +
    tag(204, 79, MEANS.times, 2) +
    path('M18 100H90q-6 15 -36 15T18 100zM168 80H240q-6 15 -36 15T168 80z', {
      fill: '#e0a53a',
      ink: '#7a4d0b',
      w: 2.4,
    })
  )
}
export const PICTURES = [daily(), months(), scales()] as const
