// Science Fair's lessons (specs/stalls/w04-science-fair.md SN-22, SN-23): pencils along a ruler, at lengths no plant has.
import { box, path, word } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM } from '../shop/look.ts'
import { at, DARK, fade, GIVEN, inEighths, inches, MADE, n, RED, SOFT } from './pen.ts'

const HUES = [
  ['#ffcf33', '#7a4a08'],
  ['#5fb4ea', '#15466b'],
  ['#f28ba0', '#74202f'],
] as const
/** A pencil from x, so long, its tip at the right end and its middle at y. */
function pencil(x: number, y: number, long: number, thick: number, hue = 0): string {
  const [fill, ink] = HUES[hue % HUES.length] ?? HUES[0]
  const t = thick / 2
  const tip = thick * 1.15
  const end = thick * 0.9
  return (
    path(`M${n(x + end)} ${n(y - t)}H${n(x + long - tip)}V${n(y + t)}H${n(x + end)}Z`, {
      fill,
      ink,
      w: 3,
    }) +
    path(
      `M${n(x + end)} ${n(y - t * 0.3)}H${n(x + long - tip)}M${n(x + end)} ${n(y + t * 0.35)}H${n(x + long - tip)}`,
      { ink, w: 1.4, more: 'opacity=".5"' },
    ) +
    box(x, y - t, end, thick, 4, { fill: '#f27f93', ink, w: 3 }) +
    path(
      `M${n(x + long - tip)} ${n(y - t)}L${n(x + long)} ${n(y)}L${n(x + long - tip)} ${n(y + t)}Z`,
      { fill: '#f6d9a8', ink, w: 3 },
    ) +
    path(
      `M${n(x + long - tip * 0.36)} ${n(y - t * 0.36)}L${n(x + long)} ${n(y)}L${n(x + long - tip * 0.36)} ${n(y + t * 0.36)}Z`,
      { fill: DARK, w: 0 },
    )
  )
}
const LONG = [1, 0.36, 0.56, 0.36, 0.78, 0.36, 0.56, 0.36]
/** A ruler that lies along the page, from one eighth to another. */
function ruler(
  x: number,
  y: number,
  step: number,
  from: number,
  to: number,
  high: number,
  lit: readonly number[] = [],
): string {
  const names: string[] = []
  let marks = ''
  for (let e = from; e <= to; e++) {
    const on = lit.includes(e)
    marks += path(
      `M${n(x + (e - from) * step)} ${n(y + 2)}v${n(high * 0.5 * (LONG[e % 8] ?? 1))}`,
      { ink: on ? TERM : '#4a2c0c', w: on ? 6 : e % 8 ? 2.6 : 4 },
    )
    if (e % 8 === 0)
      names.push(
        word(x + (e - from) * step, y + high * 0.88, high * 0.36, String(e / 8), '#4a2c0c'),
      )
  }
  return (
    box(x - step * 0.8, y, (to - from + 1.6) * step, high, 6, {
      fill: '#ffd983',
      ink: '#7a4a12',
      w: 3.4,
    }) +
    marks +
    names.join('')
  )
}
const string = (x: number, y0: number, y1: number, ink = RED): string =>
  path(`M${n(x)} ${n(y0)}V${n(y1)}`, { ink, w: 3.2, more: 'stroke-dasharray="7 6"' })

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(17, Math.min(30, a.w * 0.055, a.h * 0.09))
  const mid = a.x + a.w / 2
  const [l, w] = [a.x + 16, a.w - 32]
  if (book === 0 && page < 2) {
    // The whole ruler, and the inch after 3 under a glass.
    const u = w / 33.6
    const x = l + u * 0.8
    const high = Math.min(64, a.h * 0.17)
    const thick = Math.min(30, a.h * 0.1)
    const top = a.y + a.h * 0.07
    const big = w / 11.6
    const bx = l + big * 0.8
    const by = a.y + a.h * 0.52
    const bh = Math.min(96, a.h * 0.27)
    const small =
      pencil(x, top + thick / 2, 25 * u, thick) + ruler(x, top + thick + 8, u, 0, 32, high)
    const cone = path(
      `M${n(x + 24 * u - 4)} ${n(top + thick + high + 10)}L${n(bx - big * 0.6)} ${n(by - 30)}H${n(bx + big * 10.6)}L${n(x + 32 * u + 4)} ${n(top + thick + high + 10)}Z`,
      { fill: 'rgba(95,180,234,.3)', w: 0 },
    )
    if (page === 0) {
      const count = Array.from({ length: 8 }, (_, i) => {
        const cx = bx + (i + 1.5) * big
        const on = i === 0
        return fade(
          step(1 + i, 170),
          word(cx, by - 10, Math.min(size * 0.9, big * 0.8), String(i + 1), on ? TERM : SOFT),
        )
      }).join('')
      return (
        small +
        fade(
          step(0),
          cone +
            box(bx + big, by, big, bh * 0.5, 0, { fill: '#ffe1d2', w: 0 }) +
            ruler(bx, by, big, 23, 33, bh) +
            box(bx + big, by + 3, big, bh * 0.44, 0, { fill: 'rgba(228,87,46,.35)', w: 0 }),
        ) +
        count +
        fade(step(4, 330), string(x + 25 * u, top - 2, top + thick + 8 + high * 0.4)) +
        fade(step(5, 380), inches(mid, by + bh + size * 1.5, 25, size * 1.15, MADE))
      )
    }
    const named = [
      [2, 0],
      [4, 1],
      [6, 2],
    ] as const
    return (
      small +
      cone +
      ruler(bx, by, big, 23, 33, bh, [26, 28, 30]) +
      named
        .map(([e, i]) =>
          fade(
            step(i),
            string(bx + (e + 1) * big, by + bh + 3, by + bh + size * 0.7, TERM) +
              inches(bx + (e + 1) * big, by + bh + size * 1.9, e, size, TERM),
          ),
        )
        .join('')
    )
  }
  if (book === 0) {
    // 3 1/2 over 3 5/8, with the inch after 3 in its parts.
    const u = (w * 0.98) / 33
    const x = l
    const thick = Math.min(34, a.h * 0.12)
    const each = a.h * 0.36
    return (
      [28, 29]
        .map((h, i) => {
          const y = a.y + a.h * 0.13 + i * each
          const name = y + thick * 0.5 + size * 1.5
          return fade(
            step(i * 2),
            pencil(x, y, h * u, thick, i) +
              inches(l + w * 0.27, name, h, size * 1.1, GIVEN) +
              fade(
                step(i * 2 + 1),
                sign(l + w * 0.42, name, '=', size * 1.2, SOFT) +
                  inEighths(l + w * 0.57, name, h, size * 1.1, LIT),
              ),
          )
        })
        .join('') +
      fade(step(3), string(x + 28 * u, a.y + 2, a.y + a.h * 0.13 + each + thick * 0.8)) +
      ruler(x, a.y + a.h * 0.8, u, 0, 32, Math.min(56, a.h * 0.17))
    )
  }
  // Learn more: a line from 3 to 4.
  const lineAt = (y: number, u: number, x: number, from: number, to: number): string =>
    path(`M${n(x - 10)} ${n(y)}H${n(x + (to - from) * u + 10)}`, { w: 4.4 }) +
    Array.from({ length: to - from + 1 }, (_, i) => {
      const e = from + i
      return path(
        `M${n(x + i * u)} ${n(y - (e % 8 ? (e % 4 ? 6 : 9) : 12))}v${e % 8 ? (e % 4 ? 12 : 18) : 24}`,
        { w: e % 4 ? 2.6 : 3.8 },
      )
    }).join('')
  if (page === 0) {
    const u = (w - 40) / 8
    const x = l + 20
    const y = a.y + a.h * 0.74
    const tall = Math.min(a.h * 0.2, 66)
    const things = [
      [25, 0],
      [28, 0],
      [28, 1],
      [30, 0],
      [29, 0],
    ] as const
    return (
      lineAt(y, u, x, 24, 32) +
      [24, 28, 32].map((h) => inches(x + (h - 24) * u, y + 20 + size, h, size, GIVEN)).join('') +
      things
        .map(([h, up], i) => {
          const [cx, cy] = [x + (h - 24) * u, y - 18 - up * (tall + 8)]
          return fade(
            step(i, 340),
            `<g transform="translate(${n(cx)} ${n(cy)}) rotate(-90)">${pencil(0, 0, tall, Math.min(u * 0.5, 24), i)}</g>`,
          )
        })
        .join('')
    )
  }
  if (page === 1) {
    const u = (w - 40) / 8
    const x = l + 20
    const y = a.y + a.h * 0.55
    const [p, q] = [x + u, x + 6 * u]
    return (
      fade(step(1), box(p, y - 7, q - p, 14, 0, { fill: '#9fded4', w: 0 })) +
      lineAt(y, u, x, 24, 32) +
      inches(p, y + 20 + size, 25, size, GIVEN) +
      inches(q, y + 20 + size, 30, size, GIVEN) +
      Array.from({ length: 5 }, (_, i) => {
        const from = p + i * u
        return fade(
          step(2 + i, 300),
          path(
            `M${n(from)} ${n(y - 14)}Q${n(from + u / 2)} ${n(y - 14 - Math.min(u, 46))} ${n(from + u)} ${n(y - 14)}`,
            { ink: LIT, w: 4 },
          ) + word(from + u / 2, y - 22 - Math.min(u, 46) * 0.62, size * 0.95, String(i + 1), LIT),
        )
      }).join('') +
      fade(step(6, 325), inches(mid, a.y + a.h * 0.16, 5, size * 1.2, LIT))
    )
  }
  const u = (w - 16) / 58
  const x = l + 8
  const y = a.y + a.h * 0.42
  const thick = Math.min(34, a.h * 0.13)
  const eq = a.y + a.h * 0.86
  return (
    fade(
      step(0),
      pencil(x, y, 29 * u, thick, 0) +
        inches(x + 14.5 * u, y - thick - size * 0.8, 29, size, GIVEN),
    ) +
    fade(
      step(1),
      pencil(x + 29 * u, y, 28 * u, thick, 1) +
        inches(x + 43 * u, y - thick - size * 0.8, 28, size, GIVEN),
    ) +
    lineAt(y + thick / 2 + 16, u, x, 0, 58) +
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((v) => word(x + v * 8 * u, y + thick / 2 + 34 + size * 0.8, size * 0.8, String(v), DARK))
      .join('') +
    fade(
      step(3, 480),
      inEighths(mid - size * 4.6, eq, 5, size, GIVEN) +
        sign(mid - size * 3.3, eq, '+', size, SOFT) +
        inEighths(mid - size * 2, eq, 4, size, GIVEN) +
        sign(mid - size * 0.7, eq, '=', size, SOFT) +
        inFrac(mid + size * 0.6, eq, 9, size),
    ) +
    fade(
      step(4, 480),
      sign(mid + size * 1.9, eq, '=', size, SOFT) + inches(mid + size * 3.6, eq, 9, size, MADE),
    )
  )
}
const inFrac = (x: number, y: number, top: number, size: number): string =>
  at(
    x,
    y,
    word(0, -size * 0.2, size, String(top), LIT) +
      path(`M${n(-size * 0.45)} 0h${n(size * 0.9)}`, { ink: LIT, w: size * 0.11 }) +
      word(0, size * 0.92, size, '8', LIT),
  )
