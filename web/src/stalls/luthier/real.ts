// The three pictures of "For real?" (specs/stalls/w09-luthier.md LU-32), as SVG text, each 258 by 150.
import { box, dot, f, path, text } from '../shop/pen.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { along } from './fit.ts'

const WOOD = '#5d3a34'
const BODY = '#d08b4c'
const BONE = '#d9d4c4'
/** A fingerboard from the nut at x, with so many frets of a string that is `long` in all. */
function board(x: number, y: number, h: number, long: number, frets: number, over = 8): string {
  const end = x + long * along(frets) + over
  let s = box(x, y, end - x, h, 1, { fill: WOOD, ink: INK, w: 2.2 })
  for (let k = 1; k <= frets; k++)
    s += path(`M${f(x + long * along(k))} ${f(y + 1.5)}v${f(h - 3)}`, { ink: BONE, w: 3 })
  return s + box(x - 3, y - 2, 6, h + 4, 1.5, { fill: '#fffaf0', ink: INK, w: 1.6 })
}
const strings = (x0: number, x1: number, y: number, h: number, n: number): string =>
  Array.from({ length: n }, (_, i) =>
    path(`M${f(x0)} ${f(y + (h * (i + 0.5)) / n)}H${f(x1)}`, { ink: '#e9e1cf', w: 1.3 }),
  ).join('')

/** The neck close up: each fret nearer to the next. */
function frets(): string {
  const [x, long] = [22, 330]
  let s =
    box(0, 0, 258, 150, 0, { fill: '#e8d9c4' }) +
    board(x, 52, 62, long, 12, 60) +
    strings(0, 258, 52, 62, 6)
  // How long each one is, over it.
  for (let k = 0; k < 9; k++) {
    const [a, b] = [x + long * along(k), x + long * along(k + 1)]
    s += path(`M${f(a + 3)} 42V34H${f(b - 3)}V42`, { ink: k % 2 ? '#26766f' : '#b9472f', w: 3 })
  }
  return s + path('M30 130H224m-9 -7l9 7l-9 7', { ink: INK, w: 3 })
}
/** A whole guitar: from both ends it is as far to the twelfth fret. */
function halfway(): string {
  const [x, long] = [24, 204]
  const mid = x + long / 2
  return (
    box(0, 0, 258, 150, 0, { fill: '#cfe0dc' }) +
    path(
      'M144 74C144 44 160 34 178 38C190 41 194 48 202 44C212 40 218 24 270 22V126C218 124 212 108 202 104C194 100 190 107 178 110C160 114 144 104 144 74z',
      { fill: BODY, ink: INK, w: 2.4 },
    ) +
    dot(184, 74, 15, { fill: '#2a1a1c', ink: '#f4c75e', w: 3 }) +
    path('M24 63L4 58V90L24 85z', { fill: '#7b4b3e', ink: INK, w: 2 }) +
    board(x, 62, 24, long, 19, 3) +
    strings(6, x + long, 62, 24, 4) +
    box(x + long - 4, 60, 8, 28, 2, { fill: WOOD, ink: INK, w: 1.8 }) +
    path(`M${f(mid)} 50V100`, { ink: INK, w: 7 }) +
    path(`M${f(mid)} 50V100`, { ink: GOLD, w: 4 }) +
    path(`M${f(x)} 118V126H${f(mid - 4)}V118M${f(mid + 4)} 118V126H${f(x + long)}V118`, {
      ink: INK,
      w: 3,
    }) +
    box(mid - 14, 22, 28, 24, 7, { fill: GOLD, ink: INK, w: 2 }) +
    text(mid, 34, 16, '12')
  )
}
/** A ruler against the frets: none of them meets a mark. */
function never(): string {
  const [x, long] = [16, 300]
  let ticks = ''
  let s =
    box(0, 0, 258, 150, 0, { fill: '#f1e2bd' }) +
    board(x, 18, 50, long, 11, 40) +
    strings(0, 258, 18, 50, 5)
  // Each in so many equal parts of the string.
  for (let k = 0; k <= 24; k++) ticks += `M${f(x + (long * k) / 32)} 100v${k % 4 ? '9' : '17'}`
  s += box(x - 8, 99, 262, 36, 3, { fill: '#fff6da', ink: '#8a5a12', w: 2.2 })
  s += path(ticks, { ink: '#6d4a16', w: 1.8 })
  for (const k of [2, 4, 6, 9]) {
    const at = x + long * along(k)
    s += path(`M${f(at)} 70V112`, { ink: '#b9472f', w: 2.6, more: 'stroke-dasharray="5 4"' })
    s += dot(at, 112, 3.6, { fill: '#b9472f', ink: PAPER, w: 1.4 })
  }
  return s
}
export const PICTURES = [frets(), halfway(), never()] as const
