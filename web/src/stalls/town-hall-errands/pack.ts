// Puts things of different widths in rows, all as big as they go together (specs/stalls/w04-town-hall-errands.md §3: everybody in
// the story is there to be counted).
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
  /** A corner at the bottom right that is taken. */
  readonly bite?: { readonly w: number; readonly h: number }
  /** The first row's feet are no higher than this. */
  readonly ground?: number
  readonly most?: number
  readonly gap?: number
}
interface Row {
  readonly all: number[]
  readonly w: number
  readonly h: number
}

function rowsAt(
  items: readonly Sized[],
  room: Room,
  k: number,
): { rows: Row[]; ys: number[] } | null {
  const gap = (room.gap ?? 10) * k
  const rows: Row[] = []
  const ys: number[] = []
  const first = items[0]
  if (!first) return { rows, ys }
  let y = room.y
  let i = 0
  while (i < items.length) {
    // How wide this row may be depends on how low its feet come.
    const all: number[] = []
    let [w, h] = [0, 0]
    for (; i < items.length; i++) {
      const it = items[i]
      if (!it) break
      const high = Math.max(h, it.h * k)
      const wide = w + (all.length ? gap : 0) + it.w * k
      const foot = Math.max(y + high, rows.length ? 0 : (room.ground ?? 0))
      const most = room.bite && foot > room.y + room.h - room.bite.h ? room.w - room.bite.w : room.w
      if (wide > most) break
      all.push(i)
      ;[w, h] = [wide, high]
    }
    if (!all.length) return null
    const foot = Math.max(y + h, rows.length ? 0 : (room.ground ?? 0))
    if (foot > room.y + room.h) return null
    rows.push({ all, w, h })
    ys.push(foot)
    y = foot + gap * 0.8
  }
  return { rows, ys }
}
/** As many things of one size, in rows of as many: as big as they go, and rather with none by itself in the last row. */
export function even(n: number, { w, h }: Sized, room: Rect, gap: number, most: number): Put[] {
  let best = { cols: 1, k: 0, worth: 0 }
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const k = Math.min(
      room.w / (cols * w + (cols - 1) * gap),
      room.h / (rows * h + (rows - 1) * gap * 0.7),
      most,
    )
    const worth = k * (n % cols ? 0.88 : 1)
    if (worth > best.worth) best = { cols, k, worth }
  }
  const { cols, k } = best
  const rows = Math.ceil(n / cols)
  // Some of the room that is left goes between them.
  const over = room.h - (rows * h + (rows - 1) * gap * 0.7) * k
  const more = Math.min(over / (rows + 1), 16)
  const step = (h + gap * 0.7) * k + more
  const top = room.y + (over - more * (rows - 1)) / 2 + h * k
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols)
    const here = row < rows - 1 ? cols : n - cols * (rows - 1)
    return {
      x: room.x + room.w / 2 + ((i % cols) - (here - 1) / 2) * (w + gap) * k,
      y: top + row * step,
      k,
    }
  })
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
  const spare = room.y + room.h - (best.ys.at(-1) ?? 0)
  const { rows } = best
  // As much of what is left as can go between the rows without tearing them apart, and never into the corner.
  const { bite } = room
  const clear = (each: number, lift: number): boolean =>
    rows.every((row, r) => {
      const foot = (best.ys[r] ?? 0) + each * r + lift
      return !bite || foot <= room.y + room.h - bite.h || row.w <= room.w - bite.w
    })
  let each = Math.min(spare / (rows.length + 1), 34)
  if (!clear(each, 0)) each = 0
  let lift = (spare - each * (rows.length - 1)) / 2
  while (lift > 0.5 && !clear(each, lift)) lift *= 0.7
  rows.forEach((row, r) => {
    const foot = (best.ys[r] ?? 0) + each * r + lift
    const w = room.bite && foot > room.y + room.h - room.bite.h ? room.w - room.bite.w : room.w
    let x = room.x + (w - row.w) / 2
    for (const i of row.all) {
      const wide = (items[i]?.w ?? 0) * lo
      out[i] = { x: x + wide / 2, y: foot, k: lo }
      x += wide + (room.gap ?? 10) * lo
    }
  })
  return out
}
