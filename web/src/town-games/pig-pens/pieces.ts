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
export function pig(which: number, mood: Exclude<Mood, 'under'>, beat = 0): string {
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
  const eyes = glad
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
/** A pig with a rope over it, flat on its belly with its legs out and its chin on the sand, its middle at 0, 0, about 88 wide. */
export function flat(which: number): string {
  const spots = ['', '#b9727f', '#6b4a4f', '', '#a87650', '#e79a62', '#6b4a4f'][which % 7]
  const legs = 'M-24 6L-44 15M-12 9L-20 19M10 9L17 19M22 5L38 17'
  const hooves = 'M-41 13.500L-44 15M-18.500 17L-20 19M15.500 17L17 19M35.500 15L38 17'
  return (
    path(legs, { w: 13 }) +
    path(legs, { ink: DARK, w: 6.5 }) +
    path(hooves, { ink: '#8a5a5f', w: 6.5 }) +
    path('M-34 -4q-7 -4 -5 -10t7 -2t-1 7', { w: 6.4 }) +
    path('M-34 -4q-7 -4 -5 -10t7 -2t-1 7', { ink: PINK, w: 2.6 }) +
    path('M-37 2Q-36 -13 -8 -13T24 0Q20 13 -8 13T-37 2Z', { fill: PINK, w: 3.4 }) +
    (spots
      ? oval(-22, 0, 7, 5, { fill: spots, w: 0 }) + oval(-6, 5, 6, 3.6, { fill: spots, w: 0 })
      : '') +
    path('M-28 -6Q-18 -10 -6 -10', { ink: '#ffe1e5', w: 3.6 }) +
    // its ears fall to the sides
    path('M15 -6L-1 -13L6 1ZM42 -6L57 -11L50 2Z', { fill: DARK, w: 3 }) +
    oval(28, 2, 20, 14, { fill: PINK, w: 3.4 }) +
    path('M15 -5l7 4l-7 4M43 -5l-7 4l7 4', { w: 3 }) +
    oval(29, 5, 9, 6, { fill: DARK, w: 2.8 }) +
    oval(26, 5, 1.6, 2.2, { fill: INK, w: 0 }) +
    oval(32, 5, 1.6, 2.2, { fill: INK, w: 0 }) +
    path('M25 12.500q0 8 4.500 8t4.500 -8Z', { fill: '#e4573d', w: 2.6 })
  )
}
/** What a pig thinks of it, over its head: a heart, a grumble, or the rope that lies on it (FF-302). `beside`: the pig is to its right
 *  or its left, not under it. */
export function thought(mood: Mood, on = 0, beside = 0): string {
  // its tail points down at the pig, or to the side where the pig is
  const tail = (far: number, low: number): string =>
    beside ? `H-1L${String(-far)} 8L-12 ${String(low)}` : `L-5 9V${String(low + 1)}`
  const edge = (d: string, look: Parameters<typeof path>[1]): string =>
    beside > 0 ? `<g transform="scale(-1 1)">${path(d, look)}</g>` : path(d, look)
  if (mood === 'under') {
    // the rope goes right across the bubble, from edge to edge
    const round = `M-27 -15Q-27 -34 0 -34T27 -15T5 0${tail(26, -1)}Q-27 -3 -27 -15Z`
    return (
      edge(round, { fill: '#fffdf6', w: 0 }) +
      `<g transform="translate(-20.5 -11) rotate(-16) scale(.82)">${strands(on, 52)}</g>` +
      edge(round, { w: 4 })
    )
  }
  return mood === 'alone'
    ? path('M0 11C-21 -4 -10 -19 0 -7C10 -19 21 -4 0 11Z', { fill: '#f2647f', w: 4 }) +
        path('M-8 -6q1 -4 4 -4', { ink: '#ffd3dc', w: 3 })
    : edge(`M-20 -13Q-20 -25 0 -25T20 -13T4 -1${tail(21, -2)}Q-20 -3 -20 -13Z`, { fill: '#fffdf6', w: 4 }) + // prettier-ignore
        path('M-11 -13q3 -7 6 0t6 0t6 0t4 -3', { ink: '#7d4bb0', w: 4 })
}

/** Dashes with square ends, along a line. */
const dashes = (d: string, ink: string, w: number, every: string): string =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${n(w)}" stroke-dasharray="${every}"/>`
/** Two strands laid round each other, from 0 to `long`, so that the rope's edge is bumpy and its turns lean. */
function strands(color: number, long: number): string {
  const [light, dark] = COLORS[color] ?? COLORS[0]
  const many = Math.max(1, Math.round(long / 13))
  const step = long / many
  const each = (f: (x: number) => string): string =>
    Array.from({ length: many }, (_, i) => f((i + 0.5) * step)).join('')
  const turns = each((x) => `M${n(x - 4.5)} 4.200Q${n(x - 2)} -0.500 ${n(x + 4.5)} -4.200`)
  return (
    path(turns, { w: 14.5 }) +
    path(`M0 0H${n(long)}`, { ink: dark, w: 10 }) +
    path(turns, { ink: light, w: 8 }) +
    path(
      each((x) => `M${n(x - 2.5)} 0.500Q${n(x - 1)} -2.500 ${n(x + 3)} -4.500`),
      { ink: 'rgba(255,255,255,.55)', w: 2.4 },
    )
  )
}
/** A rope from post to post. */
export const rope = (a: Spot, b: Spot, color: number): string =>
  path(line([[a[0], a[1] + 9], [b[0], b[1] + 9]], false), { ink: 'rgba(90,60,25,.28)', w: 13 }) + // prettier-ignore
  `<g transform="translate(${n(a[0])} ${n(a[1])}) rotate(${n((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI)})">${strands(color, Math.hypot(b[0] - a[0], b[1] - a[1]))}</g>`
/** How far from a post's middle its arrows end. */
export const ARROW = 50
/** A post on the rail, with an arrow along it each way that is free. `turn`: which way the rail runs there, in degrees. */
export function post(
  color: number,
  turn: number,
  held: boolean,
  free: readonly [back: boolean, on: boolean],
): string {
  const [light, dark] = COLORS[color] ?? COLORS[0]
  const arrow = (way: 1 | -1): string =>
    path(`M${String(30 * way)} -13L${String(ARROW * way)} 0L${String(30 * way)} 13Z`, { fill: INK, w: 6, more: 'data-arrow=""' }) + // prettier-ignore
    path(`M${String(32 * way)} -8L${String((ARROW - 6) * way)} 0L${String(32 * way)} 8Z`, { fill: light, w: 0 }) // prettier-ignore
  return (
    // the light round one in hand is under its arrows
    (held ? oval(0, 3, 35, 35, { fill: '#ffffff', w: 4 }) : '') +
    `<g transform="rotate(${n(turn)})">${free[1] ? arrow(1) : ''}${free[0] ? arrow(-1) : ''}</g>` +
    oval(0, 6, 23, 22, { fill: dark, w: 5 }) +
    oval(0, 0, 23, 22, { fill: light, w: 5 }) +
    oval(0, -1, 11, 10.5, { fill: '#fffaf0', w: 4 }) +
    path('M-15 -8Q-10 -16 -2 -17', { ink: 'rgba(255,255,255,.7)', w: 4.5 })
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
