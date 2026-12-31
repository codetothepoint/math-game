// Where everything is in Fine Print, for any window (specs/stalls/w09-fine-print.md §6): the street with the house, its windows and
// their price tags. Where the bill's own line of math goes is sheet.ts. All in the drawing's units.
import type { View } from '../../town-games/stage.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { splitOf, type Split } from '../shop/split.ts'
import { stays, tagsOf, type Tag } from './bill.ts'
import { CHIPS, piecesWide } from './chips.ts'
import type { Bill } from './rounds.ts'

export interface Plan extends Split {
  /** What the van stands on, and the house: there the street begins. Beside each other it is the same. */
  readonly base: number
  readonly foot: number
  /** On the ground at the foot of the scene: here the bill adds itself up. */
  readonly strip: Rect
  /** The van is beside the house, or in a row of its own in front of it. */
  readonly beside: boolean
  /** Where the van, its tags and the neighbor are, and where the house is, up to its roof. */
  readonly yard: Rect
  readonly home: Rect
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

export function planOf(view: View, shape: Shape): Plan {
  const split = splitOf(view, shape, {
    col: [0.385, 238, 420],
    // A long bill goes on two lines on a narrow paper, which then has to be as high as they are.
    deep: [0.235, 158, 220],
    under: shape === 'tall',
  })
  const s = split.scene
  const beside = s.w >= 460
  // Over its bar the strip has a flag with a word on it, however low it is.
  const [deep, edge] = s.h < 260 ? [34, 2] : s.h < 340 ? [38, 5] : [46, 5]
  const strip = rect(s.x + 8, s.y + s.h - deep - edge, s.w - 16, deep)
  const base = strip.y - edge
  if (beside) {
    const w = clamp(s.w * 0.325, 150, 290)
    return {
      ...split,
      ...{ base, strip, beside },
      foot: base,
      yard: rect(s.x + 6, s.y + 8, w - 6, base - s.y - 8),
      home: rect(s.x + w, s.y + 5, s.w - w, base - s.y - 5),
    }
  }
  // With no room for a van there are only its tags.
  const row = s.h < 225 ? 27 : clamp(s.h * 0.2, 27, 104)
  return {
    ...split,
    ...{ base, strip, beside },
    foot: base - row - 4,
    yard: rect(s.x + 6, base - row, s.w - 12, row),
    home: rect(s.x, s.y + 4, s.w, base - row - 4 - s.y),
  }
}

// ── the tags ──
/** `bare`: with no room for its label, only the price, which has its color and stands on the bill with its name. */
export interface Hung extends Tag {
  readonly box: Rect
  readonly size: number
  readonly bare: boolean
}
type Said = Pick<Tag, 'label' | 'text'>
export const tagWide = (t: Said, size: number, bare = false): number =>
  bare ? piecesWide(t.text, size) : wide(t.label, size) + piecesWide(t.text, size) + size * 1.2
export const tagHigh = (size: number, bare = false): number => size * (bare ? CHIPS : 1.78)
const GAP = 5
/** Under a window: one under the other, or only the prices side by side. */
interface Set1 {
  readonly w: number
  readonly h: number
  at(x: number, y: number): Hung[]
}
function setOf(tags: readonly Tag[], size: number, bare: boolean): Set1 {
  const wides = tags.map((t) => tagWide(t, size, bare))
  const high = tagHigh(size, bare)
  if (bare) {
    const w = wides.reduce((a, b) => a + b, 0) + 4 * (tags.length - 1)
    return {
      w,
      h: high,
      at(x, y) {
        let left = x - w / 2
        return tags.map((t, i) => {
          const box = rect(left, y, wides[i] ?? 0, high)
          left += box.w + 4
          return { ...t, box, size, bare }
        })
      },
    }
  }
  // All as wide as the widest, so that the prices stand under each other.
  const w = Math.max(0, ...wides)
  return {
    w,
    h: tags.length * high + GAP * (tags.length - 1),
    at: (x, y) =>
      tags.map((t, i) => ({
        ...t,
        ...{ box: rect(x - w / 2, y + i * (high + GAP), w, high), size, bare },
      })),
  }
}

/** A window, or a page of the calendar at level 5. */
export interface Pane {
  readonly kin: 'big' | 'small' | 'year' | 'more'
  /** Which one of its kind, from 0. */
  readonly at: number
  readonly box: Rect
}
interface Stood {
  readonly x: number
  readonly y: number
  readonly k: number
}
export interface Street {
  readonly tags: readonly Hung[]
  readonly panes: readonly Pane[]
  readonly van: Stood | null
  readonly neighbor: Stood | null
  /** The wall of the house, and how high the roof is over it. At level 2 the small windows are in the roof. */
  readonly wall: Rect
  readonly roof: number
  /** Level 5: where the ladder and the bucket for the cleaning are kept, which are drawn where there is room for them. */
  readonly shed: Rect | null
  readonly gear: Rect | null
  /** Level 4: a line round everything that the multiplier is on. */
  readonly all: Rect | null
  /** Level 3: how many windows there are, over them. */
  readonly sign: (Stood & { readonly w: number }) | null
}

const SIZES = [22, 21, 20, 19, 18, 17, 16, 15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12] as const
interface Way {
  readonly size: number
  readonly bare: boolean
  readonly rows: readonly number[]
}
/** The best of the ways to put windows with tags under them in a room: names on the tags, then letters to read, then big windows. */
function bestOf(
  { w, h }: Rect,
  ways: readonly (readonly number[])[],
  sets: readonly (readonly Tag[])[],
  /** How much the upper row is in from either side. */
  lean = 0,
): Way {
  let best: (Way & { good: number }) | null = null
  for (const rows of ways)
    for (const bare of [false, true])
      for (const size of SIZES) {
        const all = sets.map((s) => setOf(s, size, bare))
        const high = h / rows.length - Math.max(...all.map((s) => s.h)) - roomIn(h / rows.length)
        // Where each row has tags of its own, each has to have room for those.
        const spare = Math.min(
          ...rows.map((n, i) => (i ? w : w - 2 * lean) / n - (all[i] ?? all[0] ?? { w: 0 }).w),
        )
        if (spare < (bare ? 3 : 5)) continue
        if (high < (bare ? 17 : 29)) continue
        const good =
          (bare ? 0 : 1000) +
          Math.min(size, 14.5) * 14 +
          Math.min(high, 118) +
          size -
          (spare < 14 ? 40 : 0)
        if (!best || good > best.good) best = { size, bare, rows, good }
      }
  return best ?? { size: 12, bare: true, rows: ways[0] ?? [1] }
}
/** Over a window, between it and its tags, and under those. */
const roomIn = (cell: number): number => (cell < 76 ? 12 : 17)
/** A window with its tags under it, in the middle of its cell. */
function windowIn(
  cell: Rect,
  kin: Pane['kin'],
  at: number,
  tags: readonly Tag[],
  { size, bare }: Way,
  most = 0.82,
): { pane: Pane; tags: Hung[] } {
  const set = setOf(tags, size, bare)
  const ROOM = roomIn(cell.h)
  const over = ROOM > 12 ? 5 : 2
  const high = Math.min(cell.h - set.h - ROOM - (cell.h > 170 ? 10 : 0), (cell.w - 10) * 1.35)
  const w = Math.min(cell.w - (cell.w > 80 ? 26 : 12), high * most)
  const top = cell.y + (cell.h - high - set.h - ROOM) * 0.6 + over
  const x = cell.x + cell.w / 2
  return {
    pane: { kin, at, box: rect(x - w / 2, top, w, high) },
    tags: set.at(x, top + high + ROOM - 8),
  }
}
/** FP-07: new glass with its labor is at most $200 a window, so that is how many windows it is for where the bill doesn't say. */
const paidWindows = ({ sum }: Bill): number =>
  sum.reduce(
    (n, t) => (t.kind !== 'each' && stays(t.part.id) ? Math.ceil(t.part.price / 200) : n),
    1,
  )
const halves = (n: number): number[] => [Math.floor(n / 2), Math.ceil(n / 2)]

export function streetOf(p: Plan, bill: Bill): Street {
  const { scene: s, beside, yard, base } = p
  const tags = tagsOf(bill)
  const of = (place: Tag['place'], at?: number): Tag[] =>
    tags.filter((t) => t.place === place && (at === undefined || t.at === at))
  const count = (place: Tag['place']): number => new Set(of(place).map((t) => t.at)).size
  const hung: Hung[] = []
  const panes: Pane[] = []

  // The multiplier of the whole bill hangs over everything it is on.
  const whole = of('whole')
  const lift = whole.length ? (s.h < 260 ? 19 : 24) : 0
  const home = rect(p.home.x, p.home.y + lift, p.home.w, p.home.h - lift)
  const [big, small] = [count('window'), count('small window')]
  const edge = beside ? 0 : s.w > 340 ? 10 : 0
  const inner = rect(home.x + edge + 2, home.y, home.w - 2 * edge - 4, home.h)
  let roof = clamp(home.h * 0.15, 9, 38)
  let wall = rect(home.x + edge, home.y + roof, home.w - 2 * edge, home.h - roof)
  let room = rect(inner.x, wall.y, inner.w, wall.h)
  let sign: Street['sign'] = null
  let shed: Rect | null = null
  let gear: Rect | null = null
  let size = 12

  if (bill.level === 5) {
    const owed = of('house')
    const years = count('year')
    const [cleaning] = of('year', 0)
    const page = (z: number): number => z * 2.5
    // The house is wide enough for the names of its tags, where the shed can spare it.
    const half = Math.max(inner.w * 0.53, Math.min(setOf(owed, 12, false).w + 10, inner.w * 0.6))
    const left = rect(inner.x, room.y, half, room.h)
    const right = rect(inner.x + half + 5, room.y + 5, inner.w - half - 9, room.h - 5)
    const each = Math.min((right.h - 8) / years, 64)
    const rest = right.h - 8 - each * years
    if (rest > 40) {
      const h = Math.min(rest - 6, right.w * 0.6, 110)
      gear = rect(right.x + right.w * 0.14, right.y + right.h - h - 1, right.w * 0.72, h)
    }
    const fits = (bare: boolean, named: boolean): number | undefined =>
      SIZES.find(
        (z) =>
          cleaning !== undefined &&
          page(z) + 6 + tagWide(cleaning, z, bare) + 10 <= right.w &&
          page(z) + 5 <= each &&
          setOf(owed, z, !named).w + 8 <= left.w,
      )
    const [all, some] = [fits(false, true), fits(true, true)]
    const bare = all === undefined
    size = all ?? some ?? fits(true, false) ?? 12
    const way: Way = { size, bare: bare && some === undefined, rows: [1] }
    const one = windowIn(left, 'big', 0, owed, way, 1.6)
    hung.push(...one.tags)
    // FP-07: as many windows as that much glass and labor is for.
    const n = paidWindows(bill)
    const { x, y, w, h } = one.pane.box
    const col = Math.min(w / n + 7, h * 0.9 + 12)
    for (let i = 0; i < n; i++)
      panes.push({
        ...{ kin: 'big', at: i },
        box: rect(x + w / 2 + (i - n / 2) * col + 6, y, col - 12, h),
      })
    shed = right
    for (let m = 0; m < years; m++) {
      const [tag] = of('year', m)
      if (!tag) continue
      const mid = right.y + 7 + (rest > 40 ? (rest - (gear?.h ?? 0)) * 0.3 : 0) + (m + 0.5) * each
      const high = Math.min(each - 6, page(size) * 1.12, 46)
      const both = high + 7 + tagWide(tag, size, bare)
      const from = right.x + (right.w - both) / 2
      panes.push({ kin: 'year', at: m, box: rect(from, mid - high / 2, high, high) })
      const th = tagHigh(size, bare)
      hung.push({
        ...tag,
        ...{ box: rect(from + high + 7, mid - th / 2, tagWide(tag, size, bare), th), size, bare },
      })
    }
    wall = rect(wall.x, wall.y, inner.x + half - wall.x, wall.h)
  } else if (bill.level === 3) {
    const high = s.h < 260 ? 22 : 30
    room = rect(room.x, room.y + high, room.w, room.h - high)
    const one = of('window')
    // Room for more of them, which have no tags: nobody knows how many.
    const ways = [3, 2, 1].map((n) => [n])
    const way = bestOf(room, ways, [one])
    size = way.size
    const n = way.rows[0] ?? 1
    const col = room.w / n
    for (let i = 0; i < n; i++) {
      const cell = rect(room.x + i * col, room.y, col, room.h)
      const it = windowIn(cell, i ? 'more' : 'big', i, one, way)
      panes.push(it.pane)
      if (i === 0) hung.push(...it.tags)
    }
    sign = {
      ...{ x: room.x + room.w / 2, y: room.y - high / 2 + 3, w: room.w - 22 },
      k: s.h < 260 ? 14 : 17,
    }
  } else if (small) {
    // The small ones are in the roof, over the big ones.
    room = rect(inner.x, home.y + 3, inner.w, home.h - 3)
    const sets = [of('small window', 0), of('window', 0)]
    // The roof leans in: its windows stand a little nearer to each other.
    const lean = room.w < 260 ? 0 : room.w < 380 ? 3 : 10
    const way = bestOf(room, [[small, big]], sets, lean)
    size = way.size
    const up = room.h * 0.485
    roof = room.y + up - home.y
    wall = rect(wall.x, home.y + roof, wall.w, home.h - roof)
    const row = (n: number, kin: 'small' | 'big', y: number, h: number, off: number): void => {
      const col = Math.min((room.w - 2 * off) / n, 190)
      const x0 = room.x + (room.w - col * n) / 2
      for (let i = 0; i < n; i++) {
        const set = of(kin === 'small' ? 'small window' : 'window', i)
        const it = windowIn(rect(x0 + i * col, y, col, h), kin, i, set, way)
        panes.push(it.pane)
        hung.push(...it.tags)
      }
    }
    row(small, 'small', room.y, up - 1, lean)
    row(big, 'big', wall.y + 1, wall.h - 1, 0)
  } else {
    const way = bestOf(room, [[big], halves(big)], [of('window', 0)])
    size = way.size
    let at = 0
    const high = room.h / way.rows.length
    way.rows.forEach((n, r) => {
      const col = Math.min(room.w / n, 230)
      const x0 = room.x + (room.w - col * n) / 2
      for (let i = 0; i < n; i++, at++) {
        const cell = rect(x0 + i * col, room.y + r * high, col, high)
        const it = windowIn(cell, 'big', at, of('window', at), way)
        panes.push(it.pane)
        hung.push(...it.tags)
      }
    })
  }

  // ── the van ──
  const vans = of('van')
  // Its tags have a longer name on them than those of a window, and a room of their own.
  const own = SIZES.find((z) => z <= size && setOf(vans, z, false).w <= yard.w - 4) ?? 12
  const set = setOf(vans, own, false)
  let van: Stood | null = null
  let neighbor: Stood | null = null
  if (beside) {
    const k = Math.min((yard.w - 6) / 178, (yard.h - set.h - lift - 20) / 112, 1.6)
    van = { x: yard.x + 2, y: base - 92 * k, k }
    neighbor = { x: yard.x + 158 * k, y: base + 5, k: k * 0.94 }
    const x = Math.max(yard.x + set.w / 2 + 2, van.x + 62 * k)
    // Over the neighbor's head too, where they reach that far.
    const head = x + set.w / 2 > neighbor.x - 20 * k ? neighbor.y - 114 * neighbor.k : van.y
    hung.push(...set.at(x, Math.min(van.y - 12, head - 5) - set.h))
  } else {
    const [w, h] = [yard.w, yard.h]
    const stack = h >= set.h + 4 && vans.length > 1
    // Side by side they may be too long for their names.
    const row = (z: number, bare: boolean): number =>
      vans.reduce((sum, t) => sum + tagWide(t, z, bare) + 6, -6)
    const z1 = SIZES.find((z) => z <= size && row(z, false) <= w - 4)
    const [z2, bare] = [z1 ?? Math.min(size, 14), z1 === undefined]
    const across = row(z2, bare)
    const k = Math.min(h / 98, 1)
    const need = stack || vans.length === 1 ? set.w : across
    const has = h > 44 && 136 * k + need + 14 <= w
    if (has) van = { x: yard.x, y: base - 93 * k, k }
    let x = yard.x + (has ? 136 * k + 8 : 2)
    if (stack || vans.length === 1) hung.push(...set.at(x + set.w / 2, base - h / 2 - set.h / 2))
    else
      for (const t of vans) {
        const one = setOf([t], z2, bare)
        hung.push(...one.at(x + one.w / 2, base - h / 2 - one.h / 2))
        x += one.w + 6
      }
    const nk = Math.min((h - 2) / 112, 0.9)
    if (h >= 66 && x + need + 50 * nk <= yard.x + w)
      neighbor = { x: Math.max(x + need + 34 * nk, yard.x + w - 60), y: base + 4, k: nk }
  }
  let all: Rect | null = null
  if (whole.length) {
    const size1 = SIZES.find((z) => z <= size && setOf(whole, z, false).w <= s.w - 16) ?? 12
    const th = tagHigh(size1)
    all = rect(s.x + 6, s.y + 5 + th / 2, s.w - 12, base + 1 - s.y - 5 - th / 2)
    hung.push(...setOf(whole, size1, false).at(s.x + s.w / 2, s.y + 5))
  }
  return { tags: hung, panes, van, neighbor, wall, roof, shed, gear, all, sign }
}

// ── level 3's three houses, once it is known how much less each pays ──
export interface Lot {
  readonly wall: Rect
  readonly roof: number
  readonly panes: readonly Rect[]
  /** The middle of what is written under it. */
  readonly x: number
  readonly names: number
  readonly less: number
  /** The room for that. */
  readonly w: number
}
/** So many windows in each row, from the top. */
const FLOORS: Readonly<Record<number, readonly number[]>> = { 2: [2], 5: [2, 3], 9: [3, 3, 3] }
export function lotsOf(p: Plan, windows: readonly number[]): readonly Lot[] {
  const { scene: s } = p
  const cell = (s.w - 16) / windows.length
  const base = p.foot
  const words = Math.min(s.y + s.h - base, 84)
  // Every window is as big as the others, in every house.
  const u = Math.min((cell - 14) / 3.7, (base - s.y - 12) / 5.1, 78)
  return windows.map((n, i) => {
    const floors = FLOORS[n] ?? [n]
    const w = u * (Math.max(...floors) + 0.6)
    const h = u * (1.3 * floors.length + 0.3)
    const x = s.x + 8 + (i + 0.5) * cell
    const wall = rect(x - w / 2, base - h, w, h)
    return {
      wall,
      roof: u * 0.75,
      panes: floors.flatMap((k, r) =>
        Array.from({ length: k }, (_, j) =>
          rect(x + (j - k / 2) * u + u * 0.12, wall.y + u * (0.25 + 1.3 * r), u * 0.76, u),
        ),
      ),
      x,
      w: cell - 6,
      names: base + words * 0.25,
      less: base + words * 0.67,
    }
  })
}
