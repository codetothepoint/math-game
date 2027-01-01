// Who tries the new roads (specs/stalls/w04-road-crew.md §3). Each goes to the right, with its feet or wheels at y = 0, about 50 high. `t` goes round
// once for every two steps.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

const shade = (rx: number, x = 0): string =>
  `<ellipse cx="${n(x)}" cy="1" rx="${n(rx)}" ry="4" fill="#2b2230" fill-opacity=".2"/>`
const eye = (x: number, y: number, r = 2): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${INK}"/><circle cx="${n(x + r * 0.35)}" cy="${n(y - r * 0.4)}" r="${n(r * 0.35)}" fill="#fff"/>`
const swing = (t: number): number => Math.sin(t * Math.PI * 2)
const bounce = (t: number, by: number): number => Math.abs(Math.sin(t * Math.PI * 2)) * by
const wheel = (x: number, r: number, t: number, fill = '#fff6dd'): string => {
  const a = t * Math.PI * 4
  const spoke = (d: number): string =>
    `M${n(x - Math.cos(a + d) * r * 0.7)} ${n(-r - Math.sin(a + d) * r * 0.7)}L${n(x + Math.cos(a + d) * r * 0.7)} ${n(-r + Math.sin(a + d) * r * 0.7)}`
  return (
    oval(x, -r, r, r, { fill, w: 3.2 }) +
    path(spoke(0) + spoke(1.57), { ink: '#8a8596', w: 1.6 }) +
    oval(x, -r, 2, 2, { fill: INK, w: 0 })
  )
}

const duck = (t: number, body: string, k: number, x: number, hat: boolean): string =>
  at(
    x,
    0,
    shade(12) +
      path(
        `M${n(-3 + swing(t) * 5)} -2h7M${n(3 - swing(t) * 5)} -2h7M${n(swing(t) * 5)} -3L0 -11M${n(4 - swing(t) * 5)} -3L4 -11`,
        { ink: '#ef8a1d', w: 3 },
      ) +
      at(
        0,
        -bounce(t, 2),
        path(
          'M-17 -19Q-19 -28 -13 -26L-5 -22Q3 -27 11 -22Q17 -14 9 -8Q-2 -4 -12 -9Q-17 -13 -17 -19Z',
          {
            fill: body,
            w: 2.6,
          },
        ) +
          path('M-8 -18Q0 -21 5 -16Q1 -10 -7 -12Z', { fill: 'rgba(160,110,20,.22)', w: 2 }) +
          oval(11, -33, 9.4, 9.4, { fill: body, w: 2.6 }) +
          path('M19 -35L29 -32.4L19 -29Z', { fill: '#ff9d2e', w: 2.2 }) +
          eye(13.4, -35) +
          (hat
            ? path('M1 -40Q11 -46 21 -41L19 -43Q18 -52 11 -52Q4 -51 3.6 -43Z', {
                fill: '#ea5a8e',
                w: 2.2,
              }) + path('M3.6 -43.6Q11 -48 18.6 -44', { ink: '#fff', w: 2 })
            : ''),
      ),
    k,
  )
const ducks = (t: number): string =>
  duck(t + 0.2, '#ffe066', 0.52, -66, false) +
  duck(t + 0.5, '#ffe066', 0.52, -47, false) +
  duck(t + 0.8, '#ffe066', 0.52, -28, false) +
  duck(t, '#fffdf4', 1, 6, true)

const penguin = (t: number, x: number, scarf: string, bag: boolean): string => {
  const lean = swing(t) * 7
  return at(
    x,
    0,
    shade(11) +
      `<g transform="rotate(${n(lean)})">` +
      oval(-4, -2 - Math.max(0, swing(t)) * 2, 5.4, 2.8, { fill: '#ff9d2e', w: 2 }) +
      oval(6, -2 - Math.max(0, -swing(t)) * 2, 5.4, 2.8, { fill: '#ff9d2e', w: 2 }) +
      path('M-12 -5Q-16 -24 -10 -34Q-8 -45 1 -45Q11 -45 12 -34Q16 -20 12 -5Q0 1 -12 -5Z', {
        fill: '#3b4464',
        w: 2.6,
      }) +
      path('M-5 -5Q-8 -20 -3 -28Q-3 -38 4 -38Q11 -37 11 -30Q14 -16 11 -6Q3 -2 -5 -5Z', {
        fill: '#fff',
        w: 0,
      }) +
      path('M11 -35L19 -32.6L11 -30Z', { fill: '#ffb02e', w: 2 }) +
      eye(6.6, -35.6) +
      path('M-10 -28Q1 -23 13 -28L13 -23.6Q1 -18.6 -10.6 -23.6Z', { fill: scarf, w: 2.1 }) +
      path('M-8 -24L-13 -14L-8 -13.6L-4 -23Z', { fill: scarf, w: 2.1 }) +
      path('M-10 -22Q-19 -15 -16 -8Q-11 -10 -8 -16Z', { fill: '#3b4464', w: 2.3 }) +
      '</g>' +
      (bag
        ? box(13, -15, 14, 11, 2, { fill: '#c98a4b', w: 2.2 }) +
          path('M17 -15v-3h6v3', { w: 2 }) +
          path('M13 -10h14', { ink: '#8a5426', w: 1.8 })
        : ''),
  )
}
const penguins = (t: number): string =>
  penguin(t + 0.25, -52, '#3c8fd6', false) +
  penguin(t + 0.6, -24, '#ffc93c', false) +
  penguin(t, 6, '#ea5a41', true)

/** A bear on a tricycle that is much too small. */
const bear = (t: number): string => {
  const a = t * Math.PI * 4
  return (
    shade(26) +
    wheel(-17, 7, t) +
    path('M-17 -7L-2 -14L14 -24M14 -24L17 -10M8 -27H20', { ink: '#d83a2a', w: 4 }) +
    wheel(17, 11, t) +
    path(`M-3 -19Q9 -22 ${n(17 + Math.cos(a) * 4)} ${n(-11 + Math.sin(a) * 4)}`, {
      ink: INK,
      w: 9.6,
    }) +
    path(`M-3 -19Q9 -22 ${n(17 + Math.cos(a) * 4)} ${n(-11 + Math.sin(a) * 4)}`, {
      ink: '#a87044',
      w: 5.2,
    }) +
    path('M-17 -14Q-20 -34 -6 -38Q9 -36 7 -18Q3 -12 -6 -12Q-15 -11 -17 -14Z', {
      fill: '#a87044',
      w: 2.8,
    }) +
    path('M-16 -26Q-4 -22 8 -27L7.4 -20Q-4 -15 -17 -19Z', { fill: '#2fb5a8', w: 2.2 }) +
    path('M0 -30L14 -27', { w: 8.6 }) +
    path('M0 -30L14 -27', { ink: '#a87044', w: 4.4 }) +
    at(
      0,
      -48 - bounce(t, 1.4),
      oval(-10, -9, 4.6, 4.6, { fill: '#8a5a34', w: 2.3 }) +
        oval(7, -11, 4.6, 4.6, { fill: '#8a5a34', w: 2.3 }) +
        oval(0, 0, 13.6, 12.4, { fill: '#a87044', w: 2.8 }) +
        oval(8, 4, 7, 5.4, { fill: '#f1d3ab', w: 2 }) +
        oval(12, 1.4, 2.8, 2.1, { fill: INK, w: 0 }) +
        eye(4, -3.4) +
        path('M7 6.6q3 1.6 5 -.6', { w: 1.8 }),
    )
  )
}
/** A mouse in a car that it has started to eat. */
const mouse = (t: number): string =>
  shade(30) +
  at(
    0,
    -bounce(t, 1),
    path('M-14 -18Q-15 -34 -4 -34Q7 -33 6 -16Z', { fill: '#c5c9d6', w: 2.5 }) +
      path('M0 -27L15 -29', { w: 7.4 }) +
      path('M0 -27L15 -29', { ink: '#c5c9d6', w: 3.4 }) +
      at(
        -3,
        -38,
        oval(-9, -8, 6.6, 6.6, { fill: '#c5c9d6', w: 2.4 }) +
          oval(-9, -8, 3.4, 3.4, { fill: '#f3b6c6', w: 0 }) +
          path('M-10 2Q-10 -10 1 -10Q11 -8 16 2Q13 9 2 9Q-8 9 -10 2Z', {
            fill: '#d9dce6',
            w: 2.5,
          }) +
          oval(3, -9, 5.6, 5.6, { fill: '#c5c9d6', w: 2.4 }) +
          oval(3, -9, 2.8, 2.8, { fill: '#f3b6c6', w: 0 }) +
          eye(8, -1.4) +
          oval(16, 1.6, 2.4, 2, { fill: '#ea5a8e', w: 1.4 }) +
          path('M10 4.6l9 2M10 3l9 -3', { ink: '#8a8596', w: 1.2 }),
      ) +
      path('M-33 -8V-22L-27 -24Q-22 -19 -17 -25L30 -18Q34 -14 32 -8Z', {
        fill: '#ffcf3d',
        ink: '#7a4b04',
        w: 2.9,
      }) +
      path('M-33 -16L32 -12', { ink: '#ffe48a', w: 3 }) +
      oval(-20, -13, 3.6, 3, { fill: '#e3a51e', w: 0 }) +
      oval(-2, -11, 2.6, 2.2, { fill: '#e3a51e', w: 0 }) +
      oval(13, -14, 3, 2.6, { fill: '#e3a51e', w: 0 }) +
      path('M14 -20L20 -31', { w: 3.4 }) +
      path('M17 -33L24 -29', { w: 3.4 }),
  ) +
  wheel(-20, 7.4, t, '#ffb3b3') +
  wheel(19, 7.4, t, '#ffb3b3')

/** A hippo who would not get out of the bath. */
const hippo = (t: number): string =>
  shade(32) +
  at(
    0,
    -bounce(t, 0.9),
    path('M-18 -22Q-20 -42 -2 -44Q10 -44 14 -38L26 -38Q35 -36 34 -28Q33 -20 20 -19Z', {
      fill: '#b39bd8',
      w: 2.9,
    }) +
      oval(-8, -44, 4.2, 4.6, { fill: '#9a80c6', w: 2.3 }) +
      oval(4, -47, 4.2, 4.6, { fill: '#9a80c6', w: 2.3 }) +
      eye(8, -36, 2.4) +
      oval(29, -35, 1.8, 1.4, { fill: '#5b4488', w: 0 }) +
      oval(24, -36, 1.8, 1.4, { fill: '#5b4488', w: 0 }) +
      path('M18 -25Q27 -22 33 -27', { w: 2.2 }) +
      path('M-12 -48Q-4 -58 8 -52L8 -49Q-2 -52 -10 -46Z', { fill: '#ffd23f', w: 2.1 }) +
      path('M-36 -25H32Q36 -25 35 -21Q32 -6 20 -6H-22Q-33 -7 -36 -25Z', {
        fill: '#fffdf4',
        w: 2.9,
      }) +
      path('M-37 -25H35', { w: 7 }) +
      path('M-37 -25H35', { ink: '#dfeaf2', w: 3 }) +
      [
        [-27, -30, 5],
        [-18, -28, 4],
        [-32, -28, 3.4],
      ]
        .map(([x, y, r]) =>
          oval(x ?? 0, y ?? 0, r ?? 4, r ?? 4, { fill: '#eaf8ff', ink: '#7fb4d0', w: 1.7 }),
        )
        .join('') +
      path('M-36 -25V-36H-29', { ink: '#48506a', w: 5 }) +
      path('M-36 -25V-36H-29', { ink: '#c5cfe0', w: 2 }),
  ) +
  wheel(-17, 6.6, t, '#ffd98a') +
  wheel(15, 6.6, t, '#ffd98a')

/** A cat on a scooter, with somebody's pizza. */
const cat = (t: number): string =>
  shade(28) +
  at(
    0,
    -bounce(t, 0.9),
    path('M-12 -26Q-30 -28 -32 -42', { ink: INK, w: 7 }) +
      path('M-12 -26Q-30 -28 -32 -42', { ink: '#f4a259', w: 3 }) +
      box(-36, -32, 21, 14, 2, { fill: '#fff6df', w: 2.5 }) +
      path('M-36 -26H-15', { ink: '#ea5a41', w: 3 }) +
      path('M-29 -22l4 -6l4 6z', { fill: '#ffc93c', ink: '#a8400c', w: 1.5 }) +
      path('M-28 -10Q-28 -18 -18 -18H-2Q4 -18 6 -11H14L20 -32', { ink: INK, w: 9.4 }) +
      path('M-28 -10Q-28 -18 -18 -18H-2Q4 -18 6 -11H14L20 -32', { ink: '#37b6a6', w: 5 }) +
      path('M14 -34L25 -33', { w: 4 }) +
      path('M-12 -18Q-15 -36 -4 -38Q7 -37 5 -18Z', { fill: '#f4a259', w: 2.7 }) +
      path('M-11 -28L-5 -26M-11.6 -23L-6 -22', { ink: '#c56f26', w: 2.2 }) +
      path('M0 -31L16 -33', { w: 8 }) +
      path('M0 -31L16 -33', { ink: '#f4a259', w: 4 }) +
      path('M2 -19L8 -13H13', { w: 8 }) +
      path('M2 -19L8 -13H13', { ink: '#f4a259', w: 4 }) +
      at(
        2,
        -48,
        path('M-11 -4L-10 -17L-3 -11H5L12 -17L12 -4Q13 8 1 9Q-12 8 -11 -4Z', {
          fill: '#f4a259',
          w: 2.6,
        }) +
          path('M-12 -5Q-12 -15 1 -15Q13 -15 13 -5Q1 -10 -12 -5Z', { fill: '#ea5a41', w: 2.3 }) +
          eye(6, -1.4) +
          path('M9.4 2.6h3l-1.6 1.8z', { fill: '#d4526e', w: 1 }) +
          path('M10.8 4.4q-2 2.6 -5 1', { w: 1.5 }) +
          path('M7 4l-7 .4M7 5.6l-6.4 2.4', { ink: '#8a4a14', w: 1.2 }),
      ),
  ) +
  wheel(-20, 7, t) +
  wheel(15, 7, t)

/** The snail in its racing helmet, 34 wide. `t`: how far it is stretched. */
export const snail = (t: number, asleep = false): string => {
  const s = Math.sin(t * Math.PI * 2) * 2
  return (
    shade(19) +
    path(
      `M${n(-20 - s)} -1Q-14 -7 -4 -7H8Q12 -8 12 -17Q13 -24 19 -23Q25 -22 24 -14Q24 -2 ${n(15 + s)} -1Z`,
      {
        fill: '#e8c27a',
        w: 2.5,
      },
    ) +
    oval(-2, -16, 12.5, 12, { fill: '#ea7a4a', w: 2.7 }) +
    path('M-2 -16m-7.6 1a7.8 7.6 0 1 1 13 4.6a5.4 5.4 0 0 1 -8 -1.4a3 3 0 0 1 4.6 -3.2', {
      ink: '#8c2f10',
      w: 2.3,
    }) +
    path('M9.6 -21Q10 -32 19 -32Q28 -31 27.4 -21Q18 -24 9.6 -21Z', { fill: '#3c8fd6', w: 2.5 }) +
    path('M17 -31.6V-23', { ink: '#fff', w: 3 }) +
    (asleep ? path('M17.6 -16q2.4 2 4.6 0', { w: 1.8 }) : eye(20, -16, 2.1)) +
    path('M19 -10q2.6 1.4 4.6 -.6', { w: 1.6 })
  )
}

export type Traveler = (t: number) => string
/** Each with its sound, and how far its tail is behind it. */
export const FOLKS = [
  { draw: ducks, sound: 'quack', tail: 80 },
  { draw: bear, sound: 'squeak', tail: 30 },
  { draw: penguins, sound: 'patter', tail: 66 },
  { draw: mouse, sound: 'beep', tail: 36 },
  { draw: hippo, sound: 'splash', tail: 38 },
  { draw: cat, sound: 'meow', tail: 38 },
] as const satisfies readonly {
  readonly draw: Traveler
  readonly sound: string
  readonly tail: number
}[]
