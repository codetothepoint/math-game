// What is on the lawn and in the market (specs/stalls/w04-town-hall-errands.md §2): a pie with as many slices as it has, a table
// with as many chairs, a wagon or a boat with everybody in it, and coins in tens. Each is as big as what it holds.
import { box, oval, path } from '../../town-games/draw.ts'
import { at, villager } from '../shared/folk.ts'
import { boat, table, wagon } from './goods.ts'
import type { Load, Ware } from './rounds.ts'

export const BROWN = '#4a2318'
export const EDGE = '#8a5426'
const PAPER = '#fffaf0'
export const WOOD = '#e9c48d'
export const BLUE = '#1463a8'
export const BERRY = '#a92f6a'
export const NOTE = '#ffe08a'
export const SOFT = '#7a4d20'
const CRUST = '#f3c778'
const BAKED = '#6d340f'
const GOLD = { fill: '#fbc231', ink: '#7d5a08' } as const

const n = (v: number): string => String(Math.round(v * 10) / 10)
export const words = (
  x: number,
  y: number,
  size: number,
  text: string,
  fill = BROWN,
  anchor: 'start' | 'middle' | 'end' = 'start',
): string =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${anchor}" fill="${fill}">${text}</text>`
export const card = (
  { x, y, w, h }: { x: number; y: number; w: number; h: number },
  fill = PAPER,
  ink = EDGE,
): string =>
  box(x, y + 5, w, h, 16, { fill: 'rgba(60,50,30,.25)', w: 0 }) +
  box(x, y, w, h, 16, { fill, ink, w: 4 })

/** From the middle of a pie to its rim. */
export const pieR = (slices: number): number => 24 + slices * 2.1
/** A pie from above, cut into as many slices as it has. `gone`: so many of them are eaten. Its middle is at 0, 0. */
export function pie(slices: number, gone = 0): string {
  const r = pieR(slices)
  const inner = r - 7
  let s =
    oval(0, 4, r + 7, r + 6, { fill: 'rgba(40,60,20,.22)', w: 0 }) +
    oval(0, 0, r + 6, r + 6, { fill: '#8fb8d8', w: 3.4 }) +
    oval(0, 0, r, r, { fill: '#d6e8f4', ink: '#6b95b8', w: 2 })
  for (let i = gone; i < slices; i++) {
    const [a, b] = [i, i + 1].map((v) => (v / slices) * Math.PI * 2 - Math.PI / 2) as [
      number,
      number,
    ]
    const m = (a + b) / 2
    const p = (t: number, d: number): string =>
      `${n(Math.cos(t) * d + Math.cos(m) * 1.6)} ${n(Math.sin(t) * d + Math.sin(m) * 1.6)}`
    s +=
      `<g data-slice="${String(i)}">` +
      path(`M${p(m, 0)}L${p(a, r)}A${n(r)} ${n(r)} 0 0 1 ${p(b, r)}Z`, {
        fill: CRUST,
        ink: BAKED,
        w: 2.8,
      }) +
      path(
        `M${p(m, r * 0.2)}L${p(a + 0.12, inner)}A${n(inner)} ${n(inner)} 0 0 1 ${p(b - 0.12, inner)}Z`,
        { fill: BERRY, ink: '#7a1d4a', w: 1.6 },
      ) +
      path(`M${p(a + 0.2, inner * 0.7)}L${p(b - 0.2, inner * 0.7)}`, { ink: CRUST, w: 4 }) +
      '</g>'
  }
  return s
}
/** So many slices on a plate in front of somebody. */
export function served(slices: number): string {
  const one = (x: number, k: number): string =>
    at(
      x,
      -4,
      path('M-10 5L0 -10L10 5Q0 10 -10 5Z', { fill: CRUST, ink: BAKED, w: 2.4 }) +
        path('M-5 2.4L0 -5L5 2.4Z', { fill: BERRY, w: 0 }),
      k,
    )
  return (
    oval(0, 0, 14, 6, { fill: '#fff', w: 2 }) +
    Array.from({ length: slices }, (_, j) =>
      one((j - (slices - 1) / 2) * 13, slices > 1 ? 0.72 : 0.92),
    ).join('')
  )
}
export const coin = (r = 13): string =>
  oval(0, 0, r, r, { ...GOLD, w: r * 0.2 }) +
  oval(0, 0, r * 0.58, r * 0.58, { ink: '#c98f12', w: r * 0.15 })
/** Coins in piles of ten, from the left, standing on y = 0. */
export const PILE = { w: 30, h: 64 } as const
export const piles = (coins: number): string =>
  Array.from({ length: coins }, (_, i) =>
    oval(Math.floor(i / 10) * PILE.w + 14, -6 - (i % 10) * 5.6, 13, 5.6, { ...GOLD, w: 2.2 }),
  ).join('')

interface Art {
  readonly w: number
  readonly h: number
  /** Standing on y = 0, with its middle at x = 0. */
  readonly svg: string
}
export function loadArt({ how, size, who }: Pick<Load, 'how' | 'size' | 'who'>, from = 0): Art {
  const h = how === 'wagon' ? wagon(size) : boat(size)
  // A boat's water is wider than it, and lies lower.
  const [wide, low] = how === 'boat' ? [12, 8] : [0, 0]
  const all =
    h.under +
    h.seats
      .map((s, j) => at(s.x, s.y, villager(j + from, { pose: 'sit', kid: who === 'child' }), 0.84))
      .join('') +
    h.over
  return { w: h.w + wide, h: h.h + low, svg: low ? at(0, -low, all) : all }
}
export function wareArt({ need, size }: Ware, gone = 0): Art {
  if (need === 'pie') {
    const r = pieR(size) + 9
    return { w: r * 2, h: r * 2, svg: at(0, -r, pie(size, gone)) }
  }
  const t = table(size)
  return { w: t.w, h: t.h, svg: t.under + t.over }
}
/** A blue chair of their own, for somebody who brings one. */
export const OWN = path('M-16 -2V-48Q0 -60 16 -48V-2Z', { fill: '#7fc3f0', w: 2.4 })
