// The fence of specs/stalls/w04-paddock-builder.md PB-01 and PB-02: wooden pickets held together by two wires, as it stands round a paddock and
// as it comes on its roll.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import { MADE, sign } from '../shop/look.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { head } from './beasts.ts'
import type { Beast } from './rounds.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
export const WOOD = {
  fill: '#f6cf94',
  hi: '#fde6bf',
  edge: '#7a4a20',
  dark: '#d9a35f',
  post: '#d08a45',
}
export const WIRE = '#6b7683'

/** A picket on its foot at x, y. */
const slat = (x: number, y: number, w: number, h: number): string =>
  `M${f(x - w / 2)} ${f(y)}V${f(y - h + w * 0.55)}L${f(x)} ${f(y - h)}L${f(x + w / 2)} ${f(y - h + w * 0.55)}V${f(y)}Z`
export const highOf = (s: number): number => Math.max(12, Math.min(27, s * 0.44))
const perYard = (s: number): number => (s < 21 ? 2 : s < 34 ? 3 : 4)
const thick = (s: number): number => Math.max(1.5, Math.min(2.6, s * 0.052))

export const post = (x: number, y: number, s: number, low = 1): string => {
  const [w, h] = [Math.max(7, Math.min(13, s * 0.21)), highOf(s) * 1.22 * low]
  return (
    box(x - w / 2, y - h, w, h + 2, w * 0.34, {
      fill: WOOD.post,
      ink: WOOD.edge,
      w: thick(s) + 0.5,
    }) +
    path(`M${f(x - w * 0.18)} ${f(y - h + w * 0.45)}V${f(y - 3)}`, { ink: '#eab377', w: w * 0.2 })
  )
}
/** Fence from left to right, so many yards of it, its foot on y. `low`: what of its height it has. */
export function across(x: number, y: number, yards: number, s: number, low = 1): string {
  if (yards <= 0) return ''
  const [n, h, w] = [perYard(s), highOf(s) * low, thick(s)]
  const wide = (s / n) * 0.62
  let d = ''
  for (let i = 0; i < yards * n; i++) d += slat(x + ((i + 0.5) * s) / n, y, wide, h)
  const wire = (k: number): string => `M${f(x)} ${f(y - h * k)}h${f(yards * s)}`
  return (
    path(d, { fill: WOOD.fill, ink: WOOD.edge, w }) +
    path(h < 10 ? wire(0.42) : wire(0.3) + wire(0.66), { ink: WIRE, w: Math.max(1.3, w * 0.8) })
  )
}
/** PB-01: in front of a paddock it is lower and stands a little outside, so that the last row of squares is seen to be whole. */
const LOW = 0.56
const FRONT_POST = 0.8
const outside = (s: number): number => highOf(s) * 0.2
export const inFront = (x: number, y: number, yards: number, s: number): string =>
  across(x, y + outside(s), yards, s, LOW)
/** Fence going down, from y on: each picket stands a little in front of the one before it. */
export function down(x: number, y: number, yards: number, s: number): string {
  if (yards <= 0) return ''
  const [n, h, w] = [perYard(s), highOf(s), thick(s)]
  const wide = Math.max(4.4, (s / n) * 0.6)
  let out = ''
  for (let i = 0; i < yards * n; i++)
    out += path(slat(x, y + ((i + 0.7) * s) / n, wide, h), { fill: WOOD.fill, ink: WOOD.edge, w })
  return out
}
/** All round a paddock. `back` is behind who is in it, and `front` before them. `gates` are left open: a yard of the front, or of the right side. */
export function round(
  x: number,
  y: number,
  w: number,
  h: number,
  s: number,
  {
    top = true,
    mid = 0,
    front: gates = [],
    side = -1,
  }: { top?: boolean; mid?: number; front?: readonly number[]; side?: number } = {},
): { back: string; front: string } {
  const [r, b] = [x + w * s, y + h * s]
  // By a wall it begins at the foot of that, and not half way up.
  const drop = top ? 0 : highOf(s) * 0.8
  let near = ''
  let from = 0
  const stand = (n: number): string => post(x + n * s, b + outside(s), s, FRONT_POST)
  for (const g of [...gates].sort((a, z) => a - z)) {
    near += inFront(x + from * s, b, g - from, s)
    near += stand(g) + stand(g + 1)
    from = g + 1
  }
  near += inFront(x + from * s, b, w - from, s)
  const right =
    side < 0
      ? down(r, y + drop, h - drop / s, s)
      : down(r, y + drop, side - drop / s, s) +
        post(r, y + side * s, s) +
        down(r, y + (side + 1) * s, h - side - 1, s) +
        post(r, y + (side + 1) * s, s)
  return {
    back: top ? post(x, y, s) + post(r, y, s) + across(x, y, w, s) : '',
    front:
      down(x, y + drop, h - drop / s, s) +
      (mid > 0 ? down(x + mid * s, y, h, s) : '') +
      right +
      near +
      stand(0) +
      (mid > 0 ? stand(mid) : '') +
      stand(w),
  }
}

/** How far a roll goes up, down, left and right of the middle of its board, with its loose end. */
export const ROLL = { up: 66, low: 18, left: 39, right: 59 } as const
/**
 * PB-02: a roll of it standing on a round board, the board's middle at 0, 0: about 80 wide with its loose end. `q`: how much of it is
 * left, from 0 to 1. With none there is only the board and the wooden post that it was wound on.
 */
export function roll(q: number, loose = true): string {
  const high = 52
  const r = q > 0 ? 12 + 20 * Math.sqrt(q) : 0
  const flat = 0.36
  const wood = { fill: '#b9794a', ink: '#5f3617', w: 2.6 }
  const board =
    path('M-37 0V4A37 12.6 0 0 0 37 4V0Z', wood) +
    oval(0, 0, 37, 12.6, { ...wood, fill: '#d79a62' }) +
    path('M-25 -4.4Q0 -9.4 25 -4.4M-29 2.4Q0 9.4 29 2.4', { ink: '#bd7f4a', w: 1.8 })
  if (r <= 0)
    return (
      board +
      path('M-7 0V-52H7V0A7 2.6 0 0 1 -7 0Z', { ...wood, fill: WOOD.post }) +
      path('M-3 -46V-4', { ink: '#eab377', w: 2.6 }) +
      oval(0, -52, 7, 2.8, { ...wood, fill: '#f0c08a' })
    )
  const top = -high - 4
  // The outside, picket by picket, each narrower towards the edge.
  const many = Math.max(7, Math.round(r / 2.5))
  let slats = ''
  for (let i = 0; i < many; i++) {
    const a = (Math.PI * (i + 0.5)) / many
    const [x, dy] = [-Math.cos(a) * r, Math.sin(a) * r * flat]
    slats += slat(
      x,
      -3 + dy,
      Math.max(2.6, ((Math.PI * r) / many) * 0.8 * (0.35 + 0.65 * Math.sin(a))),
      high,
    )
  }
  const wire = (k: number): string => {
    const y = -3 - high * k
    return `M${f(-r)} ${f(y)}A${f(r)} ${f(r * flat)} 0 0 0 ${f(r)} ${f(y)}`
  }
  // The turns on top, seen from a little above.
  let turns = ''
  for (let t = r - 4.4; t > 8; t -= 4.6)
    turns += oval(0, top + 5, t, t * flat, { ink: WOOD.edge, w: 1.9 })
  // The end of the post it is wound on, no higher than itself.
  turns += oval(0, top + 5, 6, 2.6, { fill: '#f0c08a', ink: '#5f3617', w: 2 })
  const end = loose
    ? [0, 1, 2]
        .map((i) =>
          path(slat(r + 5 + i * 8.4, 3 + i * 1.4, 5.6, high - 2), {
            fill: WOOD.fill,
            ink: WOOD.edge,
            w: 2.2,
          }),
        )
        .join('') +
      path(
        `M${f(r - 3)} ${f(-3 - high * 0.3)}l${f(28)} 5M${f(r - 3)} ${f(-3 - high * 0.68)}l${f(28)} 5`,
        { ink: WIRE, w: 2 },
      )
    : ''
  return (
    board +
    end +
    oval(0, top + 5, r, r * flat, { fill: WOOD.dark, ink: WOOD.edge, w: 2.4 }) +
    turns +
    path(
      `M${f(-r)} -3A${f(r)} ${f(r * flat)} 0 0 0 ${f(r)} -3V${f(-high + 2)}A${f(r)} ${f(r * flat)} 0 0 1 ${f(-r)} ${f(-high + 2)}Z`,
      { fill: WOOD.dark, ink: WOOD.edge, w: 2.2 },
    ) +
    path(slats, { fill: WOOD.fill, ink: WOOD.edge, w: 1.9 }) +
    path(wire(0.3) + wire(0.68), { ink: WIRE, w: 2.2 })
  )
}

/** PB-01: what a finger pulls. `way`: the corner goes both ways, and a side to and fro. */
export function grip(way: 'corner' | 'across', held = false): string {
  const r = 22
  const d =
    way === 'corner'
      ? 'M-8.5 -8.5L8.5 8.5M-9.4 -1.4V-9.4H-1.4M9.4 1.4V9.4H1.4'
      : 'M-12 0H12M-6.4 -6.2L-12.6 0L-6.4 6.2M6.4 -6.2L12.6 0L6.4 6.2'
  return (
    oval(1, 3.4, r, r, { fill: 'rgba(40,50,20,.35)', w: 0 }) +
    oval(0, 0, r, r, { fill: held ? '#ffe88f' : '#fbc231', w: 3.4 }) +
    path('M-13 -11Q-8 -17 0 -17.6', { ink: '#fff1b8', w: 3.2 }) +
    path(d, { w: 4.2 })
  )
}

/** The number of yards at a side, in the player's ink. */
export const yards = (n: number): string => `${String(n)} yd`
export const tagWide = (n: number, size: number): number =>
  widthOf(yards(n), size, 700) + size * 0.8
export function tag(x: number, y: number, n: number, size = 15): string {
  const [w, h] = [tagWide(n, size), size * 1.46]
  return (
    box(x - w / 2, y - h / 2, w, h, h * 0.36, { fill: '#fffef8', ink: MADE, w: 2.4 }) +
    sign(x, y, yards(n), size, MADE)
  )
}
/** PB-20: the same with the face of the kind whose side it is, for the two halves of a paddock. */
const faceOf = (size: number): number => size * 0.94
export const plateWide = (n: number, size: number): number => tagWide(n, size) + size * 1.8
/** How far its middle is over the field's edge, clear of the fence, and how far it goes up in all. */
export const plateUp = (s: number, size: number): number => highOf(s) + faceOf(size) - 3
export const plateTop = (s: number, size: number): number => plateUp(s, size) + faceOf(size) + 1.2
/** How big a face is that is all in its ring, and where its middle is. */
const FACES: Readonly<Record<Beast, readonly [k: number, x: number, y: number]>> = {
  goose: [0.041, -7, 0],
  pig: [0.036, 0, 4.5],
  goat: [0.026, 1, 0],
  sheep: [0.032, 0.5, 2],
  cow: [0.029, 0.5, 3],
  pony: [0.029, 3, 1],
}
export function plate(x: number, y: number, who: Beast | undefined, n: number, size = 15): string {
  const [w, h, r] = [plateWide(n, size), size * 1.46, faceOf(size)]
  const [k, dx, dy] = FACES[who ?? 'goat']
  const left = x - w / 2
  return (
    box(left + r, y - h / 2, w - r, h, h * 0.36, { fill: '#fffef8', ink: MADE, w: 2.4 }) +
    sign(x + size * 0.94, y, yards(n), size, MADE) +
    oval(left + r, y, r, r, { fill: '#8fd0ff', ink: MADE, w: 2.4 }) +
    (who
      ? `<g transform="translate(${f(left + r + dx * k * size)} ${f(y + dy * k * size)}) scale(${(size * k).toFixed(3)})">${head(who)}</g>`
      : '')
  )
}
/** PB-20: what the grip of the middle fence hangs on, from the paddock's foot down. */
export const hanger = (to: Point, foot: number): string =>
  box(to.x - 4, foot - 4, 8, to.y - foot, 3, { fill: WOOD.post, ink: WOOD.edge, w: 2.4 })
/** A card of the stall's own: cream paper in a wooden frame. */
export const card = (r: Rect, ink = '#8a5426'): string =>
  box(r.x + 2, r.y + 5, r.w, r.h, 12, { fill: 'rgba(45,70,20,.3)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, 12, { fill: '#fffaf0', ink, w: 3 })
export const DARK = INK
