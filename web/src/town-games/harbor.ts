// What Port Myriad's games are drawn with up close: its dock and Counting House behind them (specs/town-games.md TG-28), its gulls,
// its cats and its fish.
import { box as rect, INK, line, oval, path } from './draw.ts'
import { fill, sky, trees } from './scene.ts'
import type { View } from './stage.ts'

/** The dock's pale stone, in big squares, from `y` down or all over. */
export function stone(v: View, y = v.top - 10, step = 250): string {
  const lines: string[] = []
  for (let x = Math.floor(v.left / step) * step; x < v.right; x += step)
    lines.push(`M${String(x)} ${String(y)}V${String(v.bottom + 10)}`)
  for (let z = Math.ceil(y / step) * step; z < v.bottom; z += step)
    lines.push(`M${String(v.left - 10)} ${String(z)}H${String(v.right + 10)}`)
  return fill(v, '#faefd9', y) + path(lines.join(''), { ink: '#ecdcbb', w: 5 })
}
/** Counting House across the dock, its floor at `y`, with sky and trees over it. */
export function countingHouse(v: View, y: number): string {
  const [x, w] = [v.left - 10, v.right - v.left + 20]
  const mid = x + w * 0.56
  const pillars = [-250, -160, -70, 70, 160, 250]
  return (
    sky(v, y) +
    trees(v, y, 1.25) +
    rect(mid - 280, y - 170, 560, 176, 0, { fill: '#efe3d2', w: 0 }) +
    rect(mid - 34, y - 116, 68, 122, 6, { fill: '#a9c3dd', w: 0 }) +
    pillars
      .map((p) => rect(mid + p - 15, y - 166, 30, 172, 6, { fill: '#fffaf0', w: 0 }))
      .join('') +
    path(
      `M${String(mid - 330)} ${String(y - 160)}L${String(mid)} ${String(y - 290)}L${String(mid + 330)} ${String(y - 160)}Z`,
      {
        fill: '#fbe0a0',
        w: 0,
      },
    ) +
    rect(mid - 96, y - 212, 192, 38, 6, { fill: '#fff8ea', w: 0 })
  )
}

/** A fish, its middle at 0, about 40 long, looking left. */
export const fish = (c = '#8fc3d9'): string =>
  path('M10 0L24 -10V10Z', { fill: c, w: 3 }) +
  path('M-20 0Q-6 -13 13 0Q-6 13 -20 0Z', { fill: c, w: 3 }) +
  oval(-11, -2, 2, 2, { fill: INK, w: 0 })

/** A gull that sits looking at the player, its feet at 0, about 76 high. */
export function gull(mood: 'ok' | 'glad' = 'ok'): string {
  return (
    path('M-9 -6V0M9 -6V0M-15 0h12M3 0h12', { ink: '#e08a2e', w: 5 }) +
    path('M-30 -30Q-36 -8 -14 -5Q-16 -26 -20 -42ZM30 -30Q36 -8 14 -5Q16 -26 20 -42Z', {
      fill: '#aebbcc',
      w: 4,
    }) +
    path('M-22 -40Q-28 -4 0 -4T22 -40Z', { fill: '#fffdf8', w: 4 }) +
    oval(0, -52, 22, 20, { fill: '#fffdf8', w: 4 }) +
    (mood === 'glad'
      ? path('M-14 -54q4 -6 8 0M6 -54q4 -6 8 0', { w: 3 })
      : oval(-9, -55, 3, 3.6, { fill: INK, w: 0 }) + oval(9, -55, 3, 3.6, { fill: INK, w: 0 })) +
    path('M-6 -50Q0 -54 6 -50L0 -38Z', { fill: '#ffb23d', w: 3 })
  )
}
/** The same gull going off with its wings out. */
export const flying = (up: number): string =>
  path(
    `M-18 -30Q-52 ${String(-46 - up * 26)} -78 ${String(-26 - up * 44)}Q-52 -20 -18 -14ZM18 -30Q52 ${String(-46 - up * 26)} 78 ${String(-26 - up * 44)}Q52 -20 18 -14Z`,
    { fill: '#aebbcc', w: 4 },
  ) + gull('glad')

export interface Coat {
  readonly c: string
  readonly dark: string
  readonly pale: string
}
export const GINGER: Coat = { c: '#f3a04c', dark: '#cf7429', pale: '#fff0dc' }
export const TUXEDO: Coat = { c: '#585a70', dark: '#40425a', pale: '#fffaf2' }
/** A cat sitting up, its feet at 0, about 120 high. `away`: it won't look at you. */
export function cat({ c, dark, pale }: Coat, mood: 'ok' | 'glad' | 'away' | 'asleep'): string {
  const face = mood === 'away' ? -13 : 0
  const eyes = {
    ok:
      oval(-14 + face, -82, 5, 6.5, { fill: INK, w: 0 }) +
      oval(14 + face, -82, 5, 6.5, { fill: INK, w: 0 }),
    away:
      oval(-20 + face, -83, 4.5, 5.5, { fill: INK, w: 0 }) +
      path('M0 -83h12', { w: 4 }) +
      path('M-40 -93l10 4M-6 -93l12 0', { w: 3 }),
    glad: path('M-21 -81q7 -9 14 0M7 -81q7 -9 14 0', { w: 4 }),
    asleep: path('M-21 -83q7 7 14 0M7 -83q7 7 14 0', { w: 4 }),
  }[mood]
  return (
    path('M30 -14C62 -6 70 -30 58 -46C52 -52 46 -44 50 -38C54 -26 42 -22 30 -30Z', {
      fill: dark,
      w: 4,
    }) +
    path('M-36 0C-44 -40 -26 -62 0 -62S44 -40 36 0Z', { fill: c, w: 5 }) +
    path('M-17 -4C-20 -34 -12 -50 0 -50S20 -34 17 -4Z', { fill: pale, w: 0 }) +
    oval(-17, -5, 14, 9, { fill: pale, w: 4 }) +
    oval(17, -5, 14, 9, { fill: pale, w: 4 }) +
    path('M-38 -92L-34 -124L-12 -108ZM38 -92L34 -124L12 -108Z', { fill: dark, w: 5 }) +
    oval(0, -84, 42, 32, { fill: c, w: 5 }) +
    oval(face, -72, 18, 12, { fill: pale, w: 0 }) +
    eyes +
    path(
      line([
        [face - 5, -78],
        [face + 5, -78],
        [face, -72],
      ]),
      { fill: '#f08a95', w: 0 },
    ) +
    path(`M${String(face - 8)} -67q4 4 8 -1q4 5 8 1`, { w: 3 })
  )
}
