// What the busy bee's garden is drawn with (specs/games/w04-cogsworth.md CG-201, CG-203): the flowers, the hive and the bee.
import { box as rect, INK, oval, path } from '../draw.ts'

/** A color for each flower, as far as there are colors, and what it is called. */
export const COLORS = [
  ['#fbc231', 'yellow'],
  ['#8d63c9', 'purple'],
  ['#f58a2c', 'orange'],
  ['#5b9ff0', 'blue'],
  ['#ef5a4c', 'red'],
  ['#ffffff', 'white'],
  ['#3fb5a3', 'teal'],
  ['#ff8fb8', 'pink'],
  ['#a9d34a', 'lime green'],
  ['#8ad8f7', 'sky blue'],
  ['#34488f', 'dark blue'],
  ['#ffd3bd', 'peach'],
] as const
export const colorOf = (i: number): (typeof COLORS)[number] =>
  COLORS[(i - 1) % COLORS.length] ?? COLORS[0]
const n = (v: number): string => v.toFixed(1)
const LEAF = '#7cc163'

/** A flower that the bee hasn't been to: a fat bud. Its foot is at 0, 26. */
export const bud = (i: number): string =>
  '<g transform="translate(0 -3) scale(1.16)">' +
  path('M0 26V4', { ink: '#4f8f3f', w: 7 }) +
  path('M0 20q-18 -2 -20 -14q16 0 20 14ZM0 22q18 -4 19 -15q-15 1 -19 15Z', { fill: LEAF, w: 3.4 }) +
  path('M-15 0Q-20 -24 0 -36Q20 -24 15 0Q0 10 -15 0Z', { fill: colorOf(i)[0], w: 4 }) +
  path('M0 -34Q-8 -18 -4 -4M0 -34Q8 -18 5 -5', { w: 2.4 }) +
  path('M-15 0Q-13 -10 -8 -11Q-3 -10 0 -3Q3 -10 8 -11Q13 -10 15 0Q0 10 -15 0Z', {
    fill: LEAF,
    w: 3.4,
  }) +
  '</g>'
/** One that it has been to: open, with a face. */
export const bloom = (i: number, glad: boolean): string =>
  path('M0 30V8', { ink: '#4f8f3f', w: 7 }) +
  path('M0 28q-18 -2 -22 -12q18 -2 22 12Z', { fill: LEAF, w: 3.4 }) +
  '<g transform="translate(0 -8)">' +
  Array.from({ length: 6 }, (_, k) =>
    oval(Math.cos((k * Math.PI) / 3) * 17, Math.sin((k * Math.PI) / 3) * 17, 13, 13, {
      fill: colorOf(i)[0],
      w: 4,
    }),
  ).join('') +
  oval(0, 0, 14, 14, { fill: '#fff1c4', w: 4 }) +
  (glad
    ? path('M-8 -1q3 -5 6 0M2 -1q3 -5 6 0M-5 4q5 6 10 0', { w: 2.6 })
    : oval(-5, -2, 1.9, 2.5, { fill: INK, w: 0 }) +
      oval(5, -2, 1.9, 2.5, { fill: INK, w: 0 }) +
      path('M-4 4q4 4 8 0', { w: 2.4 })) +
  '</g>'

/** The straw hive on its board. honey: how far that has run, from 0 to 1. */
export function hive(honey: number): string {
  const run = (y: number, long: number): string =>
    `V${n(y)}V${n(y + long * honey)}a7 7 0 0 1 -14 0V${n(y)}`
  return (
    oval(0, 38, 46, 12, { fill: 'rgba(70,45,20,.25)', w: 0 }) +
    rect(-42, 26, 84, 14, 6, { fill: '#b98552', w: 4 }) +
    path(
      'M-38 28Q-46 6 -32 -4Q-36 -22 -20 -28Q-16 -44 0 -44Q16 -44 20 -28Q36 -22 32 -4Q46 6 38 28Z',
      { fill: '#f2bd4a', w: 5 },
    ) +
    path('M-35 8Q0 18 35 8M-30 -8Q0 2 30 -8M-20 -26Q0 -18 20 -26', { ink: '#c98a1e', w: 4 }) +
    oval(0, 14, 11, 10, { fill: '#4a2a12', w: 4 }) +
    (honey > 0
      ? path(
          `M-21 -28Q-16 -44 0 -44Q16 -44 21 -28${run(-24, 17)}Q5 -30 5 -24${run(-22, 9)}Q-9 -30 -9 -24${run(-22, 27)}Z`,
          { fill: '#ff9d1f', w: 4 },
        ) + path('M-10 -35Q-6 -39 0 -39', { ink: '#ffe0a0', w: 4 })
      : '')
  )
}

export type Look = 'calm' | 'glad' | 'lost'
/** The bee, looking right. up: -1 to 1, as its wings beat. */
export const buzz = (up: number, look: Look): string =>
  path(
    `M-4 -10Q-26 ${n(-42 - up * 10)} -6 -40Q8 -34 2 -10ZM6 -10Q${n(8 + up * 6)} -46 24 -36Q28 -22 10 -8Z`,
    { fill: '#e8f7ff', ink: '#5b7f97', w: 3.4 },
  ) +
  oval(0, 2, 25, 17, { fill: '#fbc231', w: 4.6 }) +
  path('M-11 -13Q-5 2 -11 17M1 -15Q7 2 1 19', { w: 7 }) +
  path('M-25 2l-9 1', { w: 4.6 }) +
  oval(20, -1, 13, 13, { fill: '#fbc231', w: 4.4 }) +
  (look === 'glad'
    ? path('M14 -2q3 -6 6 0M24 -2q3 -6 6 0', { w: 3 })
    : oval(18, -3, 2.6, look === 'lost' ? 4.4 : 3.4, { fill: INK, w: 0 }) +
      oval(27, -3, 2.6, look === 'lost' ? 4.4 : 3.4, { fill: INK, w: 0 })) +
  (look === 'lost' ? oval(22.5, 6, 2.6, 2.2, { w: 2.4 }) : path('M18 4q4.5 4 9 0', { w: 2.6 })) +
  path('M16 -13q-2 -10 -8 -11M25 -13q2 -10 8 -11', { w: 3 })
