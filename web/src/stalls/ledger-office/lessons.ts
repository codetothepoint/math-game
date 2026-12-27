// The Ledger Office's lessons: a hat for $27 paid out of $52, in tens and ones (specs/stalls/w04-ledger-office.md LO-21, LO-22).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, LIT, ring, sign, TERM, WARM } from '../shop/look.ts'
import type { Rect } from '../shop/kind.ts'

const n = (v: number): string => v.toFixed(1)
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const DIM = '#8a7a6a'

/** A ten, w wide, its corner at x, y. */
const ten = (x: number, y: number, w: number, k = 1): string =>
  fade(
    k,
    box(x, y, w, w * 0.5, w * 0.06, {
      fill: '#a9dba0',
      ink: '#2f6b35',
      w: Math.max(2, w * 0.045),
    }) +
      oval(x + w / 2, y + w * 0.25, w * 0.17, w * 0.17, {
        fill: '#dff3d6',
        ink: '#4e9a52',
        w: Math.max(1.4, w * 0.03),
      }) +
      sign(x + w / 2, y + w * 0.25, '10', w * 0.21, '#1f5a28'),
  )
/** A dollar coin. */
const one = (x: number, y: number, r: number, k = 1): string =>
  fade(
    k,
    oval(x, y + r * 0.12, r, r, { fill: '#b9851c', ink: '#6b4708', w: Math.max(1.6, r * 0.13) }) +
      oval(x, y, r * 0.82, r * 0.82, {
        fill: '#ffd75e',
        ink: '#d9a227',
        w: Math.max(1, r * 0.09),
      }) +
      sign(x, y, '1', r * 1.05, '#6b4708'),
  )
/** The hat, w wide, its brim's middle at x, y, with its price on it. */
function hat(x: number, y: number, w: number): string {
  const s = w / 100
  const p = (d: string): string => d.replace(/-?[\d.]+/g, (v) => n(Number(v) * s))
  return (
    `<g transform="translate(${n(x)} ${n(y)})">` +
    path(p('M-30 -4Q-32 -52 -14 -50Q0 -42 14 -50Q32 -52 30 -4Z'), { fill: '#7a5a9e', w: 4 }) +
    path(p('M-31 -16Q0 -6 31 -16L30 -4Q0 6 -30 -4Z'), { fill: '#fbc84a', w: 3 }) +
    path(p('M-52 -2Q0 -14 52 -2Q30 16 0 16T-52 -2Z'), { fill: '#7a5a9e', w: 4 }) +
    path(p('M34 8L44 22'), { ink: INK, w: 2.5 }) +
    box(26 * s, 20 * s, 44 * s, 25 * s, 5, { fill: '#fffaf0', w: 3 }) +
    sign(48 * s, 32.5 * s, '$27', 17 * s, TERM) +
    '</g>'
  )
}
/** Money in two columns, tens and ones, in a box: `tens` and `ones` say how much of each one shows, from 0 to 1. */
function purse(r: Rect, tens: readonly number[], ones: readonly number[], trade = 0): string {
  const left = r.w * 0.44
  const w = Math.min(left * 0.62, r.h * 0.34)
  const high = r.h - 26
  const gap = Math.min(w * 0.42, (high - w * 0.5 - 10) / Math.max(1, tens.length - 1))
  const y0 = r.y + 8 + (high - 8 - (w * 0.5 + gap * (tens.length - 1))) / 2
  let s =
    box(r.x, r.y, r.w, r.h, 14, { fill: '#fff6dc', ink: '#c9a26b', w: 3.5 }) +
    path(`M${n(r.x + left)} ${n(r.y + 8)}V${n(r.y + r.h - 8)}`, { ink: '#e0c08c', w: 3 })
  tens.forEach((k, i) => {
    s += ten(r.x + (left - w) / 2, y0 + i * gap, w, k)
  })
  const wide = r.w - left
  const cols = ones.length > 6 ? 4 : Math.max(2, Math.min(3, ones.length))
  const rows = Math.ceil(ones.length / cols)
  const cell = Math.min((wide - 14) / cols, (high - 10) / Math.max(rows, 2), w * 0.62)
  const x0 = r.x + left + wide / 2 - (cell * (cols - 1)) / 2
  const y1 = r.y + 4 + high / 2 - (cell * (rows - 1)) / 2
  ones.forEach((k, i) => {
    s += one(x0 + (i % cols) * cell, y1 + Math.floor(i / cols) * cell, cell * 0.42, k)
  })
  if (trade > 0) {
    const y = y0 + (tens.length - 1) * gap + w * 0.32
    s += fade(trade, arrow(r.x + (left + w) / 2 + 8, y, r.x + left + wide * 0.32, y, TERM, 5))
  }
  s +=
    sign(r.x + left / 2, r.y + r.h - 14, 'tens', 17, DIM) +
    sign(r.x + left + wide / 2, r.y + r.h - 14, 'ones', 17, DIM)
  return s
}
interface Sum {
  readonly top: readonly [string, string]
  readonly op: string
  readonly low: readonly [string, string]
  readonly out: readonly [string, string]
}
/** A sum of two digits in columns, its middle at x, y. `small` are the little numbers over it. */
function columns(
  x: number,
  y: number,
  size: number,
  { top, op, low, out }: Sum,
  small: readonly [string, string],
  [over, done]: readonly [number, number],
  cross: boolean,
): string {
  const [a, b] = [x - size * 0.1, x + size * 0.85]
  const line = size * 1.12
  const at = (k: number): number => y + (k - 0.75) * line
  const put = (k: number, two: readonly [string, string], ink?: string): string =>
    sign(a, at(k), two[0], size, ink) + sign(b, at(k), two[1], size, ink)
  let s =
    put(0, top) +
    put(1, low) +
    sign(x - size * 1.15, at(1), op, size) +
    path(`M${n(x - size * 1.6)} ${n(at(1.52))}H${n(x + size * 1.4)}`, { w: 4.5 }) +
    fade(done, put(2.05, out, LIT))
  let notes = ''
  for (const [k, cx] of [
    [0, a],
    [1, b],
  ] as const) {
    if (!small[k]) continue
    notes += sign(cx, at(-0.82), small[k], size * 0.62, TERM)
    if (cross)
      notes += path(
        `M${n(cx - size * 0.3)} ${n(at(0) + size * 0.3)}L${n(cx + size * 0.3)} ${n(at(0) - size * 0.3)}`,
        { ink: TERM, w: 3.5 },
      )
  }
  s += fade(over, notes)
  return s
}
const all = (many: number, k = 1): number[] => Array.from({ length: many }, () => k)
const MINUS: Sum = { top: ['5', '2'], op: '−', low: ['2', '7'], out: ['2', '5'] }

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cy = a.y + a.h / 2
  // A picture on the left and what it is about on the right, or one over the other where the page is tall.
  const wide = a.w > a.h * 1.35
  const half = (i: 0 | 1, part = 0.56): Rect =>
    wide
      ? i === 0
        ? { x: a.x + 6, y: a.y + 6, w: a.w * part - 12, h: a.h - 12 }
        : { x: a.x + a.w * part, y: a.y, w: a.w * (1 - part), h: a.h }
      : i === 0
        ? { x: a.x + 6, y: a.y + 6, w: a.w - 12, h: a.h * part - 12 }
        : { x: a.x, y: a.y + a.h * part, w: a.w, h: a.h * (1 - part) }
  const mid = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2]
  if (book === 0 && page === 0) {
    const [l, r] = [half(0), half(1)]
    const [x, y] = mid(r)
    const w = Math.min(r.w * 0.62, r.h * 0.72, 190)
    return purse(l, all(5), all(2)) + fade(step(0), hat(x - w * 0.1, y + w * 0.08, w))
  }
  if (book === 0 && page === 1) {
    // One ten goes, and ten ones come.
    const gone = step(0, 500, 500)
    const come = Array.from({ length: 12 }, (_, i) => (i < 2 ? 1 : step(1 + (i - 2) * 0.22)))
    const l = { x: a.x + a.w * 0.06, y: a.y + 6, w: a.w * 0.88, h: a.h - 12 }
    const r = wide
      ? l
      : { ...l, y: cy - Math.min(a.h - 12, a.w * 0.72) / 2, h: Math.min(a.h - 12, a.w * 0.72) }
    return purse(r, [1, 1, 1, 1, 1 - gone * 0.8], come, step(0))
  }
  if (book === 0) {
    const [l, r] = [half(0, 0.6), half(1, 0.6)]
    const paid = step(0, 500, 500)
    const [x, y] = mid(r)
    const size = Math.min(46, r.h * 0.2, r.w * 0.2)
    const fs = Math.min(30, r.w * 0.12, r.h * 0.15)
    return (
      purse(
        l,
        [1, 1, 1 - paid * 0.8, 1 - paid * 0.8],
        Array.from({ length: 12 }, (_, i) => (i < 5 ? 1 : 1 - paid * 0.8)),
      ) +
      fade(step(1), sign(x, y - size * 1.15, '12 − 7 = 5', fs)) +
      fade(step(2), sign(x, y - size * 0.1, '4 − 2 = 2', fs)) +
      fade(step(3), sign(x, y + size * 1.2, '$25', size * 1.25, LIT))
    )
  }
  if (page === 0) {
    const [l, r] = [half(0, 0.5), half(1, 0.5)]
    const size = Math.min(56, l.h * 0.22, l.w * 0.26)
    const [x, y] = mid(l)
    const both = { x: r.x + 4, y: r.y + r.h * 0.12, w: r.w - 12, h: r.h * 0.76 }
    const b = y - size * 0.75 * 1.12 - size * 0.92
    return (
      columns(x, y, size, MINUS, ['4', '12'], [step(0), step(2)], true) +
      fade(step(1), ring(x + size * 0.4, b, size * 1.05, size * 0.5)) +
      purse(both, all(4), all(12))
    )
  }
  if (page === 1) {
    const [l, r] = [half(0, 0.5), half(1, 0.5)]
    const size = Math.min(56, l.h * 0.22, l.w * 0.26)
    const [x, y] = mid(l)
    const both = { x: r.x + 4, y: r.y + r.h * 0.08, w: r.w - 12, h: r.h * 0.84 }
    const tied = step(1, 700, 500)
    // Ten of the fourteen fade as the sixth ten comes.
    return (
      columns(
        x,
        y,
        size,
        { top: ['3', '8'], op: '+', low: ['2', '6'], out: ['6', '4'] },
        ['1', ''],
        [tied, step(2)],
        false,
      ) +
      purse(
        both,
        [...all(5), tied],
        Array.from({ length: 14 }, (_, i) => (i < 4 ? 1 : 1 - tied * 0.8)),
      )
    )
  }
  const w = Math.min(a.w * 0.26, a.h * 0.3, 190)
  const size = Math.min(44, a.h * 0.14, a.w * 0.085)
  /** Five tens and a row of ones are the highest, and what they come to is written under them. */
  const tall = w * 1.84
  const top = cy - (tall + size * 1.7) / 2
  const at = (k: number): number => a.x + a.w * k
  const pile = (x: number, tens: number, ones: number): string => {
    const y = top + (5 - tens) * w * 0.27
    return (
      Array.from({ length: tens }, (_, i) => ten(x - w * 0.36, y + i * w * 0.27, w * 0.72)).join(
        '',
      ) +
      Array.from({ length: ones }, (_, i) =>
        one(
          x + ((i % 4) - Math.min(3, ones - 1) / 2) * w * 0.2,
          top + w * 1.56 + Math.floor(i / 4) * w * 0.2,
          w * 0.095,
        ),
      ).join('')
    )
  }
  const ey = top + tall + size
  return (
    fade(step(0), pile(at(0.2), 2, 5) + sign(at(0.2), ey, '25', size, LIT)) +
    fade(
      step(1),
      sign(at(0.35), ey, '+', size) + pile(at(0.5), 2, 7) + sign(at(0.5), ey, '27', size, WARM),
    ) +
    fade(
      step(2),
      sign(at(0.66), ey, '=', size) + pile(at(0.8), 5, 2) + sign(at(0.8), ey, '52', size, TERM),
    )
  )
}
