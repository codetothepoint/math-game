// Paddock Builder's lessons: pictures in wooden frames (specs/stalls/w04-paddock-builder.md PB-24, PB-25), at sizes no paddock has.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM } from '../shop/look.ts'
import { at, beast } from './beasts.ts'
import type { Beast } from './rounds.ts'

const f = (v: number): string => v.toFixed(1)
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
interface Frame {
  readonly x: number
  readonly y: number
  /** An inch. */
  readonly c: number
  readonly cols: number
  readonly rows: number
}
/** A picture that hangs in a wooden frame: hills, and somebody proud of being painted. */
function picture(
  { x, y, c, cols, rows }: Frame,
  who: Beast,
  { lit = false, faint = false }: { lit?: boolean; faint?: boolean } = {},
): string {
  const [w, h] = [c * cols, c * rows]
  const e = Math.max(9, c * 0.2)
  const id = `pbf${f(x)}-${f(y)}`.replace(/\./g, '_')
  const miters = `M${f(x - e)} ${f(y - e)}L${f(x)} ${f(y)}M${f(x + w + e)} ${f(y - e)}L${f(x + w)} ${f(y)}M${f(x - e)} ${f(y + h + e)}L${f(x)} ${f(y + h)}M${f(x + w + e)} ${f(y + h + e)}L${f(x + w)} ${f(y + h)}`
  const [wood, line] = lit ? ['#ffd23f', '#8a5a00'] : ['#c98546', '#5e3413']
  const k = (Math.min(h, w * 0.8) / 82) * 0.86
  return (
    box(x - e + 3, y - e + 6, w + e * 2, h + e * 2, 4, { fill: 'rgba(40,50,60,.22)', w: 0 }) +
    box(x - e, y - e, w + e * 2, h + e * 2, 4, { fill: wood, ink: line, w: 3.4 }) +
    path(miters, { ink: line, w: 2.4 }) +
    `<clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/></clipPath><g clip-path="url(#${id})"${faint ? ' opacity=".38"' : ''}>` +
    box(x, y, w, h, 0, { fill: '#bfe6f5', w: 0 }) +
    oval(x + w * 0.16, y + h * 0.24, h * 0.1, h * 0.1, { fill: '#ffe07a', w: 0 }) +
    path(
      `M${f(x)} ${f(y + h * 0.7)}Q${f(x + w * 0.3)} ${f(y + h * 0.42)} ${f(x + w * 0.62)} ${f(y + h * 0.68)}T${f(x + w)} ${f(y + h * 0.6)}V${f(y + h)}H${f(x)}Z`,
      { fill: '#8fd06a', w: 0 },
    ) +
    path(
      `M${f(x)} ${f(y + h * 0.86)}Q${f(x + w * 0.5)} ${f(y + h * 0.7)} ${f(x + w)} ${f(y + h * 0.88)}V${f(y + h)}H${f(x)}Z`,
      { fill: '#62bd49', w: 0 },
    ) +
    at(x + w * 0.52, y + h * 0.95, beast(who, { mood: 'sly' }), k) +
    '</g>' +
    box(x, y, w, h, 0, { ink: line, w: 2.6 })
  )
}
/** Its squares, so many of them. */
function squares({ x, y, c, cols, rows }: Frame, many: number, fill: string): string {
  let s = ''
  for (let i = 0; i < Math.ceil(many); i++) {
    const [a, b] = [x + (i % cols) * c, y + Math.floor(i / cols) * c]
    s += `<g opacity="${Math.min(1, many - i).toFixed(2)}">${box(a, b, c, c, 0, { fill, ink: '#0f5f55', w: 2.6 })}${sign(a + c / 2, b + c / 2, String(i + 1), Math.min(26, c * 0.42), '#fff')}</g>`
  }
  void rows
  return s
}
/** The length of a side, beside it. */
function length(x: number, y: number, text: string, size: number, ink: string): string {
  const w = widthOf(text, size, 700) + size * 0.7
  return (
    box(x - w / 2, y - size * 0.72, w, size * 1.44, 7, { fill: '#fffef8', ink, w: 2.4 }) +
    sign(x, y, text, size, ink)
  )
}
/** Written math, some of it in an ink of its own. */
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
  const size = Math.max(18, Math.min(34, a.w * 0.062, a.h * 0.1))
  const side = Math.max(14, Math.min(20, size * 0.72))
  const cx = a.x + a.w / 2
  /** A frame in the middle of a part of the picture. */
  const hang = (
    cols: number,
    rows: number,
    x: number,
    w: number,
    y: number,
    h: number,
    most = 110,
    // What its numbers need beside it and over it.
    [mx, my]: readonly [number, number] = [side * 5.4, side * 3.6],
  ): Frame => {
    const c = Math.min(most, (w - mx) / (cols + 0.4), (h - my) / (rows + 0.4))
    return { cols, rows, c, x: x + (w - c * cols) / 2, y: y + (h - c * rows) / 2 }
  }
  /** The numbers at its sides: `on` says which are there, from the top clockwise. */
  const sides = (
    q: Frame,
    texts: readonly string[],
    on: (i: number) => number,
    ink: string,
  ): string => {
    const e = Math.max(9, q.c * 0.2)
    const [w, h] = [q.c * q.cols, q.c * q.rows]
    const spots = [
      [q.x + w / 2, q.y - e - side * 0.4],
      [q.x + w + e + side * 0.9, q.y + h / 2],
      [q.x + w / 2, q.y + h + e + side * 0.4],
      [q.x - e - side * 0.9, q.y + h / 2],
    ] as const
    return texts
      .map((s, i) =>
        s ? fade(on(i), length(spots[i]?.[0] ?? 0, spots[i]?.[1] ?? 0, s, side, ink)) : '',
      )
      .join('')
  }

  /** Where its math is, close under it. */
  const below = (q: Frame): number => q.y + q.c * (q.rows + 0.2) + side * 1.2 + size * 1.1

  if (book === 0 && page < 2) {
    const q = hang(3, 2, a.x, a.w, a.y, a.h - size * 1.7)
    const ey = Math.min(a.y + a.h - size * 0.95, below(q))
    if (page === 0)
      return (
        picture(q, 'goat', { lit: true }) +
        sides(q, ['3 in', '2 in', '3 in', '2 in'], (i) => step(i, 420), TERM) +
        fade(
          step(4, 420),
          math(cx, ey, size, ['3 + 2 + 3 + 2', TERM], ['=', INK], ['10 inches', INK]),
        )
      )
    return (
      picture(q, 'goat', { faint: true }) +
      squares(q, 6 * run(300, 1500), LIT) +
      sides(q, ['3 in', '', '', '2 in'], () => 1, INK) +
      fade(step(3), math(cx, ey, size, ['2 × 3', LIT], ['=', INK], ['6 squares', INK]))
    )
  }
  if (book === 0) {
    const across = a.w > a.h * 1.25
    const half = across ? a.w / 2 : a.h / 2
    const parts = [0, 1].map((i) => {
      const [x, y, w, h] = across
        ? [a.x + i * half, a.y, half, a.h]
        : [a.x, a.y + i * half, a.w, half]
      const [cols, rows] = i ? [4, 1] : [3, 2]
      const small = size * 0.82
      // The two are at one scale, and their words close under them.
      const c = Math.min(74, (w - side * 4) / 4.4, (h - side * 2 - small * 3.4) / 2.4)
      const high = c * rows
      const top = y + (h - c * 2 - small * 3.4) / 2 + side * 0.6 + (across ? c * 2 - high : 0)
      const it = { cols, rows, c, x: x + (w - c * cols) / 2 + side * 0.6, y: top }
      const under = it.y + high + c * 0.2
      return (
        picture(it, 'pig', { faint: true }) +
        squares(it, cols * rows * run(300 + i * 900, 700), i ? '#e07a3c' : LIT) +
        sides(it, [`${String(cols)} in`, '', '', `${String(rows)} in`], () => 1, INK) +
        fade(
          step(1 + i * 1.4),
          math(x + w / 2, under + small * 1.05, small, ['frame: 10 inches', TERM]),
        ) +
        fade(
          step(1.4 + i * 1.4),
          math(x + w / 2, under + small * 2.3, small, [
            `inside: ${String(cols * rows)} squares`,
            i ? '#b3541c' : LIT,
          ]),
        )
      )
    })
    return parts.join('')
  }
  if (page === 0) {
    const across = a.w > a.h * 1.15
    const half = across ? a.w / 2 : a.h / 2
    return [0, 1]
      .map((i) => {
        const [x, y, w, h] = across
          ? [a.x + i * half, a.y, half, a.h]
          : [a.x, a.y + i * half, a.w, half]
        const q = hang(3, 2, x, w, y, h - size * 1.7, 90, [22, 18])
        return fade(
          step(i),
          picture(q, 'cow', i ? { faint: true } : { lit: true, faint: true }) +
            (i ? squares(q, 6, LIT) : '') +
            sign(
              x + w / 2,
              q.y + q.c * 2.2 + size * 1.05,
              i ? 'area' : 'perimeter',
              size,
              i ? LIT : TERM,
            ),
        )
      })
      .join('')
  }
  if (page === 1) {
    const q = hang(3, 2, a.x, a.w, a.y, a.h - size * 2.9)
    const small = size * 0.78
    return (
      picture(q, 'sheep') +
      sides(q, ['length', '', '', 'width'], (i) => step(i ? 1 : 0), TERM) +
      fade(
        step(2),
        math(
          cx,
          Math.min(a.y + a.h - small * 2.5, below(q)),
          small,
          ['perimeter', TERM],
          ['= 2 × (3 + 2) = 10', INK],
        ),
      ) +
      fade(
        step(3),
        math(
          cx,
          Math.min(a.y + a.h - small, below(q) + small * 1.5),
          small,
          ['area', LIT],
          ['= 3 × 2 = 6', INK],
        ),
      )
    )
  }
  const q = hang(3, 2, a.x, a.w, a.y, a.h - size * 1.7)
  const found = step(3)
  return (
    picture(q, 'goose', { faint: true }) +
    squares(q, 6, LIT) +
    sides(q, ['', '', '', '2 in'], () => 1, INK) +
    fade(
      1 - found,
      sides(q, ['?'], () => 1, TERM),
    ) +
    fade(
      found,
      sides(q, ['3 in'], () => 1, TERM),
    ) +
    fade(
      step(2),
      math(
        cx,
        Math.min(a.y + a.h - size * 0.95, below(q)),
        size,
        ['6 ÷ 2', LIT],
        ['=', INK],
        ['3', TERM],
      ),
    )
  )
}
