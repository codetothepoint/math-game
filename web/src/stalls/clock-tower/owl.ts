// The owl who can't sleep, and the nests (specs/stalls/w04-clock-tower.md CL-18). The owl is about 90 high, its feet on 0, 0.
import { INK, oval, path } from '../../town-games/draw.ts'
import { sign } from '../shop/look.ts'
import type { Metal } from './gear.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const FEATHER = { body: '#8a6bb8', dark: '#5c4487', pale: '#e4d6f5', wing: '#7356a3' }
const SKIN = { body: '#f6b9a8', dark: '#d98c7a' }

export type State = 'tired' | 'asleep' | 'bare'
export function owl(state: State, t = 0): string {
  const bare = state === 'bare'
  const body = bare ? SKIN.body : FEATHER.body
  const foot = (x: number): string =>
    path(`M${n(x)} -6V-1m-6 1l6 -4l6 4`, { ink: INK, w: 7 }) +
    path(`M${n(x)} -6V-1m-6 1l6 -4l6 4`, { ink: '#f4a63a', w: 3 })
  const eyes = [-13, 13]
    .map((x) =>
      state === 'asleep'
        ? path(`M${n(x - 9)} -56Q${n(x)} -46 ${n(x + 9)} -56`, { w: 3.4 })
        : oval(x, -56, 12, 12.5, { fill: '#fffdf4', w: 3.2 }) +
          oval(x + (bare ? 0 : 1), -54, bare ? 3 : 5, bare ? 3.4 : 5.6, { fill: INK, w: 0 }) +
          (bare
            ? ''
            : path(`M${n(x - 12)} -55A12 12.5 0 0 1 ${n(x + 12)} -55Z`, {
                fill: FEATHER.wing,
                w: 3.2,
              })),
    )
    .join('')
  return (
    foot(-10) +
    foot(10) +
    (bare
      ? path('M-19 -46Q-22 -12 0 -8Q22 -12 19 -46Z', { fill: body, w: 3.6 }) +
        // What an owl has on under its feathers.
        path('M-20 -28Q0 -22 20 -28Q21 -8 14 -6H3L0 -12L-3 -6H-14Q-21 -8 -20 -28Z', {
          fill: '#fffdf4',
          w: 3.2,
        }) +
        path('M-13 -19h.1M-4 -20h.1M6 -20h.1M14 -18h.1M-9 -11h.1M9 -11h.1', {
          ink: '#e4573d',
          w: 5,
        }) +
        path('M-19 -42Q-33 -36 -29 -24M19 -42Q33 -36 29 -24', { ink: INK, w: 9 }) +
        path('M-19 -42Q-33 -36 -29 -24M19 -42Q33 -36 29 -24', { ink: SKIN.body, w: 4 })
      : path('M-30 -50Q-34 -8 0 -6Q34 -8 30 -50Z', { fill: body, w: 3.6 }) +
        path('M-17 -42Q-18 -12 0 -11Q18 -12 17 -42Z', { fill: FEATHER.pale, w: 0 }) +
        path('M-9 -34q4 5 8 0q4 5 8 0M-11 -25q4 5 8 0q4 5 8 0q4 4 6 0M-6 -17q3 4 6 0q3 4 6 0', {
          ink: '#b9a0dc',
          w: 2.6,
        }) +
        path('M-29 -46Q-40 -28 -28 -12Q-20 -22 -22 -42ZM29 -46Q40 -28 28 -12Q20 -22 22 -42Z', {
          fill: FEATHER.wing,
          w: 3.2,
        })) +
    path(
      bare
        ? 'M-26 -56Q-26 -76 0 -76T26 -56Q26 -38 0 -38T-26 -56Z'
        : 'M-31 -52Q-33 -68 -30 -84Q-20 -80 -14 -76Q0 -80 14 -76Q20 -80 30 -84Q33 -68 31 -52Q26 -36 0 -36T-31 -52Z',
      { fill: body, w: 3.6 },
    ) +
    (bare ? path('M-4 -76Q-10 -88 -2 -92M3 -76Q6 -86 12 -86', { ink: FEATHER.dark, w: 3.4 }) : '') +
    eyes +
    path('M-5 -50L0 -40L5 -50Q0 -54 -5 -50Z', { fill: '#f4a63a', w: 2.8 }) +
    (state === 'asleep'
      ? [0, 1, 2]
          .map((i) => {
            const k = (t * 0.5 + i / 3) % 1
            const s = 5 + k * 8
            const z = `M${n(30 + k * 22 + Math.sin(k * 6) * 4)} ${n(-72 - k * 40)}h${n(s)}l${n(-s)} ${n(s)}h${n(s)}`
            const seen = `opacity="${n(Math.min(1, k * 5, (1 - k) * 3))}"`
            return (
              path(z, { ink: '#fff', w: 8, more: seen }) +
              path(z, { ink: FEATHER.dark, w: 3.6, more: seen })
            )
          })
          .join('')
      : '')
  )
}
/** A nest, its middle on 0, 0, `w` wide, with its minute on it. It is in two parts: the owl sits between them. */
export const nestBack = (w: number): string =>
  oval(0, -w * 0.13, w * 0.5, w * 0.17, { fill: '#7b5430', w: 3.4 }) +
  oval(0, -w * 0.1, w * 0.36, w * 0.09, { fill: '#f3e2b8', w: 0 })
export function nestFront(w: number): string {
  const h = w * 0.4
  let straw = ''
  for (let i = 0; i < 7; i++) {
    const x = (i / 6 - 0.5) * w * 0.9
    straw += `M${n(x)} ${n(-h * 0.2 + Math.abs(i - 3) * -h * 0.05)}l${n((i % 2 ? 1 : -1) * w * 0.1)} ${n(h * 0.28)}`
  }
  return (
    path(
      `M${n(-w * 0.5)} ${n(-w * 0.13)}Q${n(-w * 0.46)} ${n(h * 0.72)} 0 ${n(h * 0.76)}T${n(w * 0.5)} ${n(-w * 0.13)}Q${n(w * 0.3)} ${n(w * 0.06)} 0 ${n(w * 0.06)}T${n(-w * 0.5)} ${n(-w * 0.13)}Z`,
      { fill: '#c08a4e', w: 3.4 },
    ) +
    path(straw, { ink: '#8f6030', w: 3 }) +
    path(
      `M${n(-w * 0.52)} ${n(-w * 0.1)}l${n(-w * 0.07)} ${n(-w * 0.08)}M${n(w * 0.5)} ${n(-w * 0.08)}l${n(w * 0.09)} ${n(-w * 0.05)}`,
      {
        ink: INK,
        w: 3,
      },
    )
  )
}
/** The minute it is at, on its front. */
export function nestTag(w: number, at: number, size: number, lit: Metal | null = null): string {
  const h = w * 0.4
  return (
    `<rect x="${n(-size * 0.78)}" y="${n(h * 0.42 - size * 0.62)}" width="${n(size * 1.56)}" height="${n(size * 1.24)}" rx="${n(size * 0.36)}" fill="${lit ? lit.light : '#fffaf0'}" stroke="${lit ? lit.dark : '#7a4e25'}" stroke-width="3"/>` +
    sign(0, h * 0.42, String(at), size)
  )
}
