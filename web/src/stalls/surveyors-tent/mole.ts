// The mole that can't see where the chest is (specs/stalls/w04-surveyors-tent.md SV-08, SV-18): in its hill, and coming up where it was told.
// The hill's foot is at y = 0 and its middle at x = 0; it is about 60 wide and 62 high.
import { INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

const FUR = '#7c6a8e'
const W = 2.7
const hand = (x: number, y: number, turn: number, flip: boolean): string =>
  at(
    x,
    y,
    path('M-7 5Q-9 -3 -5 -5L-4 -10L-1 -6L2 -11L4 -6L8 -8Q9 0 5 6Z', {
      fill: '#ffc2b5',
      ink: '#7e3c34',
      w: 2.3,
    }),
    1,
    turn,
    flip,
  )
export const mound = (k = 1): string =>
  path(
    `M${n(-31 * k)} 0Q${n(-27 * k)} ${n(-15 * k)} ${n(-14 * k)} ${n(-16 * k)}Q0 ${n(-23 * k)} ${n(14 * k)} ${n(-16 * k)}Q${n(27 * k)} ${n(-15 * k)} ${n(31 * k)} 0Q0 ${n(7 * k)} ${n(-31 * k)} 0Z`,
    { fill: '#a9713f', ink: '#4c2a10', w: W },
  ) +
  path(
    `M${n(-20 * k)} ${n(-5 * k)}q4 -4 8 0M${n(6 * k)} ${n(-3 * k)}q4 -4 8 0M${n(-3 * k)} ${n(-11 * k)}q3 -3 6 0`,
    {
      ink: '#d09a62',
      w: 2.4,
    },
  )
export type Pose = 'ask' | 'hold' | 'shrug'
/** `up`: how far it is out of the hill. What it holds is drawn over its head. */
export function mole(pose: Pose, up = 1, held = '', glad = false): string {
  const arms =
    pose === 'hold'
      ? hand(-20, -40, -14, false) + hand(20, -40, 14, true)
      : pose === 'shrug'
        ? hand(-26, -26, -62, false) + hand(26, -26, 62, true)
        : hand(-19, -14, -18, false) + hand(19, -34, 30, true)
  const body =
    path('M-17 8Q-21 -20 -14 -34Q-8 -46 0 -46Q8 -46 14 -34Q21 -20 17 8Z', { fill: FUR, w: W }) +
    path('M-11 8Q-12 -12 0 -12Q12 -12 11 8Z', { fill: '#b3a3c4', w: 0 }) +
    path('M-4 -45L-2 -50M1 -46L4 -51', { w: 2.3 }) +
    // Eyes shut, always.
    (glad
      ? path('M-10 -33q3 -4 6 0M4 -33q3 -4 6 0', { w: 2.4 })
      : path('M-10 -34q3 3 6 0M4 -34q3 3 6 0', { w: 2.4 })) +
    oval(0, -25, 9.6, 6.6, { fill: '#cbbfd8', w: 2.2 }) +
    oval(0, -28, 5.2, 4, { fill: '#ff8fa0', ink: '#7e2536', w: 2.1 }) +
    oval(-1.5, -29.2, 1.5, 1, { fill: '#ffe0e4', w: 0 }) +
    path(glad ? 'M-4 -21Q0 -17 4 -21' : pose === 'shrug' ? 'M-3 -20.4h6' : 'M-3 -21Q0 -19 3 -21', {
      w: 2,
    }) +
    path('M-10 -26L-19 -28M-10 -23L-19 -22M10 -26L19 -28M10 -23L19 -22', { ink: INK, w: 1.4 })
  const clip = `mo${String(Math.round(up * 100))}${pose}`
  return (
    (held && up > 0.2 ? at(0, 8 - 54 * up, held, 0.9) : '') +
    `<clipPath id="${clip}"><path d="M-60 -140H60V-8H18Q0 -2 -18 -8H-60Z"/></clipPath>` +
    mound() +
    `<ellipse cy="-13" rx="19" ry="6" fill="#4f2f18"/>` +
    `<g clip-path="url(#${clip})">${at(0, (1 - up) * 46, body + arms)}</g>` +
    path('M-20 -12Q-10 -5 0 -6Q10 -5 20 -12Q24 -6 12 -2H-12Q-24 -6 -20 -12Z', {
      fill: '#a9713f',
      w: 0,
    }) +
    path('M-20 -11Q-10 -5 0 -6Q10 -5 20 -11', { ink: '#4c2a10', w: 2.4 })
  )
}
