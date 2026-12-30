// The doves and the owls of the dove rows (specs/games/w04-cogsworth.md CG-301, CG-303), each with its feet at 0.
import { INK, oval, path } from '../draw.ts'

export type Mood = 'waits' | 'glad' | 'sits' | 'sleeps'
const WHITE = '#ffffff'
const GREY = '#c3d3e6'
/** The scarves of each flock, and what the color is called: as many as there are ever flocks. */
export const SCARVES = [
  ['#e4573d', 'red'],
  ['#2f9c93', 'teal'],
  ['#fbc231', 'yellow'],
  ['#4b8fdc', 'blue'],
  ['#8d63c9', 'purple'],
  ['#ff9cc4', 'pink'],
  ['#7ac142', 'green'],
  ['#f58a2c', 'orange'],
  ['#8a5a3a', 'brown'],
  ['#2c3e78', 'dark blue'],
] as const

/** One that sits looking at the player, about 78 high, in a scarf. waits: it looks down. sleeps: its bill is under its wing. */
export function dove(mood: Mood, scarf: string): string {
  const down = { waits: 5, glad: 0, sits: 0, sleeps: 9 }[mood]
  const inside = mood === 'sits' || mood === 'sleeps'
  const eyes =
    mood === 'glad'
      ? path('M-13 -64q4 -6 8 0M5 -64q4 -6 8 0', { w: 3.5 })
      : mood === 'sleeps'
        ? path('M-14 -62q4 5 8 0M4 -62q4 5 8 0', { w: 3.5 })
        : oval(-9, -63 + down * 0.6, 3.2, 4, { fill: INK, w: 0 }) +
          oval(9, -63 + down * 0.6, 3.2, 4, { fill: INK, w: 0 })
  return (
    (inside ? '' : path('M-9 -8V0M9 -8V0M-15 1h12M3 1h12', { ink: '#ef7f92', w: 5 })) +
    path('M-15 -10L-20 14H20L15 -10Z', { fill: GREY, w: 4 }) +
    path('M-26 -38Q-33 -6 0 -5T26 -38Q22 -62 0 -62T-26 -38Z', { fill: WHITE, w: 4 }) +
    path('M-24 -42Q-40 -22 -26 -6Q-14 -14 -17 -40Z', { fill: GREY, w: 4 }) +
    path('M24 -42Q40 -22 26 -6Q14 -14 17 -40Z', { fill: GREY, w: 4 }) +
    `<g transform="translate(0 ${String(down)})${mood === 'sleeps' ? ' rotate(9 0 -40)' : ''}">` +
    oval(0, -62, 19, 17, { fill: WHITE, w: 4 }) +
    eyes +
    (mood === 'sleeps' ? '' : path('M-5 -59Q0 -62 5 -59L0 -50Z', { fill: '#ffb23d', w: 3 })) +
    oval(-14, -56, 3.6, 2.4, { fill: '#ffc2cc', w: 0 }) +
    oval(14, -56, 3.6, 2.4, { fill: '#ffc2cc', w: 0 }) +
    '</g>' +
    path('M-17 -46Q0 -37 17 -46L16 -39Q0 -30 -16 -39Z', { fill: scarf, w: 3 }) +
    path('M6 -38l5 14l-10 -1Z', { fill: scarf, w: 3 }) +
    // the wing it has drawn up over its bill
    (mood === 'sleeps'
      ? path('M30 -30Q20 -58 -4 -50Q4 -30 26 -14Z', { fill: GREY, w: 4 }) +
        path('M4 -45Q14 -42 21 -30', { ink: '#93a8c4', w: 3 })
      : '')
  )
}
/** The same one on the wing. up: -1 to 1, as its wings beat. */
export const flying = (up: number, scarf: string): string =>
  path(
    `M-14 -40Q-44 ${(-54 - up * 28).toFixed(1)} -66 ${(-36 - up * 40).toFixed(1)}Q-44 -26 -14 -18ZM14 -40Q44 ${(-54 - up * 28).toFixed(1)} 66 ${(-36 - up * 40).toFixed(1)}Q44 -26 14 -18Z`,
    { fill: GREY, w: 4 },
  ) + dove('glad', scarf)

/** An owl in its hole. Its eyes are shut until it is night. */
export const owl = (awake: boolean): string =>
  path('M-22 0Q-29 -44 -20 -62L-9 -55H9L20 -62Q29 -44 22 0Z', { fill: '#b98552', w: 4 }) +
  oval(0, -12, 13, 12, { fill: '#dfb685', w: 0 }) +
  oval(-10, -41, 10, 10, { fill: '#fff6df', w: 3 }) +
  oval(10, -41, 10, 10, { fill: '#fff6df', w: 3 }) +
  (awake
    ? oval(-10, -41, 5.4, 5.4, { fill: INK, w: 0 }) +
      oval(10, -41, 5.4, 5.4, { fill: INK, w: 0 }) +
      oval(-8.4, -43, 1.8, 1.8, { fill: '#ffffff', w: 0 }) +
      oval(11.6, -43, 1.8, 1.8, { fill: '#ffffff', w: 0 })
    : path('M-16 -40q6 5 12 0M4 -40q6 5 12 0', { w: 3 })) +
  path('M-4 -33L0 -25L4 -33Z', { fill: '#f4a63a', w: 2.4 }) +
  path('M-9 -14q4.5 4 9 0M0 -14q4.5 4 9 0M-5 -7q5 4 10 0', { ink: '#8a5c34', w: 2.6 })
