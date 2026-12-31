// The pig pens' pieces (specs/games/w04-fairgrounds.md FF-301 to FF-303): pigs, each with something of its own, the ropes and their
// posts, the ring and what is round it.
import { box as rect, INK, line, oval, path } from '../draw.ts'
import { lawn, n, tents } from '../fair.ts'
import type { View } from '../stage.ts'

export type Spot = readonly [x: number, y: number]
export type Mood = 'alone' | 'shared' | 'under'
export const COLORS = [
  ['#ec6a52', '#a93420', 'red'],
  ['#4f97de', '#23588f', 'blue'],
  ['#ffd04d', '#b97f0c', 'yellow'],
] as const

const PINK = '#fbb4bf'
const DARK = '#ef8ea0'
/** A pig facing right, its feet round 0, 0, about 62 wide and 58 high. `beat`: how far through a hop. */
export function pig(which: number, mood: Mood, beat = 0): string {
  const flat = mood === 'under'
  const glad = mood === 'alone'
  const wag = glad ? Math.sin(beat * Math.PI * 4) * 6 : 0
  const leg = (x: number, y: number): string =>
    path(`M${n(x)} ${n(y)}V-1`, { w: 12 }) +
    path(`M${n(x)} ${n(y)}V-5`, { ink: DARK, w: 6 }) +
    path(`M${n(x - 1.4)} -1.500h2.800`, { ink: '#8a5a5f', w: 6 })
  const body =
    'M-27 -24C-28 -40 -14 -44 0 -43C18 -43 27 -36 26 -23C25 -11 14 -8 0 -8S-26 -10 -27 -24Z'
  const coat =
    [
      '',
      // spots
      oval(-13, -33, 6.5, 5, { fill: '#b9727f', w: 0 }) +
        oval(3, -19, 7.5, 5, { fill: '#b9727f', w: 0 }) +
        oval(-19, -18, 4, 3.5, { fill: '#b9727f', w: 0 }),
      // a dark belt
      path('M-8 -43Q-14 -26 -9 -9L6 -8.500Q2 -26 7 -42.500Z', { fill: '#6b4a4f', w: 0 }),
      '',
      // mud up to the knees and over
      path('M-26 -22Q-19 -16 -12 -21T2 -19T14 -20T26 -21Q24 -9 12 -8H-12Q-25 -9 -26 -22Z', { fill: '#a87650', w: 0 }), // prettier-ignore
      // ginger
      path('M-27 -24C-28 -40 -14 -44 0 -43C18 -43 27 -36 26 -23Q10 -30 -4 -27T-27 -24Z', { fill: '#e79a62', w: 0 }), // prettier-ignore
      oval(-6, -30, 9, 6, { fill: '#6b4a4f', w: 0 }) + oval(12, -16, 5, 4, { fill: '#6b4a4f', w: 0 }), // prettier-ignore
    ][which % 7] ?? ''
  const eyes = flat
    ? path('M-8 -4l5 3l-5 3M10 -4l-5 3l5 3', { w: 2.6 })
    : glad
      ? path('M-8 -1q3 -5 6 0M4 -1q3 -5 6 0', { w: 2.8 })
      : oval(-5, -1, 2.2, 2.8, { fill: INK, w: 0 }) +
        oval(7, -1, 2.2, 2.8, { fill: INK, w: 0 }) +
        path('M-10 -8l7 3M12 -8l-7 3', { w: 2.8 })
  const extra =
    [
      '',
      '',
      '',
      // a bow on one ear
      path('M-11 -15L-21 -21V-9ZM-11 -15L-1 -21V-9Z', { fill: '#e4573d', w: 2.6 }) +
        oval(-11, -15, 3, 3, { fill: '#fbc231', w: 2.4 }),
      '',
      '',
      // a small straw hat
      path('M-8 -14Q-7 -25 1 -25T10 -14Z', { fill: '#f0cf7a', w: 2.8 }) +
        path('M-16 -13Q1 -19 18 -13Q1 -9 -16 -13Z', { fill: '#f0cf7a', w: 2.8 }),
    ][which % 7] ?? ''
  const head =
    path('M-14 -9L-16 -24L-3 -15ZM8 -13L18 -23L17 -7Z', { fill: DARK, w: 3 }) +
    oval(1, 0, 17, 15, { fill: PINK, w: 3.4 }) +
    oval(-10, 5, 3.5, 2.4, { fill: '#f58fa0', w: 0 }) +
    eyes +
    oval(3, 6, 8, 5.5, { fill: DARK, w: 2.8 }) +
    oval(0.5, 6, 1.4, 2, { fill: INK, w: 0 }) +
    oval(5.8, 6, 1.4, 2, { fill: INK, w: 0 }) +
    (glad ? path('M-3 13.500q6 4.500 11 -0.500', { w: 2.2 }) : '') +
    extra
  const scarf = which % 7 === 0 ? path('M8 -27Q14 -12 26 -13L27 -20Q18 -20 14 -31Z', { fill: '#2f9c93', w: 2.8 }) : '' // prettier-ignore
  return (
    path(`M-26 -28q-9 0 -10 ${n(-7 + wag)}t7 -3t1 8`, { w: 6.4 }) +
    path(`M-26 -28q-9 0 -10 ${n(-7 + wag)}t7 -3t1 8`, { ink: PINK, w: 2.6 }) +
    leg(-16, -13) +
    leg(12, -13) +
    path(body, { fill: PINK, w: 0 }) +
    coat +
    path('M-17 -39Q-6 -42 4 -40', { ink: '#ffe1e5', w: 3.6 }) +
    path(body, { w: 3.4 }) +
    leg(-7, -11) +
    leg(20, -12) +
    scarf +
    `<g transform="translate(22 -34)${mood === 'shared' ? ' rotate(6)' : ''}">${head}</g>`
  )
}
/** What a pig thinks of it, over its head: a heart, or a grumble (FF-302). */
export function thought(mood: Mood): string {
  return mood === 'alone'
    ? path('M0 11C-21 -4 -10 -19 0 -7C10 -19 21 -4 0 11Z', { fill: '#f2647f', w: 4 }) +
        path('M-8 -6q1 -4 4 -4', { ink: '#ffd3dc', w: 3 })
    : path('M-20 -13Q-20 -25 0 -25T20 -13T4 -1L-5 9V-1Q-20 -2 -20 -13Z', { fill: '#fffdf6', w: 4 }) + // prettier-ignore
        path('M-11 -13q3 -7 6 0t6 0t6 0t4 -3', { ink: '#7d4bb0', w: 4 })
}

/** Dashes with square ends, along a line. */
const dashes = (d: string, ink: string, w: number, every: string): string =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${n(w)}" stroke-dasharray="${every}"/>`
/** A rope from post to post, twisted. */
export const rope = (a: Spot, b: Spot, color: number): string => {
  const [light, dark] = COLORS[color] ?? COLORS[0]
  const d = line([a, b], false)
  return (
    path(line([[a[0], a[1] + 7], [b[0], b[1] + 7]], false), { ink: 'rgba(90,60,25,.3)', w: 11 }) + // prettier-ignore
    path(d, { w: 15 }) +
    path(d, { ink: light, w: 8.5 }) +
    dashes(d, dark, 8.5, '4 9')
  )
}
/** A post on the rail, with an arrow each way along it. `turn`: which way the rail runs there, in degrees. */
export function post(color: number, turn: number, held: boolean): string {
  const [light, dark] = COLORS[color] ?? COLORS[0]
  const arrow = (way: 1 | -1): string =>
    path(`M${String(29 * way)} -13L${String(47 * way)} 0L${String(29 * way)} 13Z`, { fill: held ? '#ffffff' : '#fff3cf', w: 4 }) // prettier-ignore
  return (
    `<g transform="rotate(${n(turn)})">${arrow(1)}${arrow(-1)}</g>` +
    oval(0, 6, 23, 22, { fill: dark, w: 5 }) +
    oval(0, 0, 23, 22, { fill: light, w: 5 }) +
    oval(0, -1, 11, 10.5, { fill: '#fffaf0', w: 4 }) +
    path('M-15 -8Q-10 -16 -2 -17', { ink: 'rgba(255,255,255,.7)', w: 4.5 }) +
    (held ? oval(0, 0, 32, 31, { ink: '#ffffff', w: 6 }) : '')
  )
}

/** A bale of hay, its middle at 0, 0, about 74 wide. */
const bale = (x: number, y: number, k: number): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${
    rect(-38, -17, 76, 42, 6, { fill: '#e5c169', ink: '#b8923f', w: 4 }) +
    rect(-38, -25, 76, 24, 6, { fill: '#f7dd93', ink: '#b8923f', w: 4 }) +
    path('M-18 -25V24M18 -25V24', { ink: '#cf9a3f', w: 4 }) +
    path('M-30 6l8 3M-6 10l9 -2M27 8l6 3M-28 -14l9 2M0 -14l8 3', { ink: '#d2ab50', w: 3 })
  }</g>`

/** The lawn, and Paddock Builder's side of the fair where there is sky to be seen. `sky`: where the lawn begins. */
export const behind = (v: View, sky: number | null): string =>
  sky === null ? lawn(v, v.top - 10) : tents(v, sky, 0.62) + lawn(v, sky)
/** The ring: its sand, its tracks and its white rail; `outline` is where the rail runs. */
export function ring(
  outline: readonly Spot[],
  bales: readonly (readonly [number, number, number])[],
  tracks: readonly Spot[],
): string {
  // prettier-ignore
  const d = line(outline)
  const down = line(outline.map(([x, y]) => [x, y + 13] as const))
  return (
    bales.map((b) => bale(...b)).join('') +
    path(down, { ink: 'rgba(70,90,40,.3)', w: 34 }) +
    path(d, { fill: '#f0d6a0', ink: '#8a5a30', w: 32 }) +
    tracks
      .map(([x, y], i) =>
        path(
          `M${n(x)} ${n(y)}h${String(10 + (i % 3) * 5)}M${n(x + 19)} ${n(y + 7)}h8M${n(x - 9)} ${n(y + 11)}h7`,
          { ink: '#dfbf80', w: 4.5 },
        ),
      )
      .join('') + // prettier-ignore
    path(d, { ink: '#fffdf6', w: 22 }) +
    path(d, { ink: '#e3d3b4', w: 4 }) +
    dashes(d, '#c9b48c', 22, '5 58')
  )
}
