// What is on the Luthier's bench at one moment, and where each thing on it belongs (specs/stalls/w09-luthier.md LU-03, LU-24, LU-25).
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { lying, type Outcome } from './fit.ts'
import { worth } from './lengths.ts'
import type { Where } from './plan.ts'
import { widthOf, type LuthierRound } from './rounds.ts'
import type { Work } from './work.ts'

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** How much bigger what is held is. */
export const BIG = 1.07
/** One of the things that move: a piece or a card by its top left corner, and a square by its middle. */
export interface Spot {
  x: number
  y: number
  /** A square: how far it has turned into a diamond, and grown to the slot's scale. */
  turn: number
}
export type What = 'piece' | 'square'
export interface Held {
  readonly what: What | 'cant'
  readonly i: number
  /** From the finger to its corner, or its middle. */
  readonly dx: number
  readonly dy: number
  at: Point
  /** It has been drawn away from where it was: it is a drag and no tap. */
  moved: boolean
}
/** What has just gone back because it has no room (LU-03): which, for how many seconds, and whether it hops there and back. */
export interface Bounce {
  readonly what: What
  readonly i: number
  t: number
  readonly hops: boolean
}
/** So long the place it would have needed is shown. */
export const SIGNED = 1.3
/** How far a result has come, each from 0 to 1 but for the last two. */
export interface Show {
  readonly end: Outcome
  cover: number
  lens: number
  zoom: number
  told: number
  why: number
  /** LU-23: how many of the roots have been looked at. */
  roots: number
  /** LU-25: jumps made. */
  made: number
}
/** The layers, from the back to the front. */
export const LAYERS = [
  'still',
  'pearl',
  'slot',
  'ruler',
  'flags',
  'rack',
  'cover',
  'paper',
  'lens',
  'held',
] as const
export type Layer = (typeof LAYERS)[number]
export interface Scene {
  readonly round: LuthierRound
  readonly work: Work
  /** The same without what is in the air: it is out of the slot as long as it is held. */
  readonly now: Work
  readonly where: Where
  readonly whole: Rect
  readonly held: Held | null
  readonly show: Show | null
  readonly bounce: Bounce | null
  readonly pieces: readonly Spot[]
  readonly squares: readonly Spot[]
  readonly calm: boolean
  readonly clock: number
  readonly paint: (layer: Layer, html: string) => void
}
type Bench = Pick<Scene, 'round' | 'where'>
export function pieceHome({ round, where: a }: Bench, i: number, set: Work): Rect {
  if (a.kind === 'reads') return a.pieces[i] ?? a.rack
  if (a.kind === 'frets') {
    const k = set.placed.indexOf(i)
    return (k < 0 ? a.cards[i] : a.places[k]) ?? { x: 0, y: 0, w: a.w, h: a.h }
  }
  const inSlot = lying(round, set).find((q) => q.piece === i)
  if (!inSlot) return a.cells[i]?.piece ?? { x: 0, y: 0, w: 0, h: 0 }
  const [from, to] = [worth(inSlot.from) * a.u, worth(inSlot.to) * a.u]
  return { x: a.x0 + from, y: a.y - a.ph / 2, w: to - from, h: a.ph }
}
/** The middle of a square, and whether it is a diamond in the slot. */
export function squareHome({ round, where: a }: Bench, i: number, set: Work): Spot {
  if (a.kind === 'reads') {
    const { x, y, w, h } = a.squares[i] ?? a.rack
    return { x: x + w / 2, y: y + h / 2, turn: 0 }
  }
  if (a.kind === 'frets' || round.kind !== 'tray' || !a.tray) return { x: 0, y: 0, turn: 0 }
  const q = round.squares[i]
  if (q && set.kind === 'tray' && set.square === i)
    return { x: a.x0 + (worth(widthOf(q)) * a.u) / 2, y: a.y, turn: 1 }
  const cell = a.tray.cells[i]
  return { x: cell?.x ?? 0, y: cell?.y ?? 0, turn: 0 }
}
/** How far what goes back has gone the other way. */
export function nudge(
  { bounce, where: a }: Scene,
  what: What,
  i: number,
  home: Rect | Spot,
): readonly [number, number] {
  if (bounce?.what !== what || bounce.i !== i || !bounce.hops || a.kind === 'reads') return [0, 0]
  const to = a.kind === 'frets' ? a.top : a.y
  const t = Math.min(1, bounce.t * 2.6)
  return [Math.sin(t * 19) * 5 * (1 - t), (to - home.y) * 0.3 * Math.sin(t * Math.PI)]
}
