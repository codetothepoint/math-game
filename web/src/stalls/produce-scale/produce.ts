// What Emmy wants to weigh (specs/stalls/w04-produce-scale.md PS-01): each about 100 across, standing on y = 40.
import { INK, oval, path } from '../../town-games/draw.ts'

export interface Thing {
  /** What a screen reader calls it. */
  readonly name: string
  /** What such a thing can weigh, in hundredths of a pound. */
  readonly from: number
  readonly to: number
  readonly art: string
}
const shine = (d: string): string => path(d, { ink: 'rgba(255,255,255,.6)', w: 5 })
export const THINGS: readonly Thing[] = [
  {
    name: 'the strawberry',
    from: 1,
    to: 14,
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
    name: 'the mushroom',
    from: 2,
    to: 20,
    art:
      path('M-13 0Q-10 20 -16 38Q0 44 16 38Q10 20 13 0Z', { fill: '#fdf0dc', w: 4.5 }) +
      path('M-44 4Q-44 -36 0 -38Q44 -36 44 4Q22 14 0 14T-44 4Z', { fill: '#d9a07a', w: 4.5 }) +
      path('M-24 9q24 6 48 0', { ink: '#8a5a3a', w: 3.5 }) +
      path('M-26 -12q6 -10 16 -12', { ink: 'rgba(255,255,255,.7)', w: 5 }),
  },
  {
    name: 'the potato',
    from: 10,
    to: 99,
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
    name: 'the mango',
    from: 25,
    to: 125,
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
    name: 'the bunch of grapes',
    from: 15,
    to: 200,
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
  {
    name: 'the little cabbage',
    from: 45,
    to: 200,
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
    name: 'the beet',
    from: 10,
    to: 110,
    art:
      path('M-6 -20Q-30 -34 -26 -56Q-4 -50 -2 -24M4 -20Q4 -48 22 -58Q34 -38 10 -20', {
        fill: '#6fbb63',
        w: 4,
      }) +
      path('M-3 -20Q-10 -36 -18 -44M6 -20Q10 -38 20 -46', { ink: '#c8436f', w: 4 }) +
      path('M-38 -2Q-34 -24 0 -24T38 -2Q38 26 8 34Q0 38 -2 40Q-6 36 -12 33Q-36 24 -38 -2Z', {
        fill: '#a8325e',
        w: 4.5,
      }) +
      path('M-28 12q14 8 30 6M8 8q12 2 20 -4', { ink: '#7a1f42', w: 3.5 }) +
      shine('M-24 -6q4 -9 14 -10'),
  },
  {
    name: 'the kitten in its basket',
    from: 50,
    to: 200,
    art:
      path('M-34 6Q-44 -26 -12 -28Q30 -36 40 -4L36 10Z', { fill: '#b9a9a0', w: 4.5 }) +
      path('M-40 -10L-42 -34L-26 -24H-14L0 -34L-2 -8Q-8 8 -22 8T-40 -10Z', {
        fill: '#c9bbb2',
        w: 4.5,
      }) +
      path('M-34 -9q4 4 8 0M-18 -9q4 4 8 0M-24 -2h4', { w: 3.2 }) +
      path('M10 -26q4 8 0 14M24 -24q4 8 0 14', { ink: '#8a7a72', w: 4 }) +
      path('M-46 4H46L38 40H-38Z', { fill: '#d9a05a', w: 4.5 }) +
      path('M-41 17H41M-38 29H38M-26 5L-22 39M-8 5L-6 39M10 5L8 39M28 5L24 39', {
        ink: '#8a5426',
        w: 3,
      }) +
      path('M40 -4q12 6 4 18', { ink: INK, w: 12 }) +
      path('M40 -4q12 6 4 18', { ink: '#b9a9a0', w: 5 }),
  },
]
