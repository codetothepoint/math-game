// The drawings of For real? (specs/stalls/w04-clock-tower.md CL-24, EW-04), one for each card of words.ts's REAL.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { BRASS, STEEL, teethPath } from './gear.ts'

const f = (v: number): string => v.toFixed(1)
/** A drawing 200 wide and 160 high, as big as its box takes. */
const fit =
  (draw: (t: number) => string): LessonArt =>
  (_book, _page, a, t, calm) => {
    const k = Math.min(a.w / 200, a.h / 160)
    return `<g transform="translate(${f(a.x + a.w / 2 - 100 * k)} ${f(a.y + a.h / 2 - 80 * k)}) scale(${k.toFixed(3)})">${draw(calm ? 0 : t / 1000)}</g>`
  }
/** Something that goes on by one tooth a second: a quick step, and a rest. */
const ticks = (t: number): number => Math.floor(t) + Math.min(1, (t % 1) * 5)

const wheel = (
  x: number,
  y: number,
  r: number,
  teeth: number,
  turn: number,
  hole = 0.5,
): string => {
  let spokes = ''
  for (let i = 0; i < 4; i++)
    spokes += `M0 0L${f(Math.sin((i * Math.PI) / 2) * r * 0.7)} ${f(Math.cos((i * Math.PI) / 2) * r * 0.7)}`
  return (
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})">` +
    path(teethPath(teeth, r, r * (teeth > 20 ? 0.13 : 0.2)), {
      fill: BRASS.body,
      w: teeth > 20 ? 2 : 3.4,
    }) +
    oval(0, 0, r * hole, r * hole, { fill: '#fdeecb', ink: BRASS.dark, w: 3 }) +
    path(spokes, { ink: BRASS.dark, w: r * 0.12 }) +
    oval(0, 0, r * 0.14, r * 0.14, { fill: BRASS.dark, w: 3 }) +
    '</g>'
  )
}

/** A cog, and the catch that lets one tooth by at a time. */
const teeth = fit((t) => {
  const n = 15
  const turn = (ticks(t) * 360) / n
  const rock = Math.sin(Math.min(1, (t % 1) * 5) * Math.PI) * 7
  return (
    wheel(100, 98, 56, n, turn, 0.62) +
    `<g transform="rotate(${f(rock)} 100 18)">` +
    path('M100 18Q66 22 52 50L60 58Q70 40 100 32Q130 40 140 58L148 50Q134 22 100 18Z', {
      fill: STEEL.body,
      w: 3.6,
    }) +
    path('M62 42Q74 28 98 24', { ink: STEEL.light, w: 3.4 }) +
    '</g>' +
    oval(100, 23, 6, 6, { fill: '#fffaf0', w: 3.4 })
  )
})

/** A tall clock with its door open. */
const tall = fit((t) => {
  const swing = Math.sin(t * Math.PI) * 9
  return (
    // The hood, the trunk and the base.
    path('M34 34Q34 8 62 4Q90 8 90 34Z', { fill: '#b9713a', w: 3.6 }) +
    box(30, 32, 64, 44, 4, { fill: '#c98546', w: 3.6 }) +
    box(37, 74, 50, 54, 3, { fill: '#c98546', w: 3.6 }) +
    box(28, 126, 68, 28, 4, { fill: '#b9713a', w: 3.6 }) +
    oval(62, 54, 18, 18, { fill: '#fffaf0', w: 3.2 }) +
    path('M62 54V42M62 54L70 58M62 39v1M62 68v1M47 54h1M76 54h1', { w: 2.8 }) +
    box(45, 80, 34, 42, 3, { fill: '#5b3a24', w: 3 }) +
    `<g transform="rotate(${f(swing)} 62 74)">` +
    path('M62 80V108', { ink: BRASS.light, w: 3 }) +
    oval(62, 110, 7, 7, { fill: BRASS.body, w: 3 }) +
    '</g>' +
    // The wheel from inside it, much bigger.
    path('M78 52L112 34M78 58L112 122', {
      ink: '#8a5426',
      w: 2.4,
      more: 'stroke-dasharray="5 6"',
    }) +
    oval(148, 80, 48, 48, { fill: '#fdf3dc', ink: '#8a5426', w: 3 }) +
    wheel(148, 80, 42, 30, ticks(t) * 12, 0.66) +
    path('M148 31l-6 -9h12Z', { fill: '#e4573d', w: 2.6 })
  )
})

/** The drum with its pins, and the comb they pluck. */
const drum = fit((t) => {
  let pins = ''
  for (let i = 0; i < 26; i++) {
    const row = i % 9
    const turn = (((i * 0.38 + t * 0.12) % 1) + 1) % 1
    if (turn > 0.5) continue
    const y = 76 - Math.cos(turn * 2 * Math.PI) * 34
    pins += oval(34 + row * 15, y, 3.4, 3.4, { fill: '#fffaf0', w: 2 })
  }
  let comb = ''
  for (let i = 0; i < 9; i++) {
    const x = 28 + i * 15
    const near = Math.sin(t * 5 + i * 2.4) > 0.93 ? 3 : 0
    comb += `M${f(x)} 146V${f(116 - i * 0.6 - near)}h9V146`
  }
  return (
    path('M150 76H178V52M178 52h12', { w: 9 }) +
    path('M150 76H178V52M178 52h12', { ink: STEEL.body, w: 3.6 }) +
    oval(186, 52, 8, 7, { fill: '#e4573d', w: 3.2 }) +
    path('M22 40Q12 76 22 112H160Q172 76 160 40Z', { fill: BRASS.body, w: 3.8 }) +
    path('M26 48H156', { ink: BRASS.light, w: 5 }) +
    oval(162, 76, 9, 36, { fill: BRASS.dark, w: 3.6 }) +
    pins +
    path(comb, { fill: STEEL.light, w: 2.8 }) +
    box(18, 140, 150, 16, 4, { fill: STEEL.body, w: 3.6 }) +
    // A note or two.
    path('M60 26V8L76 4V22', { ink: INK, w: 3.6 }) +
    oval(56, 27, 5, 4, { fill: INK, w: 0 }) +
    oval(72, 23, 5, 4, { fill: INK, w: 0 }) +
    path('M118 24V6q8 2 9 9', { ink: INK, w: 3.6 }) +
    oval(114, 25, 5, 4, { fill: INK, w: 0 })
  )
})

export const DRAWINGS: readonly LessonArt[] = [teeth, tall, drum]
