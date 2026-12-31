// The lawn (specs/stalls/w04-town-hall-errands.md §2): what was bought and who was invited, all as big as they go together.
import type { Point } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { loadArt, pieR, wareArt } from './art.ts'
import { pack, type Put } from './pack.ts'
import type { Festival, Plan } from './rounds.ts'
import { LABEL, wareName } from './words.ts'

/** One thing on the lawn: something from the market, or a load of guests. */
export interface Thing {
  readonly ware?: number
  readonly load?: number
  /** Whether the player put it there, so that it can go back. */
  readonly own: boolean
}
export interface Placed extends Thing, Put {
  readonly w: number
  readonly h: number
  readonly tag: Tag | null
}
/** What is written over a thing that was there already, in its own units: as big in the window however small the thing is. */
export interface Tag {
  readonly text: string
  readonly size: number
  readonly w: number
  readonly h: number
}
/** Everything there, what holds the same side by side, and what was there already first. */
export function thingsOf(f: Festival, p: Plan, loads = true): Thing[] {
  const some = (n: number, t: Thing): Thing[] => Array.from({ length: n }, () => t)
  return [
    ...f.wares.flatMap((_, ware) => [
      ...some(f.have[ware] ?? 0, { ware, own: false }),
      ...some(p.buy[ware] ?? 0, { ware, own: true }),
    ]),
    ...(loads ? f.loads.flatMap((_, load) => some(p.ask[load] ?? 0, { load, own: true })) : []),
  ]
}
/** A table is as high as somebody who sits at it. */
const SEATED = 92
/** Nothing is drawn bigger than this. */
const BIGGEST = 1.3
/** HF-07: where nothing is for sale the tag says how much there is of it. */
function tagOf(f: Festival, { ware, own }: Thing, size: number): Tag | null {
  const w = f.wares[ware ?? -1]
  if (own || !w) return null
  const text = f.job === 'invite' ? wareName(w) : LABEL.here
  return { text, size, w: widthOf(text, size, 700) + size * 0.8, h: size * 1.3 }
}
function sizeOf(f: Festival, t: Thing, tag: Tag | null): { w: number; h: number } {
  const load = f.loads[t.load ?? -1]
  if (load) return loadArt(load)
  const ware = f.wares[t.ware ?? -1]
  if (!ware) return { w: 1, h: 1 }
  // Two tags side by side don't touch.
  const w = Math.max(wareArt(ware).w, tag ? tag.w + 4 : 0)
  const over = tag ? tag.h + 2 : 0
  return ware.need === 'pie'
    ? { w, h: pieR(ware.size) * 2 + 18 + over }
    : { w, h: Math.max(SEATED, 66 + over) }
}
/** `foot`: so much of it is taken, along its foot. `letters`: how big what was there already says so, or 0 for not at all. */
export function place(
  f: Festival,
  things: readonly Thing[],
  { x, y, w, h }: Rect,
  foot = 0,
  letters = 0,
): Placed[] {
  const room = { x: x + 14, y: y + 10, w: w - 28, h: h - 20 - foot, gap: 12, most: BIGGEST }
  const sized = (k: number) =>
    things.map((t) => {
      const tag = letters ? tagOf(f, t, letters / k) : null
      return { ...t, tag, ...sizeOf(f, t, tag) }
    })
  // The smaller the things are, the more room their tags take beside them: until both go together.
  let k = BIGGEST
  let all = sized(k)
  let where = pack(all, room)
  for (let i = 0; i < 12 && letters && (where[0]?.k ?? k) < k - 0.001; i++) {
    k = where[0]?.k ?? k
    all = sized(k)
    where = pack(all, room)
  }
  return all.map((t, i) => ({ ...t, ...(where[i] ?? { x: x + w / 2, y: y + h, k: 0.02 }) }))
}
export const boxOf = (q: Placed): Rect => ({
  x: q.x - (q.w * q.k) / 2,
  y: q.y - q.h * q.k,
  w: q.w * q.k,
  h: q.h * q.k,
})
/** The nearest of them to a finger, where one is near enough. */
export function nearest(all: readonly Placed[], a: Point, by: number): Placed | null {
  let best: Placed | null = null
  let least = by
  for (const q of all) {
    const r = boxOf(q)
    const d = Math.hypot(
      Math.max(r.x - a.x, 0, a.x - r.x - r.w),
      Math.max(r.y - a.y, 0, a.y - r.y - r.h),
    )
    if (d < least || (d === 0 && least === 0)) [best, least] = [q, d]
  }
  return best
}
