// The three pictures of "For real?" (specs/stalls/w09-glass-studio.md GL-32), as SVG text, each 258 by 150.
import { box, dot, f, oval, path, put, text } from '../shop/pen.ts'
import { INK } from '../shop/world-09.ts'
import { broken, glass, PAINTS, type Paint } from './pieces.ts'
import type { Piece } from './rules.ts'

const paint = (i: number): Paint => {
  const it = PAINTS[i]
  if (!it) throw new Error('no paint')
  return it
}
const shelf = (y: number): string =>
  box(0, y, 258, 9, 2, { fill: '#c08a5a', ink: '#5b3324', w: 2.2 }) +
  box(0, y + 9, 258, 4, 0, { fill: 'rgba(60,35,40,.22)' })
/** A bowl that looks whole, and the same one some days later. */
function strain(): string {
  const day = (x: number, words: string): string =>
    box(x - 38, 11, 76, 21, 6, { fill: '#fffaf0', ink: INK, w: 2 }) + text(x, 21.5, 14, words)
  return (
    box(0, 0, 258, 150, 0, { fill: '#dfeae4' }) +
    shelf(126) +
    day(66, 'today') +
    day(192, 'days later') +
    put(66, 126, 1.35, glass('bowl', 100, paint(1), 2)) +
    // The strain that nobody sees: lines that push outward.
    path('M48 96l-9 -8M66 92v-12M84 96l9 -8', {
      ink: '#c0392b',
      w: 2.4,
      more: 'stroke-dasharray="3 4"',
    }) +
    path('M118 104h18m-7 -6l7 6l-7 6', { ink: INK, w: 3.4 }) +
    put(192, 126, 1.35, broken('bowl', 100, paint(1), 1, 0.75))
  )
}
/** The studio at night, with a full kiln still warm. */
function night(): string {
  const stars: readonly (readonly [number, number])[] = [
    [150, 24],
    [172, 44],
    [196, 22],
    [226, 34],
    [240, 60],
  ]
  let bricks = ''
  for (let y = 46, i = 0; y < 150; y += 13, i++)
    for (let x = 16 - (i % 2) * 12; x < 128; x += 26)
      bricks += box(x + 1, y + 1, 24, 11, 2, { fill: i % 3 ? '#a9604c' : '#b46b55' })
  const own: readonly Piece[] = ['bottle', 'vase', 'cup']
  return (
    box(0, 0, 258, 150, 0, { fill: '#2f2a4a' }) +
    box(138, 12, 110, 82, 6, { fill: '#46527f', ink: '#1d1930', w: 4 }) +
    stars.map(([x, y]) => dot(x, y, 1.8, { fill: '#fff3c9' })).join('') +
    path('M214 62a17 17 0 1 0 14 24a14 14 0 0 1 -14 -24z', { fill: '#ffe9a8' }) +
    path('M193 12v82', { ink: '#1d1930', w: 4 }) +
    box(0, 130, 258, 20, 0, { fill: '#5a4a5e' }) +
    `<clipPath id="nightkiln">${box(16, 40, 112, 120, 12, { fill: '#000' })}</clipPath><g clip-path="url(#nightkiln)">${box(16, 40, 112, 120, 0, { fill: '#6f3f3a' })}${bricks}</g>` +
    box(16, 40, 112, 120, 12, { ink: '#1d1930', w: 3 }) +
    dot(72, 92, 41, { fill: '#8c97a8', ink: '#1d1930', w: 3 }) +
    dot(72, 92, 34, { fill: '#c4562a', ink: '#1d1930', w: 2.4 }) +
    oval(72, 100, 28, 20, { fill: '#ffb84d', more: 'fill-opacity=".5"' }) +
    own.map((p, i) => put(52 + i * 21, 116, 0.42, glass(p, 420 - i * 40, paint(i), 4))).join('')
  )
}
/** Bullseye's chart for a slab an inch thick, as a line: a day's cooling, slow first. */
function chart(): string {
  const [x0, y0] = [44, 122]
  const x = (h: number): number => x0 + h * 14
  const y = (t: number): number => y0 - (t / 1000) * 104
  let lines = ''
  for (const h of [0, 4, 8, 12]) lines += `M${f(x(h))} ${f(y(1000))}V${f(y0)}`
  for (const t of [250, 500, 750, 1000]) lines += `M${f(x0)} ${f(y(t))}H${f(x(14))}`
  // Four hours held at 900, then 27 an hour to 800, 49 to 700, and 162 to 70.
  const [a, b, c, d] = [
    4,
    4 + 100 / 27,
    4 + 100 / 27 + 100 / 49,
    4 + 100 / 27 + 100 / 49 + 630 / 162,
  ]
  const way = [
    [0, 900],
    [a, 900],
    [b, 800],
    [c, 700],
    [d, 70],
  ] as const
  const line = `M${way.map(([h, t]) => `${f(x(h))} ${f(y(t))}`).join('L')}`
  return (
    box(0, 0, 258, 150, 0, { fill: '#e3edea' }) +
    box(x0, y(1000), x(14) - x0, y0 - y(1000), 3, { fill: '#fffdf6' }) +
    path(lines, { ink: '#7b5f6a', w: 1.1, more: 'stroke-opacity=".35"' }) +
    path(`M${f(x0)} ${f(y(1000))}V${f(y0)}H${f(x(14))}`, { ink: INK, w: 2.4 }) +
    path(line, { ink: INK, w: 8 }) +
    path(line, { ink: '#e8572a', w: 4.4 }) +
    text(x((a + b) / 2) + 6, y(850) - 15, 14, '27° an hour', { at: 'start', fill: '#a23a1e' }) +
    text(x((c + d) / 2) - 13, y(330), 14, '162° an hour', { at: 'end', fill: '#1f5f72' }) +
    [0, 4, 8, 12].map((h) => text(x(h), y0 + 13, 13, String(h), { fill: '#3b4f86' })).join('') +
    text(x(14) + 2, y0 + 13, 13, 'h', { fill: '#3b4f86' }) +
    text(x0 - 5, y(900), 13, '900°', { at: 'end', fill: '#6a3b2c' }) +
    text(x0 - 5, y(70), 13, '70°', { at: 'end', fill: '#6a3b2c' })
  )
}
export const PICTURES: readonly string[] = [strain(), night(), chart()]
