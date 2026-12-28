// Garden Plots' lessons: buns on a baking sheet (specs/stalls/w04-garden-plots.md GP-21, GP-22), at numbers no tray has.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM } from '../shop/look.ts'
import { at } from './plants.ts'

const f = (v: number): string => v.toFixed(1)
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`

/** A bun about 40 wide, its middle at 0, 0. */
const bun = (i: number): string =>
  oval(1, 14, 17, 5, { fill: 'rgba(40,50,60,.3)', w: 0 }) +
  path('M-18 5Q-19 -16 0 -16Q19 -16 18 5Q16 14 0 14Q-16 14 -18 5Z', {
    fill: '#f0a94b',
    ink: '#8a4a12',
    w: 2.8,
  }) +
  path('M-11 -6Q-8 -11.5 -1 -12', { ink: '#ffdb9b', w: 3.4 }) +
  path('M5 -11l2 1.4M10 -7l1.6 1.8M2 -7.6l2 .8', { ink: '#fff3d0', w: 2.4 }) +
  (i % 3 === 1
    ? path('M-7.4 2q2 -2.6 4 0M3.4 2q2 -2.6 4 0', { w: 2 })
    : oval(-5.2, 1.6, 1.7, 2.1, { fill: INK, w: 0 }) +
      oval(5.2, 1.6, 1.7, 2.1, { fill: INK, w: 0 })) +
  path('M-2.6 6q2.6 2.6 5.2 0', { w: 1.9 })
/** A place on the sheet that nobody is in. */
const gap = oval(0, 1, 15, 14, {
  fill: 'rgba(255,255,255,.4)',
  ink: TERM,
  w: 3.4,
  more: 'stroke-dasharray="6 6"',
})

interface Sheet {
  readonly x: number
  readonly y: number
  readonly c: number
  readonly rows: number
  readonly cols: number
}
/** A baking sheet with room for so many rows. */
function pan({ x, y, c, rows, cols }: Sheet): string {
  const e = c * 0.2
  const [w, h] = [cols * c, rows * c]
  let rings = ''
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++)
      rings += oval(x + (k + 0.5) * c, y + (r + 0.54) * c, c * 0.36, c * 0.33, {
        ink: '#93a8b8',
        w: 2,
      })
  return (
    box(x - e + 2, y - e + 6, w + e * 2, h + e * 2, 12, { fill: 'rgba(40,60,70,.22)', w: 0 }) +
    box(x - e, y - e, w + e * 2, h + e * 2, 12, { fill: '#8fa5b5', ink: '#33465a', w: 3.6 }) +
    box(x - e * 0.4, y - e * 0.4, w + e * 0.8, h + e * 0.8, 8, {
      fill: '#b9cad6',
      ink: '#6c8293',
      w: 2.4,
    }) +
    rings
  )
}
/** Some buns on it, row by row. The last ones may still be coming down. */
function buns(s: Sheet, many: number): string {
  let out = ''
  for (let i = 0; i < Math.ceil(many); i++) {
    const k = Math.min(1, many - i)
    out += at(
      s.x + ((i % s.cols) + 0.5) * s.c,
      s.y + (Math.floor(i / s.cols) + 0.5) * s.c - (1 - k) * 26,
      s.c / 45,
      `<g opacity="${Math.min(1, k * 1.8).toFixed(2)}">${bun(i)}</g>`,
    )
  }
  return out
}
const gaps = (s: Sheet, from: number): string =>
  Array.from({ length: s.rows * s.cols - from }, (_, j) => {
    const i = from + j
    return at(
      s.x + ((i % s.cols) + 0.5) * s.c,
      s.y + (Math.floor(i / s.cols) + 0.5) * s.c,
      s.c / 45,
      gap,
    )
  }).join('')
/** Written math with some of it in another ink: `parts` are the texts and their inks, from left to right. */
function math(
  cx: number,
  y: number,
  size: number,
  ...parts: readonly (readonly [string, string])[]
): string {
  const wide = parts.map(([s]) => widthOf(s, size, 700))
  let x = cx - (wide.reduce((a, b) => a + b, 0) + (parts.length - 1) * size * 0.26) / 2
  return parts
    .map(([s, ink], i) => {
      const w = wide[i] ?? 0
      const here = sign(x + w / 2, y, s, size, ink)
      x += w + size * 0.26
      return here
    })
    .join('')
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const run = (from: number, ms: number): number =>
    calm ? 1 : Math.max(0, Math.min(1, (t - from) / ms))
  const cx = a.x + a.w / 2
  const size = Math.max(20, Math.min(36, a.w * 0.072, a.h * 0.11))
  /** A sheet in the middle of a band of the picture, which starts at `y` and is `h` high. */
  const sheet = (rows: number, cols: number, y: number, h: number, right = 0, most = 74): Sheet => {
    const c = Math.min(most, (a.w - 34 - right) / (cols + 0.4), (h - 8) / (rows + 0.4))
    return { rows, cols, c, x: cx - right / 2 - (c * cols) / 2, y: y + (h - c * rows) / 2 }
  }

  /** A sheet with its math close under it, the two in the middle together. */
  const middle = (s: Sheet): Sheet => ({
    ...s,
    y: a.y + (a.h - s.rows * s.c - size * 2.1) / 2,
  })

  if (book === 0 && page < 2) {
    const [rows, cols] = page === 0 ? [2, 5] : [3, 4]
    const room = a.h - size * 2.3
    const s = middle(sheet(rows, cols, a.y, room))
    const ey = s.y + rows * s.c + size * 1.7
    return (
      pan(s) +
      buns(s, 10 * run(200, 1300)) +
      (page === 1 ? fade(step(2), gaps(s, 10)) : '') +
      fade(
        step(2),
        page === 0
          ? math(cx, ey, size, ['2 × 5', LIT], ['=', INK], ['10', INK])
          : math(cx, ey, size, ['3 × 4', LIT], ['=', INK], ['12', TERM]),
      )
    )
  }
  if (book === 0) {
    const h = a.h / 2
    const [one, two] = [
      sheet(1, 7, a.y, h - size * 1.6, 0, 62),
      sheet(2, 4, a.y + h - size * 0.3, h - size * 1.5, 0, 62),
    ]
    const under = (s: Sheet): number => s.y + s.rows * s.c + size * 1.35
    return (
      pan(one) +
      buns(one, 7 * run(200, 800)) +
      fade(step(1), math(cx, under(one), size, ['1 × 7', LIT], ['=', INK], ['7', INK])) +
      fade(
        step(1),
        pan(two) + buns(two, 7 * run(1000, 800)) + (calm || t > 1700 ? gaps(two, 7) : ''),
      ) +
      fade(step(3), math(cx, under(two), size, ['2 × 4', LIT], ['=', INK], ['8', TERM]))
    )
  }
  if (page === 0) {
    const h = a.h / 2
    const [two, one] = [
      sheet(2, 5, a.y, h - size * 0.9, 0, 62),
      sheet(1, 10, a.y + h + size * 0.2, h - size * 1.9, 0, 62),
    ]
    const under = (s: Sheet): number => s.y + s.rows * s.c + size * 1.4
    return (
      pan(two) +
      buns(two, 10) +
      fade(
        step(0),
        math(cx, under(two), size, ['2', TERM], ['×', INK], ['5', TERM], ['=', INK], ['10', INK]),
      ) +
      fade(step(1), pan(one) + buns(one, 10)) +
      fade(
        step(2),
        math(cx, under(one), size, ['1', TERM], ['×', INK], ['10', TERM], ['=', INK], ['10', INK]),
      )
    )
  }
  if (page === 1) {
    const s = middle(sheet(1, 7, a.y, a.h - size * 2.4))
    const ey = s.y + s.c + size * 1.8
    return (
      pan(s) +
      buns(s, 7) +
      fade(
        step(1),
        math(cx, ey, size * 1.1, ['1', TERM], ['×', INK], ['7', TERM], ['=', INK], ['7', INK]),
      )
    )
  }
  const side = size * 2.6
  const s = sheet(4, 5, a.y, a.h, side)
  let out = pan(s)
  for (let r = 0; r < 4; r++) {
    const k = step(r, 560)
    if (k <= 0) continue
    const row: Sheet = { ...s, y: s.y + r * s.c, rows: 1 }
    out +=
      fade(k, buns(row, 5)) +
      fade(
        k,
        sign(s.x + 5 * s.c + side * 0.56, row.y + s.c / 2, String((r + 1) * 5), size * 1.12, TERM),
      ) +
      fade(
        k,
        path(`M${f(s.x + 5 * s.c + side * 0.13)} ${f(row.y + s.c / 2)}h${f(side * 0.09)}`, {
          ink: '#6c8293',
          w: 4,
        }),
      )
  }
  return out
}
