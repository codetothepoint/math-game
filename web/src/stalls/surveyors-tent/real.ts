// The three pictures of For real? (specs/stalls/w04-surveyors-tent.md SV-28), each 258 by 150.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { PLANE } from './lessons.ts'
import { at, n } from './pen.ts'

const tree = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    path('M0 0V-6', { ink: '#5e3413', w: 4 }) +
      path('M0 -34L12 -6H-12Z', { fill: '#3aa57c', ink: '#0f4634', w: 2.4 }),
    k,
  )
/** A lookout's hut on legs. */
const lookout = (x: number, y: number): string =>
  at(
    x,
    y,
    path('M-9 -40L-15 0M9 -40L15 0M-11 -26L13 -12M11 -26L-13 -12', { ink: '#4c2a10', w: 4.6 }) +
      path('M-9 -40L-15 0M9 -40L15 0M-11 -26L13 -12M11 -26L-13 -12', { ink: '#b97a43', w: 1.8 }) +
      box(-15, -60, 30, 21, 2, { fill: '#e7c48c', ink: '#4c2a10', w: 2.8 }) +
      box(-11, -57, 22, 10, 1, { fill: '#a9e1f5', ink: '#4c2a10', w: 2 }) +
      oval(0, -51, 3.4, 3.6, { fill: '#a8674a', w: 1.6 }) +
      path('M-20 -60L0 -73L20 -60Z', { fill: '#e4573d', ink: '#6b1c10', w: 2.8 }),
  )
const fire =
  box(0, 0, 258, 150, 0, { fill: '#cdeaf7', w: 0 }) +
  path('M0 74Q40 44 84 66Q130 36 178 62Q220 46 258 66V150H0Z', { fill: '#9ccf9a', w: 0 }) +
  path('M0 104Q70 84 130 98T258 94V150H0Z', { fill: '#7fc06d', w: 0 }) +
  [18, 62, 86, 166, 190, 232].map((x, i) => tree(x, 100 + (i % 3) * 5, 0.62)).join('') +
  path(
    'M132 74Q118 60 128 48Q116 36 130 26Q128 10 146 8Q160 -2 170 10Q182 20 168 30Q174 42 158 48Q160 64 146 74Z',
    {
      fill: '#b9bcc6',
      ink: '#5b6070',
      w: 2.8,
    },
  ) +
  path('M136 76Q130 66 138 58Q140 66 143 62Q148 68 145 76Z', {
    fill: '#ff9a3c',
    ink: '#a8400c',
    w: 2.2,
  }) +
  path('M40 80L139 72', { ink: '#fff', w: 7 }) +
  path('M218 92L141 72', { ink: '#fff', w: 7 }) +
  path('M40 80L139 72', { ink: '#e4573d', w: 3.6, more: 'stroke-dasharray="8 6"' }) +
  path('M218 92L141 72', { ink: '#2f7ec4', w: 3.6, more: 'stroke-dasharray="8 6"' }) +
  oval(140, 73, 10, 10, { ink: '#d8412c', w: 4 }) +
  lookout(34, 134) +
  lookout(222, 144)

const runway =
  box(0, 0, 258, 150, 0, { fill: '#9bd37f', w: 0 }) +
  path('M0 20H258M0 128H258', { ink: '#8ac66e', w: 12 }) +
  box(14, 40, 260, 72, 3, { fill: '#5d6170', ink: '#33363f', w: 3.4 }) +
  path([0, 1, 2, 3, 4, 5].map((i) => `M22 ${n(49 + i * 10.8)}h22`).join(''), {
    ink: '#fff',
    w: 5,
  }) +
  `<g transform="translate(68 76) rotate(90)">${word(0, 12, 34, '9', '#fff')}</g>` +
  path('M96 76h22M132 76h22M168 76h22M204 76h22M240 76h22', { ink: '#fff', w: 4 }) +
  at(
    166,
    74,
    '<ellipse cx="2" cy="12" rx="26" ry="5" fill="#2b2230" fill-opacity=".3"/>' +
      at(0, -8, PLANE, 1.35),
  ) +
  at(
    222,
    22,
    path('M-20 0H12', { ink: '#d8412c', w: 5 }) +
      path('M8 -7L19 0L8 7Z', { fill: '#d8412c', ink: '#d8412c', w: 3 }) +
      word(-34, 5.6, 16, '90°', INK),
  ) +
  at(24, 20, path('M0 12V-4M-5 2L0 -6L5 2', { ink: INK, w: 3.4 }) + word(14, 6, 14, 'N', INK))

/** What surveyors sighted with, on its three legs. */
const theodolite = (x: number, y: number): string =>
  at(
    x,
    y,
    path('M0 -36L-20 0M0 -36L20 0M0 -36V-3', { ink: '#4c2a10', w: 6 }) +
      path('M0 -36L-20 0M0 -36L20 0M0 -36V-3', { ink: '#c98a4b', w: 2.6 }) +
      oval(0, -40, 15, 5, { fill: '#e0a33a', ink: '#6b4406', w: 2.6 }) +
      path('M-9 -42V-56M9 -42V-56', { ink: '#6b4406', w: 5 }) +
      oval(0, -56, 11.6, 11.6, { ink: '#6b4406', w: 6.4 }) +
      oval(0, -56, 11.6, 11.6, { ink: '#ffc93c', w: 2.8 }) +
      `<g transform="rotate(-13 0 -56)">${box(-22, -61, 40, 10, 3, { fill: '#e0a33a', ink: '#6b4406', w: 2.6 })}${box(17, -63, 9, 14, 2, { fill: '#8a5a06', ink: '#4a2f03', w: 2.4 })}</g>`,
  )
const everest =
  box(0, 0, 258, 150, 0, { fill: '#bfe3f7', w: 0 }) +
  path('M84 104L120 62L140 78L178 22L206 58L222 46L262 96V110H84Z', {
    fill: '#8fa7c9',
    ink: '#3b4f72',
    w: 3.2,
  }) +
  path('M178 22L206 58L196 54L190 64L180 50L170 62L162 47Z', {
    fill: '#fff',
    ink: '#3b4f72',
    w: 2.4,
  }) +
  path('M120 62L131 71L122 72L116 78L110 74Z', { fill: '#fff', ink: '#3b4f72', w: 2.2 }) +
  path('M222 46L236 64L226 60L220 66L213 53Z', { fill: '#fff', ink: '#3b4f72', w: 2.2 }) +
  path('M0 104Q60 88 130 100T258 98V150H0Z', { fill: '#a5d78c', w: 0 }) +
  path('M0 126Q80 110 258 124V150H0Z', { fill: '#82c568', w: 0 }) +
  path('M72 84L174 26', { ink: '#fff', w: 6 }) +
  path('M72 84L174 26', { ink: '#d8412c', w: 3.2, more: 'stroke-dasharray="7 6"' }) +
  theodolite(46, 144)

export const PICTURES = [fire, runway, everest] as const
