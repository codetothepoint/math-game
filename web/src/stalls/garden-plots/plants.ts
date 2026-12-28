// Who gets planted at Garden Plots (specs/stalls/w04-garden-plots.md §1, §3): seedlings with their roots in a ball of soil, the
// same ones in the ground and in bloom, those with a suitcase, and the trays they come in.
import { INK, oval, path } from '../../town-games/draw.ts'
import { shuffled } from '../shop/say.ts'
import { seededRandom } from '../shared/random.ts'
import { scatter } from './rounds.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
/** Where something stands, how big it is and how far it is turned. */
export const stands = (x: number, y: number, k: number, turn = 0): string =>
  `translate(${f(x)} ${f(y)})${turn ? ` rotate(${f(turn)})` : ''} scale(${k.toFixed(3)})`
export const at = (x: number, y: number, k: number, inner: string, turn = 0): string =>
  `<g transform="${stands(x, y, k, turn)}">${inner}</g>`

const LEAF = [
  ['#6fd04f', '#2c6b22', '#b4ee8f'],
  ['#54c46a', '#1c6433', '#9fe8a8'],
  ['#93d63f', '#46701a', '#cdf08c'],
] as const
/** Two leaves on a stem that stands at 0, 0. `open` is how wide they are. */
function leaves(i: number, up = 0): string {
  const [fill, ink, hi] = LEAF[i % 3] ?? LEAF[0]
  const y = -9 - up
  return (
    path(`M0 0V${f(y)}`, { ink, w: 5 }) +
    path(`M0 0V${f(y)}`, { ink: fill, w: 2.2 }) +
    path(
      `M0 ${f(y + 1)}C-4 ${f(y - 12)} -17 ${f(y - 13)} -20 ${f(y - 5)}C-16 ${f(y + 4)} -5 ${f(y + 5)} 0 ${f(y + 1)}Z`,
      {
        fill,
        ink,
        w: 2.8,
      },
    ) +
    path(
      `M0 ${f(y + 1)}C4 ${f(y - 14)} 15 ${f(y - 17)} 19 ${f(y - 10)}C17 ${f(y)} 6 ${f(y + 4)} 0 ${f(y + 1)}Z`,
      {
        fill,
        ink,
        w: 2.8,
      },
    ) +
    path(`M-15 ${f(y - 5)}q5 -4 9 0M6 ${f(y - 6)}q4 -5 8 -4`, { ink: hi, w: 2.2 })
  )
}
export type Look = 'calm' | 'glad' | 'sad' | 'wow'
const eyes = (look: Look): string =>
  look === 'glad'
    ? path('M-7.5 9q2.5 -4 5 0M2.5 9q2.5 -4 5 0', { w: 2.4 })
    : oval(-4.8, 8, look === 'wow' ? 2.6 : 2, look === 'wow' ? 3.2 : 2.5, { fill: INK, w: 0 }) +
      oval(4.8, 8, look === 'wow' ? 2.6 : 2, look === 'wow' ? 3.2 : 2.5, { fill: INK, w: 0 })
const mouth: Readonly<Record<Look, string>> = {
  calm: path('M-2.8 12.6q2.8 2.6 5.6 0', { w: 2 }),
  glad: path('M-3.6 12q3.6 5.6 7.2 0Z', { fill: '#8c2f2a', w: 1.8 }),
  sad: path('M-3 14.6q3 -3 6 0', { w: 2 }),
  wow: oval(0, 14, 1.8, 2.4, { fill: '#8c2f2a', w: 1.6 }),
}
/** A seedling about 40 wide and 46 high, its middle near 0, 0: two leaves, and a face on its ball of soil. */
export const seedling = (i: number, look: Look = 'calm'): string =>
  leaves(i) +
  path('M-12 1Q-13 -4 -7 -4H7Q13 -4 12 1L10 15Q9 20 3 20H-3Q-9 20 -10 15Z', {
    fill: '#b98052',
    ink: '#5a3115',
    w: 2.8,
  }) +
  path('M-8.6 0.4H8', { ink: '#dca878', w: 2.4 }) +
  eyes(look) +
  mouth[look]

/** Only the shape of one, pale: here a seedling will stand. */
export const ghost =
  path('M0 0V-9', { ink: '#fffdf0', w: 5 }) +
  path(
    'M0 -8C-4 -21 -17 -22 -20 -14C-16 -5 -5 -4 0 -8ZM0 -8C4 -23 15 -26 19 -19C17 -9 6 -5 0 -8ZM-12 1Q-13 -4 -7 -4H7Q13 -4 12 1L10 15Q9 20 3 20H-3Q-9 20 -10 15Z',
    { fill: 'rgba(255,253,240,.42)', ink: '#fffdf0', w: 3.2 },
  )

const PETAL = [
  ['#ff7fa6', '#a8264f'],
  ['#ffd23f', '#b07a00'],
  ['#ff8f4d', '#a9430c'],
  ['#c99bff', '#6a3aa8'],
  ['#fff6ea', '#a9826a'],
] as const
/** The same one in its hole, seen from above: only the leaves are out. */
export const planted = (i: number): string =>
  oval(0, 5, 17, 10, { fill: '#8a5530', ink: '#4a2812', w: 2.6 }) +
  path('M-10 3.5q5 -3 9 -1.5', { ink: '#b67c4e', w: 2.4 }) +
  at(0, 5, 1, leaves(i, 3))
/** And in bloom, with its face in the middle of the flower. `open` runs from 0 to 1. */
export function bloom(i: number, open: number): string {
  if (open <= 0) return planted(i)
  const [fill, ink] = PETAL[(i * 7 + Math.floor(i / 3)) % 5] ?? PETAL[0]
  let petals = ''
  for (let k = 0; k < 6; k++)
    petals += `<ellipse cx="0" cy="-10" rx="6.6" ry="8.2" transform="rotate(${String(k * 60)})"/>`
  return (
    oval(0, 5, 17, 10, { fill: '#8a5530', ink: '#4a2812', w: 2.6 }) +
    at(0, 7, 1.12, leaves(i, -3)) +
    at(
      0,
      -12,
      open * 0.94,
      `<g fill="${fill}" stroke="${ink}" stroke-width="2.4">${petals}</g>` +
        oval(0, 0, 8, 8, { fill: '#ffe48a', ink: '#8f5a10', w: 2.4 }) +
        path('M-4.6 -0.6q1.6 -2.6 3.2 0M1.4 -0.6q1.6 -2.6 3.2 0M-2.6 3q2.6 2.6 5.2 0', { w: 1.7 }),
    )
  )
}
const CASE = [
  ['#e4573d', '#7c2417'],
  ['#4f8fd6', '#1f4a80'],
  ['#f2b93a', '#80540a'],
  ['#8d63c9', '#472a78'],
] as const
/** One that has nowhere to go: sitting on the grass beside its suitcase. */
export function waiting(i: number, look: Look = 'sad'): string {
  const [fill, ink] = CASE[i % 4] ?? CASE[0]
  return (
    oval(6, 21, 28, 5, { fill: 'rgba(30,60,20,.25)', w: 0 }) +
    seedling(i, look) +
    path('M-7 19l-3 4h-4M5 19l-1 4h-4', { ink: '#5a3115', w: 3 }) +
    path('M18 6V2.5q0 -2.5 2.5 -2.5h5q2.5 0 2.5 2.5V6', { ink, w: 2.8 }) +
    path('M13 6H33q2 0 2 2V20q0 2 -2 2H13q-2 0 -2 -2V8q0 -2 2 -2Z', { fill, ink, w: 2.8 }) +
    path('M17 6.6V21.4M29 6.6V21.4', { ink, w: 2 }) +
    path('M21 11h4v4h-4Z', { fill: '#fff6da', ink, w: 1.4 })
  )
}

// ── a tray ──
export interface Seat {
  readonly x: number
  readonly y: number
  /** Which one it is, for its looks. */
  readonly i: number
}
export interface Stand {
  readonly seats: readonly Seat[]
  /** How big each seedling is. */
  readonly k: number
}
const trays = new Map<string, Stand>()
const RIM = 9
/** Where the seedlings stand in a tray w by h, its corner at 0, 0. The same tray always has them in the same places. */
export function standIn(n: number, w: number, h: number, seed: number): Stand {
  const key = [n, Math.round(w), Math.round(h), seed].join()
  const kept = trays.get(key)
  if (kept) return kept
  const [iw, ih] = [w - RIM * 2, h - RIM * 2]
  const k = Math.min(1.5, Math.sqrt((iw * ih) / n) / 50, ih / 74)
  const random = seededRandom(seed)
  const [mx, top, low] = [21 * k, 28 * k, 22 * k]
  const all = scatter(n, Math.max(1, iw - mx * 2), Math.max(1, ih - top - low), random)
  const names = shuffled(
    all.map((_, i) => i),
    random,
  )
  const stand = {
    k,
    seats: all.map(([x, y], j) => ({ x: RIM + mx + x, y: RIM + top + y, i: names[j] ?? j })),
  }
  if (trays.size > 60) trays.clear()
  trays.set(key, stand)
  return stand
}
/** The tray itself, empty: a green box with soil in it. */
export const trayBox = (w: number, h: number, lit = false): string =>
  path(rounded(3, 7, w, h, 13), { fill: 'rgba(40,30,20,.28)', w: 0 }) +
  path(rounded(0, 0, w, h, 13), {
    fill: lit ? '#6fd3c3' : '#3fa99b',
    ink: lit ? '#1463a8' : '#12544c',
    w: lit ? 5.5 : 4,
  }) +
  path(`M14 4.6H${f(w - 14)}`, { ink: '#a5e6dc', w: 3 }) +
  path(rounded(RIM, RIM, w - RIM * 2, h - RIM * 2, 7), {
    fill: '#8f5b35',
    ink: '#12544c',
    w: 3.4,
  }) +
  path(`M${f(RIM + 5)} ${f(RIM + 5)}H${f(w - RIM - 5)}`, { ink: '#6b4023', w: 5 })
function rounded(x: number, y: number, w: number, h: number, r: number): string {
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`
}
/** The seedlings in it, but for the first `gone` of them. */
export const crowd = (
  stand: Stand,
  gone: number,
  look: Look = 'calm',
  up?: (s: Seat) => number,
): string =>
  stand.seats
    .filter((s) => s.i >= gone)
    .map((s) => at(s.x, s.y - (up?.(s) ?? 0), stand.k, seedling(s.i, look)))
    .join('')
export const seatOf = (stand: Stand, i: number): Seat =>
  stand.seats.find((s) => s.i === i) ?? { x: 0, y: 0, i }
