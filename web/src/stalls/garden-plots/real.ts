// The three pictures of "For real?" (specs/stalls/w04-garden-plots.md GP-24), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { MADE } from '../shop/look.ts'
import { tag } from './garden.ts'
import { at, planted } from './plants.ts'

const f = (v: number): string => v.toFixed(1)
const back = (fill: string): string => box(0, 0, 258, 150, 0, { fill, w: 0 })

const LEAF = [
  ['#6fd04f', '#2c6b22'],
  ['#54c46a', '#1c6433'],
  ['#93d63f', '#46701a'],
] as const
/** Only the leaves: the cell is its soil. */
const sprout = (i: number): string => {
  const [fill, ink] = LEAF[i % 3] ?? LEAF[0]
  return path(
    'M0 8V-3M0 -2C-3 -14 -15 -15 -18 -8C-14 1 -5 2 0 -2ZM0 -2C3 -15 14 -18 18 -11C15 -2 6 1 0 -2Z',
    { fill, ink, w: 3.4 },
  )
}
/** A seed tray with 6 rows of 12 cells, a sprout in each, and how many that is each way. */
function tray(): string {
  const c = 16.6
  const [x, y, w, h] = [43, 35, c * 12, c * 6]
  let cells = ''
  for (let r = 0; r < 6; r++)
    for (let i = 0; i < 12; i++) {
      const [px, py] = [x + (i + 0.5) * c, y + (r + 0.5) * c]
      cells +=
        box(px - c * 0.43, py - c * 0.43, c * 0.86, c * 0.86, 3, {
          fill: '#6b4023',
          ink: '#1f2a33',
          w: 1.4,
        }) + at(px, py + 1, c / 44, sprout(r * 12 + i))
    }
  return (
    back('#d9f0ec') +
    box(x - 3, y, w + 10, h + 9, 8, { fill: 'rgba(30,50,40,.25)', w: 0 }) +
    box(x - 5, y - 5, w + 10, h + 10, 8, { fill: '#3f4d59', ink: '#1f2a33', w: 3 }) +
    cells +
    path(`M${f(x)} 16H${f(x + w)}M21 ${f(y)}V${f(y + h)}`, { ink: MADE, w: 3 }) +
    tag(x + w / 2, 16, '12', 19) +
    tag(21, y + h / 2, '6', 19)
  )
}

/** Beds in straight rows, and somebody's hoe on the path between two of them. */
function paths(): string {
  const c = 32
  let s = back('#97d572')
  for (const [r, y] of [12, 91].entries()) {
    s +=
      box(9, y + 5, 240, 48, 11, { fill: '#6d3f1f', ink: '#5d3417', w: 3.4 }) +
      box(9, y, 240, 48, 11, { fill: '#a46a3e', ink: '#5d3417', w: 3.4 })
    for (let i = 0; i < 7; i++) s += at(17 + (i + 0.5) * c, y + 26, 0.86, planted(r * 2 + i))
  }
  // The path, with somebody's boots.
  for (let i = 0; i < 9; i++)
    s += oval(20 + i * 27, i % 2 ? 83 : 74, 7.5, 4.2, { fill: 'rgba(90,60,30,.3)', w: 0 })
  const stick = 'M176 80L52 66'
  return (
    s +
    path(stick, { ink: '#5d3417', w: 9 }) +
    path(stick, { ink: '#e2a763', w: 4.8 }) +
    path('M170 70Q189 71 188 89H164V79Z', { fill: '#dfe8ef', ink: INK, w: 3.2 })
  )
}

/** A cicada that has come up out of its hole after all those years, and two that are still asleep. */
function cicada(): string {
  const [cx, ground] = [129, 98]
  const asleep =
    oval(0, 0, 30, 19, { fill: '#5d3417', ink: '#46250f', w: 3.4 }) +
    oval(0, 2, 13, 9, { fill: '#c9a06a', ink: '#5e3d1a', w: 2.8 }) +
    path('M-6 1q2.4 2.4 4.8 0M2 1q2.4 2.4 4.8 0', { w: 2 })
  const wing = (s: 1 | -1): string =>
    `<g transform="scale(${String(s)} 1)">` +
    path('M6 -30C44 -44 74 -12 70 34C48 32 18 16 6 -6Z', {
      fill: 'rgba(236,248,255,.95)',
      ink: '#c2622c',
      w: 3.6,
    }) +
    path('M8 -26Q42 -18 66 28M10 -16Q36 -4 54 26M34 -32Q50 -10 60 6', { ink: '#d98a52', w: 2.2 }) +
    '</g>'
  const eye = (x: number): string =>
    oval(x, -50, 9, 10, { fill: '#e8432f', ink: '#6b1509', w: 3 }) +
    oval(x - 2, -53, 2.6, 3, { fill: '#fff', w: 0 })
  const bug =
    wing(1) +
    wing(-1) +
    path('M-15 -14L-34 -4L-38 12M15 -14L34 -4L38 12M-14 -30L-30 -38L-38 -30M14 -30L30 -38L38 -30', {
      ink: '#2a2730',
      w: 5,
    }) +
    path('M-17 -34Q-20 24 0 38Q20 24 17 -34Z', { fill: '#4a4653', ink: '#1c1922', w: 3.6 }) +
    path('M-15 -4Q0 3 15 -4M-15 8Q0 15 15 8M-12 20Q0 26 12 20', { ink: '#e08a3c', w: 3 }) +
    path('M-24 -44Q-22 -64 0 -65Q22 -64 24 -44Q18 -30 0 -30Q-18 -30 -24 -44Z', {
      fill: '#5a5566',
      ink: '#1c1922',
      w: 3.6,
    }) +
    eye(-23) +
    eye(23) +
    path('M-6 -40q6 5 12 0', { ink: '#ffd9a8', w: 2.6 }) +
    path('M-8 -64q-4 -12 -12 -14M8 -64q4 -12 12 -14', { ink: '#1c1922', w: 3 })
  return (
    back('#cdeaf6') +
    box(-6, ground, 270, 64, 0, { fill: '#a46a3e', ink: '#5d3417', w: 4 }) +
    path(`M-6 ${f(ground)}H264`, { ink: '#4a7d33', w: 12 }) +
    path(`M-6 ${f(ground - 1)}H264`, { ink: '#8bcb66', w: 6 }) +
    at(44, 126, 0.92, asleep) +
    at(214, 126, 0.92, asleep) +
    box(cx - 14, ground, 28, 60, 8, { fill: '#46250f', ink: '#2f1809', w: 3 }) +
    oval(cx, ground - 2, 26, 8, { fill: '#38200f', ink: '#23130a', w: 3 }) +
    at(cx, 62, 0.78, bug) +
    tag(44, 50, '13', 32) +
    tag(214, 50, '17', 32)
  )
}

/** In the order of `REAL.panels` (words.ts). */
export const PICTURES = [tray(), paths(), cicada()] as const
