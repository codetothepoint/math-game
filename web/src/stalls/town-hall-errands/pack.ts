// Puts things of different widths in rows, all as big as they go together (specs/stalls/w04-town-hall-errands.md §3).
import type { Rect } from '../shop/kind.ts'

export interface Sized {
  readonly w: number
  readonly h: number
}
/** Where a thing has the middle of its foot, and how big it is drawn. */
export interface Put {
  readonly x: number
  readonly y: number
  readonly k: number
}
export interface Room extends Rect {
  readonly most?: number
  readonly gap?: number
}
interface Row {
  readonly all: number[]
  readonly w: number
  readonly foot: number
}

function rowsAt(items: readonly Sized[], room: Room, k: number): Row[] | null {
  const gap = (room.gap ?? 10) * k
  const rows: Row[] = []
  let y = room.y
  let i = 0
  while (i < items.length) {
    const all: number[] = []
    let [w, h] = [0, 0]
    for (; i < items.length; i++) {
      const it = items[i]
      if (!it) break
      const wide = w + (all.length ? gap : 0) + it.w * k
      if (wide > room.w) break
      all.push(i)
      ;[w, h] = [wide, Math.max(h, it.h * k)]
    }
    const foot = y + h
    if (!all.length || foot > room.y + room.h) return null
    rows.push({ all, w, foot })
    y = foot + gap * 0.8
  }
  return rows
}
/** The biggest that fits, in rows round the middle, with what height is left over between them. */
export function pack(items: readonly Sized[], room: Room): Put[] {
  let [lo, hi] = [0.02, room.most ?? 1.6]
  let best = rowsAt(items, room, lo)
  const top = rowsAt(items, room, hi)
  if (top) [lo, best] = [hi, top]
  else
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2
      const now = rowsAt(items, room, mid)
      if (now) [lo, best] = [mid, now]
      else hi = mid
    }
  const out: Put[] = []
  if (!best) return out
  const spare = room.y + room.h - (best.at(-1)?.foot ?? 0)
  // As much of what is left as can go between the rows without tearing them apart.
  const each = Math.min(spare / (best.length + 1), 34)
  const lift = (spare - each * (best.length - 1)) / 2
  best.forEach((row, r) => {
    let x = room.x + (room.w - row.w) / 2
    for (const i of row.all) {
      const wide = (items[i]?.w ?? 0) * lo
      out[i] = { x: x + wide / 2, y: row.foot + each * r + lift, k: lo }
      x += wide + (room.gap ?? 10) * lo
    }
  })
  return out
}
