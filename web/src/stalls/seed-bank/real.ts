// The three pictures of "For real?" (specs/stalls/w09-seed-bank.md SB-32), as SVG text, each 258 by 150.
import { box, dot, f, oval, path, put } from '../shop/pen.ts'
import { INK } from '../shop/world-09.ts'
import { plant } from './plants.ts'

const SEEDS = ['#c9714e', '#e4cf9f', '#7d9b57', '#5f4636', '#e9b44c', '#a9506a'] as const
/** A jar with seeds in it, its foot at x, y. */
function jar(x: number, y: number, i: number, high: number): string {
  const seed = SEEDS[i % SEEDS.length] ?? SEEDS[0]
  let dots = ''
  for (let row = 0; row * 5 < high * 0.62; row++)
    for (let c = 0; c < 4; c++)
      dots += oval(x - 9.6 + c * 6.4 + (row % 2 ? 1.6 : -1), y - 4 - row * 5, 3, 2.3, {
        fill: seed,
        ink: 'rgba(51,41,74,.45)',
        w: 0.8,
      })
  return (
    box(x - 14, y - high, 28, high, 6, { fill: '#e9f4f4' }) +
    dots +
    box(x - 14, y - high, 28, high, 6, { ink: INK, w: 2 }) +
    box(x - 12, y - high - 6, 24, 8, 2.5, { fill: '#8fa3b5', ink: INK, w: 1.8 }) +
    box(x - 9, y - high * 0.62, 18, 9, 1.5, { fill: '#fffaf0', ink: INK, w: 1.2 }) +
    path(`M${f(x - 9.5)} ${f(y - high + 5)}v${f(high * 0.3)}`, { ink: '#fff', w: 2 })
  )
}
/** A cold room with shelves of jars. */
function cold(): string {
  let s = box(0, 0, 258, 150, 0, { fill: '#bfd7e2' }) + path('M0 0h258v20H0z', { fill: '#a5c4d3' })
  for (const [row, y] of [66, 134].entries()) {
    for (let i = 0; i < 6; i++)
      s += jar(26 + i * 41, y, i * 5 + row * 2, 40 - ((i * 7 + row * 3) % 3) * 4)
    s +=
      box(-4, y, 266, 8, 0, { fill: '#7f97a8', ink: INK, w: 2 }) +
      path(`M2 ${f(y + 3)}h254`, { ink: '#c3d3dd', w: 1.6 })
  }
  // Frost.
  for (const [x, y, k] of [
    [24, 13, 0.8],
    [128, 11, 1],
    [226, 14, 0.8],
    [76, 15, 0.6],
    [180, 13, 0.6],
  ] as const)
    s += put(x, y, k, path('M0 -9V9M-8 -4.5L8 4.5M-8 4.5L8 -4.5', { ink: '#fff', w: 2.6 }))
  return s
}
/** A tray where most have sprouted, and two haven't. */
function tray(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#f3e3b4' }) +
    path('M22 34H236L250 138H8z', { fill: '#8ba0ae', ink: INK, w: 2.6 }) +
    path('M33 43H225L236 129H22z', { fill: '#fffdf6', ink: '#6b8090', w: 1.8 })
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5; i++) {
      const spread = 38 + row * 2.4
      const [x, y] = [129 + (i - 2) * spread, 69 + row * 26]
      const asleep = (row === 1 && i === 3) || (row === 2 && i === 1)
      s += asleep
        ? oval(x, y - 2, 6.6, 4.6, { fill: '#a98a63', ink: INK, w: 1.8 })
        : plant(x, y - 1, 0.62 + row * 0.05) +
          oval(x, y, 5.4, 3.6, { fill: '#c9714e', ink: INK, w: 1.6 })
    }
  return s
}
/** A young date palm beside a very old pot. */
function palm(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#f7dcae' }) +
    dot(222, 30, 15, { fill: '#fbeecb' }) +
    path('M0 104Q40 72 84 96T170 86T258 100V150H0z', { fill: '#dfae74' }) +
    path('M0 124Q80 110 258 122V150H0z', { fill: '#cf9a5f' })
  // The palm.
  s += path('M92 132Q88 96 95 64L105 64Q102 98 107 132z', { fill: '#a9713f', ink: INK, w: 2.4 })
  let rings = ''
  for (let i = 0; i < 6; i++) rings += `M${f(92 + i * 0.4)} ${f(124 - i * 10)}q6 4 12 0`
  s += path(rings, { ink: '#5f3a1e', w: 1.8 })
  for (const [dx, dy, bend] of [
    [-62, 22, -34],
    [-56, -8, -30],
    [-30, -34, -22],
    [30, -36, -20],
    [58, -8, -30],
    [62, 24, -34],
  ] as const) {
    const [x, y] = [100, 62]
    const tip = `${f(x + dx)} ${f(y + dy)}`
    s += path(
      `M${f(x)} ${f(y)}Q${f(x + dx * 0.45)} ${f(y + dy * 0.4 + bend)} ${tip}Q${f(x + dx * 0.5)} ${f(y + dy * 0.5 + bend * 0.25)} ${f(x)} ${f(y)}z`,
      { fill: '#6fa85f', ink: '#2f5a3a', w: 2.2 },
    )
  }
  for (const [x, y] of [
    [92, 70],
    [100, 74],
    [108, 70],
    [96, 79],
    [104, 79],
  ] as const)
    s += oval(x, y, 3.6, 5, { fill: '#8f3f30', ink: INK, w: 1.4 })
  // The pot, with a piece gone from its rim.
  s +=
    path(
      'M176 78L184 74L190 81L198 73L214 76Q210 86 212 90Q234 104 226 124Q220 138 206 138H186Q170 138 166 122Q160 104 179 90Q180 84 176 78z',
      {
        fill: '#c98a5b',
        ink: INK,
        w: 2.6,
      },
    ) +
    path('M168 108Q196 116 226 108M170 116Q196 124 225 116', { ink: '#8a4f2b', w: 2.4 }) +
    path('M206 92L200 102L208 110L203 120', { ink: INK, w: 1.8 }) +
    path('M178 100q-5 8 -4 16', { ink: 'rgba(255,255,255,.55)', w: 3 })
  for (const [x, y] of [
    [150, 140],
    [158, 143],
    [143, 143],
  ] as const)
    s += oval(x, y, 5.4, 3, { fill: '#7a5230', ink: INK, w: 1.4 })
  return s
}
export const PICTURES = [cold(), tray(), palm()] as const
