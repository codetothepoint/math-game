// What stands beside a result in the playground of Slide Repair (specs/stalls/w04-slide-repair.md SR-11): the number of each corner or
// piece at its slice, and where the numbers begin. Each keeps off the others, off whoever came down there, and off the red dashes.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { go, type Ground } from './ground.ts'
import { offLine, tagSize } from './pen.ts'
import { rests } from './ride.ts'
import { fitOf, pieceAt, type Corner, type End, type Slide, type Work } from './rounds.ts'
import { endOf, OUT } from './scene.ts'
import { spotOf } from './spots.ts'
import { degrees, START } from './words.ts'

/** How far from a corner its slice goes: past the ends of the piece. */
export const around = (f: Ground): number => f.miss * OUT + f.thick * 0.3
/** Where a piece's own slice begins, on the side it is bolted to or at its free end. */
export const begins = (c: Corner, p: number): number =>
  (endOf(c, p) - c.from + 360) % 360 < 180 ? c.from : endOf(c, p)
/** How far along the side that was missed the red dashes go. */
export const DASHED = 1.7

export interface Said {
  /** The corner it is at. */
  readonly i: number
  readonly what: 'fits' | 'piece' | 'start'
  readonly text: string
  readonly at: Rect
}
export const sizeOf = (f: Ground): number => Math.max(15, 17 * Math.sqrt(f.k))
const AIR = 4
const apart = (a: Rect, b: Rect, by: number): boolean =>
  a.x + a.w + by <= b.x || b.x + b.w + by <= a.x || a.y + a.h + by <= b.y || b.y + b.h + by <= a.y
/** How much of a box a pipe or a line between two points goes through, from 0 to 1. */
function under(r: Rect, a: Point, b: Point, half: number): number {
  let many = 0
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 2; j++)
      if (offLine({ x: r.x + (r.w * i) / 6, y: r.y + (r.h * j) / 2 }, a, b) < half) many++
  return many / 21
}
const worked = new WeakMap<Ground, { key: string; all: readonly Said[] }>()
/** SR-11: all that is said of the corners, and where. */
export function said(d: Slide, w: Work, end: End, f: Ground): readonly Said[] {
  const key = `${d.id} ${JSON.stringify(w.picks)} ${String(w.bend)}`
  const was = worked.get(f)
  if (was?.key === key) return was.all
  const all = find(d, w, end, f)
  worked.set(f, { key, all })
  return all
}
function find(d: Slide, w: Work, end: End, f: Ground): readonly Said[] {
  const size = sizeOf(f)
  const { scene: s, miss, thick, k } = f
  const who = rests(d, w, end, f)
  const all: Said[] = []
  const missed = end.right ? undefined : d.corners[end.at]
  const v0 = spotOf(f, end.at)
  const piece = missed ? pieceAt(d, w, end.at) : 0
  /** The best of some places. In the scene and off all there is, always; off the slide where that can be. */
  function put(
    i: number,
    what: Said['what'],
    text: string,
    tries: readonly [Point, number][],
  ): void {
    const [bw, bh] = tagSize(text, size)
    let best: Rect | null = null
    let least = Infinity
    for (const [p, cost0] of tries) {
      let cost = cost0
      if (cost >= least) continue
      const r = {
        x: Math.max(s.x + AIR, Math.min(s.x + s.w - AIR - bw, p.x - bw / 2)),
        y: Math.max(s.y + AIR, Math.min(s.y + s.h - AIR - bh, p.y - bh / 2)),
        w: bw,
        h: bh,
      }
      cost += Math.hypot(r.x + bw / 2 - p.x, r.y + bh / 2 - p.y) * 0.5
      if (all.some((q) => !apart(r, q.at, AIR))) cost += 1000
      if (who && !apart(r, who, 2)) cost += 800
      if (missed && !(what === 'fits' && i !== end.at)) {
        // The dashes, the piece that is in the corner, and what is left of the slide.
        cost += under(r, go(v0, missed.to, 8), go(v0, missed.to, miss * DASHED), 5) * 260
        const ends = [missed.from, endOf(missed, piece)]
        for (const e of ends) cost += under(r, v0, go(v0, e, miss * OUT), thick * 0.55) * 90
      }
      for (let n = 0; n + 1 < f.way.length; n++)
        cost += under(r, f.way[n] as Point, f.way[n + 1] as Point, thick * 0.55) * 40
      if (cost < least) [best, least] = [r, cost]
    }
    if (best) all.push({ i, what, text, at: best })
  }
  /** Past the edge of a slice, in its middle, or as near to there as there is room. */
  const beyond = (v: Point, from: number, deg: number): [Point, number][] => {
    const out: [Point, number][] = []
    for (const turn of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.7, -0.7])
      for (let more = 0; more <= 90; more += 9)
        out.push([
          go(v, from + deg * (0.5 + turn), around(f) + (20 + more) * k),
          Math.abs(turn) * 30 + more * 0.4,
        ])
    return out
  }
  d.corners.forEach((c, i) => {
    if (fitOf(c, pieceAt(d, w, i)) === 'right')
      put(i, 'fits', degrees(c.deg), beyond(spotOf(f, i), c.a, c.deg))
  })
  if (!missed) return all
  put(end.at, 'piece', degrees(piece), beyond(v0, begins(missed, piece), piece))
  if (fitOf(missed, piece) !== 'back') return all
  // Along the side that is 0, under it or over it.
  const [bw, bh] = tagSize(START, size)
  const [cos, sin] = [
    Math.abs(Math.cos((missed.a * Math.PI) / 180)),
    Math.abs(Math.sin((missed.a * Math.PI) / 180)),
  ]
  const across = (bw / 2) * sin + (bh / 2) * cos + thick * 0.5 + 5
  const tries: [Point, number][] = []
  for (let far = 0.3; far <= 3.2; far += 0.2)
    for (const side of [90, -90])
      for (const more of [0, 8, 18, 30, 46, 64]) {
        const p = go(go(v0, missed.a, miss * far), missed.a + side, across + more * k)
        tries.push([p, Math.abs(far - 1.1) * 9 + more * 0.5 + (p.y < v0.y ? 1 : 0)])
      }
  put(end.at, 'start', START, tries)
  return all
}
