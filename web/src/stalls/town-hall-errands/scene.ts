// What the festival is made of, before anything moves (specs/stalls/w04-town-hall-errands.md §3): everybody who comes, what they
// come in, everything that is wanted, and who ends up where when the player's number is tried out.
import { bring, wanted, type Holder } from './goods.ts'
import type { Point } from '../../town-games/stage.ts'
import { allOf, cameOf, fullOf, rightOf, type Errand } from './rounds.ts'

/** Where one of them is: in which block, and where in it. */
export interface Seat extends Point {
  readonly block: number
}
export type Block =
  | {
      readonly what: 'holder'
      readonly art: Holder
      readonly w: number
      readonly h: number
      readonly guests: number
      readonly needed: boolean
    }
  /** Some of them on the grass: where something they need isn't, or because they came on foot. */
  | { readonly what: 'loose'; readonly w: number; readonly h: number }
  | { readonly what: 'pig'; readonly w: number; readonly h: number; readonly trough: number }
  /** More than there is room to draw one by one. */
  | { readonly what: 'heap'; readonly w: number; readonly h: number; readonly n: number }
export interface Festival {
  /** How many come at all, how many of those leave again, and how many are there in the end. */
  readonly came: number
  readonly gone: number
  readonly all: number
  /** What they come in and stand in, and where each is there. */
  readonly arrive: readonly Block[]
  readonly from: readonly Seat[]
  /** What there is on the grass once that has come, and where each who stays ends up. */
  readonly blocks: readonly Block[]
  readonly to: readonly Seat[]
}

/** So many standing together, in rows: `most` side by side at most, or just so many where `exact`. */
export function crowd(
  n: number,
  crops: boolean,
  most = 10,
  exact = false,
): { w: number; h: number; spots: Point[] } {
  const [dx, dy, high] = crops ? [29, 23, 30] : [35, 40, 66]
  const wide = Math.max(Math.ceil(Math.sqrt(n * (crops ? 1.6 : 2.2))), Math.min(3, n))
  const cols = Math.max(1, Math.min(n, exact ? most : wide, most))
  const rows = Math.max(1, Math.ceil(n / cols))
  const spots = Array.from({ length: n }, (_, i): Point => {
    const row = Math.floor(i / cols)
    const here = row < rows - 1 ? cols : n - cols * (rows - 1)
    return {
      x: ((i % cols) - (here - 1) / 2) * dx + (here === cols && row % 2 ? dx * 0.2 : 0),
      y: -(rows - 1 - row) * dy,
    }
  })
  return { w: cols * dx + 12, h: high + (rows - 1) * dy, spots }
}

/** How many too many are drawn by themselves. */
const EXTRA = 4
export function festival(e: Errand, n: number): Festival {
  const crops = e.kind === 'crates' || e.kind === 'pies'
  const came = cameOf(e)
  const more = e.then?.op === '+' ? e.then.n : 0
  const gone = e.then?.op === '-' ? e.then.n : 0
  const all = allOf(e)

  // ── how they come ──
  const arrive: Block[] = []
  const from: Seat[] = []
  const stand = (k: number, most?: number): void => {
    const c = crowd(k, crops, most)
    arrive.push({ what: 'loose', w: c.w + 18, h: c.h })
    from.push(...c.spots.map((s) => ({ ...s, block: arrive.length - 1 })))
  }
  if (e.come.way === 'groups')
    for (let i = 0; i < e.come.many; i++) {
      const art = bring(e.come.by, e.come.each)
      arrive.push({ what: 'holder', art, w: art.w, h: art.h, guests: 0, needed: true })
      from.push(...art.seats.map((s) => ({ ...s, block: arrive.length - 1 })))
    }
  else if (e.come.way === 'two') {
    stand(e.come.a)
    stand(e.come.b)
  } else stand(e.come.a, 14)
  if (more) stand(more)

  // ── how it ends ──
  const blocks: Block[] = []
  const to: Seat[] = []
  const [full, need] = [fullOf(e), rightOf(e)]
  const place = (guests: number, needed = true): void => {
    const art = wanted(e.kind, e.size, guests === e.size)
    blocks.push({ what: 'holder', art, w: art.w, h: art.h, guests, needed })
    to.push(...art.seats.slice(0, guests).map((s) => ({ ...s, block: blocks.length - 1 })))
  }
  const loose = (k: number): void => {
    const c = crowd(k, crops, 5)
    blocks.push({ what: 'loose', w: c.w, h: c.h })
    to.push(...c.spots.map((s) => ({ ...s, block: blocks.length - 1 })))
  }
  const pig = (given: number, left: number): void => {
    // In its trough, and beside it.
    const wide = Math.max(2, Math.min(6, Math.ceil(given / 3)))
    const w = wide * 25 + 20
    blocks.push({
      what: 'pig',
      w: w + 104 + (left ? Math.ceil(left / 2) * 26 : 0),
      h: 86,
      trough: w,
    })
    const x = -(blocks.at(-1)?.w ?? 0) / 2
    for (let i = 0; i < given; i++) {
      const row = Math.floor(i / wide)
      to.push({
        block: blocks.length - 1,
        x: x + 104 + 10 + 12.5 + (i % wide) * 25 + (row % 2 ? 6 : 0) - (row > 4 ? 4 : 0),
        y: -13 - row * 13,
      })
    }
    for (let i = 0; i < left; i++)
      to.push({
        block: blocks.length - 1,
        x: x + 104 + w + 20 + Math.floor(i / 2) * 26,
        y: i % 2 ? -14 : 2,
      })
  }
  if (e.ask === 'left') {
    // The pig has what the player's number says, out of the crates where it has to be.
    const given = Math.min(n, all)
    let kept = all - given
    for (let i = 0; i < full; i++) {
      const guests = Math.min(e.size, kept)
      place(guests)
      kept -= guests
    }
    pig(given, kept)
  } else {
    const whole = e.ask === 'all' ? need : full
    const shown = Math.min(n, whole + EXTRA)
    let left = all
    for (let i = 0; i < shown; i++) {
      const guests = Math.min(e.size, left)
      place(guests, i < whole)
      left -= guests
    }
    // Whoever has none stands where it would be.
    for (; left >= (e.ask === 'all' ? 1 : e.size); left -= Math.min(left, e.size))
      loose(Math.min(left, e.size))
    if (e.ask === 'full' && left > 0) pig(left, 0)
    if (n > shown) {
      const k = e.kind === 'plates' ? 0.72 : 1
      blocks.push({ what: 'heap', w: 150 * k, h: 96 * k, n: n - shown })
    }
  }
  return { came, gone, all, arrive, from, blocks, to }
}
