// The small drawings of Road Crew's card (specs/stalls/w04-road-crew.md RC-05): beside each rule its two roads, in their colors, as they should be.
import { box, INK, path, word } from '../../town-games/draw.ts'
import type { Hue, Road } from './geo.ts'
import { PEG } from './land.ts'
import { at, COLOR, DARK, n, type Spot } from './pen.ts'
import { NO_ROAD } from './water.ts'
import { atOne, type Row } from './words.ts'

const lay = (a: Spot, b: Spot, hue: Hue, arrows = 0): string => {
  const d = `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`
  const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const head = (p: Spot, r: number): string =>
    at(p.x, p.y, path('M-4 -7L7 0L-4 7Z', { fill: COLOR[hue], ink: DARK[hue], w: 2 }), 1, r)
  return (
    path(d, { ink: DARK[hue], w: 9.4 }) +
    path(d, { ink: COLOR[hue], w: 5.4 }) +
    (arrows > 0 ? head(b, turn) : '') +
    (arrows > 1 ? head(a, turn + 180) : '')
  )
}
const POND = '<ellipse rx="8.5" ry="6.5" fill="#6cc5ea" stroke="#1d5f80" stroke-width="2.4"/>'
/** In a square of 50 by 50, its middle at 0, 0. */
export function icon(roads: readonly Road[], about: Row['about']): string {
  if (about === 'ray')
    return lay({ x: -14, y: 11 }, { x: 19, y: -13 }, 'Green', 1) + at(-15, 12, POND, 1.15)
  if (about === 'river')
    return (
      box(-25, -11, 50, 22, 4, { fill: '#8fd3f0', ink: '#2f86b0', w: 2 }) +
      path('M-21 -3q3 -3 6 0M15 6q3 -3 6 0', { ink: '#fff', w: 2.2 }) +
      at(0, 0, NO_ROAD, 1.1)
    )
  const [r, s] = [roads[about.who], roads[about.to]]
  if (!r || !s) return ''
  const ray = r.sort === 'ray'
  switch (about.is) {
    case 'beside':
      return (
        lay({ x: -18, y: 1 }, { x: 18, y: -13 }, s.hue, 2) +
        (ray ? at(-17, 16, POND) : '') +
        lay({ x: ray ? -12 : -18, y: ray ? 14 : 16 }, { x: 18, y: 2 }, r.hue, ray ? 1 : 2)
      )
    case 'square':
      if (atOne(r, s)) return pair(r, s, 90)
      return (
        lay({ x: -18, y: 4 }, { x: 18, y: 4 }, s.hue, 2) +
        (ray ? at(0, 20, POND) : '') +
        lay({ x: 0, y: ray ? 15 : 20 }, { x: 0, y: -16 }, r.hue, ray ? 1 : 2) +
        path('M6 -7.6H13.6V-.6', { w: 2.4 })
      )
    case 'narrow':
      return pair(r, s, 42)
    case 'wide':
      return pair(r, s, 132)
    case 'joins':
      return (
        box(-25, -10, 50, 20, 4, { fill: '#8fd3f0', ink: '#2f86b0', w: 2 }) +
        path('M-20 -4q4 -4 8 0M12 5q4 -4 8 0', { ink: '#fff', w: 2.2 }) +
        path('M0 -18V18', { ink: DARK.Bridge, w: 12 }) +
        path('M0 -18V18', { ink: COLOR.Bridge, w: 8 }) +
        path('M-3 -10H3M-3 -3.4H3M-3 3.4H3M-3 10H3', { ink: DARK.Bridge, w: 1.8 }) +
        point(0, -18, 'A', 7.4) +
        point(0, 18, 'B', 7.4)
      )
  }
}
/** Two that start at one pond. */
function pair(r: Road, s: Road, deg: number): string {
  const o = { x: deg > 90 ? 3 : -17, y: deg > 90 ? 12 : 15 }
  const a = (deg * Math.PI) / 180
  const long = deg > 90 ? 29 : 37
  const arc = deg > 90 ? 14 : 18
  const e = { x: o.x + Math.cos(a) * arc, y: o.y - Math.sin(a) * arc }
  const wedge = `M${n(o.x)} ${n(o.y)}H${n(o.x + arc)}A${String(arc)} ${String(arc)} 0 0 0 ${n(e.x)} ${n(e.y)}Z`
  return (
    lay(o, { x: o.x + (deg > 90 ? 20 : 35), y: o.y }, s.hue, 1) +
    lay(o, { x: o.x + Math.cos(a) * long, y: o.y - Math.sin(a) * long }, r.hue, 1) +
    path(wedge, { fill: '#fffdf4', w: 0 }) +
    path(wedge, { fill: COLOR[r.hue], ink: DARK[r.hue], w: 2, more: 'fill-opacity=".5"' }) +
    at(o.x, o.y, POND, 0.8)
  )
}
/** A point with its letter. */
export const point = (x: number, y: number, letter: string, r: number): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fffdf4" stroke="${INK}" stroke-width="${n(Math.max(2, r * 0.18))}"/>` +
  word(x, y + r * 0.47, r * 1.35, letter, DARK.Bridge)

/** So many spaces between pegs, on a strip of the field, with a bridge as long as it may be. Its left edge at x, its middle at y. */
export const rulerWide = (most: number, size: number): number => most * size * 0.95 + size * 1.3
export function ruler(x: number, y: number, most: number, size: number): string {
  const step = size * 0.95
  const from = x + size * 0.65
  const wide = size * 0.56
  let planks = ''
  for (let i = 0.25; i < most; i += 0.25)
    planks += `M${n(from + i * step)} ${n(y - wide / 2)}v${n(wide)}`
  return (
    box(x, y - size * 0.62, rulerWide(most, size), size * 1.24, size * 0.3, {
      fill: '#c9eda0',
      ink: '#4f8a35',
      w: 1.8,
    }) +
    box(from, y - wide / 2, step * most, wide, 1, { fill: COLOR.Bridge, ink: '#8a5426', w: 1.4 }) +
    path(planks, { ink: '#a8672c', w: 1 }) +
    Array.from(
      { length: most + 1 },
      (_, i) =>
        `<circle cx="${n(from + i * step)}" cy="${n(y)}" r="${n(size * 0.2)}" fill="${PEG.fill}" stroke="${PEG.ring}" stroke-width="1.5"/>`,
    ).join('')
  )
}
