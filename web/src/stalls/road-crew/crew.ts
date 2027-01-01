// The rest of Elijah's crew (specs/stalls/w04-road-crew.md RC-09, §3): a beaver in a yellow hard hat, and its road roller.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

const FUR = '#a5683a'
const DARK = '#7a4722'
const PALE = '#e8c49a'
export type Face = 'wait' | 'glad' | 'busy'
const hat =
  path('M-15 -11Q-15 -27 0 -27Q15 -27 15 -11Z', { fill: '#ffc93c', ink: '#6b4406', w: 2.6 }) +
  path('M-3.6 -26.6V-12M3.6 -26.6V-12', { ink: '#d99a12', w: 2 }) +
  path('M-20 -10.6H20', { ink: '#6b4406', w: 7 }) +
  path('M-19 -10.6H19', { ink: '#ffdf6b', w: 3 })
/** Its face, 36 wide, its middle at 0, 0. */
export function face(look: Face, blink = false): string {
  const eye = (x: number): string =>
    look === 'glad' || blink
      ? path(`M${n(x - 3)} -2.6q3 -4.4 6 0`, { w: 2.2 })
      : oval(x, -3, 3.6, 4.2, { fill: '#fff', w: 1.8 }) +
        oval(x + 0.6, -2.4, 2, 2.6, { fill: INK, w: 0 }) +
        oval(x, -3.6, 0.8, 0.9, { fill: '#fff', w: 0 })
  return (
    oval(-15, -7, 4.6, 4.6, { fill: DARK, w: 2.4 }) +
    oval(15, -7, 4.6, 4.6, { fill: DARK, w: 2.4 }) +
    path('M-16 -6Q-16 -16 0 -16Q16 -16 16 -6Q20 4 14 11Q8 16 0 16Q-8 16 -14 11Q-20 4 -16 -6Z', {
      fill: FUR,
      w: 2.6,
    }) +
    eye(-6.6) +
    eye(6.6) +
    oval(-5.4, 7, 6.4, 5, { fill: PALE, w: 2 }) +
    oval(5.4, 7, 6.4, 5, { fill: PALE, w: 2 }) +
    path('M-10 6h2M-9 8.6h2M10 6h-2M9 8.6h-2', { ink: '#a87b4c', w: 1.3 }) +
    box(-4, 10, 8, 8, 1.4, { fill: '#fff', w: 2 }) +
    path('M0 10.6V17.4', { w: 1.6 }) +
    oval(0, 2.6, 4.4, 3.2, { fill: '#3a2418', w: 0 }) +
    oval(-1.2, 1.7, 1.3, 0.8, { fill: '#9a7a66', w: 0 }) +
    hat
  )
}
const paw = (x: number, y: number): string =>
  oval(x, y, 6, 4.6, { fill: DARK, w: 2.2 }) +
  path(`M${n(x - 2)} ${n(y + 0.6)}v3M${n(x + 2)} ${n(y + 0.6)}v3`, { w: 1.4 })
/** It looks over an edge at y = 0, with both its paws on it. */
export const peek = (look: Face, blink = false): string =>
  at(0, -15, face(look, blink)) + paw(-20, 0) + paw(20, 0)
/** It stands and leans on its shovel, its feet at y = 0, about 62 high. */
export function stand(look: Face, blink = false, hop = 0): string {
  return (
    '<ellipse cy="1" rx="22" ry="4.6" fill="#2b2230" fill-opacity=".2"/>' +
    at(
      0,
      -hop,
      path('M-10 -6Q-26 -12 -30 -4Q-32 4 -22 4Q-14 4 -8 -2Z', { fill: DARK, w: 2.4 }) +
        path('M-27 -5l6 7M-22 -7l6 7M-29 1l7 -7', { ink: '#54301a', w: 1.4 }) +
        oval(-7, -1.6, 7, 4, { fill: DARK, w: 2.3 }) +
        oval(7, -1.6, 7, 4, { fill: DARK, w: 2.3 }) +
        path('M-13 -6Q-15 -24 -8 -28H8Q15 -24 13 -6Q8 -1 0 -1Q-8 -1 -13 -6Z', {
          fill: FUR,
          w: 2.6,
        }) +
        path(
          'M-12.6 -22Q-14 -10 -11 -5Q-8 -2 -4 -1.4V-27H-8Q-12 -25 -12.6 -22ZM12.6 -22Q14 -10 11 -5Q8 -2 4 -1.4V-27H8Q12 -25 12.6 -22Z',
          {
            fill: '#ff8f35',
            ink: '#7a3a08',
            w: 2.2,
          },
        ) +
        path('M-13 -13H-4M4 -13H13', { ink: '#fff4b8', w: 3 }) +
        path('M21 -33V-6', { ink: '#4c2a10', w: 5 }) +
        path('M21 -33V-6', { ink: '#e0a765', w: 2 }) +
        path('M15 -9H27V-2Q21 4 15 -2Z', { fill: '#b9c3d6', ink: '#48506a', w: 2.2 }) +
        path('M11 -23L20 -21', { ink: INK, w: 8 }) +
        path('M11 -23L20 -21', { ink: FUR, w: 4 }) +
        at(0, -42, face(look, blink)),
    )
  )
}
/** The road roller, seen from its side, going to the right, the beaver at its wheel. Its drums stand at y = 0, 66 wide. */
export function roller(turn: number, puff: number): string {
  const drum = (x: number, r: number): string =>
    oval(x, -r, r, r, { fill: '#8f97ab', ink: '#2f3446', w: 3 }) +
    oval(x, -r, r * 0.42, r * 0.42, { fill: '#dfe3ee', ink: '#2f3446', w: 2.2 }) +
    [0, 120, 240]
      .map((d) => {
        const a = ((d + turn) * Math.PI) / 180
        return `<circle cx="${n(x + Math.cos(a) * r * 0.72)}" cy="${n(-r + Math.sin(a) * r * 0.72)}" r="1.9" fill="#2f3446"/>`
      })
      .join('')
  return (
    '<ellipse cy="1" rx="36" ry="4.6" fill="#2b2230" fill-opacity=".22"/>' +
    [0, 0.5]
      .map((o) => {
        const t = (puff + o) % 1
        return `<circle cx="${n(21 - t * 12)}" cy="${n(-45 - t * 16)}" r="${n(3 + t * 4)}" fill="#fff" fill-opacity="${n(0.9 - t * 0.8)}"/>`
      })
      .join('') +
    at(-9, -42, face('busy'), 0.92) +
    box(18, -44, 6.4, 18, 2, { fill: '#59627a', w: 2.6 }) +
    path('M-30 -13V-27Q-30 -31 -26 -31H2V-25Q3 -29 8 -29H26Q31 -29 31 -24V-13Z', {
      fill: '#ffb02e',
      ink: '#6b3a04',
      w: 3,
    }) +
    path('M-25 -19H-3', { ink: '#fff1c2', w: 3 }) +
    path('M10 -21H25', { ink: '#d9820f', w: 3 }) +
    path('M4 -40L9 -29', { w: 3.4 }) +
    path('M-1 -38L8 -42', { w: 4 }) +
    drum(-20, 10.5) +
    drum(20, 13)
  )
}
