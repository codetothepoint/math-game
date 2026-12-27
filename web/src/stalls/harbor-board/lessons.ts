// Harbor Board's lessons on one long street (specs/stalls/w04-harbor-board.md HB-21, HB-22), with no ships in them.
import { box, INK, line, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, LIT, move, sign, TERM } from '../shop/look.ts'
import { tick } from './harbor.ts'

const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const GRAY = '#a9b9b6'
const PLACES = ['ones', 'tens', 'hundreds', 'thousands']

/** A house with its number over the door, standing on y = 0, 120 wide and 130 tall. */
const house = (x: number, y: number, k: number, wall: string, roof: string, text: string): string =>
  move(
    x,
    y,
    box(-46, -76, 92, 76, 4, { fill: wall, w: 4.5 }) +
      path(
        line([
          [-60, -72],
          [0, -126],
          [60, -72],
        ]),
        { fill: roof, w: 4.5 },
      ) +
      box(-13, -40, 26, 40, 4, { fill: '#7a4522', w: 4 }) +
      box(-39, -36, 19, 19, 3, { fill: '#a8dcef', w: 3.4 }) +
      box(20, -36, 19, 19, 3, { fill: '#a8dcef', w: 3.4 }) +
      box(-37, -73, 74, 28, 6, { fill: '#fffdf4', w: 3.4 }) +
      sign(0, -59, text, 22),
    ` scale(${k.toFixed(2)})`,
  )
const road = (x: number, y: number, w: number): string =>
  box(x, y, w, 26, 6, { fill: '#8f9aa3', w: 4 }) +
  path(`M${String(x + 14)} ${String(y + 13)}h${String(w - 28)}`, {
    ink: '#fff6d8',
    w: 3.6,
    more: 'stroke-dasharray="14 12"',
  })

/** Numbers one under another, each digit in its place. `x` is the middle of the ones. */
interface Table {
  readonly x: number
  readonly y: number
  readonly col: number
  readonly row: number
  readonly size: number
}
const midOf = (t: Table, zeros: number): number => t.x - zeros * t.col
function digits(t: Table, i: number, text: string, ink: (zeros: number) => string): string {
  const own = text.replace(',', '')
  const y = t.y + i * t.row
  return (
    [...own]
      .map((c, j) => {
        const zeros = own.length - 1 - j
        return sign(midOf(t, zeros), y, c, t.size, ink(zeros))
      })
      .join('') +
    (own.length > 3
      ? sign((midOf(t, 3) + midOf(t, 2)) / 2, y + t.size * 0.06, ',', t.size, ink(3))
      : '')
  )
}
/** The places' names over their columns, with a line under them. */
const heads = (
  t: Table,
  y: number,
  size: number,
  on: (zeros: number) => boolean = () => true,
): string =>
  PLACES.map((name, zeros) => sign(midOf(t, zeros), y, name, size, on(zeros) ? INK : GRAY)).join(
    '',
  ) +
  path(`M${String(midOf(t, 3.5))} ${String(y + size)}H${String(midOf(t, -0.5))}`, {
    ink: '#9fcac3',
    w: 3,
  })
const ringed = (t: Table, zeros: number, from: number, rows: number, ink = TERM): string =>
  box(
    midOf(t, zeros) - Math.min(t.col * 0.36, t.size * 0.46),
    t.y + from * t.row - t.size * 0.58,
    Math.min(t.col * 0.72, t.size * 0.92),
    (rows - 1) * t.row + t.size * 1.16,
    t.size * 0.4,
    { fill: '#fff6dc', ink, w: 5 },
  )

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const col = Math.min(96, a.w / 4.25)
  const small = Math.min(17, col / 5.1)
  const table = (y: number, row: number, size: number): Table => ({
    x: cx + col * 1.5,
    y,
    col,
    row,
    size,
  })
  if (book === 0 && page === 0) {
    const k = Math.min(1.25, a.h / 330, a.w / 320)
    const y = a.y + a.h * 0.43
    const row = Math.min(70, a.h * 0.17)
    const at = table(a.y + a.h * 0.7, row, Math.min(58, row * 0.88))
    return (
      house(cx - a.w * 0.23, y, k, '#ffe0b0', '#d95b45', '4,635') +
      house(cx + a.w * 0.23, y, k, '#d8ecfa', '#2f9c93', '4,652') +
      road(a.x + 10, y, a.w - 20) +
      fade(
        step(1),
        heads(at, at.y - row * 0.5 - small * 1.15, small, (z) => z === 3) +
          ringed(at, 3, 0, 2, LIT),
      ) +
      fade(step(0), digits(at, 0, '4,635', () => INK) + digits(at, 1, '4,652', () => INK))
    )
  }
  if (book === 0 && page === 1) {
    const row = Math.min(110, a.h * 0.25)
    const at = table(a.y + a.h * 0.33, row, Math.min(92, row * 0.9, col * 1.05))
    const [m, h, d] = [step(0), step(1), step(2)]
    const ink = (zeros: number): string =>
      (zeros === 3 && m > 0.5) || (zeros === 2 && h > 0.5) ? GRAY : INK
    const under = at.y + row * 1.62 + small * 1.5
    const match = (zeros: number, k: number): string =>
      fade(k, tick(midOf(at, zeros), under, small * 1.05))
    return (
      heads(at, at.y - row * 0.62 - small * 0.4, small) +
      (d > 0 ? fade(d, ringed(at, 1, 0, 2)) : '') +
      digits(at, 0, '4,635', ink) +
      digits(at, 1, '4,652', ink) +
      match(3, m) +
      match(2, h) +
      fade(step(3), sign(midOf(at, 1), under, '3 < 5', small * 1.7, TERM))
    )
  }
  if (book === 0) {
    const k = Math.min(1.35, a.h / 330, a.w / 330)
    const y = a.y + a.h * 0.56
    const size = Math.min(62, a.h * 0.17, a.w * 0.125)
    return (
      house(cx - a.w * 0.24, y, k, '#ffe0b0', '#d95b45', '4,635') +
      house(cx + a.w * 0.24, y, k, '#d8ecfa', '#2f9c93', '4,652') +
      road(a.x + 10, y, a.w - 20) +
      fade(step(0), arrow(cx - a.w * 0.3, y + 50, cx + a.w * 0.3, y + 50, LIT, 6)) +
      fade(
        step(1),
        sign(cx - size * 2, y + 74 + size * 0.7, '4,635', size) +
          sign(cx, y + 74 + size * 0.7, '<', size, TERM) +
          sign(cx + size * 2, y + 74 + size * 0.7, '4,652', size),
      )
    )
  }
  if (page === 0) {
    // Up to the comma, and after it.
    const size = Math.min(130, a.h * 0.36, a.w * 0.27)
    const y = a.y + a.h * 0.32
    const [four, rest] = [cx - size * 0.98, cx + size * 0.42]
    const words = Math.min(27, a.w / 14)
    const brace = (x: number, w: number, ink: string): string =>
      path(
        `M${(x - w / 2).toFixed(1)} ${(y + size * 0.55).toFixed(1)}v12H${(x + w / 2).toFixed(1)}v-12M${x.toFixed(1)} ${(y + size * 0.55 + 12).toFixed(1)}v14`,
        { ink, w: 5 },
      )
    const by = y + size * 0.55 + 26 + words
    return (
      sign(four, y, '4', size, step(0) > 0.5 ? LIT : INK) +
      sign(cx - size * 0.56, y + size * 0.05, ',', size, TERM) +
      sign(rest, y, '635', size, step(1) > 0.5 ? '#1463a8' : INK) +
      fade(
        step(0),
        brace(four, size * 0.62, LIT) +
          sign(Math.max(four, a.x + words * 2.2), by, 'four', words, LIT) +
          sign(Math.max(four, a.x + words * 2.6), by + words * 1.15, 'thousand,', words, LIT),
      ) +
      fade(
        step(1),
        brace(rest, size * 1.72, '#1463a8') +
          sign(rest + words * 0.6, by, 'six hundred', words, '#1463a8') +
          sign(rest + words * 0.6, by + words * 1.15, 'thirty-five', words, '#1463a8'),
      )
    )
  }
  const row = Math.min(110, a.h * 0.27)
  const at = table(a.y + a.h * 0.4, row, Math.min(92, row * 0.9, col * 1.05))
  if (page === 1)
    return (
      heads(at, at.y - row * 0.62 - small * 0.4, small) +
      (step(0) > 0 ? fade(step(0), ringed(at, 2, 0, 1, LIT) + ringed(at, 1, 0, 1, LIT)) : '') +
      digits(at, 0, '4,006', (z) => (z === 1 || z === 2 ? LIT : INK)) +
      fade(
        step(1),
        digits(at, 1, '46', () => GRAY),
      ) +
      fade(
        step(1),
        arrow(midOf(at, 2.9), at.y + row * 0.62, midOf(at, 1.5), at.y + row * 0.92, GRAY, 5),
      )
    )
  return (
    heads(at, at.y - row * 0.62 - small * 0.4, small) +
    (step(0) > 0 ? fade(step(0), ringed(at, 3, 0, 2)) : '') +
    digits(at, 0, '999', () => INK) +
    digits(at, 1, '1,000', () => INK) +
    fade(step(1), sign(cx, at.y + row * 1.85, '999 < 1,000', Math.min(52, a.w * 0.1), TERM))
  )
}
