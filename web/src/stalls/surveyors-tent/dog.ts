// Radhanath's dog, small, black and scruffy (specs/stalls/w04-surveyors-tent.md SV-08, §3): she looks over the card, runs, digs, and has an
// opinion on what comes up. She faces right, her feet at y = 0, about 76 long and 56 high.
import { INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

const COAT = '#5c5567'
const DARK = '#453f50'
const SOFT = '#9a92a8'
const TAN = '#dba467'
const SCARF = '#ffc93c'
const W = 2.8

export type Face = 'wait' | 'glad' | 'tilt' | 'busy'
/** Her face, its middle at 0, 0, about 40 wide. */
export function face(look: Face, blink = false): string {
  const eye = (x: number): string =>
    look === 'glad' || look === 'busy' || blink
      ? path(`M${n(x - 3.4)} -3.4q3.4 ${look === 'busy' ? '3' : '-5'} 6.8 0`, {
          ink: '#fffdf6',
          w: 4.6,
        }) + path(`M${n(x - 3.4)} -3.4q3.4 ${look === 'busy' ? '3' : '-5'} 6.8 0`, { w: 2.2 })
      : oval(x, -4, 4.3, 4.8, { fill: '#fff', w: 2 }) +
        oval(x + 0.5, -3.4, 2.7, 3.2, { fill: INK, w: 0 }) +
        oval(x - 0.5, -4.8, 1, 1.1, { fill: '#fff', w: 0 })
  return (
    // One ear stands up for a moment when she wonders.
    path('M-12 -9Q-25 -12 -26 3Q-27 12 -21 15L-19 11L-15 14Q-11 4 -10 -2Z', { fill: DARK, w: W }) +
    (look === 'tilt'
      ? path('M8 -12Q12 -27 22 -28Q27 -22 21 -15L24 -12L15 -5Z', { fill: DARK, w: W })
      : path('M12 -9Q25 -12 26 3Q27 12 21 15L19 11L15 14Q11 4 10 -2Z', { fill: DARK, w: W })) +
    path(
      'M-15 -3Q-17 -13 -10 -16L-11 -21L-5 -18L-3 -25L1 -19L6 -23L7 -17L13 -18L11 -14Q17 -10 15 -1Q17 9 9 14H-9Q-17 8 -15 -3Z',
      { fill: COAT, w: W },
    ) +
    path('M-4 -17L-1 -11M3 -17L2 -12', { ink: '#837b92', w: 2 }) +
    oval(-6.6, -10.4, 2.9, 2, { fill: TAN, w: 0 }) +
    oval(6.6, -10.4, 2.9, 2, { fill: TAN, w: 0 }) +
    eye(-6.4) +
    eye(6.4) +
    (look === 'glad'
      ? path('M-3.6 13Q-4 24 1.4 24Q6 23 5 13Z', { fill: '#f27f8f', ink: '#7e2536', w: 2.2 })
      : '') +
    path('M0 1Q-9 0 -11 7Q-12 14 -9 18L-6 15L-3 20L0 16L3 20L6 15L9 18Q12 14 11 7Q9 0 0 1Z', {
      fill: SOFT,
      w: 2.4,
    }) +
    path('M0 7V10.5M0 10.5Q-3.4 13.6 -6 11M0 10.5Q3.4 13.6 6 11', { w: 2 }) +
    oval(0, 4, 4.8, 3.7, { fill: '#2b2230', w: 0 }) +
    oval(-1.4, 2.9, 1.5, 0.9, { fill: '#8d8499', w: 0 })
  )
}
const paw = (x: number, y: number): string =>
  oval(x, y, 7, 5.2, { fill: TAN, w: 2.4 }) +
  path(`M${n(x - 2)} ${n(y + 1)}v3M${n(x + 2)} ${n(y + 1)}v3`, { w: 1.6 })
/** She looks over an edge at y = 0, with both her paws on it. */
export const peek = (look: Face, blink = false): string =>
  at(0, -15, face(look, blink), 1.04) + paw(-21, 0) + paw(21, 0)

const leg = (x: number, y: number, turn: number, far: boolean, high = 15): string =>
  at(
    x,
    y,
    path(`M-4.4 -2L-3.8 ${n(high - 4)}H3.8L4.6 -2Z`, { fill: far ? DARK : COAT, w: W }) +
      oval(1.4, high - 2.6, 6, 3.8, { fill: far ? '#b98850' : TAN, w: 2.3 }),
    1,
    turn,
  )
const BODY =
  'M-30 -28Q-36 -18 -30 -11L-26 -12L-22 -8L-17 -11L-12 -7L-7 -10L-1 -7L4 -10L10 -7L14 -11Q24 -16 22 -28Q20 -36 8 -35L4 -38L0 -35H-12L-17 -38L-20 -34Q-27 -34 -30 -28Z'
const tail = (wag: number): string =>
  at(
    -30,
    -28,
    path('M2 3Q-12 2 -14 -14L-10 -12L-10 -18L-6 -13L-4 -16Q-4 -5 4 -3Z', { fill: COAT, w: W }),
    1,
    wag,
  )
const scarf = path('M8 -37Q20 -32 26 -22L20 -18Q16 -14 14 -10Q9 -20 4 -28Z', {
  fill: SCARF,
  ink: '#7a4b04',
  w: 2.4,
})

/** On her way: `t` goes round once for every two bounds. */
export function run(t: number): string {
  const s = Math.sin(t * Math.PI * 2)
  const c = Math.cos(t * Math.PI * 2)
  const up = Math.abs(s) * 6
  return at(
    0,
    -up,
    leg(-20, -14, 28 * s, true) +
      leg(12, -14, -30 * s, true) +
      tail(-8 + 10 * c) +
      at(
        0,
        0,
        path(BODY, { fill: COAT, w: W }) +
          path('M-20 -30Q-6 -33 4 -31', { ink: '#837b92', w: 2.4 }),
        1,
        4 * c,
      ) +
      leg(-25, -14, -34 * s, false) +
      leg(8, -14, 34 * s, false) +
      scarf +
      at(27, -43 + c * 1.6, face('glad'), 0.86, 4),
  )
}
/** Head down and behind up: earth flies out behind her. */
export function dig(t: number): string {
  const s = Math.sin(t * Math.PI * 2)
  return (
    leg(-20, -18, 0, true, 19) +
    at(
      -14,
      -20,
      at(
        14,
        20,
        tail(20 * s) +
          path(BODY, { fill: COAT, w: W }) +
          path('M-20 -30Q-6 -33 4 -31', { ink: '#837b92', w: 2.4 }),
      ),
      1,
      20,
    ) +
    leg(-26, -18, 0, false, 19) +
    at(26, -18 + s * 1.5, face('busy'), 0.82, 22) +
    leg(18, -10, -34 + 30 * s, false, 13) +
    leg(25, -8, -34 - 30 * s, false, 13)
  )
}
/** Sitting. `wag` swings from -1 to 1. */
export function sit(look: Face, wag = 0, blink = false): string {
  return (
    at(-3, 14, tail(wag * 16 - 24)) +
    path('M-20 0Q-30 -8 -24 -22L-20 -21L-19 -27L-14 -25L-12 -33Q4 -42 14 -30Q18 -16 13 0Z', {
      fill: COAT,
      w: W,
    }) +
    path('M-20 0Q-27 -14 -12 -16Q0 -14 -2 0Z', { fill: COAT, w: W }) +
    path('M-16 -22Q-12 -28 -7 -30', { ink: '#837b92', w: 2.4 }) +
    oval(-7, -2.4, 9, 4, { fill: TAN, w: 2.3 }) +
    leg(8, -14, 0, false, 14) +
    path('M-8 -33Q4 -24 17 -31L14 -22Q10 -14 4 -12Q-2 -20 -8 -33Z', {
      fill: SCARF,
      ink: '#7a4b04',
      w: 2.4,
    }) +
    at(5, -44, face(look, blink), 0.9, look === 'tilt' ? 17 : 0)
  )
}
/** After her own tail: `t` goes round once for a turn. */
export function spin(t: number): string {
  const c = Math.cos(t * Math.PI * 2)
  const w = Math.abs(c) < 0.34 ? 0.34 * Math.sign(c || 1) : c
  return `<g transform="translate(0 ${n(-Math.abs(Math.sin(t * Math.PI * 4)) * 5)}) scale(${n(w)} 1)">${run(t)}</g>`
}
