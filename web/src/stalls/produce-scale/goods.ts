// What Emmy has in her crates (specs/stalls/w04-produce-scale.md PS-01, PS-16): each about 100 across, standing on y = 40. A crate
// shows a few of them over its edge, and there may be more below.
import { oval, path } from '../../town-games/draw.ts'
import { move } from '../shop/look.ts'
import { shuffled } from '../shop/say.ts'
import { worth } from './rounds.ts'

export interface Good {
  readonly name: string
  /** The least that the ones in sight can weigh, in hundredths of a pound. */
  readonly from: number
  /** What flies out when the crate goes flat, and its edge. */
  readonly juice: readonly [fill: string, ink: string]
  readonly art: string
}
const shine = (d: string): string => path(d, { ink: 'rgba(255,255,255,.6)', w: 5 })
export const GOODS: readonly Good[] = [
  {
    name: 'blueberries',
    from: 1,
    juice: ['#5b78d6', '#26357a'],
    art: [-24, 24, 0]
      .map((x, i) =>
        move(
          x,
          i === 2 ? -10 : 14,
          oval(0, 0, 27, 26, { fill: '#5b78d6', w: 4.5 }) +
            path('M-9 -12l5 5l4 -7l4 7l6 -5l-2 11h-15Z', { fill: '#33479c', w: 3 }) +
            shine('M-17 4q0 -8 5 -12'),
        ),
      )
      .join(''),
  },
  {
    name: 'cherries',
    from: 3,
    juice: ['#d92f4b', '#7a1226'],
    art:
      path('M-20 6Q-14 -30 10 -46M22 8Q22 -24 10 -46', { ink: '#6a8a3a', w: 6 }) +
      path('M10 -44Q30 -58 44 -40Q26 -30 10 -44Z', { fill: '#6fbb63', w: 4 }) +
      oval(-22, 18, 23, 22, { fill: '#c9233f', w: 4.5 }) +
      oval(23, 19, 23, 21, { fill: '#c9233f', w: 4.5 }) +
      shine('M-35 14q2 -8 9 -10M11 15q2 -8 9 -10'),
  },
  {
    name: 'strawberries',
    from: 6,
    juice: ['#ee4a42', '#7d1f1a'],
    art:
      path('M0 40Q-40 14 -36 -14Q-30 -30 0 -26Q30 -30 36 -14Q40 14 0 40Z', {
        fill: '#e8443c',
        w: 4.5,
      }) +
      path('M-20 -6v4M-6 -10v4M9 -10v4M23 -6v4M-14 8v4M0 6v4M14 8v4M-6 20v4M8 20v4', {
        ink: '#ffd98a',
        w: 4,
      }) +
      path('M0 -24Q-14 -10 -30 -20Q-20 -36 0 -28Q20 -36 30 -20Q14 -10 0 -24ZM0 -28v-12', {
        fill: '#6fbb63',
        w: 4,
      }),
  },
  {
    name: 'mushrooms',
    from: 6,
    juice: ['#e6b48e', '#7a4a2c'],
    art:
      path('M-13 0Q-10 20 -16 38Q0 44 16 38Q10 20 13 0Z', { fill: '#fdf0dc', w: 4.5 }) +
      path('M-44 4Q-44 -36 0 -38Q44 -36 44 4Q22 14 0 14T-44 4Z', { fill: '#d9a07a', w: 4.5 }) +
      path('M-24 9q24 6 48 0', { ink: '#8a5a3a', w: 3.5 }) +
      path('M-26 -12q6 -10 16 -12', { ink: 'rgba(255,255,255,.7)', w: 5 }),
  },
  {
    name: 'radishes',
    from: 8,
    juice: ['#ee6d92', '#8a1c40'],
    art:
      path('M-6 -20Q-30 -34 -26 -56Q-4 -50 -2 -24M4 -20Q4 -48 22 -58Q34 -38 10 -20', {
        fill: '#6fbb63',
        w: 4,
      }) +
      path('M-3 -20Q-10 -36 -18 -44M6 -20Q10 -38 20 -46', { ink: '#e7f3cf', w: 4 }) +
      path('M-38 -2Q-34 -24 0 -24T38 -2Q38 26 8 34Q0 38 -2 40Q-6 36 -12 33Q-36 24 -38 -2Z', {
        fill: '#e2436f',
        w: 4.5,
      }) +
      path('M-28 12q14 8 30 6M8 8q12 2 20 -4', { ink: '#a3224a', w: 3.5 }) +
      shine('M-24 -6q4 -9 14 -10'),
  },
  {
    name: 'sprouts',
    from: 10,
    juice: ['#8fcf63', '#3a6a24'],
    art:
      oval(0, 4, 44, 36, { fill: '#9ccf6f', w: 4.5 }) +
      path('M-42 8Q-44 -30 -6 -32Q-34 -6 -20 36Q-40 28 -42 8Z', { fill: '#7fbf5c', w: 4 }) +
      path('M42 8Q44 -30 6 -32Q34 -6 20 36Q40 28 42 8Z', { fill: '#7fbf5c', w: 4 }) +
      path('M0 -26V34M0 -8Q-12 -14 -16 -22M0 -8Q12 -14 16 -22M0 12Q-12 6 -17 -2M0 12Q12 6 17 -2', {
        ink: '#e8f6d3',
        w: 4,
      }),
  },
  {
    name: 'apricots',
    from: 25,
    juice: ['#ffb43d', '#9a5210'],
    art:
      path('M-40 16Q-46 -20 -8 -30Q24 -38 40 -12Q50 14 26 32Q0 46 -24 36Q-38 30 -40 16Z', {
        fill: '#ffb43d',
        w: 4.5,
      }) +
      path('M4 -30Q34 -36 42 -8Q48 16 26 30Q36 -6 4 -30Z', { fill: '#f0764a', w: 0 }) +
      path('M-40 16Q-46 -20 -8 -30Q24 -38 40 -12Q50 14 26 32Q0 46 -24 36Q-38 30 -40 16Z', {
        w: 4.5,
      }) +
      path('M4 -32Q4 -44 12 -48', { w: 6 }) +
      path('M8 -40Q26 -56 42 -42Q26 -30 8 -40Z', { fill: '#6fbb63', w: 4 }) +
      shine('M-28 4q2 -16 16 -20'),
  },
  {
    name: 'potatoes',
    from: 30,
    juice: ['#e8c48c', '#7a5426'],
    art:
      path('M-46 10Q-50 -22 -18 -28Q6 -36 28 -24Q50 -12 46 14Q42 40 8 40H-14Q-42 38 -46 10Z', {
        fill: '#d9a566',
        w: 4.5,
      }) +
      path('M-24 -8q5 5 10 1M8 -14q5 5 10 1M22 12q5 5 10 1M-8 18q5 5 10 1M-30 16q4 4 8 1', {
        ink: '#8a5a2a',
        w: 4,
      }) +
      shine('M-22 -19q12 -6 24 -6'),
  },
  {
    name: 'grapes',
    from: 40,
    juice: ['#a27be0', '#4a2a78'],
    art:
      path('M0 -30V-50M0 -46q14 -6 20 0', { ink: '#7a4d1c', w: 6 }) +
      [
        [-26, -20],
        [0, -22],
        [26, -20],
        [-34, 0],
        [-12, 0],
        [12, 0],
        [34, 0],
        [-22, 18],
        [2, 20],
        [24, 18],
        [-8, 32],
        [14, 32],
      ]
        .map(([x = 0, y = 0]) => oval(x, y - 2, 14, 13, { fill: '#8d63c9', w: 4 }))
        .join('') +
      path('M-30 -26q2 -4 6 -4M-4 -28q2 -4 6 -4M-16 -6q2 -4 6 -4M8 -6q2 -4 6 -4M-26 12q2 -4 6 -4', {
        ink: '#d9c6f5',
        w: 3.5,
      }) +
      path('M2 -38Q-22 -58 -40 -38Q-24 -24 2 -38Z', { fill: '#6fbb63', w: 4 }),
  },
]

/** PS-16: something that could weigh as much for each crate, and nothing twice. The lightest choose first. */
export function goodsFor(weights: readonly string[], random: () => number): Good[] {
  const left = shuffled(GOODS, random)
  const chosen: Good[] = []
  weights
    .map((w, i) => ({ i, n: worth(w) }))
    .sort((a, b) => a.n - b.n)
    .forEach(({ i, n }) => {
      const at = left.findIndex((g) => g.from <= n)
      const good = left[at]
      if (!good) throw new Error(`nothing weighs ${String(n)}`)
      left.splice(at, 1)
      chosen[i] = good
    })
  return chosen
}
