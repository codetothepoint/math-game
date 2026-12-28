// The three pictures of "For real?" (specs/stalls/w09-fine-print.md FP-32), as SVG text, each 258 by 150.
import { C } from '../../places/world-09/colors.js'
import { MEANS } from '../shop/hollow.ts'
import { box, dot, path, put, text } from '../shop/pen.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'

const back = (fill: string): string => box(0, 0, 258, 150, 0, { fill })
/** A ticket with its two bites, its middle at 0, 0. */
const ticket = (w: number, h: number, fill: string): string => {
  const [x, y] = [w / 2, h / 2]
  return path(
    `M${String(-x)} ${String(-y)}H${String(x)}V-8a8 8 0 0 0 0 16V${String(y)}H${String(-x)}V8a8 8 0 0 0 0 -16z`,
    { fill, ink: INK, w: 2.6 },
  )
}
const line = (x: number, y: number, w: number, ink = '#b9aeb8', h = 5): string =>
  path(`M${String(x)} ${String(y)}h${String(w)}`, { ink, w: h })
/** A small price on the ticket, and a receipt that goes on and on. */
function small(): string {
  let rows = ''
  const fees = [46, 34, 52, 40] as const
  fees.forEach((w, i) => {
    const y = -46 + i * 18
    rows += line(-38, y, w, i ? '#cf8d7b' : '#b9aeb8') + line(26, y, 14, i ? MEANS.every : INK)
  })
  return (
    back('#e6d3c8') +
    put(66, 74, 1, ticket(108, 66, '#f7dfa0') + text(0, 1, 27, '$20'), -8) +
    put(
      182,
      76,
      1,
      path('M-50 -64H50V62l-10 -8l-10 8l-10 -8l-10 8l-10 -8l-10 8l-10 -8l-10 8l-10 -8l-10 8z', {
        fill: PAPER,
        ink: INK,
        w: 2.6,
      }) +
        rows +
        path('M-40 22H40', { ink: INK, w: 2 }) +
        text(14, 36, 22, '$34', { fill: MEANS.every }),
      4,
    )
  )
}
/** A ticket that says all of it at once. */
const full = (): string =>
  back('#c9dde0') +
  put(
    129,
    76,
    1,
    ticket(196, 104, PAPER) +
      path('M44 -44V44', { ink: '#b9aeb8', w: 3, more: 'stroke-dasharray="2 9"' }) +
      line(-80, -30, 64) +
      line(-80, -16, 40) +
      box(-84, 0, 112, 40, 12, { fill: GOLD, ink: INK, w: 2.4 }) +
      text(-28, 20.5, 29, '$34') +
      dot(71, 0, 15, { fill: '#3f8a72', ink: '#163f38', w: 2.4 }) +
      path('M64 0l5 6l10 -12', { ink: '#fff', w: 4.4 }),
    -3,
  )
/** A magnifying glass over one line of a bill. */
function ask(): string {
  let rows = ''
  for (let i = 0; i < 6; i++) {
    const y = 28 + i * 19
    rows += line(50, y, 58 - ((i * 17) % 24)) + line(138, y, 20, '#8f8598')
  }
  return (
    back('#dfe3cf') +
    put(
      0,
      0,
      1,
      box(36, 10, 138, 160, 6, { fill: PAPER, ink: INK, w: 2.6 }) +
        rows +
        path('M176 104L212 138', { ink: INK, w: 17 }) +
        path('M177 105L211 137', { ink: C.wood, w: 11 }) +
        dot(142, 74, 44, { fill: '#e8f4f3', ink: INK, w: 9 }) +
        dot(142, 74, 44, { ink: C.steel, w: 4.4 }) +
        box(108, 61, 68, 26, 7, { fill: '#ffe9ae' }) +
        line(114, 74, 24, INK, 7) +
        text(158, 75, 20, '$9', { fill: MEANS.every }) +
        path('M116 48q8 -12 22 -12', { ink: '#fff', w: 5 }),
    ) +
    text(224, 48, 52, '?', { fill: MEANS.times })
  )
}
export const PICTURES = [small(), full(), ask()] as const
