// What the band plays on, and what goes to pieces (specs/stalls/w04-town-hall-errands.md §3).
import { box, path } from '../../town-games/draw.ts'
import { lerp } from '../../town-games/stage.ts'
import { at } from './folk.ts'

const s1 = (v: number): string => v.toFixed(1)

export const horn =
  path('M36 -61L60 -66Q70 -76 78 -80V-48Q70 -54 60 -58L36 -59Z', { fill: '#ffd23f', w: 3 }) +
  path('M44 -62v5M50 -63v6', { w: 3 })
export const drum =
  path('M20 -30H56V-6Q38 2 20 -6Z', { fill: '#e4573d', w: 3 }) +
  path('M20 -30Q38 -38 56 -30T20 -30Z', { fill: '#fff7e2', w: 3 }) +
  path('M24 -26L32 -5L40 -26L48 -5L54 -26', { ink: '#ffd23f', w: 3 })
/** A crate with its bottom gone: its sides, and its boards hanging. */
export const broken = (w: number, h: number, t: number): string => {
  const x = -w / 2 + 3
  const wide = w - 6
  return (
    path(
      `M${s1(x)} ${s1(-h + 12)}H${s1(x + wide)}V-12L${s1(x + wide * 0.8)} -2L${s1(x + wide * 0.66)} -14L${s1(x + wide * 0.4)} -4L${s1(x + wide * 0.24)} -15L${s1(x)} -6Z`,
      { ink: '#5d3312', w: 3.4 },
    ) +
    box(x - 3, -h + 8, 9, h - 8, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }) +
    box(x + wide - 6, -h + 8, 9, h - 8, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }) +
    `<g transform="translate(${s1(x + 4)} -4) rotate(${s1(62 * t)})">${box(0, -4, wide * 0.42, 9, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 })}</g>` +
    `<g transform="translate(${s1(x + wide - 4)} -4) rotate(${s1(-62 * t)})">${box(-wide * 0.42, -4, wide * 0.42, 9, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 })}</g>`
  )
}
/** A crust with too little under it. */
export const fallen = (w: number, t: number): string => {
  const a = w / 2 - 12
  const top = lerp(-64, -34, t)
  return (
    path(
      `M${s1(-a)} -26Q${s1(-a * 0.7)} ${s1(top)} ${s1(-a * 0.3)} ${s1(top + 6)}Q0 ${s1(lerp(-66, -20, t))} ${s1(a * 0.3)} ${s1(top + 4)}Q${s1(a * 0.7)} ${s1(top - 2)} ${s1(a)} -26Z`,
      {
        fill: 'rgba(240,184,92,.82)',
        ink: '#6d340f',
        w: 3.4,
      },
    ) + path(`M${s1(-a * 0.25)} -30l8 6l-6 5M${s1(a * 0.2)} -32l-7 7l8 4`, { ink: '#6d340f', w: 3 })
  )
}
export const dust = (t: number): string =>
  [-1, -0.4, 0.4, 1]
    .map(
      (s) =>
        `<g opacity="${(1 - t).toFixed(2)}">${at(s * (30 + 50 * t), -6 - 20 * t, path('M-14 5Q-20 -5 -10 -9Q-6 -17 3 -13Q14 -15 14 -4Q18 5 8 7Z', { fill: '#f3e6cf', ink: '#b8a07c', w: 3 }), 0.8 + t)}</g>`,
    )
    .join('')
