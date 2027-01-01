// The three pictures of For real? (specs/stalls/w04-road-crew.md RC-30), each 258 by 150.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

/** A car from above, going to the right. */
const car = (body: string, edge: string): string =>
  box(-17, -10, 34, 20, 6, { fill: body, ink: edge, w: 2.6 }) +
  box(-9, -7.4, 8, 14.8, 2.4, { fill: '#cdeaf7', ink: edge, w: 1.8 }) +
  box(4, -7.4, 6, 14.8, 2.4, { fill: '#cdeaf7', ink: edge, w: 1.8 }) +
  path('M15.6 -6.4v2M15.6 4.4v2', { ink: '#fff3b0', w: 3 })
const tree = (x: number, y: number, r: number): string =>
  oval(x + 2, y + 3, r, r, { fill: 'rgba(40,70,30,.25)', w: 0 }) +
  oval(x, y, r, r, { fill: '#5db35b', ink: '#22602f', w: 2.4 }) +
  path(
    `M${n(x - r * 0.4)} ${n(y - r * 0.2)}q${n(r * 0.3)} ${n(-r * 0.5)} ${n(r * 0.8)} ${n(-r * 0.2)}`,
    {
      ink: '#a5dd92',
      w: 2.2,
    },
  )
const crossing =
  box(0, 0, 258, 150, 0, { fill: '#a9dc8c', w: 0 }) +
  path('M0 78H258M150 0V150', { ink: '#33363f', w: 44 }) +
  path('M0 78H258M150 0V150', { ink: '#6a6f7e', w: 38 }) +
  path('M4 78H124M176 78H258M150 2V52M150 104V150', {
    ink: '#fff',
    w: 2.8,
    more: 'stroke-dasharray="9 9"',
  }) +
  path('M124 60V77M176 79V96M132 104H149M151 52H168', { ink: '#fff', w: 4.6 }) +
  at(76, 88, car('#ffc93c', '#6b4406')) +
  at(160, 26, car('#3c8fd6', '#154c80'), 1, -90) +
  path('M178 48H194V32', { ink: '#fff', w: 7.4 }) +
  path('M178 48H194V32', { ink: '#d8412c', w: 4 }) +
  word(217, 46, 19, '90°', INK) +
  tree(34, 26, 15) +
  tree(70, 22, 11) +
  tree(222, 126, 15) +
  tree(40, 128, 13) +
  tree(96, 130, 10)

const sleepers = Array.from({ length: 14 }, (_, i) => `M${n(-132 + i * 21)} -38V38`).join('')
const rail = (y: number): string =>
  path(`M-150 ${n(y)}H150`, { ink: '#3b4154', w: 9 }) +
  path(`M-150 ${n(y)}H150`, { ink: '#c5cfe0', w: 4.6 })
const across = 'M0 -20V20M-6 -13L0 -20L6 -13M-6 13L0 20L6 13'
const rails =
  box(0, 0, 258, 150, 0, { fill: '#cbbf9f', w: 0 }) +
  path(
    Array.from(
      { length: 60 },
      (_, i) => `M${n(((i * 0.618034) % 1) * 258)} ${n(((i * 0.754878) % 1) * 150)}h3`,
    ).join(''),
    { ink: '#aa9c78', w: 3.4 },
  ) +
  at(
    129,
    75,
    path(sleepers, { ink: '#5e3413', w: 12 }) +
      path(sleepers, { ink: '#b07a48', w: 7.4 }) +
      rail(-27) +
      rail(27) +
      [-74, 10, 94]
        .map((x) =>
          at(x, 0, path(across, { ink: '#fff', w: 8 }) + path(across, { ink: '#d8412c', w: 4 })),
        )
        .join('') +
      path('M10 -12.4V0', { w: 0 }),
    1,
    -12,
  )

/** Seen from its side, looking at the road. */
const kangaroo =
  path('M-16 -4Q-40 2 -46 -8Q-34 -5 -22 -14Z', { fill: '#c98a4b', w: 2.5 }) +
  path('M-20 -8Q-26 -30 -4 -38Q6 -42 8 -36L6 -20Q10 -10 2 -4L-6 -3Q-16 -2 -20 -8Z', {
    fill: '#d99a5b',
    w: 2.7,
  }) +
  path('M-10 -4Q-16 -14 -6 -16Q4 -14 2 -6L12 -1.6Q12 1 9 1H-8Q-11 0 -10 -4Z', {
    fill: '#c98a4b',
    w: 2.5,
  }) +
  path('M4 -28L13 -22L11 -18', { w: 6.4 }) +
  path('M4 -28L13 -22L11 -18', { ink: '#d99a5b', w: 3 }) +
  path('M0 -36Q0 -50 10 -52Q24 -50 25 -44Q22 -38 12 -38L8 -34Z', { fill: '#d99a5b', w: 2.6 }) +
  path('M6 -50Q0 -66 6 -68Q12 -64 11 -52ZM12 -52Q11 -66 17 -67Q21 -62 17 -51Z', {
    fill: '#d99a5b',
    w: 2.3,
  }) +
  `<circle cx="14" cy="-46" r="2.1" fill="${INK}"/>` +
  oval(24, -44.6, 2.4, 2, { fill: INK, w: 0 }) +
  path('M-2 -20Q4 -24 6 -17Q4 -12 -2 -13Z', { fill: '#e8b77e', w: 2 })
const outback =
  box(0, 0, 258, 72, 0, { fill: '#a9dcf5', w: 0 }) +
  oval(206, 24, 13, 13, { fill: '#ffe27a', ink: '#e0a01e', w: 2.6 }) +
  path('M34 28q4 -12 16 -8q8 -8 17 1q12 -2 11 8z', { fill: '#fff', w: 0 }) +
  box(0, 70, 258, 82, 0, { fill: '#e79a5c', w: 0 }) +
  path('M0 70H258', { ink: '#a85a26', w: 2.6 }) +
  path('M18 92h16M52 112h20M8 128h14M196 86h12M214 100h18M232 120h16M188 132h20M70 84h9', {
    ink: '#c97a3e',
    w: 4,
  }) +
  path('M127 70H131L188 152H70Z', { fill: '#5d6170', ink: '#33363f', w: 3 }) +
  path('M129 74v4M129 84v7M129 98v11M129 118v15M129 142v10', { ink: '#fff', w: 3.6 }) +
  [
    [30, 84, 0.5],
    [88, 79, 0.34],
    [176, 80, 0.38],
  ]
    .map(([x, y, k]) =>
      at(
        x ?? 0,
        y ?? 0,
        path('M0 0V-10', { ink: '#6b4406', w: 4 }) +
          path('M-16 -8Q-18 -20 -4 -20Q8 -24 14 -14Q20 -6 8 -6Z', {
            fill: '#8ba65a',
            ink: '#47602a',
            w: 3,
          }),
        k,
      ),
    )
    .join('') +
  path('M201 118V94', { ink: '#33363f', w: 5 }) +
  path('M201 72L223 93L201 114L179 93Z', { fill: '#ffc93c', w: 3 }) +
  at(203, 105, kangaroo, 0.32) +
  at(50, 140, kangaroo, 0.96)

export const PICTURES = [crossing, rails, outback] as const
