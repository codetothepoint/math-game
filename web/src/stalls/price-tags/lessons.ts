// Price Tags' lessons along a road one mile long (specs/stalls/w04-price-tags.md PT-21, PT-22), with no money in them.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, frac, LIT, sign, TERM, WARM } from '../shop/look.ts'

const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const f = (v: number): string => v.toFixed(1)
/** A road from x to x + w, cut into so many steps, with posts beside it. `lit` steps are coloured from the start. */
function road(
  x: number,
  y: number,
  w: number,
  steps: number,
  lit: number,
  colour: string,
  names: readonly [string, string],
  tall: (i: number) => number,
): string {
  const at = (i: number): number => x + (w * i) / steps
  let posts = ''
  for (let i = 0; i <= steps; i++) posts += `M${f(at(i))} ${f(y - 11)}v${f(-tall(i))}`
  let dashes = ''
  for (let dx = 12; dx < w - 8; dx += 26) dashes += `M${f(x + dx)} ${f(y + 5)}h11`
  return (
    path(posts, { ink: '#6e3c17', w: Math.min(6, w / steps / 4) }) +
    box(x - 8, y - 12, w + 16, 34, 9, { fill: '#8d8794', w: 4 }) +
    (lit > 0 ? box(x, y - 8, (w * lit) / steps, 26, 4, { fill: colour, w: 0 }) : '') +
    path(dashes, { ink: '#fff', w: 3 }) +
    sign(x, y + 44, names[0], 25) +
    sign(x + w, y + 44, names[1], 25)
  )
}
/** A small walker standing on the road at x. */
const walker = (x: number, y: number, k = 1): string =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">` +
  path('M-5 -12L-9 0M5 -12L10 0', { w: 6 }) +
  box(-10, -36, 20, 26, 8, { fill: '#5ea4d8', w: 4 }) +
  oval(0, -47, 12, 12, { fill: '#e6a87a', w: 4 }) +
  path('M-13 -50h26q-3 -14 -13 -14t-13 14Z', { fill: '#fbc84a', w: 3.5 }) +
  oval(4, -46, 2, 2.6, { fill: INK, w: 0 }) +
  '</g>'
const flag = (x: number, y: number, h: number, colour: string): string =>
  path(`M${f(x)} ${f(y)}V${f(y - h)}`, { w: 5 }) +
  path(`M${f(x)} ${f(y - h)}l30 11l-30 12Z`, { fill: colour, w: 4 })

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.min(36, a.h * 0.115, a.w * 0.085)
  const [x, w] = [a.x + a.w * 0.08, a.w * 0.84]
  const ey = a.y + a.h - size * 1.35
  if (book === 0 && page === 0) {
    const y = a.y + a.h * 0.52
    const n = 4 * step(0, 0, 900)
    return (
      road(x, y, w, 10, n, LIT, ['0', '1'], () => 26) +
      flag(x + w * 0.4, y - 10, a.h * 0.32, LIT) +
      walker(x + (w * n) / 10, y + 4, 1.1) +
      fade(
        step(1),
        frac(cx - size * 1.9, ey, [4, 10], size, LIT) +
          sign(cx - size * 0.2, ey, '=', size) +
          sign(cx + size * 1.7, ey, '0.4', size * 1.3, LIT),
      )
    )
  }
  if (book === 0 && page === 1) {
    // The mile above, and the stretch from 0.4 to 0.5 made bigger under it.
    const [y1, y2] = [a.y + a.h * 0.24, a.y + a.h * 0.62]
    const k = step(0)
    const n = 9 * step(1, 620, 900)
    return (
      road(x, y1, w, 10, 4, LIT, ['0', '1'], () => 18) +
      box(x + w * 0.4, y1 - 16, w * 0.1, 42, 6, { ink: WARM, w: 5 }) +
      fade(
        k,
        path(
          `M${f(x + w * 0.4)} ${f(y1 + 28)}L${f(x)} ${f(y2 - 34)}M${f(x + w * 0.5)} ${f(y1 + 28)}L${f(x + w)} ${f(y2 - 34)}`,
          { ink: WARM, w: 3.5, more: 'stroke-dasharray="8 8"' },
        ) +
          road(x, y2, w, 10, n, WARM, ['0.4', '0.5'], () => 14) +
          walker(x + (w * n) / 10, y2 + 4, 0.95),
      ) +
      fade(
        step(2, 760),
        frac(cx - size * 2.2, ey, [49, 100], size, TERM) +
          sign(cx - size * 0.3, ey, '=', size) +
          sign(cx + size * 1.9, ey, '0.49', size * 1.3, TERM),
      )
    )
  }
  if (book === 0) {
    const y = a.y + a.h * 0.46
    const k = step(0)
    let small = ''
    for (let i = 1; i < 10; i++) small += `M${f(x + (w * i) / 100)} ${f(y - 11)}v-12`
    const s = size * 1.5
    return (
      road(x, y, w, 10, 0, WARM, ['0', '1'], () => 26) +
      path(small, { ink: '#6e3c17', w: 2 }) +
      box(x, y - 8, w * 0.02 * k, 26, 1, { fill: WARM, w: 0 }) +
      flag(x + w * 0.02, y - 10, a.h * 0.26, WARM) +
      fade(
        step(1),
        frac(cx - s * 2.5, ey, [2, 100], size, WARM) +
          sign(cx - s * 1.15, ey, '=', size) +
          box(cx + s * 0.28, ey - s * 0.62, s * 0.7, s * 1.2, 8, {
            fill: '#ffe9b8',
            ink: WARM,
            w: 4,
          }) +
          ['0', '.', '0', '2']
            .map((c, i) =>
              sign(cx + s * ([-0.25, 0.1, 0.63, 1.3][i] ?? 0), ey, c, s, i > 1 ? WARM : INK),
            )
            .join(''),
      )
    )
  }
  if (page === 0) {
    const big = Math.min(a.w * 0.24, a.h * 0.4, 130)
    const y = a.y + a.h * 0.36
    const at = [-1.15, -0.55, 0.1, 0.95] as const
    const under = Math.min(24, a.w * 0.052)
    const mark = (i: number, k: number, name: string, colour: string, low: number): string =>
      fade(
        k,
        arrow(cx + big * i, y + big * 0.62 + low + 26, cx + big * i, y + big * 0.62, colour, 4) +
          sign(cx + big * i, y + big * 0.62 + low + 26 + under * 0.8, name, under, colour),
      )
    return (
      ['1', '.', '4', '9']
        .map((c, i) =>
          sign(cx + big * (at[i] ?? 0), y, c, big, i === 2 ? LIT : i === 3 ? WARM : INK),
        )
        .join('') +
      mark(-1.15, 1, 'ones', INK, 8) +
      mark(0.1, step(0), 'tenths', LIT, 8 + under * 1.9) +
      mark(0.95, step(1), 'hundredths', WARM, 8)
    )
  }
  if (page === 1) {
    const y = a.y + a.h * 0.6
    let small = ''
    for (let i = 1; i < 100; i++) if (i % 10) small += `M${f(x + (w * i) / 100)} ${f(y - 11)}v-8`
    const post = x + w * 0.4
    const board = (by: number, text: string, colour: string): string =>
      box(post - 44, by, 88, 40, 9, { fill: '#fffaf0', ink: colour, w: 4.5 }) +
      sign(post, by + 20, text, 29, colour)
    return (
      road(x, y, w, 10, 4, LIT, ['0', '1'], () => 24) +
      path(small, { ink: '#6e3c17', w: 1.6 }) +
      path(`M${f(post)} ${f(y - 10)}V${f(y - 128)}`, { w: 6 }) +
      fade(step(0), board(y - 138, '0.4', LIT)) +
      fade(step(1), board(y - 90, '0.40', WARM)) +
      fade(step(2), sign(cx, ey, '0.4 = 0.40', size * 1.2, TERM))
    )
  }
  // A tile like the ones on the town's wall.
  const s = Math.min(a.h * 0.82, a.w * 0.62)
  const [tx, ty] = [cx - s / 2, a.y + (a.h - s) / 2]
  const star = (n: number, r: number, fill: string): string =>
    path(
      `M${Array.from({ length: n * 2 }, (_, i) => {
        const q = (i * Math.PI) / n
        const by = i % 2 ? r * 0.8 : r
        return `${f(cx + Math.sin(q) * by)} ${f(ty + s / 2 - Math.cos(q) * by)}`
      }).join('L')}Z`,
      { fill, w: 4 },
    )
  return (
    box(tx, ty, s, s, 12, { fill: '#2f7fa8', w: 5 }) +
    [0, 1, 2, 3]
      .map((i) =>
        oval(tx + (i % 2 ? s - 30 : 30), ty + (i > 1 ? s - 30 : 30), 14, 14, {
          fill: '#fbc84a',
          w: 3.5,
        }),
      )
      .join('') +
    star(8, s * 0.47, '#7fc7c0') +
    star(8, s * 0.37, '#fffaf0') +
    fade(step(0), sign(cx, ty + s / 2, '3.14', s * 0.24, TERM))
  )
}
