// George's barn (specs/stalls/w04-feed-barn.md §2): the wall and the floor, the half doors, the signs over the troughs and the
// tags the numbers are on.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Layout, Rect } from '../shop/kind.ts'
import { GIVEN, MADE, TERM, words } from '../shop/look.ts'
import { head } from './animals.ts'
import { n, put, type Animal } from './face.ts'
import { HAY, row } from './hay.ts'
import type { Says } from './words.ts'

const WALL = { board: '#d98a68', line: '#bd6d4e', beam: '#8a4a30', beamEdge: '#54281a' }
/** How far down the wall goes, for a window. */
export const floorAt = ({ view, play, shape }: Layout): number =>
  shape === 'wide' ? view.bottom - 74 : play.y + play.h - 40

const lantern =
  path('M0 -46V-26', { w: 4 }) +
  oval(0, 4, 40, 40, { fill: 'rgba(255,226,130,.35)', w: 0 }) +
  path('M-12 -24H12L15 -14H-15Z', { fill: '#3e8e7a', w: 4 }) +
  path('M-12 -14H12L15 20H-15Z', { fill: '#fff0b0', w: 4 }) +
  path('M0 12q-8 -8 0 -18q8 10 0 18Z', { fill: '#ff9b3d', ink: '#c8452f', w: 2.6 }) +
  path('M-17 20H17V27H-17Z', { fill: '#3e8e7a', w: 4 })

export function room(at: Layout): string {
  const { view: v, shape } = at
  const [l, w] = [v.left - 10, v.right - v.left + 20]
  const floor = floorAt(at)
  const top = v.top + (v.safe.top + 58) * v.dp
  let boards = ''
  for (let x = Math.floor(l / 74) * 74; x < v.right; x += 74)
    boards += `M${n(x)} ${n(v.top - 10)}V${n(floor)}`
  const beam = (y: number, h: number): string =>
    box(l, y, w, h, 0, { fill: WALL.beam, ink: WALL.beamEdge, w: 4.6 }) +
    path(
      `M${n(l + 30)} ${n(y + h * 0.4)}h${n(w * 0.3)}M${n(l + w * 0.5)} ${n(y + h * 0.66)}h${n(w * 0.34)}`,
      {
        ink: '#a5603f',
        w: 4,
      },
    )
  let straw = ''
  for (let i = 0; i < 26; i++) {
    const x = l + ((i * 137) % 100) * 0.01 * w
    const y = floor + 14 + (((i * 61) % 100) / 100) * Math.max(20, v.bottom - floor - 20)
    straw += `M${n(x)} ${n(y)}l${n(14 + (i % 4) * 5)} ${n(((i % 5) - 2) * 4)}`
  }
  // The hayloft's edge, up under the top bar: there is always more.
  const loft = (() => {
    let s = ''
    const size = 34
    const y = top - 20
    const from = shape === 'wide' ? v.right - 330 : v.right - 200
    for (const [x, up] of [
      [0, 0],
      [1, 0],
      [2, 0],
      [0.5, 1],
    ] as const)
      s += row(from + x * size, y - up * size, size, size, 1)
    return s
  })()
  return (
    box(l, v.top - 10, w, floor - v.top + 10, 0, { fill: WALL.board, w: 0 }) +
    path(boards, { ink: WALL.line, w: 4 }) +
    // Only where the bar's two buttons and the bell leave it room.
    (shape === 'wide' && v.right - 340 > (v.left + v.right) / 2 + 195 * v.dp ? loft : '') +
    beam(top - 20, 20) +
    (shape === 'wide'
      ? put(v.left + (v.right - v.left) * 0.31, top - 34, lantern, ' scale(.86)')
      : '') +
    box(l, floor, w, v.bottom - floor + 10, 0, { fill: '#e6bd7c', ink: WALL.beamEdge, w: 4.6 }) +
    path(straw, { ink: '#c4934c', w: 4 }) +
    path(straw, { ink: '#ffe08a', w: 2, more: 'transform="translate(3 -3)"' })
  )
}

/** A stall: what is seen through its opening, and its lower half with its name on it. */
export function stall(
  r: Rect,
  half: number,
  name: string,
  size: number,
): readonly [string, string] {
  const y = r.y + r.h - half
  const hill = r.y + r.h * 0.56
  const back =
    path(
      `M${n(r.x)} ${n(r.y + r.h)}V${n(r.y + 12)}q0 -12 12 -12h${n(r.w - 24)}q12 0 12 12V${n(r.y + r.h)}Z`,
      { fill: '#a5dcef', w: 0 },
    ) +
    path(
      `M${n(r.x)} ${n(hill)}q${n(r.w * 0.3)} -16 ${n(r.w * 0.55)} -2t${n(r.w * 0.45)} -6V${n(r.y + r.h)}h${n(-r.w)}Z`,
      { fill: '#8fd07a', w: 0 },
    ) +
    path(
      `M${n(r.x)} ${n(r.y + r.h)}V${n(r.y + 12)}q0 -12 12 -12h${n(r.w - 24)}q12 0 12 12V${n(r.y + r.h)}`,
      { ink: INK, w: 11 },
    ) +
    path(
      `M${n(r.x)} ${n(r.y + r.h)}V${n(r.y + 12)}q0 -12 12 -12h${n(r.w - 24)}q12 0 12 12V${n(r.y + r.h)}`,
      { ink: '#fff3d6', w: 5 },
    )
  const front =
    box(r.x - 3, y, r.w + 6, half, 5, { fill: '#3e8e7a', w: 4.6 }) +
    path(`M${n(r.x + 7)} ${n(y + 8)}h${n(r.w - 14)}`, { ink: '#7cc4b1', w: 4 }) +
    word(r.x + r.w / 2, y + half / 2 + size * 0.38 + 2, size, name, '#fffaf0')
  return [back, front]
}

/** How a sign is put on its board (FE-02): on one line or on two, with small letters of `size`. */
export interface Lettering {
  readonly size: number
  readonly two: boolean
}
const BIG = 1.62
const wide = (text: string, size: number): number => widthOf(text, size, 700)
/** A sentence's beginning, before the number: a number nearly as big as that one, and words as small as the rest. */
const leadSize = (lead: string, b: number, size: number): number =>
  /^\d/.test(lead) ? b * 0.84 : size
const leadWide = (lead: string, b: number, size: number): number =>
  lead ? wide(lead, leadSize(lead, b, size)) + b * 0.26 : 0
export function boardSize(
  [lead, big, rest, who]: Says,
  { size, two }: Lettering,
): { w: number; h: number } {
  const b = size * BIG * (two ? 1.12 : 1)
  const first = leadWide(lead, b, size) + wide(big, b)
  return two
    ? {
        w: Math.max(first, wide(`${rest} ${who}`, size)) + size * 4.1,
        h: b + size * 1.72,
      }
    : {
        w: first + size * 4.15 + wide(rest, size) + wide(who, size),
        h: b * 1.3 + 4,
      }
}
/** A sign on its two ropes, its corner at x, y. */
export function board(x: number, y: number, says: Says, how: Lettering, up = 12): string {
  const { w, h } = boardSize(says, how)
  const { size, two } = how
  const [lead, big, rest, who] = says
  const b = size * BIG * (two ? 1.12 : 1)
  const from = x + size * 0.55
  const at = from + leadWide(lead, b, size)
  const line = two ? y + b * 0.98 : y + h / 2 + b * 0.35
  let s =
    ropes(x, y, w, up) +
    box(x + 4, y + 6, w, h, 10, { fill: 'rgba(70,25,15,.28)', w: 0 }) +
    box(x, y, w, h, 10, { fill: '#fffaf0', ink: '#54281a', w: 5 }) +
    box(x + 5, y + 5, w - 10, h - 10, 6, { ink: '#e8b23c', w: 3 }) +
    (lead ? words(from, line, leadSize(lead, b, size), lead, GIVEN) : '') +
    words(at, line, b, big, '#b5301c')
  if (two) {
    // The face stands beside both lines.
    const t = Math.max(at - from + wide(big, b), wide(`${rest} ${who}`, size))
    s +=
      words(from, y + b + size * 1.15, size, `${rest} ${who}`, GIVEN) +
      head(who as Animal, x + size * 2.3 + t, y + h / 2, h - 16)
  } else {
    const tx = at + wide(big, b) + size * 0.5
    const ty = y + h / 2 + size * 0.37
    const r = wide(rest, size)
    s +=
      words(tx, ty, size, rest, GIVEN) +
      head(who as Animal, tx + r + size * 1.22, y + h / 2, size * 1.9) +
      words(tx + r + size * 2.4, ty, size, who, GIVEN)
  }
  return s
}
export const ropes = (x: number, y: number, w: number, up: number, torn = false): string => {
  const d = [0.12, 0.88]
    .map(
      (k, i) =>
        `M${n(x + w * k)} ${n(y - up)}l${torn ? (i ? -3 : 2) : 0} ${n(torn ? up * 0.8 : up + 3)}`,
    )
    .join('')
  return path(d, { w: 6.4 }) + path(d, { ink: '#e0a05c', w: 3 })
}

/** The number of a dinner that is there already, on a tag with a bale to say what it counts. */
export const tagWide = (text: string, size: number): number => wide(text, size) + size * 1.72
export function tag(x: number, y: number, text: string, size: number, fill = GIVEN): string {
  const w = tagWide(text, size)
  const h = size * 1.3
  const b = size * 0.62
  return (
    box(x + 3, y + 5, w, h, 9, { fill: 'rgba(70,25,15,.28)', w: 0 }) +
    box(x, y, w, h, 9, { fill: '#fffaf0', ink: '#54281a', w: 4.4 }) +
    words(x + size * 0.36, y + h / 2 + size * 0.35, size, text, fill) +
    row(x + w - b - size * 0.34, y + h / 2 + b / 2, b, b, 1, HAY)
  )
}
/** FE-01: over a trough with nothing in it: a number is wanted here, and it is the player's to make. */
export const ASK = '?'
/** What the player has put in a trough, in their own ink and with a bale like every other number of them (FE-06). */
export function slip(x: number, y: number, text: string, size: number): string {
  const w = tagWide(text, size)
  const h = size * 1.3
  const b = size * 0.62
  return (
    box(x, y, w, h, 7, { fill: '#e8f3ff', ink: MADE, w: 4 }) +
    words(x + size * 0.36, y + h / 2 + size * 0.35, size, text, MADE) +
    row(x + w - b - size * 0.34, y + h / 2 + b / 2, b, b, 1, HAY)
  )
}

/** What is wrong with a dinner, in a round-ended frame, its middle at `mid`: `5 short`, or `too few` (FE-10, FE-11). */
export const missWide = (text: string, size: number): number => wide(text, size) + size * 0.8
export const missed = (
  x: number,
  mid: number,
  text: string,
  size: number,
  high = size * 1.3,
): string =>
  `<rect x="${n(x)}" y="${n(mid - high / 2)}" width="${n(missWide(text, size))}" height="${n(high)}" rx="${n(high / 2)}" fill="#fffaf0" stroke="${TERM}" stroke-width="3.6"/>` +
  words(x + size * 0.4, mid + size * 0.35, size, text, TERM)

/** The reason's math, in two parts, as wide as why.ts draws it. */
export const mathWide = ([sum, is]: readonly [string, string], size: number): number =>
  wide(sum, size) + wide(is, size) + size * 1.2

/** The tick of a dinner that was just enough (PT-04). */
export const tick = (r: number): string =>
  oval(0, 0, r, r, { fill: '#2f9e44', w: Math.max(3, r * 0.2) }) +
  path(
    `M${n(-r * 0.46)} ${n(r * 0.04)}L${n(-r * 0.1)} ${n(r * 0.42)}L${n(r * 0.5)} ${n(-r * 0.38)}`,
    {
      ink: '#fff',
      w: r * 0.28,
    },
  )
/** George's straw hat, off his head: its middle at 0, 0. */
export const hat =
  oval(0, 6, 44, 11, { fill: '#f6d47c', ink: '#7a4a10', w: 4 }) +
  path('M-25 5Q-26 -26 0 -27T25 5Q0 13 -25 5Z', { fill: '#fbe09a', ink: '#7a4a10', w: 4 }) +
  path('M-25 -2Q0 7 25 -2V5Q0 13 -25 5Z', { fill: '#c8452f', w: 0 })
export const flower =
  [0, 1, 2, 3, 4]
    .map((i) =>
      oval(Math.cos(i * 1.257 - 1.57) * 8, Math.sin(i * 1.257 - 1.57) * 8, 6.4, 6.4, {
        fill: '#f27fa0',
        ink: '#8e2f4a',
        w: 2.6,
      }),
    )
    .join('') + oval(0, 0, 5, 5, { fill: '#ffd23f', ink: '#8e2f4a', w: 2.4 })
export const bell = (turn: number): string =>
  `<g transform="rotate(${n(turn)})">` +
  path('M0 -6V8', { w: 5 }) +
  oval(-turn * 0.4, 47, 6, 6, { fill: '#8a5426', w: 3.6 }) +
  path('M-6 8Q-20 12 -20 32L-27 44H27L20 32Q20 12 6 8Z', { fill: '#ffd23f', w: 4.6 }) +
  path('M-11 20Q-12 28 -13 36', { ink: '#fff3b8', w: 5 }) +
  '</g>'
/** Sleep, going up. */
export const snore = (t: number): string =>
  [0, 1, 2]
    .map((i) => {
      const k = (t * 0.5 + i / 3) % 1
      const size = 20 + k * 16
      const z = `x="${n(k * 24 + Math.sin(k * 7) * 5)}" y="${n(-k * 50)}" font-size="${n(size)}"`
      return (
        `<g opacity="${(k < 0.7 ? 1 : (1 - k) / 0.3).toFixed(2)}">` +
        `<text ${z} fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round">z</text>` +
        `<text ${z} fill="#fff">z</text></g>`
      )
    })
    .join('')

/** Where George stands, in the drawing's units. Upright, he stands whole, clear of the buttons beside him also when he waves. */
export function georgeAt({ view: v, shape }: Pick<Layout, 'view' | 'shape'>): {
  readonly x: number
  readonly y: number
  readonly k: number
} {
  const [l, foot] = [v.left + v.safe.left * v.dp, v.bottom - v.safe.bottom * v.dp]
  if (shape === 'wide') return { x: l + 122, y: foot - 8, k: 3.05 }
  if (shape === 'square') return { x: l + 112, y: v.bottom + 38 * 2.9, k: 2.9 }
  return { x: l + 70, y: foot - 50, k: 2.15 }
}
