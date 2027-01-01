// The houses of Road Crew and who lives in them (specs/stalls/w04-road-crew.md RC-04): asleep until a road runs by.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

/** Their roofs, each with its darker edge: none has a road's color quite. */
const ROOF = [
  ['#ff8a5c', '#7a2c10'],
  ['#2fb5a8', '#0c4f49'],
  ['#f27fa8', '#7c2347'],
  ['#8b8be8', '#33337e'],
  ['#b98a5a', '#4f3010'],
  ['#e3a51e', '#6b4406'],
  ['#5fb3e0', '#174d6e'],
] as const
export const FOLK = ['cat', 'pig', 'bear', 'frog', 'rabbit', 'hen', 'mouse'] as const
export type Who = (typeof FOLK)[number] | ''

const eyes = (x: number, y: number, r = 1.5): string =>
  `<circle cx="${n(-x)}" cy="${n(y)}" r="${n(r)}" fill="${INK}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${INK}"/>`
const smile = path('M-2.2 4.4q2.2 2 4.4 0', { w: 1.3 })
/** A small head that looks out, about 16 wide, its chin at y = 8. */
const HEAD: Readonly<Record<Exclude<Who, ''>, string>> = {
  cat:
    path('M-7.4 -2L-7.6 -9L-3 -6.4H3L7.6 -9L7.4 -2Q8 7 0 7.6Q-8 7 -7.4 -2Z', {
      fill: '#f4a259',
      w: 1.8,
    }) +
    eyes(3.2, -0.6) +
    path('M-1 2.2H1L0 3.4Z', { fill: '#d4526e', w: 0 }) +
    path('M0 3.4q-1.4 2 -3 1M0 3.4q1.4 2 3 1', { w: 1.2 }),
  pig:
    path('M-7 -4L-7.6 -9.4L-2.6 -7.4ZM7 -4L7.6 -9.4L2.6 -7.4Z', { fill: '#ee8fa5', w: 1.6 }) +
    oval(0, 0, 8, 7.6, { fill: '#ffb3c4', w: 1.8 }) +
    eyes(3.8, -2) +
    oval(0, 2.4, 3.8, 2.7, { fill: '#ee8fa5', w: 1.5 }) +
    eyes(1.3, 2.4, 0.8),
  bear:
    oval(-6, -6, 3, 3, { fill: '#8a5a34', w: 1.6 }) +
    oval(6, -6, 3, 3, { fill: '#8a5a34', w: 1.6 }) +
    oval(0, 0, 8, 7.8, { fill: '#a87044', w: 1.8 }) +
    oval(0, 3, 4.2, 3.2, { fill: '#f1d3ab', w: 0 }) +
    eyes(3.4, -1.6) +
    oval(0, 1.6, 1.8, 1.2, { fill: INK, w: 0 }),
  frog:
    oval(-4.4, -5.6, 3.2, 3.2, { fill: '#7cc85a', w: 1.6 }) +
    oval(4.4, -5.6, 3.2, 3.2, { fill: '#7cc85a', w: 1.6 }) +
    oval(0, 1, 8.4, 6.6, { fill: '#7cc85a', w: 1.8 }) +
    eyes(4.4, -5.6, 1.4) +
    path('M-5 2q5 4.4 10 0', { w: 1.5 }),
  rabbit:
    path('M-5 -4Q-7 -11 -3.6 -11.4Q-.6 -11 -1.2 -5ZM5 -4Q7 -11 3.6 -11.4Q.6 -11 1.2 -5Z', {
      fill: '#f3ece6',
      w: 1.6,
    }) +
    oval(0, 0.6, 7.4, 7, { fill: '#fffaf3', w: 1.8 }) +
    eyes(3.2, -1) +
    oval(0, 2, 1.3, 1, { fill: '#e8628f', w: 0 }) +
    path('M-.1 4v2.6', { ink: '#fff', w: 2.6 }) +
    smile,
  hen:
    path('M-3 -7q-1 -5 1.4 -4q1 -3.4 2.8 0q2.4 -1 1.4 4Z', { fill: '#e4573d', w: 1.5 }) +
    oval(0, 0, 7.4, 7.4, { fill: '#fffaf0', w: 1.8 }) +
    eyes(3.4, -1.6) +
    path('M-2.4 .8H2.4L0 4.4Z', { fill: '#f7a928', w: 1.4 }) +
    oval(0, 6, 1.4, 1.8, { fill: '#e4573d', w: 0 }),
  mouse:
    oval(-6.2, -5, 4.2, 4.2, { fill: '#b9bcc9', w: 1.6 }) +
    oval(6.2, -5, 4.2, 4.2, { fill: '#b9bcc9', w: 1.6 }) +
    path('M-6.6 -1Q-6 -7 0 -7Q6 -7 6.6 -1Q5 7 0 7.4Q-5 7 -6.6 -1Z', { fill: '#d3d6e0', w: 1.8 }) +
    eyes(2.8, -1) +
    oval(0, 4.6, 1.7, 1.4, { fill: '#e8628f', w: 0 }),
}

const shade = '<ellipse cx="0" cy="1" rx="22" ry="5" fill="#2b2230" fill-opacity=".18"/>'
/** Its foot at y = 0, 38 wide and 46 high with its chimney. */
function shell(wall: string, roof: string, edge: string, window: string): string {
  return (
    shade +
    box(8, -43, 7, 14, 1.5, { fill: roof, ink: edge, w: 2.4 }) +
    box(-15.5, -24, 31, 24, 2.5, { fill: wall, w: 2.6 }) +
    path('M-21 -22.5L0 -42L21 -22.5Z', { fill: roof, ink: edge, w: 2.8 }) +
    path('M-8.5 0V-11Q-8.5 -20 0 -20Q8.5 -20 8.5 -11V0Z', { fill: window, w: 2.3 })
  )
}
export const asleep =
  shell('#d9d5d0', '#a19ba6', '#4b4652', '#6d6674') +
  path('M0 -19V0', { ink: '#4b4652', w: 1.8 }) +
  path('M-5 -8q2 2 4 0M1 -8q2 2 4 0', { ink: '#cfc9d6', w: 1.5 })
/** `hop`: how far whoever lives there jumps for joy, from 0 to 1. */
export function awake(i: number, who: Who, hop = 0): string {
  const [roof, edge] = ROOF[i % ROOF.length] ?? ROOF[0]
  const head = who ? at(0, -8 - hop * 3, HEAD[who], 0.94) : ''
  return (
    shell('#fff6df', roof, edge, '#ffdf6b') +
    (who
      ? `<clipPath id="rcd"><path d="M-7.6 0V-11Q-7.6 -19 0 -19Q7.6 -19 7.6 -11V0Z"/></clipPath><g clip-path="url(#rcd)">${head}</g>` +
        box(-10, -3.2, 20, 4.4, 1.4, { fill: '#fff', w: 2 })
      : '')
  )
}
/** RC-18: what the house in the river stands on. */
export const rock =
  path('M-27 4Q-28 -5 -17 -7Q-6 -11 6 -8Q22 -9 27 1Q28 11 12 12Q-4 16 -18 12Q-27 11 -27 4Z', {
    fill: '#b6b2bd',
    ink: '#5a5566',
    w: 2.6,
  }) + path('M-20 7q5 4 12 3M10 8q6 0 10 -3', { ink: '#8a8596', w: 2.2 })

/** A puff of smoke over the chimney, `t` from 0 to 1: where it is, how big, and how much of it can still be seen. */
export const puffAt = (t: number): { x: number; y: number; r: number; seen: number } => ({
  x: 11.5 + t * 5,
  y: -46 - t * 13,
  r: 2.4 + t * 2.6,
  seen: 0.95 - t * 0.7,
})
export const PUFF = '<circle r="1" fill="#fff"/>'
