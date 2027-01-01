// Vivienne's chameleon (specs/stalls/w04-stained-glass.md SW-10, §3), as SVG text: it looks to the left, its feet on 0, 0, about 120
// long and 78 high. What it is made of is one color, or whatever falls on it.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { TINT } from './glass.ts'
import { EMPTY, colorOf, type Pane } from './panes.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export interface Skin {
  readonly fill: string
  /** What lies over that: squares of light, or another color on its front half. */
  readonly over?: string
  /** Its front legs, where they are of another color. */
  readonly front?: string
}
export const SKINS = ['#8fce4e', '#58c0b4', '#f7a04b', '#f283b4', '#8fa9ee', '#f2cf45'] as const
export const GREEN: Skin = { fill: SKINS[0] }
/** SW-10: its own color on the way to another, `k` from 0 to 1. */
export const mixed = (to: string, k: number): string => {
  const part = (c: string, i: number): number => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2]
    .map((i) => Math.round(part(SKINS[0], i) * (1 - k) + part(to, i) * k))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`
}
/** SW §3: squares of the picture's own colors, over a pale coat. */
export const lit = (w: readonly Pane[], t: number): Skin => {
  const colors = w.filter((p) => p !== EMPTY).map((p) => TINT[colorOf(p)].fill)
  let over = ''
  for (let i = 0; i < 60; i++) {
    const [c, r] = [i % 10, Math.floor(i / 10)]
    // From its nose to its tail.
    if (c / 10 > t) continue
    over += box(-76 + c * 15, -80 + r * 14, 15.4, 14.4, 0, {
      fill: colors[(i * 7 + r * 3) % colors.length] ?? '#fff',
      ink: 'rgba(58,51,70,.35)',
      w: 1.4,
    })
  }
  return { fill: SKINS[0], over }
}
export const HALVES: Skin = {
  fill: '#3a86d8',
  front: '#f58b2b',
  over: box(-90, -90, 80, 100, 0, { fill: '#f58b2b', w: 0 }),
}

const BODY = 'M-30 -28C-32 -56 -4 -68 18 -60C40 -52 46 -36 36 -26C24 -14 -18 -12 -30 -22Z'
const HEAD =
  'M-20 -30C-14 -46 -18 -66 -34 -76C-40 -64 -56 -58 -70 -44C-76 -37 -73 -30 -64 -27C-48 -20 -28 -18 -20 -30Z'
const TAIL = 'M30 -36C52 -44 70 -32 68 -16C66 -2 46 0 43 -13C41 -23 54 -27 57 -18'
const LEGS = [
  'M-14 -20L-25 -12L-22 -5M-2 -18L5 -10L0 -5',
  'M22 -22L13 -13L19 -5M31 -26L42 -16L37 -5',
] as const

export function chameleon({
  skin = GREEN,
  eye = [-0.6, 0.2],
  both = null,
  step = 0,
  glad = false,
}: {
  readonly skin?: Skin
  /** Which way it looks: each from -1 to 1. */
  readonly eye?: readonly [number, number]
  /** Where its other eye looks, when that one is seen as well. */
  readonly both?: readonly [number, number] | null
  /** How far through a step of its walk. */
  readonly step?: number
  readonly glad?: boolean
} = {}): string {
  const { fill, over = '', front = fill } = skin
  const sway = Math.sin(step * Math.PI * 2)
  const ball = (x: number, y: number, r: number, [dx, dy]: readonly [number, number]): string =>
    oval(x, y, r, r, { fill: '#e7f6c8', w: 3.2 }) +
    oval(x + dx * r * 0.34, y + dy * r * 0.34, r * 0.56, r * 0.56, { fill: '#fff', w: 1.8 }) +
    oval(x + dx * r * 0.5, y + dy * r * 0.5, r * 0.3, r * 0.3, { fill: INK, w: 0 })
  const feet = [-25, -4, 16, 35]
    .map((x, i) => {
      const up = Math.max(0, (i % 2 ? 1 : -1) * sway) * 4
      return (
        path(`M${n(x - 4)} ${n(-3 - up)}h11`, { ink: INK, w: 8.6 }) +
        path(`M${n(x - 4)} ${n(-3 - up)}h11`, { ink: i < 2 ? front : fill, w: 3.6 })
      )
    })
    .join('')
  return (
    oval(4, 0, 50, 4.6, { fill: 'rgba(50,30,40,.25)', w: 0 }) +
    path(TAIL, { w: 14 }) +
    path(TAIL, { ink: fill, w: 8 }) +
    path(LEGS.join(''), { w: 11.5 }) +
    path(LEGS[0], { ink: front, w: 6 }) +
    path(LEGS[1], { ink: fill, w: 6 }) +
    feet +
    (both ? ball(-58, -60, 8.6, both) : '') +
    `<g transform="translate(0 ${n(Math.abs(sway) * -1.4)})">` +
    path(BODY, { w: 7 }) +
    path(HEAD, { w: 7 }) +
    `<clipPath id="lizard"><path d="${BODY}"/><path d="${HEAD}"/></clipPath>` +
    `<g clip-path="url(#lizard)">` +
    box(-90, -90, 180, 100, 0, { fill, w: 0 }) +
    over +
    path('M-28 -24Q4 -12 36 -28L30 -8H-30Z', { fill: 'rgba(255,255,255,.34)', w: 0 }) +
    '</g>' +
    // A crest along its back, and where its cheek ends.
    path('M-12 -60l4 -5l4 2.6l4.6 -4.6l4.4 3.4l5 -3.6l3.8 4.4l5.4 -1.6l2.4 5', { w: 3 }) +
    path('M-20 -31C-15 -44 -18 -60 -30 -71', { ink: 'rgba(43,34,48,.55)', w: 3 }) +
    path(glad ? 'M-71 -38Q-56 -24 -36 -35' : 'M-72 -36Q-56 -30 -40 -33', { w: 3.2 }) +
    path('M-69 -42.5h.1', { w: 3.4 }) +
    ball(-46, -49, 11.6, eye) +
    '</g>'
  )
}
