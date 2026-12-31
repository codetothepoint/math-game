// The three pictures of For real? (specs/stalls/w04-rope-and-tailor.md RO-25, EW-04), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n, text } from './ink.ts'

/** A spacecraft with one wing of solar cells and a dish, passing too low over Mars. */
function mars(): string {
  let stars = ''
  for (let i = 0; i < 22; i++)
    stars += oval((i * 71) % 258, (i * 37) % 92, i % 4 ? 1.1 : 1.9, i % 4 ? 1.1 : 1.9, {
      fill: '#fff6d8',
      w: 0,
    })
  let cells = ''
  for (let i = 1; i < 5; i++) cells += `M${n(20 + i * 13)} -11V11`
  return (
    box(0, 0, 258, 150, 0, { fill: '#2b2550', w: 0 }) +
    stars +
    oval(120, 232, 176, 132, { fill: '#d9673c', ink: '#6b2410', w: 4 }) +
    path('M-20 132Q40 112 96 124T220 134T280 128', { ink: '#b84d28', w: 7 }) +
    oval(70, 138, 17, 6, { fill: '#b84d28', w: 0 }) +
    oval(178, 142, 12, 4.6, { fill: '#b84d28', w: 0 }) +
    oval(120, 117, 9, 3.4, { fill: '#b84d28', w: 0 }) +
    // The way it was to go, and the way it went.
    path('M6 26Q96 62 250 40', { ink: '#8fe3a5', w: 3.6, more: 'stroke-dasharray="2 9"' }) +
    path('M6 26Q70 56 116 76', { ink: '#ffb37a', w: 4 }) +
    at(
      142,
      82,
      path('M17 0H82', { w: 6 }) +
        box(20, -12, 66, 24, 3, { fill: '#3f7fcb', w: 3 }) +
        path(cells + 'M21 0H85', { ink: '#bfe0f5', w: 1.8 }) +
        box(-17, -15, 34, 30, 4, { fill: '#f2c14e', w: 3.2 }) +
        path('M-10 -8l9 7l9 -7M-10 8l9 -6l9 6', { ink: '#b8811c', w: 2.4 }) +
        path('M-4 -15V-25', { w: 4 }) +
        path('M-20 -36Q-4 -14 12 -36Z', { fill: '#fffaf0', w: 3 }) +
        path('M-4 -28V-40', { w: 2.6 }) +
        oval(-4, -41, 2.6, 2.6, { fill: '#e4573d', w: 2 }) +
        path('M-17 6l-9 5v-12Z', { fill: '#8b97a3', w: 2.6 }),
      0.92,
      20,
    )
  )
}

/** A tape with inches on its front, which turns over and has centimeters on its back. */
function tape(): string {
  const strip = (x: number, y: number, w: number, fill: string, edge: string): string =>
    box(x, y, w, 40, 3, { fill, ink: edge, w: 3.4 })
  let front = ''
  let back = ''
  // To one scale: an inch is 2.54 centimeters.
  const cm = 17
  const inch = cm * 2.54
  for (let v = 0; v <= 16; v++)
    front += `M${n(24 + (v * inch) / 4)} 20v${[15, 7, 10, 7][v % 4] ?? 7}`
  for (let v = 0; v <= 11; v++)
    back += `M${n(24 + v * cm)} 124v-14M${n(24 + (v + 0.5) * cm)} 124v-8`
  return (
    box(0, 0, 258, 150, 0, { fill: '#cdebe5', w: 0 }) +
    path('M0 40H258M0 80H258M0 120H258M50 0V150M110 0V150M170 0V150M230 0V150', {
      ink: '#b9ddd6',
      w: 2,
    }) +
    // Round the end, where it turns over.
    path('M206 20Q250 20 250 72T206 124V84Q214 84 214 72T206 60Z', {
      fill: '#d99a1f',
      ink: '#6b4a05',
      w: 3.4,
    }) +
    strip(12, 20, 200, '#fbd34d', '#6b4a05') +
    path(front, { ink: '#5c420a', w: 2.6 }) +
    [1, 2, 3, 4]
      .map((v) => text(24 + v * inch - (v === 4 ? 3 : 0), 47, 16, String(v), '#4f3606'))
      .join('') +
    text(16, 11, 14, 'inches', '#1b4f49', 'start') +
    strip(12, 84, 200, '#fff6e0', '#6b4a05') +
    path(back, { ink: '#7d1f45', w: 2.4 }) +
    [2, 4, 6, 8, 10].map((v) => text(24 + v * cm, 98, 16, String(v), '#7d1f45')).join('') +
    text(16, 138, 14, 'centimeters', '#1b4f49', 'start') +
    // Its metal tips.
    box(8, 18, 12, 44, 3, { fill: '#cfd8df', w: 3 }) +
    box(8, 82, 12, 44, 3, { fill: '#cfd8df', w: 3 })
  )
}

/** Three grains end to end, as long as the inch under them. */
function barley(): string {
  const [x, w] = [30, 198]
  const g = w / 3
  const grain = (i: number): string =>
    at(
      x + (i + 0.5) * g,
      54,
      path(
        `M${n(-g / 2 + 1)} 0Q${n(-g * 0.2)} -21 ${n(g * 0.12)} -17Q${n(g * 0.4)} -11 ${n(g / 2 - 1)} 0Q${n(g * 0.4)} 11 ${n(g * 0.12)} 17Q${n(-g * 0.2)} 21 ${n(-g / 2 + 1)} 0Z`,
        {
          fill: i === 1 ? '#efc06a' : '#e6b054',
          ink: '#6b4210',
          w: 3.4,
        },
      ) +
        path(`M${n(-g * 0.34)} 1Q0 6 ${n(g * 0.36)} 0`, { ink: '#a56f20', w: 3.6 }) +
        path(`M${n(-g * 0.2)} -9Q${n(g * 0.05)} -13 ${n(g * 0.24)} -8`, { ink: '#fbe0a4', w: 3.4 }),
    )
  let marks = ''
  for (let i = 0; i <= 8; i++) marks += `M${n(x + (w * i) / 8)} 93v${i % 8 ? (i % 4 ? 8 : 14) : 20}`
  return (
    box(0, 0, 258, 150, 0, { fill: '#f7e3bd', w: 0 }) +
    path('M0 128Q80 118 258 130V150H0Z', { fill: '#e9c88d', w: 0 }) +
    path(`M${n(x)} 26V96M${n(x + w)} 26V96`, {
      ink: '#c8452f',
      w: 3,
      more: 'stroke-dasharray="3 7"',
    }) +
    [0, 1, 2].map(grain).join('') +
    box(x - 14, 93, w + 28, 42, 5, { fill: '#fbd98f', ink: '#6b4210', w: 3.6 }) +
    path(marks, { ink: INK, w: 2.8 }) +
    text(x + w / 2, 122, 19, '1 inch', '#4a2a08')
  )
}

export const PICTURES = [mars(), tape(), barley()] as const
