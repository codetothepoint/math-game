// The drawings of Science Fair's For real? page (specs/stalls/w04-science-fair.md SN-25), one for each panel, 258 wide and 150 high.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { at, DARK, n, RED } from './pen.ts'
import { BASE } from './plan.ts'
import { growth } from './plants.ts'

const sky = (top: string, ground: string, y = 122): string =>
  box(0, 0, 258, 150, 0, { fill: top, w: 0 }) + box(0, y, 258, 150 - y, 0, { fill: ground, w: 0 })
const label = (x: number, y: number, text: string, w: number): string =>
  box(x - w / 2, y - 11, w, 22, 7, { fill: '#fffdf4', ink: '#7a6a72', w: 2.2 }) +
  word(x, y + 5, 14, text, DARK)

/** A pot cut open, so that the soil that has sunk can be seen, and a ruler that stands on its rim. */
const rim =
  sky('#e2f1f8', '#d9b27c') +
  path('M62 62H150L138 136H74Z', { fill: '#e2794a', ink: '#6b2a12', w: 4 }) +
  path('M71 84Q106 78 141 84L134 131H78Z', { fill: '#7a4a2c', ink: '#4a2813', w: 2.6 }) +
  path('M72 72H140', { ink: '#ffd9c2', w: 2.6, more: 'stroke-dasharray="4 6"' }) +
  at(106, 84, growth('bean', 84), 0.86) +
  box(56, 54, 100, 14, 4, { fill: '#f0935f', ink: '#6b2a12', w: 4 }) +
  path('M106 84V54', { ink: '#205c1f', w: 0 }) +
  box(168, 4, 30, 58, 3, { fill: '#ffd983', ink: '#7a4a12', w: 3 }) +
  Array.from({ length: 9 }, (_, i) =>
    path(`M170 ${n(61 - i * 6.4)}h${i % 4 ? 7 : 13}`, { ink: '#4a2c0c', w: 1.9 }),
  ).join('') +
  path('M156 61H203', { ink: RED, w: 3 }) +
  path('M106 12H166', { ink: RED, w: 2.6, more: 'stroke-dasharray="5 5"' }) +
  label(226, 62, 'rim', 40) +
  label(212, 104, 'soil', 44) +
  path('M188 104H140', { ink: DARK, w: 2.4 })

/** A child, about 72 high, feet at 0, 0. */
const child = (up: boolean, night: boolean): string =>
  path('M-6 -24V-2M6 -24V-2', { w: 9 }) +
  path('M-6 -24V-4M6 -24V-4', { ink: '#4f7fb5', w: 5 }) +
  path('M-12 -48Q0 -53 12 -48L14 -22H-14Z', { fill: night ? '#8d63c9' : '#e2513f', w: 3 }) +
  path(up ? 'M11 -45L24 -62' : 'M11 -45L19 -28', { w: 8 }) +
  path(up ? 'M11 -45L24 -62' : 'M11 -45L19 -28', { ink: '#a35d3f', w: 4.4 }) +
  path('M-11 -45L-18 -28', { w: 8 }) +
  path('M-11 -45L-18 -28', { ink: '#a35d3f', w: 4.4 }) +
  oval(0, -62, 13, 12.6, { fill: '#a35d3f', w: 3 }) +
  path('M-14 -61Q-16 -78 0 -78T14 -61Q8 -70 0 -69T-14 -61Z', { fill: '#1f1614', w: 2.4 }) +
  oval(4, -61, 1.7, 2.2, { fill: INK, w: 0 }) +
  oval(-4, -61, 1.7, 2.2, { fill: INK, w: 0 }) +
  (up ? oval(1, -54.6, 2.4, 2.8, { fill: INK, w: 0 }) : path('M-3 -55.5q3.4 3 7 0', { w: 1.8 }))
const cane = (x: number, base: number, high: number): string => {
  const many = Math.max(1, Math.round(high / 19))
  const h = high / many
  return (
    Array.from({ length: many }, (_, i) =>
      box(x - 6, base - (i + 1) * h, 12, h, 4, {
        fill: i % 2 ? '#7cc85a' : '#8fd86c',
        ink: '#205c1f',
        w: 2.8,
      }),
    ).join('') +
    path(`M${n(x)} ${n(base - high + 3)}q-4 -14 0 -20q4 6 0 20Z`, {
      fill: '#c6f08e',
      ink: '#205c1f',
      w: 2.6,
    }) +
    path(`M${n(x + 5)} ${n(base - high * 0.7)}q16 -12 26 -6q-10 11 -26 6Z`, {
      fill: '#6cc24a',
      ink: '#205c1f',
      w: 2.4,
    })
  )
}
const bamboo =
  sky('#ffe9b8', '#a4cf7c') +
  box(129, 0, 129, 150, 0, { fill: '#3c4a86', w: 0 }) +
  box(129, 122, 129, 28, 0, { fill: '#55774e', w: 0 }) +
  oval(26, 28, 13, 13, { fill: '#ffcf33', ink: '#d98f08', w: 3 }) +
  path('M232 18a13 13 0 1 0 8 22a16 16 0 0 1 -8 -22Z', { fill: '#fff3c4', w: 0 }) +
  [
    [150, 18],
    [200, 14],
    [246, 66],
  ]
    .map(([x = 0, y = 0]) => oval(x, y, 1.8, 1.8, { fill: '#fff', w: 0 }))
    .join('') +
  at(42, 132, child(false, false), 0.86) +
  cane(92, 134, 36) +
  at(166, 132, child(true, true), 0.86) +
  cane(212, 134, 92) +
  path('M129 0V150', { ink: '#fffdf4', w: 4 }) +
  label(62, 139, 'morning', 70) +
  label(194, 139, 'night', 52)

/** A two-storey house, and a sunflower that looks down on it. */
const petals = Array.from(
  { length: 14 },
  (_, i) =>
    `<g transform="rotate(${n((i * 360) / 14)})">${path('M-5 -13Q0 -29 5 -13Z', { fill: '#ffcf33', ink: '#8a5a00', w: 2.2 })}</g>`,
).join('')
const giant =
  sky('#d5ecf8', '#9ccb78', 126) +
  path('M40 40q8 -12 20 -5q12 -8 18 5Z', { fill: '#fff', w: 0 }) +
  path('M196 26q7 -10 17 -4q10 -7 16 4Z', { fill: '#fff', w: 0 }) +
  box(46, 74, 94, 58, 2, { fill: '#fff3d6', ink: '#7a4a22', w: 3 }) +
  path('M38 76L93 42L148 76Z', { fill: '#d9644a', ink: '#6b2a12', w: 3.4 }) +
  [
    [56, 82],
    [112, 82],
    [56, 106],
  ]
    .map(([x = 0, y = 0]) => box(x, y, 17, 15, 2, { fill: '#a9d8f0', ink: '#7a4a22', w: 2.4 }))
    .join('') +
  box(86, 104, 17, 28, 2, { fill: '#8a5426', ink: '#4a2813', w: 2.6 }) +
  path('M182 134Q180 90 184 44', { ink: '#205c1f', w: 10 }) +
  path('M182 134Q180 90 184 44', { ink: '#7ccf52', w: 5 }) +
  path(
    'M182 104q-26 -16 -32 0q14 14 32 4ZM183 86q26 -18 34 -1q-16 15 -34 5ZM182 68q-20 -12 -26 0q10 11 26 4Z',
    { fill: '#6cc24a', ink: '#205c1f', w: 2.8 },
  ) +
  at(
    182,
    32,
    petals +
      oval(0, 0, 14, 14, { fill: '#8a5a2c', ink: '#4a2c0c', w: 2.6 }) +
      oval(-5, -1, 1.8, 2.4, { fill: '#fff', w: 0 }) +
      oval(4, -1, 1.8, 2.4, { fill: '#fff', w: 0 }) +
      path('M-5 5q5 4 9 0', { ink: '#fff', w: 1.8 }),
    1.05,
  ) +
  path('M234 12V134M228 12h12M228 134h12', { ink: DARK, w: 2.6 }) +
  box(213, 62, 42, 34, 6, { fill: '#fffdf4', ink: '#7a6a72', w: 2.2 }) +
  word(234, 76, 14, '35 ft', DARK) +
  word(234, 91, 14, '9 in.', DARK)

export const PICTURES: readonly string[] = [rim, bamboo, giant]
export { BASE }
