// The doves of the dovecote (specs/games/w04-cogsworth.md CG-302), each with its feet at 0.
import { INK, oval, path } from '../draw.ts'

export type Mood = 'waits' | 'glad' | 'sits'
const WHITE = '#ffffff'
const GREY = '#c3d3e6'
/** One that sits looking at the player, about 78 high. waits: it looks down at its door. */
export function dove(mood: Mood): string {
  const down = mood === 'waits' ? 5 : 0
  return (
    (mood === 'sits' ? '' : path('M-9 -8V0M9 -8V0M-15 1h12M3 1h12', { ink: '#ef7f92', w: 5 })) +
    path('M-15 -10L-20 14H20L15 -10Z', { fill: GREY, w: 4 }) +
    path('M-26 -38Q-33 -6 0 -5T26 -38Q22 -62 0 -62T-26 -38Z', { fill: WHITE, w: 4 }) +
    path('M-24 -42Q-40 -22 -26 -6Q-14 -14 -17 -40Z', { fill: GREY, w: 4 }) +
    path('M24 -42Q40 -22 26 -6Q14 -14 17 -40Z', { fill: GREY, w: 4 }) +
    `<g transform="translate(0 ${String(down)})">` +
    oval(0, -62, 19, 17, { fill: WHITE, w: 4 }) +
    (mood === 'glad'
      ? path('M-13 -64q4 -6 8 0M5 -64q4 -6 8 0', { w: 3.5 })
      : oval(-9, -63 + down * 0.6, 3.2, 4, { fill: INK, w: 0 }) +
        oval(9, -63 + down * 0.6, 3.2, 4, { fill: INK, w: 0 })) +
    path('M-5 -59Q0 -62 5 -59L0 -50Z', { fill: '#ffb23d', w: 3 }) +
    oval(-14, -56, 3.6, 2.4, { fill: '#ffc2cc', w: 0 }) +
    oval(14, -56, 3.6, 2.4, { fill: '#ffc2cc', w: 0 }) +
    '</g>'
  )
}
/** The same one on the wing. up: -1 to 1, as its wings beat. */
export const flying = (up: number): string =>
  path(
    `M-14 -40Q-44 ${(-54 - up * 28).toFixed(1)} -66 ${(-36 - up * 40).toFixed(1)}Q-44 -26 -14 -18ZM14 -40Q44 ${(-54 - up * 28).toFixed(1)} 66 ${(-36 - up * 40).toFixed(1)}Q44 -26 14 -18Z`,
    { fill: GREY, w: 4 },
  ) + dove('glad')
