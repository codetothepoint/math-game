// Counting House's lessons: marbles, ten to a bag, and bags, ten to a box (specs/stalls/w04-counting-house.md CH-21, CH-22). Nobody
// in them has a ship to load.
import { box, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, GIVEN, LIT, move, sign, WARM } from '../shop/look.ts'

const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : `<g opacity="${k.toFixed(2)}">${inner}</g>`
const f = (v: number): string => v.toFixed(1)
/** The box, the bag and the marble each have their color, and so do the digits that count them. */
const BOX = '#8d63c9'
const COLORS = [WARM, LIT, BOX] as const
const GLASS = ['#e8628f', '#f2a93b', '#5b9bd5', '#6fbb63', '#d95b45'] as const

/** Each stands on 0, 0, in a square of side s. */
const marble = (s: number, i = 0): string =>
  oval(0, -s / 2, s * 0.44, s * 0.44, {
    fill: GLASS[i % GLASS.length] ?? '',
    w: Math.max(2, s * 0.09),
  }) +
  path(
    `M${f(-s * 0.2)} ${f(-s * 0.56)}q${f(s * 0.04)} ${f(-s * 0.16)} ${f(s * 0.18)} ${f(-s * 0.18)}`,
    {
      ink: '#fff',
      w: Math.max(1.6, s * 0.09),
    },
  )
const bag = (s: number): string => {
  const w = Math.max(2, s * 0.06)
  return (
    path(
      `M${f(-s * 0.16)} ${f(-s * 0.68)}L${f(-s * 0.3)} ${f(-s * 0.94)}Q0 ${f(-s * 1.04)} ${f(s * 0.3)} ${f(-s * 0.94)}L${f(s * 0.16)} ${f(-s * 0.68)}Z`,
      { fill: '#54c0b0', w },
    ) +
    path(
      `M${f(-s * 0.16)} ${f(-s * 0.68)}Q${f(-s * 0.52)} ${f(-s * 0.5)} ${f(-s * 0.44)} ${f(-s * 0.14)}Q${f(-s * 0.4)} 0 0 0T${f(s * 0.44)} ${f(-s * 0.14)}Q${f(s * 0.52)} ${f(-s * 0.5)} ${f(s * 0.16)} ${f(-s * 0.68)}Z`,
      { fill: LIT, w },
    ) +
    path(`M${f(-s * 0.2)} ${f(-s * 0.68)}H${f(s * 0.2)}`, { ink: '#ffd23f', w: w * 1.8 }) +
    (s > 34 ? sign(0, -s * 0.31, '10', s * 0.36, '#fff') : '')
  )
}
const chest = (s: number): string => {
  const w = Math.max(2, s * 0.05)
  return (
    box(-s * 0.46, -s * 0.72, s * 0.92, s * 0.72, s * 0.06, { fill: BOX, w }) +
    box(-s * 0.5, -s * 0.92, s, s * 0.26, s * 0.06, { fill: '#a884dd', w }) +
    path(`M${f(-s * 0.36)} ${f(-s * 0.8)}h${f(s * 0.5)}`, { ink: '#cfb8f0', w }) +
    sign(0, -s * 0.33, '100', s * 0.32, '#fff')
  )
}
const DRAW = [marble, bag, chest] as const
/** So many of one kind, `across` in a row, their middle at x and their foot at y. */
function heap(
  kind: 0 | 1 | 2,
  many: number,
  across: number,
  x: number,
  y: number,
  s: number,
  shown = many,
): string {
  let html = ''
  for (let i = 0; i < Math.min(many, Math.ceil(shown)); i++) {
    // From the bottom up.
    const row = Math.floor(i / across)
    const here = Math.min(across, many - row * across)
    const k = Math.min(1, shown - i)
    html += move(
      x + ((i % across) - (here - 1) / 2) * s,
      y - row * s * 1.04 - (1 - k) * s * 0.5,
      `<g opacity="${k.toFixed(2)}">${DRAW[kind](s * 0.94, i)}</g>`,
    )
  }
  return html
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const mid = a.y + a.h / 2
  /** Three columns for boxes, bags and marbles, and how big one of them is there. */
  const col = (i: number): number => a.x + a.w * ([0.2, 0.52, 0.82][i] ?? 0.5)

  if (book === 0 && page === 0) {
    const s = Math.min(a.w / 13.6, a.h / 9.4)
    const big = s * 2.7
    const row = (kind: 0 | 1, y: number, from: number): string => {
      const shown = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce(
        (sum, i) => sum + step(from + i * 0.08),
        0,
      )
      const x = cx - s * 2.9
      return (
        heap(kind, 10, 5, x, y, s * (kind ? 1.28 : 1.18), shown) +
        fade(
          step(from + 0.9),
          arrow(x + s * 3.7, y - s * 1.2, x + s * 5.3, y - s * 1.2, GIVEN, 6),
        ) +
        fade(step(from + 1.2), move(x + s * 7.3, y + s * 0.1, DRAW[kind + 1]?.(big, 0) ?? ''))
      )
    }
    return row(0, mid - s * 0.7, 0) + row(1, mid + s * 3.7, 1.7)
  }
  if (book === 0 && page === 1) {
    const s = Math.min(a.w * 0.15, a.h * 0.24)
    const y = a.y + a.h * 0.6
    const size = Math.min(a.h * 0.2, a.w * 0.16)
    return (
      heap(2, 2, 1, col(0), y, s * 1.12, step(0) + step(0.5)) +
      heap(1, 3, 2, col(1), y, s * 0.96, step(1) + step(1.4) + step(1.8)) +
      heap(
        0,
        6,
        3,
        col(2),
        y,
        s * 0.6,
        [0, 1, 2, 3, 4, 5].reduce((n, i) => n + step(2 + i * 0.16), 0),
      ) +
      path(`M${f(a.x + a.w * 0.06)} ${f(y + 12)}h${f(a.w * 0.88)}`, { ink: '#8fbfb8', w: 4 }) +
      ['2', '3', '6']
        .map((d, i) =>
          fade(
            step([0.6, 1.8, 2.9][i] ?? 0),
            sign(col(i), y + size * 0.85, d, size, COLORS[2 - i]),
          ),
        )
        .join('')
    )
  }
  if (book === 0) {
    const s = Math.min(a.w / 14.5, a.h / 9.6)
    const y1 = mid - s * 2.5
    const y2 = mid + s * 2
    const open = step(0.5, 620, 500)
    const size = Math.min(a.h * 0.13, a.w * 0.1)
    const spots = [a.x + a.w * 0.2, a.x + a.w * 0.54] as const
    return (
      spots
        .map(
          (x, i) =>
            `<g opacity="${(1 - 0.62 * open).toFixed(2)}">${move(x, y1, chest(s * 2.6))}</g>` +
            fade(open, arrow(x, y1 + s * 0.35, x, y1 + s * 1.35, GIVEN, 6)) +
            heap(
              1,
              10,
              5,
              x,
              y2,
              s * 0.98,
              [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((n, k) => n + step(1 + i * 0.7 + k * 0.08), 0),
            ),
        )
        .join('') +
      heap(1, 3, 2, a.x + a.w * 0.79, y2, s * 0.98, 3 * step(0)) +
      heap(0, 6, 2, a.x + a.w * 0.93, y2, s * 0.7, 6 * step(0)) +
      path(
        `M${f(a.x + a.w * 0.03)} ${f(y2 + 10)}V${f(y2 + 20)}H${f(a.x + a.w * 0.85)}V${f(y2 + 10)}`,
        { ink: LIT, w: 5 },
      ) +
      fade(step(2.9), sign(a.x + a.w * 0.44, y2 + 22 + size * 0.75, '23', size * 1.2, COLORS[1])) +
      fade(step(2.9), sign(a.x + a.w * 0.93, y2 + 22 + size * 0.75, '6', size * 1.2, COLORS[0]))
    )
  }
  if (page === 0) {
    const size = Math.min(a.h * 0.36, a.w * 0.26)
    const y = a.y + a.h * 0.28
    const low = a.y + a.h * 0.76
    const at = [-1, 0, 1].map((i) => cx + i * size * 0.78)
    const to = [a.x + a.w * 0.2, cx, a.x + a.w * 0.8]
    return ['2', '3', '6']
      .map((d, i) => {
        const [x0 = 0, x1 = 0] = [at[i], to[i]]
        return (
          sign(x0, y, d, size, COLORS[2 - i]) +
          fade(
            step(i),
            arrow(x0, y + size * 0.5, x1, low - size * 0.36, COLORS[2 - i], 6) +
              sign(x1, low, ['200', '30', '6'][i] ?? '', size * 0.46, COLORS[2 - i]),
          )
        )
      })
      .join('')
  }
  if (page === 1) {
    // A digit in its place, and what it is worth beside it.
    const w = a.w * 0.15
    const x0 = a.x + a.w * 0.06
    const h = Math.min(a.h * 0.26, w * 1.7)
    const y0 = a.y + (a.h - h * 3) / 2
    const s = Math.min(a.w * 0.14, h * 0.86)
    return [0, 1, 2]
      .map((r) => {
        const y = y0 + h * r
        const kind = r as 0 | 1 | 2
        const k = step(r, 800)
        return (
          [0, 1, 2]
            .map((c) =>
              box(x0 + c * w, y + 3, w, h - 6, 4, {
                fill: c % 2 ? '#fff6e0' : '#fffdf6',
                ink: '#8fbfb8',
                w: 3,
              }),
            )
            .join('') +
          fade(
            k,
            // It comes over from the place to the right.
            sign(x0 + (2.5 - r + (r ? 1 - k : 0)) * w, y + h / 2, '3', h * 0.62, COLORS[kind]) +
              (r ? sign(x0 + (3.5 - r) * w, y + h / 2, '0', h * 0.62, GIVEN) : '') +
              (r > 1 ? sign(x0 + 2.5 * w, y + h / 2, '0', h * 0.62, GIVEN) : '') +
              heap(kind, 3, 3, a.x + a.w * 0.78, y + h / 2 + s * 0.48, s * (r ? 1 : 0.7)),
          )
        )
      })
      .join('')
  }
  const s = Math.min(a.w * 0.13, a.h * 0.22)
  const y = a.y + a.h * 0.52
  const size = Math.min(a.w * 0.085, a.h * 0.17)
  const ey = y + size * 1.7
  const at = [0.36, 0.61, 0.86].map((k) => a.x + a.w * k)
  return (
    sign(a.x + a.w * 0.11, ey, '236', size, GIVEN) +
    [0, 1, 2]
      .map((i) =>
        fade(
          step(i),
          heap(
            (2 - i) as 0 | 1 | 2,
            [2, 3, 6][i] ?? 0,
            [1, 2, 3][i] ?? 1,
            at[i] ?? 0,
            y,
            s * ([1.05, 0.86, 0.56][i] ?? 1),
          ) +
            sign(at[i] ?? 0, ey, ['200', '30', '6'][i] ?? '', size, COLORS[2 - i]) +
            sign(
              ((at[i] ?? 0) + (i ? (at[i - 1] ?? 0) : a.x + a.w * 0.11)) / 2 +
                (i === 2 ? size * 0.2 : 0),
              ey,
              i ? '+' : '=',
              size * 0.9,
              GIVEN,
            ),
        ),
      )
      .join('')
  )
}
