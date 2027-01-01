// Where each piece of glass is or is going, and what a finger is on (specs/stalls/w04-stained-glass.md SW-04, SW-08, FR-04).
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { CELLS } from './panes.ts'
import { cellAt, clamp, knobAt, STOPS, type Plan } from './plan.ts'
import { open, type Job, type Work } from './rounds.ts'

/** FR-04: so near is on it, and so near a place a piece goes there, in dp. */
const NEAR = 16
const SNAP = 40
/** A piece as it is at this moment: its middle, how wide, and how far it still has to turn. */
export interface Seen {
  readonly x: number
  readonly y: number
  readonly s: number
  readonly spin: number
}
export interface Held {
  readonly i: number
  /** Where the finger is. */
  p: Point
  readonly was: Work
  moved: boolean
}
export const from = (r: Rect, p: Point): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

/** SW-08: where the middle of a held piece is, a little over the finger and all of it in the window. */
export function over({ pane, w, h }: Plan, p: Point): Point {
  const r = pane.k / 2 + 5
  return { x: clamp(p.x, r, w - r), y: clamp(p.y - pane.k * 0.42, r, h - r) }
}
export function goalOf(p: Plan, w: Work, i: number, held: Held | null): Seen {
  if (held?.i === i && held.moved) return { ...over(p, held.p), s: p.pane.k, spin: 0 }
  const k = w.at[i] ?? null
  if (k !== null) return { ...middle(cellAt(p.pane, k)), s: p.pane.k, spin: 0 }
  const slot = p.slots[i]
  if (!slot) throw new Error('no slot')
  return { ...middle(slot), s: slot.w, spin: 0 }
}
/** The piece at a point, in the window or on the tray: the one it is on, or else the nearest within reach. */
export function pieceAt(p: Plan, w: Work, a: Point): number | null {
  const all = p.slots.map((slot, i) => {
    const k = w.at[i] ?? null
    return { i, d: from(k === null ? slot : cellAt(p.pane, k), a), in: k !== null }
  })
  const best = all.sort((x, y) => x.d - y.d)[0]
  if (!best || best.d >= NEAR) return null
  // In the window, beside it is the next pane, and that is another place.
  const k = cellUnder(p, a)
  return best.in && best.d > 0 && k !== null && k !== w.at[best.i] ? null : best.i
}
export function cellUnder({ pane }: Plan, a: Point): number | null {
  // The lead in the middle belongs to the panes beside it.
  for (let k = 0; k < CELLS; k++) if (from(cellAt(pane, k), a) <= pane.gap / 2) return k
  return null
}
/** The place that a piece dropped with its middle at a point goes to. */
export function dropAt(p: Plan, j: Job, a: Point): number | null {
  const c = over(p, a)
  let best: { k: number; d: number; far: number } | null = null
  for (let k = 0; k < CELLS; k++) {
    if (!open(j, k)) continue
    const r = cellAt(p.pane, k)
    const m = middle(r)
    const [d, far] = [from(r, c), Math.hypot(m.x - c.x, m.y - c.y)]
    if (d < SNAP && (!best || far < best.far)) best = { k, d, far }
  }
  return best?.k ?? null
}
export function onKnob({ pane }: Plan, bar: number, a: Point): boolean {
  if (pane.knob === null) return false
  const k = knobAt(pane, bar)
  return Math.hypot(k.x - a.x, k.y - a.y) < pane.knob + NEAR * 0.75
}
/** SW-05: the place on the knob's track that a finger is on. */
export function stopAt({ pane }: Plan, a: Point): number | null {
  if (pane.knob === null) return null
  const near = STOPS.find((deg) => {
    const k = knobAt(pane, deg)
    return Math.hypot(k.x - a.x, k.y - a.y) < 24
  })
  return near ?? null
}
/** SW-05: how a finger turns the bar: over the top from level to level, and it rests a little at each of its ways. */
export function turnTo({ pane }: Plan, a: Point): number {
  const deg = (Math.atan2(a.x - pane.cx, pane.cy - a.y) * 180) / Math.PI
  const on = clamp(deg, -90, 90)
  const stop = Math.round(on / 45) * 45
  return Math.abs(on - stop) < 11 ? stop : on
}
/** SW-10: which way the chameleon looks: after a piece that is held. */
export function eyeOn({ lizard: l }: Plan, s: Seen | null): readonly [number, number] {
  if (!l || !s) return [-0.6, 0.1]
  const [dx, dy] = [s.x - l.x + 40 * l.k, s.y - l.y + 46 * l.k]
  const far = Math.max(1, Math.hypot(dx, dy))
  return [dx / far, dy / far]
}
