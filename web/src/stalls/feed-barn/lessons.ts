// Feed Barn's lessons (specs/stalls/w04-feed-barn.md FE-21, FE-22): a mouse, a crow and a fox with their berries in rows that start
// on one line, at numbers no round has.
import { box, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { GIVEN, LIT, sign, TERM, words } from '../shop/look.ts'
import { eye, lips, n, put } from './face.ts'

// Each about 100 wide and high, its middle at 0, 0.
const mouse =
  [-1, 1]
    .map(
      (s) =>
        oval(s * 30, -26, 23, 23, { fill: '#b9b3c4' }) +
        oval(s * 30, -25, 13, 13, { fill: '#f7b3bf', w: 0 }),
    )
    .join('') +
  path('M-36 0Q-34 -32 0 -32T36 0Q34 22 14 32Q0 42 -14 32Q-34 22 -36 0Z', { fill: '#cfc9d9' }) +
  eye(-13, -4, 9) +
  eye(14, -4, 9) +
  path('M-20 20l-24 -4M-20 26l-22 6M20 20l24 -4M20 26l22 6', { w: 3 }) +
  oval(0, 17, 7, 5.6, { fill: '#f07f93', w: 3.4 }) +
  lips(0, 25, 6, {})
const crow =
  path('M-14 -36l-6 -14l12 6l2 -12l10 12l8 -8l0 16Z', { fill: '#3b4668', w: 4.4 }) +
  path('M-40 44Q-44 -40 0 -40Q38 -40 36 -4Q34 18 30 44Z', { fill: '#4a5780' }) +
  path('M-30 36Q-32 -4 -20 -20', { ink: '#6d7cab', w: 7 }) +
  path('M20 -10Q48 -14 60 6Q42 12 20 10Z', { fill: '#ffb83d' }) +
  path('M22 3Q42 2 54 6', { w: 3.4 }) +
  eye(-6, -14, 10) +
  eye(18, -16, 9)
const fox =
  path('M-38 -4L-40 -48L-10 -28ZM38 -4L40 -48L10 -28Z', { fill: '#f08a3c' }) +
  path('M-33 -22L-34 -38L-21 -28ZM33 -22L34 -38L21 -28Z', { fill: '#4a2c2a', w: 0 }) +
  path('M-42 -4Q-34 -32 0 -32T42 -4Q30 20 10 36Q0 42 -10 36Q-30 20 -42 -4Z', { fill: '#f08a3c' }) +
  path('M-40 -2Q-20 0 -6 22Q0 28 6 22Q20 0 40 -2Q30 20 10 35Q0 41 -10 35Q-30 20 -40 -2Z', {
    fill: '#fffaf0',
    w: 0,
  }) +
  path('M-42 -4Q-30 20 -10 36Q0 42 10 36Q30 20 42 -4', { w: 5 }) +
  eye(-15, -6, 8.4) +
  eye(15, -6, 8.4) +
  oval(0, 27, 7.5, 6, { fill: '#2b2230', w: 0 })
const WHO = { mouse, crow, fox } as const
type Who = keyof typeof WHO

const BERRY = {
  red: ['#e4573d', '#ff9c86', '#8a2415'],
  teal: [LIT, '#8fe0d3', '#0f5f55'],
  pink: ['#e8628f', '#ffb3cb', '#8e2f54'],
} as const
type Ripe = keyof typeof BERRY
const berry = (x: number, y: number, r: number, kind: Ripe): string => {
  const [fill, shine, ink] = BERRY[kind]
  return (
    oval(x, y, r, r, { fill, ink, w: Math.max(2, r * 0.22) }) +
    oval(x - r * 0.32, y - r * 0.34, r * 0.26, r * 0.2, { fill: shine, w: 0 }) +
    path(`M${n(x)} ${n(y - r)}q${n(r * 0.1)} ${n(-r * 0.5)} ${n(r * 0.6)} ${n(-r * 0.6)}`, {
      ink: '#4f8a3c',
      w: Math.max(2, r * 0.24),
    })
  )
}
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const go = (from: number, ms: number): number =>
    calm ? 1 : Math.max(0, Math.min(1, (t - from) / ms))
  const size = Math.max(16, Math.min(30, a.w * 0.052, a.h * 0.075))
  const face = Math.min(a.w * 0.2, a.h * 0.22, 92)
  const x = a.x + face * 1.28
  const u = Math.min((a.x + a.w - 6 - x) / 14, 38)
  const r = u * 0.43
  const count = book === 0 && page === 2 ? 3 : 2
  const math = book === 1 ? size * 2.1 : 0
  const high = Math.min((a.h - math) / count, face * 2.05)
  const top = a.y + (a.h - math - high * count) / 2
  /** The line a row's berries lie on. */
  const yOf = (i: number): number => top + high * i + high * 0.66
  const row = (i: number, who: Who, k = 1): string => {
    const y = yOf(i)
    return fade(
      k,
      put(a.x + face * 0.56, y - face * 0.2, WHO[who], ` scale(${(face / 108).toFixed(3)})`) +
        // A plank for them to lie on.
        box(x - 6, y + r + 1, u * 14 + 12, Math.max(6, r * 0.5), 3, {
          fill: '#d9a566',
          ink: '#8a5426',
          w: 3,
        }),
    )
  }
  const some = (i: number, from: number, many: number, kind: Ripe, k = 1, up = 0): string =>
    fade(
      Math.min(1, k * 1.5),
      Array.from({ length: many }, (_, j) =>
        berry(x + (from + j + 0.5) * u, yOf(i) - (1 - k) * up, r, kind),
      ).join(''),
    )
  /** What a few of them are, in a bracket over them. */
  const over = (
    i: number,
    from: number,
    many: number,
    text: string,
    ink: string,
    k = 1,
  ): string => {
    const y = yOf(i) - r - 9
    const [l, w] = [x + from * u + 3, many * u - 6]
    const mid = l + w / 2
    const wide = widthOf(text, size, 700)
    return fade(
      k,
      path(`M${n(l)} ${n(y)}v-7h${n(w)}v7`, { ink, w: 3.6 }) +
        sign(Math.min(mid, a.x + a.w - wide / 2 - 2), y - 11 - size * 0.42, text, size, ink),
    )
  }
  const [teal, pink] = ['#0f6d61', '#b03a63']
  const line = (text: string, k: number): string => {
    const big = size * 1.5
    const y = top + high * count + math / 2
    const w = widthOf(text, big, 700)
    return fade(
      k,
      box(a.x + a.w / 2 - w / 2 - big * 0.6, y - big * 0.72, w + big * 1.2, big * 1.44, 10, {
        fill: '#fffaf0',
        ink: TERM,
        w: 4,
      }) + words(a.x + a.w / 2 - w / 2, y + big * 0.36, big, text, GIVEN),
    )
  }

  if (book === 0 && page === 0)
    return (
      row(0, 'mouse') +
      some(0, 0, 7, 'red') +
      over(0, 0, 7, '7', GIVEN) +
      row(1, 'crow') +
      [0, 1]
        .map((j) => {
          const k = step(j + 1, 700)
          return some(1, j * 7, 7, 'teal', k, high) + over(1, j * 7, 7, '7', teal, k)
        })
        .join('')
    )
  if (book === 0 && page === 1)
    return (
      row(0, 'mouse') +
      some(0, 0, 7, 'red') +
      over(0, 0, 7, '7', GIVEN) +
      row(1, 'fox') +
      some(1, 0, 7, 'teal', step(1, 700), high) +
      over(1, 0, 7, '7', teal, step(1, 700)) +
      some(1, 7, 2, 'pink', step(2, 700), 20) +
      over(1, 7, 2, '2 more', pink, step(2, 700))
    )
  if (book === 0)
    return (
      row(0, 'mouse') +
      some(0, 0, 7, 'red') +
      row(1, 'crow') +
      some(1, 0, 7, 'teal', step(0)) +
      some(1, 7, 7, 'teal', step(1)) +
      over(1, 0, 14, '2 times as many', teal, step(1)) +
      row(2, 'fox') +
      some(2, 0, 7, 'teal', step(2)) +
      some(2, 7, 2, 'pink', step(3)) +
      over(2, 7, 2, '2 more', pink, step(3))
    )
  if (page === 0)
    return (
      row(0, 'mouse') +
      some(0, 0, 7, 'red') +
      over(0, 0, 7, '7', GIVEN) +
      row(1, 'crow') +
      some(1, 0, 14, 'teal') +
      over(1, 0, 7, '7', teal, step(0)) +
      over(1, 7, 7, '7', teal, step(1)) +
      line('14 = 2 × 7', step(2))
    )
  if (page === 1) {
    const k = go(900, 900)
    const e = k * k * (3 - 2 * k)
    const cut = x + 7 * u
    // The half that is the mouse's goes down to it.
    const down = `<g transform="translate(0 ${n(e * high)})">${some(0, 0, 7, 'teal')}</g>`
    return (
      row(0, 'crow') +
      row(1, 'mouse') +
      some(0, 0, 7, 'teal') +
      some(0, 7, 7, 'teal') +
      over(0, 0, 14, '14', teal) +
      fade(
        step(0),
        path(`M${n(cut)} ${n(yOf(0) - r - 6)}V${n(yOf(0) + r + 8)}`, {
          ink: TERM,
          w: 5,
          more: 'stroke-dasharray="7 8"',
        }),
      ) +
      down +
      over(1, 0, 7, '7', GIVEN, step(3)) +
      line('14 ÷ 2 = 7', step(3))
    )
  }
  const each = (i: number, who: Who, text: string, from: number, k: number): string => {
    const big = size * 1.35
    const w = widthOf(text, big, 700)
    return (
      row(i, who) +
      fade(
        k,
        box(x + from * u, yOf(i) - r - 14 - big * 1.5, w + big, big * 1.4, 9, {
          fill: '#fffaf0',
          ink: TERM,
          w: 4,
        }) + words(x + from * u + big / 2, yOf(i) - r - 14 - big * 0.44, big, text, GIVEN),
      )
    )
  }
  return (
    each(0, 'crow', '2 × 7', 0, step(1)) +
    some(0, 0, 7, 'teal') +
    some(0, 7, 7, 'teal', step(0)) +
    each(1, 'fox', '7 + 2', 0, step(3)) +
    some(1, 0, 7, 'teal') +
    some(1, 7, 2, 'pink', step(2))
  )
}
