// The small silly things that come out of the prize machine (specs/stalls/w04-coin-counter.md CC-11): each about 100 across,
// round 0, 0. They open nothing and count for nothing.
import { box, INK, oval, path } from '../../town-games/draw.ts'

const eye = (x: number, y: number, r = 6): string =>
  oval(x, y, r, r * 1.15, { fill: '#fff', w: 2.5 }) +
  oval(x + 1.5, y + 1, r * 0.45, r * 0.55, { fill: INK, w: 0 })
const smile = (x: number, y: number, w: number): string =>
  path(`M${String(x - w)} ${String(y)}q${String(w)} ${String(w * 0.9)} ${String(w * 2)} 0`, {
    w: 3.5,
  })

export interface Prize {
  /** What a screen reader calls it. */
  readonly name: string
  readonly art: string
}
export const PRIZES: readonly Prize[] = [
  {
    name: 'a duck in boots',
    art:
      path('M-10 22v14M14 22v14', { ink: '#d97a1e', w: 6 }) +
      path('M-22 32h18v14h-26q0 -10 8 -10ZM4 32h18v14h-26q0 -10 8 -10Z', {
        fill: '#e0564a',
        w: 4,
      }) +
      path('M-42 -2Q-34 26 4 26Q36 24 36 0Q34 -8 22 -8H-4Q-22 -8 -42 -16Z', {
        fill: '#ffd34d',
        w: 4.5,
      }) +
      oval(22, -24, 21, 19, { fill: '#ffd34d', w: 4.5 }) +
      path('M40 -28h18q2 10 -18 11Z', { fill: '#f08a24', w: 4 }) +
      eye(26, -28) +
      path('M-18 4q12 12 28 2', { ink: '#d9a11e', w: 5 }),
  },
  {
    name: 'a spring snake',
    art:
      path('M-34 44q-8 -12 12 -12t34 0q14 -10 -8 -14t-34 -4q-14 -10 10 -14t32 -2q12 -10 -8 -14', {
        ink: INK,
        w: 19,
      }) +
      path('M-34 44q-8 -12 12 -12t34 0q14 -10 -8 -14t-34 -4q-14 -10 10 -14t32 -2q12 -10 -8 -14', {
        ink: '#6bbf59',
        w: 11,
      }) +
      oval(8, -28, 24, 17, { fill: '#6bbf59', w: 4.5 }) +
      eye(2, -34) +
      eye(18, -34) +
      path('M31 -24l16 2m0 0l8 -5m-8 5l7 6', { ink: '#d8402f', w: 4 }),
  },
  {
    name: 'a very small hat',
    art:
      oval(0, 24, 46, 11, { fill: '#5b4a8f', w: 4.5 }) +
      path('M-24 22V-22Q0 -32 24 -22V22Q0 32 -24 22Z', { fill: '#6d5aa8', w: 4.5 }) +
      path('M-24 10Q0 20 24 10V22Q0 32 -24 22Z', { fill: '#e0564a', w: 4 }) +
      path('M20 12q22 -16 18 -40q-16 6 -18 40Z', { fill: '#ffd34d', w: 4 }) +
      oval(0, -23, 24, 6, { fill: '#8574c0', w: 3.5 }),
  },
  {
    name: 'some teeth that walk',
    art:
      path('M-20 34v10h-14M20 34v10h14', { ink: '#e08a1e', w: 8 }) +
      box(-38, -28, 76, 28, 12, { fill: '#e8607a', w: 4.5 }) +
      box(-38, 6, 76, 28, 12, { fill: '#e8607a', w: 4.5 }) +
      path('M-30 -14h60v14h-60ZM-15 -14v14M0 -14v14M15 -14v14', { fill: '#fff', w: 3.5 }) +
      path('M-30 6h60v13h-60ZM-15 6v13M0 6v13M15 6v13', { fill: '#fff', w: 3.5 }) +
      eye(-14, -34, 9) +
      eye(14, -34, 9),
  },
  {
    name: 'a pickle with a moustache',
    art:
      path('M-14 44Q-36 20 -26 -16Q-18 -46 6 -44Q30 -40 28 -6Q28 26 10 44Q-2 50 -14 44Z', {
        fill: '#7dbb4b',
        w: 4.5,
      }) +
      path('M-18 -26h1M12 -30h1M-20 18h1M16 20h1M-4 34h1M20 -4h1', { ink: '#4e8a2c', w: 7 }) +
      eye(-9, -12) +
      eye(11, -12) +
      path(
        'M1 4q-8 -8 -16 0q-6 6 -13 1q4 13 17 11q9 -2 12 -8q3 6 12 8q13 2 17 -11q-7 5 -13 -1q-8 -8 -16 0Z',
        { fill: '#4a2f1c', w: 3 },
      ),
  },
  {
    name: 'a rock that is looking at you',
    art:
      path('M-46 34Q-52 4 -28 -16Q-6 -38 22 -26Q48 -12 48 34Z', { fill: '#a7a9b4', w: 4.5 }) +
      path('M-34 16l10 -12M22 22l12 6M4 -20l10 4', { ink: '#7d808d', w: 4 }) +
      eye(-12, -2, 12) +
      eye(18, -2, 9) +
      smile(4, 20, 7),
  },
  {
    name: 'a snail in a teacup',
    art:
      oval(30, 12, 16, 12, { w: 7, ink: INK }) +
      oval(30, 12, 16, 12, { w: 3, ink: '#fff' }) +
      oval(-2, -10, 26, 22, { fill: '#e79a4d', w: 4.5 }) +
      path('M-2 -10m-13 0a13 12 0 1 1 13 12a8 7 0 1 1 5 -12', { ink: '#8a4a1c', w: 4 }) +
      path('M-34 -4q-12 -6 -10 -26M-28 -6q0 -14 6 -24', { ink: '#c9a24d', w: 6 }) +
      oval(-44, -32, 5, 5, { fill: INK, w: 0 }) +
      oval(-22, -32, 5, 5, { fill: INK, w: 0 }) +
      path('M-42 -2H34Q32 40 6 42H-16Q-40 40 -42 -2Z', { fill: '#fff', w: 4.5 }) +
      path('M-38 14q9 8 18 0t18 0t18 0t14 0', { ink: '#5b9bd5', w: 5 }),
  },
  {
    name: 'a sock with a face',
    art:
      path('M-18 -44H20V8Q22 22 40 24Q48 40 30 44H0Q-20 42 -18 18Z', { fill: '#ff9ab0', w: 4.5 }) +
      path('M-18 -44H20v14H-18Z', { fill: '#fff', w: 4.5 }) +
      path('M-18 -14H20M-18 -2H20', { ink: '#d85a78', w: 5 }) +
      eye(-6, 12, 7) +
      eye(12, 12, 7) +
      path('M8 32h22', { ink: '#8a2f48', w: 5 }) +
      path('M22 34q6 12 12 -1', { fill: '#d8402f', w: 3 }),
  },
  {
    name: 'a banana telephone',
    art:
      path('M-44 -20Q-34 32 14 34Q40 32 46 6L36 -2Q24 16 2 12Q-22 6 -28 -28L-40 -34Z', {
        fill: '#ffd84d',
        w: 4.5,
      }) +
      path('M36 -2l10 8l6 -10l-8 -6ZM-28 -28l-12 -6l-2 -10l12 0Z', { fill: '#7a5a2a', w: 4 }) +
      path('M-16 -6h1M-4 6h1M12 10h1M-24 -14h1', { ink: '#3a2a10', w: 8 }) +
      path('M10 -26q8 -10 0 -18M22 -20q14 -16 0 -32', { ink: '#5b9bd5', w: 4 }),
  },
  {
    name: 'a paper crown',
    art:
      path('M-44 30L-46 -26L-22 0L0 -36L22 0L46 -26L44 30Z', { fill: '#ffcf3f', w: 4.5 }) +
      path('M-44 30L-45 16H45L44 30Z', { fill: '#e0564a', w: 4 }) +
      oval(-46, -30, 6, 6, { fill: '#5b9bd5', w: 3.5 }) +
      oval(0, -40, 6, 6, { fill: '#6bbf59', w: 3.5 }) +
      oval(46, -30, 6, 6, { fill: '#5b9bd5', w: 3.5 }) +
      eye(-12, 6, 5) +
      eye(12, 6, 5),
  },
  {
    name: 'a cactus with one flower',
    art:
      path('M-20 16h40l-6 30h-28Z', { fill: '#d9784a', w: 4.5 }) +
      path('M-15 18V-22Q-15 -40 0 -40Q15 -40 15 -22V18Z', { fill: '#5fae66', w: 4.5 }) +
      path('M-15 0h-10q-10 0 -10 -10v-8M15 -6h10q9 0 9 -9v-6', { ink: INK, w: 17 }) +
      path('M-15 0h-10q-10 0 -10 -10v-8M15 -6h10q9 0 9 -9v-6', { ink: '#5fae66', w: 9 }) +
      eye(-6, -14, 5) +
      eye(8, -14, 5) +
      smile(1, -2, 5) +
      [0, 72, 144, 216, 288]
        .map(
          (a) =>
            `<g transform="translate(2 -44) rotate(${String(a)})">${oval(0, -8, 5, 7, { fill: '#ff8fb0', w: 2.5 })}</g>`,
        )
        .join('') +
      oval(2, -44, 4.5, 4.5, { fill: '#ffd34d', w: 2.5 }),
  },
  {
    name: 'an egg with somewhere to be',
    art:
      path('M-12 28l-10 14h-12M14 28l12 10h12', { ink: INK, w: 5 }) +
      path('M0 -44Q32 -26 32 4Q30 34 0 34Q-30 34 -32 4Q-32 -26 0 -44Z', {
        fill: '#fff6e2',
        w: 4.5,
      }) +
      eye(4, -10, 6) +
      eye(20, -10, 6) +
      path('M6 8h14', { w: 4 }) +
      box(-48, 2, 24, 18, 4, { fill: '#a8703c', w: 4 }) +
      path('M-41 2q0 -7 5 -7t5 7', { w: 3.5 }) +
      path('M-20 24Q0 34 22 22', { ink: '#e3c79a', w: 4 }),
  },
]
