// The three pictures of For real? (specs/stalls/w04-clock-tower.md CL-24, EW-04), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { BRASS, STEEL, teethPath } from './gear.ts'

const f = (v: number): string => v.toFixed(1)
const wall = (fill: string, line: string): string =>
  box(0, 0, 258, 150, 0, { fill, w: 0 }) +
  path([0, 1, 2, 3, 4, 5].map((i) => `M${String(22 + i * 43)} 0V150`).join(''), { ink: line, w: 5 })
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
const teeth =
  wall('#d6ece4', '#c5e2d8') +
  wheel(129, 98, 74, 15, 0, 0.62) +
  // One tooth on: the next is where this one was.
  path('M198 132A78 78 0 0 0 212 84', { ink: '#fff', w: 12 }) +
  path('M198 132A78 78 0 0 0 212 84M201 94L212 81L222 95', { ink: '#1463a8', w: 5.4 }) +
  path('M129 6Q84 10 62 42L71 53Q88 28 129 22Q170 28 187 53L196 42Q174 10 129 6Z', {
    fill: STEEL.body,
    w: 3.8,
  }) +
  path('M72 36Q90 16 122 12', { ink: STEEL.light, w: 3.6 }) +
  oval(129, 14, 6.4, 6.4, { fill: '#fffaf0', w: 3.4 })

/** A tall clock with its door open, and the wheel from inside it, much bigger. */
const tall =
  wall('#f7e3bd', '#f1d7a6') +
  box(0, 136, 258, 14, 0, { fill: '#c98f55', ink: '#8a5426', w: 3 }) +
  path('M30 34Q30 9 62 5Q94 9 94 34Z', { fill: '#b9713a', w: 3.6 }) +
  box(26, 32, 72, 42, 4, { fill: '#c98546', w: 3.6 }) +
  box(35, 72, 54, 50, 3, { fill: '#c98546', w: 3.6 }) +
  box(24, 120, 76, 24, 4, { fill: '#b9713a', w: 3.6 }) +
  oval(62, 53, 18, 18, { fill: '#fffaf0', w: 3.2 }) +
  path('M62 53V41M62 53L70 57M62 38v1M62 67v1M47 53h1M76 53h1', { w: 2.8 }) +
  box(43, 78, 38, 39, 3, { fill: '#5b3a24', w: 3 }) +
  '<g transform="rotate(8 62 74)">' +
  path('M62 80V104', { ink: BRASS.light, w: 3 }) +
  oval(62, 106, 7, 7, { fill: BRASS.body, w: 3 }) +
  '</g>' +
  path('M80 46L140 24M80 60L140 126', { ink: '#8a5426', w: 2.6, more: 'stroke-dasharray="5 6"' }) +
  oval(182, 75, 66, 66, { fill: '#fffaf0', ink: '#8a5426', w: 3.4 }) +
  wheel(182, 75, 59, 30, 0, 0.66)

/** The drum with its pins, and the comb they pluck. */
function drum(): string {
  let pins = ''
  for (let i = 0; i < 26; i++) {
    const turn = (i * 0.38) % 1
    if (turn > 0.5) continue
    const y = 78 - Math.cos(turn * 2 * Math.PI) * 32
    pins += oval(52 + (i % 9) * 15, y, 3.6, 3.6, { fill: '#fffaf0', w: 2 })
  }
  let comb = ''
  for (let i = 0; i < 9; i++)
    comb += `M${f(47 + i * 15)} 142V${f(114 - i * 0.6 - (i === 3 ? 4 : 0))}h9V142`
  const note = (x: number, y: number): string =>
    path(`M${f(x)} ${f(y)}v-19q8 2 9 9`, { ink: INK, w: 3.8 }) +
    oval(x - 4, y + 1, 5.6, 4.4, { fill: INK, w: 0 })
  return (
    wall('#e7dcf6', '#dccdf1') +
    path('M168 78H204V52M204 52h14', { w: 10 }) +
    path('M168 78H204V52M204 52h14', { ink: STEEL.body, w: 4.2 }) +
    oval(222, 52, 9, 8, { fill: '#e4573d', w: 3.2 }) +
    path('M40 42Q30 78 40 114H178Q190 78 178 42Z', { fill: BRASS.body, w: 3.8 }) +
    path('M45 50H174', { ink: BRASS.light, w: 5 }) +
    oval(180, 78, 9, 36, { fill: BRASS.dark, w: 3.6 }) +
    pins +
    path(comb, { fill: STEEL.light, w: 2.8 }) +
    box(34, 134, 162, 20, 4, { fill: STEEL.body, w: 3.6 }) +
    note(76, 28) +
    note(120, 31) +
    note(160, 25)
  )
}

export const PICTURES = [teeth, tall, drum()] as const
