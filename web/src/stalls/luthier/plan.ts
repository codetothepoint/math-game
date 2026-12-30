// Where everything at the Luthier goes, in any window (specs/stalls/w09-luthier.md §6, specs/stalls/w09-hollow-shops.md HS-06): the
// guitar over the whole width with its slot, the rack under it, and the paper and the big button beside the rack or under it.
// Pieces are as long on the rack as in the slot (LU-40), so the slot is as big as the rack that goes with it lets it be.
import { LEAST, PANEL } from '../../tools/place.ts'
import type { View } from '../../town-games/stage.ts'
import type { Place, Rect, Shape } from '../shop/kind.ts'
import { scriptSize } from '../shop/script.ts'
import { besideTools, bigButtons, cornerOf, splitOf, type Split } from '../shop/split.ts'
import { plateWide } from './draw.ts'
import { CM, worth, type Length } from './lengths.ts'
import { labelOf, sideScript, sizeOn } from './line.ts'
import type { FretRound, LuthierRound, SlotRound, TrayRound } from './rounds.ts'
import { SIGN } from './words.ts'
import { hasCant } from './work.ts'

export const FINGER = 48
const GAP = 10
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

export interface Plan extends Split {
  /** All of the shop's own room but the paper: the guitar goes at its top and the rack at its bottom. */
  readonly bench: Rect
  /** In a wide window the rack is only as wide as the paper leaves it, and as high as this. */
  readonly foot: { readonly w: number; readonly h: number } | null
}
/** The paper's part of a wide window. */
const COL = [0.29, 214, 330] as const
export function planOf(view: View, shape: Shape): Plan {
  const s = splitOf(view, shape, { col: COL, deep: [0.13, 66, 120], low: true })
  if (shape !== 'wide') return { ...s, bench: s.scene, foot: null }
  const { paper, scene, buttons } = s
  // Where the way to the real world is under Learn how, it stands a little into the guitar.
  const under = s.forReal.y > s.board.y + s.board.h / 2
  const y = under ? paper.y - 7.7 : scene.y
  const bench = rect(scene.x, y, paper.x + paper.w - scene.x, scene.y + scene.h - y)
  const h = clamp(bench.h * 0.41, under ? 104 : 106, 158)
  // The big button gives the paper a little of its height.
  const deep = clamp(h * 0.39, FINGER, 62)
  const bottom = bench.y + bench.h
  const c = cornerOf(view)
  const row = rect(paper.x, s.whole.y + c.foot - deep, paper.w, deep)
  const { submit, tools } = besideTools(row, c)
  const big: Place['buttons'] = bigButtons(buttons.learnHow, submit, row)
  return {
    ...s,
    bench,
    foot: { w: paper.x - 10 - bench.x, h },
    paper: { ...rect(paper.x, bottom - h, paper.w, row.y - 8 - bottom + h), tall: false },
    buttons: big,
    tools,
    corner: { ...s.corner, y: submit.y, h: s.corner.y + s.corner.h - submit.y },
  }
}

// ── a slot (levels 1 to 4) ──
/** A piece on the rack: its own place, and what a finger can take it by. Its length is beside it where it has no room on it. */
export interface Cell {
  readonly piece: Rect
  readonly whole: Rect
  readonly inside: boolean
  /** It is on a plate over the piece, where there is no room beside it either. */
  readonly tag: boolean
}
export interface SlotPlan {
  readonly kind: 'slot'
  /** Units to a centimeter. */
  readonly u: number
  readonly neck: Rect
  /** Where the slot starts and ends, the middle of its height, and how high a piece is. */
  readonly x0: number
  readonly x1: number
  readonly y: number
  readonly ph: number
  /** The top of the ruler, and how high it is. */
  readonly ruler: number
  readonly rh: number
  /** What a diamond is cut off by. */
  readonly band: Rect
  /** What stands over the slot with its foot on this height: the lengths of pieces too short for them. */
  readonly flags: number
  /** Whether both ends have their number up on a gold plate. */
  readonly plates: boolean
  /** The room beside the slot, or over it: the lens and what it finds, the squares, or "Can't be done". */
  readonly side: Rect
  readonly rack: Rect
  readonly cells: readonly Cell[]
  readonly size: number
  readonly tray: TrayPlan | null
  readonly cant: Rect | null
  readonly lens: LensPlan
}
export interface LensPlan {
  readonly x: number
  readonly y: number
  readonly r: number
  /** What it finds is said here. */
  readonly note: Rect
}
export interface TrayPlan {
  readonly box: Rect
  /** Units to a centimeter of the squares' sides. */
  readonly v: number
  readonly cells: readonly { readonly x: number; readonly y: number; readonly whole: Rect }[]
  readonly size: number
  readonly beside: boolean
}
const PAD = 10
const BETWEEN = 7
const labelWide = (p: Length, size: number): number => scriptSize(labelOf(p), size).w
const fitsOn = (p: Length, u: number, size: number): boolean => sizeOn(p, worth(p) * u, size) > 0
const cellWide = (p: Length, u: number, size: number, tags: boolean): number => {
  const w = worth(p) * u
  if (tags) return Math.max(FINGER, w, labelWide(p, size) + 9)
  return Math.max(FINGER, fitsOn(p, u, size) ? w : w + 6 + labelWide(p, size))
}
/** Which row each piece goes in, so that all of them have room: null where they don't. The longest finds its place first. */
function rowsFor(cells: readonly number[], rows: number, width: number): number[] | null {
  const all = cells.reduce((sum, w) => sum + w + BETWEEN, 0)
  if (all > rows * (width + BETWEEN) || cells.some((w) => w > width)) return null
  const order = cells.map((_, i) => i).sort((a, b) => (cells[b] ?? 0) - (cells[a] ?? 0))
  const left = Array.from({ length: rows }, () => width + BETWEEN)
  const at = cells.map(() => 0)
  const go = (k: number): boolean => {
    const i = order[k]
    if (i === undefined) return true
    const need = (cells[i] ?? 0) + BETWEEN
    const tried = new Set<number>()
    // The fullest that still has room, so that the rows come out even at the end.
    for (const row of left
      .map((_, r) => r)
      .sort((a, b) => (left[b] ?? 0) - (left[a] ?? 0) || a - b)) {
      const room = left[row] ?? 0
      if (room < need || tried.has(room)) continue
      tried.add(room)
      left[row] = room - need
      at[i] = row
      if (go(k + 1)) return true
      left[row] = room
    }
    return false
  }
  return go(0) ? at : null
}
function shelve(
  pieces: readonly Length[],
  rack: Rect,
  at: readonly number[],
  { u, ph, size, tags }: { u: number; ph: number; size: number; tags: boolean },
): Cell[] {
  const wide = pieces.map((p) => cellWide(p, u, size, tags))
  // The rows in the order their first pieces have on the rack.
  const order = [...new Set(at)]
  const used = order.length
  const pitch = (rack.h - 8) / used
  const cells: (Cell | undefined)[] = pieces.map(() => undefined)
  order.forEach((row, k) => {
    const mine = at.flatMap((r, i) => (r === row ? [i] : []))
    const all = mine.reduce((sum, i) => sum + (wide[i] ?? 0), 0)
    const free = rack.w - 2 * PAD - all
    const between = mine.length > 1 ? clamp(free / (mine.length - 1), BETWEEN, 26) : 0
    const y = rack.y + 4 + pitch * (k + 0.5)
    let x = rack.x + PAD
    for (const i of mine) {
      const p = pieces[i]
      const cell = wide[i] ?? 0
      if (!p) continue
      const w = worth(p) * u
      const inside = fitsOn(p, u, size)
      const taken = inside || tags ? w : w + 6 + labelWide(p, size)
      cells[i] = {
        piece: rect(x + (cell - taken) / 2, y - ph / 2, w, ph),
        whole: rect(x, y - Math.max(FINGER, ph) / 2, cell, Math.max(FINGER, ph)),
        inside,
        tag: !inside && tags,
      }
      x += cell + between
    }
  })
  return cells.filter((c) => c !== undefined)
}
/** The squares in a row, each as big as it is beside the others, and its side under it. */
function trayOf(r: TrayRound, box: Rect): TrayPlan {
  const size = box.h > 130 ? 20 : box.h > 110 ? 17 : 15
  const sides = r.squares.map((s) => (s.root ? Math.sqrt(s.n) : s.n))
  const all = sides.reduce((a, b) => a + b, 0)
  const most = Math.max(...sides)
  // In a low tray each side's length is beside it, and not under it.
  const beside = box.h < 76
  const high = beside ? box.h - 12 : box.h - 17 - size * 1.2
  const width = box.w - 12
  const n = sides.length
  const gap = clamp(((width - FINGER * n) / (n - 1)) * 0.4, 4, 12)
  const least = Math.min(FINGER, (width - gap * (n - 1)) / n)
  const more = r.squares.map((s) => (beside ? scriptSize(sideScript(s), size).w + 5 : 0))
  let v = Math.min(high / most, width / all, 40)
  const need = (): number =>
    sides.reduce((sum, s, i) => sum + Math.max(least, s * v + (more[i] ?? 0)), 0) + gap * (n - 1)
  while (need() > width && v > 4) v -= 0.25
  const between = gap + (width - need()) / (n + 1)
  let x = box.x + 6 + between - gap
  const foot = box.y + 6 + high
  const whole = Math.max(FINGER, box.h - 4)
  const cells = sides.map((s, i) => {
    const name = more[i] ?? 0
    const w = Math.max(least, s * v + name)
    const cell = {
      x: x + (w - name) / 2,
      y: beside ? box.y + box.h / 2 : foot - (s * v) / 2,
      whole: rect(x, box.y + (box.h - whole) / 2, w, whole),
    }
    x += w + between
    return cell
  })
  return { box, v, cells, size, beside }
}
function lensOf(side: Rect, over: boolean): LensPlan {
  // Beside each other: the lens, and what it finds.
  const note = clamp(side.w * 0.36, 86, 120)
  const r = clamp(Math.min(side.h / 2 - 7, (side.w - note - 12) / 2), 24, 66)
  const all = 2 * r + 10 + note
  const x = side.x + (side.w - all) * (over ? 0.8 : 0.5)
  const y = side.y + side.h / 2
  const h = Math.min(side.h - 4, 66)
  return over
    ? { x: x + note + 10 + r, y, r, note: rect(x, y - h / 2, note, h) }
    : { x: x + r, y, r, note: rect(x + 2 * r + 10, y - h / 2, note, h) }
}

export function slotPlan(p: Plan, r: SlotRound | TrayRound): SlotPlan {
  const { bench, foot } = p
  const low = bench.h < 330
  // Half a diamond is as high as a whole one. At level 4 it is cut off by the edge of the neck.
  const diamond = r.kind === 'slot' ? Math.SQRT2 : 0
  const rh = bench.h < 225 ? 19 : low && !foot ? 21 : bench.h > 270 ? 25 : 22
  const bottom = bench.y + bench.h
  const pieces = r.rack
  const needSide = r.kind === 'tray' || hasCant(r)
  // A share of a root is a fraction, which is higher.
  const tall = [...(r.kind === 'slot' ? [r.pearl] : []), ...pieces].some((p) => p.r % CM)
  // What stands over the slot: a length and what it is about, or where there is no root on the rack, a length alone.
  const roomy = tall ? 43 : r.kind === 'tray' ? 31 : 34
  let best: SlotPlan | null = null
  let most = -1

  /** Which row each piece is in at so many units to a centimeter, worked out once: it is the same however high the rows are. */
  let tags = false
  const known = new Map<string, readonly number[] | null>()
  const shared = (
    u: number,
    rows: number,
    size: number,
    width: number,
  ): readonly number[] | null => {
    const key = [u, rows, size].join(' ')
    const was = known.get(key)
    if (was !== undefined) return was
    const wide = pieces.map((q) => cellWide(q, u, size, tags))
    const at = rowsFor(wide, rows, width)
    known.set(key, at)
    return at
  }
  /** `better`: how much better it is than the same slot elsewhere, where the lens has room of its own and pieces are high. */
  const attempt = (
    rack: Rect,
    rows: number,
    strip: number,
    sideW: number,
    better = 1,
    flag = roomy,
  ): void => {
    const neck = rect(bench.x, bench.y, bench.w, rack.y - GAP - bench.y)
    const pitch = (rack.h - 8) / rows
    if (pitch < FINGER) return
    const x0 = neck.x + (neck.w > 500 ? 40 : 22)
    const ruler = neck.y + neck.h - rh - 5
    const high = ruler - neck.y - strip - 4
    const ph = Math.min(pitch - 9, (neck.h - strip) * 0.32, high - flag - 5, 60)
    if (ph < 26) return
    const size = Math.round(clamp(ph * 0.48, 15, foot ? 21 : 26))
    const limits = [
      (neck.x + neck.w - sideW - 8 - x0) / (r.slot + 1),
      // The lowest corner may be behind the ruler, as it is in the drawing.
      diamond ? (high + 10) / diamond : 200,
      150,
    ]
    for (let u = Math.floor(Math.min(...limits)); u >= 9; u--) {
      if (u * better <= most) return
      const at = shared(u, rows, size, rack.w - 2 * PAD)
      if (!at) continue
      const cells = shelve(pieces, rack, at, { u, ph, size, tags })
      const tip = (diamond * u) / 2
      const top = neck.y + strip
      const y = Math.min(
        ruler - ph / 2 - 3,
        Math.max(top + 5 + tip, top + flag + 7 + ph / 2, (top + ruler) / 2),
      )
      const x1 = x0 + r.slot * u
      const side = sideW
        ? rect(neck.x + neck.w - sideW, neck.y + 6, sideW - 8, neck.h - 12)
        : strip >= (needSide ? LOW : 84)
          ? rect(neck.x + 8, neck.y + 6, neck.w - 16, strip - 8)
          : rect(rack.x + 8, rack.y + 4, rack.w - 16, rack.h - 8)
      const tray = r.kind === 'tray' ? trayOf(r, sideW ? side : { ...side, h: side.h }) : null
      const cantW = clamp(side.w * 0.62, 138, 190)
      const cantH = clamp(side.h * 0.42, FINGER, 66)
      const lensSide = side.h < 74 ? rect(rack.x + 8, rack.y + 4, rack.w - 16, rack.h - 8) : side
      most = u * better
      best = {
        kind: 'slot',
        u,
        neck,
        x0,
        x1,
        y,
        ph,
        ruler,
        rh,
        band: rect(neck.x, top, neck.w, ruler + 6 - top),
        flags: y - ph / 2 - 5,
        plates: y - ph / 2 - top > 40 && neck.h > 140,
        side,
        rack,
        cells,
        size,
        tray,
        cant: hasCant(r)
          ? rect(side.x + (side.w - cantW) / 2, side.y + (side.h - cantH) / 2, cantW, cantH)
          : null,
        lens: lensOf(lensSide, !sideW),
      }
      return
    }
  }
  const sideW = clamp(
    bench.w * (r.kind === 'tray' ? 0.36 : 0.28),
    r.kind === 'tray' ? 222 : 164,
    330,
  )
  const LOW = r.kind === 'tray' ? 60 : 53
  const all = (flag: number): void => {
    if (foot) {
      const rack = rect(bench.x, bottom - foot.h, foot.w, foot.h)
      for (let rows = 1; rows <= 3; rows++) attempt(rack, rows, 0, sideW, 1, flag)
    } else {
      // The rack takes the rows that make the slot longest, and what height is left over is shared out.
      for (let rows = 1; rows <= 5; rows++) {
        // What is low and wide enough has the lens and the rest beside the slot, as a wide window does.
        for (const pitch of bench.w > 440 && low ? [49, 56] : []) {
          const h = rows * pitch + 9
          if (h < bench.h * 0.62)
            attempt(rect(bench.x, bottom - h, bench.w, h), rows, 0, sideW, 1.1, flag)
        }
        for (const strip of [needSide ? LOW : 0, 84, 104, 124, 150])
          for (const pitch of [49, 56, 64]) {
            const h = rows * pitch + 9
            if (strip < (needSide ? LOW : 0) || h > bench.h * 0.62) continue
            const better = (strip >= 84 ? 1.08 : 1) * (1 + (strip + pitch * 2) * 0.0006)
            attempt(rect(bench.x, bottom - h, bench.w, h), rows, strip, 0, better, flag)
          }
      }
    }
  }
  all(roomy)
  // In the lowest windows the length alone is over the slot, and what it is about shows while it is held.
  const least = tall ? 30 : 24
  if (!best) all(least)
  if (!best) {
    tags = true
    known.clear()
    all(least)
  }
  if (!best) throw new Error(`no room for ${r.id}`)
  return best
}

// ── a string (level 5) ──
/** How big the words at the mark are, and how wide what is found beside them. */
export const PLATE = 15
const NOTE = 112
export interface FretPlan {
  readonly kind: 'frets'
  readonly neck: Rect
  /** The nut and the bridge, and the fingerboard's top and bottom. */
  readonly x0: number
  readonly x1: number
  readonly top: number
  readonly bottom: number
  /** Where the jumps go before they are made, and how big a card is. */
  readonly places: readonly Rect[]
  readonly w: number
  readonly h: number
  /** The middle of the plate at the mark. */
  readonly plate: number
  readonly rack: Rect
  readonly cards: readonly Rect[]
  readonly lens: LensPlan | null
  readonly note: Rect
}
export function fretPlan(p: Plan, r: FretRound): FretPlan {
  const { bench, foot } = p
  const bottom = bench.y + bench.h
  const n = r.cards.length
  const width = (foot?.w ?? bench.w) - 2 * PAD
  let best: { rows: number; w: number; h: number; rackH: number } | null = null
  for (const rows of [1, 2]) {
    const per = Math.ceil(n / rows)
    const rackH =
      foot?.h ?? clamp(bench.h * (rows === 1 ? 0.3 : 0.44), rows * 52 + 10, rows * 96 + 10)
    const between = width < 230 ? 4 : BETWEEN
    const w = Math.min(108, (width - between * (per - 1)) / per)
    const h = Math.min((rackH - 8) / rows - 7, 92, (bench.h - rackH - GAP) * 0.56 - 8)
    if (w < 62 && rows === 1) continue
    if (!best || w * h > best.w * best.h * 1.15) best = { rows, w, h, rackH }
  }
  if (!best) throw new Error(`no room for ${r.id}`)
  const { rows, w, h, rackH } = best
  const rack = rect(bench.x, bottom - rackH, foot?.w ?? bench.w, rackH)
  const per = Math.ceil(n / rows)
  const cards = r.cards.map((_, i): Rect => {
    const row = Math.floor(i / per)
    const mine = Math.min(per, n - row * per)
    const between = mine > 1 ? clamp((width - mine * w) / (mine - 1), 4, 18) : 0
    const all = mine * w + (mine - 1) * between
    const pitch = (rackH - 8) / rows
    return rect(
      rack.x + PAD + (width - all) / 2 + (i - row * per) * (w + between),
      rack.y + 4 + pitch * (row + 0.5) - h / 2,
      w,
      h,
    )
  })
  const neck = rect(bench.x, bench.y, bench.w, rack.y - GAP - bench.y)
  const x0 = neck.x + (neck.w > 700 ? 84 : neck.w > 500 ? 52 : 34)
  const x1 = neck.x + neck.w - (neck.w > 700 ? 56 : neck.w > 500 ? 30 : 20)
  const up = h + 14
  const under = 28
  const low = foot ? 0 : clamp(neck.h - up - under - 40, 0, 118)
  const lens1 = low >= 66
  const band = Math.min(neck.h - up - under - (lens1 ? low : 0), 76)
  const spare = Math.max(0, neck.h - up - under - band - (lens1 ? low : 0))
  const top = neck.y + up + spare * 0.5
  const across = r.jumps * w + (r.jumps - 1) * 8
  const start = foot ? x0 : neck.x + (neck.w - across) / 2
  const places = Array.from({ length: r.jumps }, (_, i) =>
    rect(start + i * (w + 8), neck.y + 7, w, h),
  )
  const plate = top + band + 15
  const goal = x0 + (x1 - x0) * (r.goal === 'half' ? 0.5 : 0.75)
  const left = !foot && r.goal === 'quarter'
  let lens: LensPlan | null = null
  if (foot) {
    const from = goal + 60
    const area = rect(from, neck.y + 6, neck.x + neck.w - 8 - from, neck.h - 12)
    lens = area.w >= 160 ? lensOf(area, false) : null
  } else if (lens1)
    lens = lensOf(
      rect(neck.x + 10, plate + 14, neck.w - 20, neck.y + neck.h - 4 - plate - 14),
      !left,
    )
  // Where there is no room for a lens, what it would find is right beside the mark's plate.
  const half = plateWide(SIGN.mark(r), PLATE) / 2
  const mid = clamp(goal, neck.x + half + 5, neck.x + neck.w - half - 5)
  const note =
    lens?.note ??
    rect(
      r.goal === 'half'
        ? Math.min(mid + half + 5, neck.x + neck.w - NOTE - 2)
        : Math.max(mid - half - 5 - NOTE, neck.x + 2),
      plate - 14,
      NOTE,
      28,
    )
  return {
    kind: 'frets',
    neck,
    x0,
    x1,
    top,
    bottom: top + band,
    places,
    w,
    h,
    plate,
    rack,
    cards,
    lens,
    note,
  }
}

// ── beside an open tool (LU-43) ──
/** Only what there is to read: every length on the rack or every jump, and every square. */
export interface ReadPlan {
  readonly kind: 'reads'
  readonly rack: Rect
  /** By piece or card, and by square. */
  readonly pieces: readonly Rect[]
  readonly squares: readonly Rect[]
  readonly size: number
}
export type Where = SlotPlan | FretPlan | ReadPlan
export const whereOf = (p: Plan, r: LuthierRound): SlotPlan | FretPlan =>
  r.kind === 'frets' ? fretPlan(p, r) : slotPlan(p, r)

export interface Laid {
  readonly plan: Plan
  readonly where: Where
  /** Where a tool's panel opens. */
  readonly room: Rect
}
/** What is left clear beside its panel. */
const CLEAR = 8
/** It lies over the guitar only where it is so high there. */
const HIGH = 236
/** The rack with the slot over it has room in so much, and the lengths alone, one under the other, in so much width. */
const PLAYS = [260, 225] as const
const NARROW = 104
/** The least height of the paper then, and of the rack under the panel in a window held upright. */
const PAPER = 56
const RACK = 56

/** `open`: a tool is, and what is on the bench makes way for it. */
export function laidOut(view: View, shape: Shape, r: LuthierRound, open: boolean): Laid {
  const plan = planOf(view, shape)
  const where = whereOf(plan, r)
  const { dp } = view
  const neck = clearOf(where)
  if (!open || (neck.w >= PANEL.w * dp && neck.h >= HIGH * dp)) return { plan, where, room: neck }
  const [least, most] = [LEAST.w * dp + CLEAR, PANEL.w * dp + CLEAR]
  const { bench, foot, paper, buttons } = plan
  if (foot) {
    const { scene, paper: column } = splitOf(view, shape, { col: COL })
    const beside = { ...paper, y: column.y, h: buttons.submit.y - 8 - column.y, tall: true }
    const left = rect(bench.x, bench.y, scene.w - most, bench.h)
    const aside: Plan = { ...plan, bench: left, foot: null, paper: beside }
    const plays = left.w >= PLAYS[0] && left.h >= PLAYS[1] ? maybe(aside, r) : null
    if (plays) return { plan: aside, where: plays, room: scene }
    if (scene.w - least >= NARROW) {
      const w = Math.max(NARROW, scene.w - most)
      return {
        plan: aside,
        where: readPlan(rect(bench.x, scene.y, w, scene.h), r),
        room: rect(bench.x + w + CLEAR, scene.y, scene.w - w - CLEAR, scene.h),
      }
    }
    // The panel has all of the guitar's place, and the lengths are over the paper.
    const h = clamp(beside.h * 0.4, 44, PAPER)
    const list = { ...beside, h: beside.h - h - CLEAR }
    return {
      plan: { ...plan, paper: { ...beside, y: list.y + list.h + CLEAR, h, tall: false } },
      where: readPlan(list, r),
      room: scene,
    }
  }
  if (bench.w - most >= NARROW) {
    const w = bench.w - most
    return {
      plan,
      where: readPlan(rect(bench.x, bench.y, w, bench.h), r),
      room: rect(bench.x + w + CLEAR, bench.y, most - CLEAR, bench.h),
    }
  }
  if (bench.w - least >= NARROW && bench.h < 2 * RACK + LEAST.h * dp) {
    const w = bench.w - least
    return {
      plan,
      where: readPlan(rect(bench.x, bench.y, w, bench.h), r),
      room: rect(bench.x + w + CLEAR, bench.y, least - CLEAR, bench.h),
    }
  }
  // Under the panel, which gives some of its height in a low window, and so does the paper.
  const spare = clamp(LEAST.h * dp + CLEAR + RACK - bench.h, 0, Math.max(0, paper.h - PAPER))
  const all = bench.h + spare
  const high = clamp(all - CLEAR - 2 * RACK, LEAST.h * dp, PANEL.h * dp)
  const y = bench.y + high + CLEAR
  return {
    plan: { ...plan, paper: { ...paper, y: paper.y + spare, h: paper.h - spare } },
    where: readPlan(rect(bench.x, y, bench.w, bench.y + all - y), r),
    room: rect(bench.x, bench.y, bench.w, high),
  }
}
function maybe(p: Plan, r: LuthierRound): Where | null {
  try {
    const where = whereOf(p, r)
    return where.kind === 'frets' || where.u >= 24 ? where : null
  } catch {
    return null
  }
}
/** The guitar without the squares that lie on it: they are to be read. */
function clearOf(a: SlotPlan | FretPlan): Rect {
  const { neck } = a
  if (a.kind === 'frets' || !a.tray) return neck
  const { box } = a.tray
  if (box.x > a.x1) return { ...neck, w: box.x - 8 - neck.x }
  const y = box.y + box.h + 8
  return { ...neck, y, h: neck.y + neck.h - y }
}
function readPlan(rack: Rect, r: LuthierRound): ReadPlan {
  const squares = r.kind === 'tray' ? r.squares.length : 0
  const many = squares + (r.kind === 'frets' ? r.cards.length : r.rack.length)
  const [pad, gap] = [rack.h < 90 ? 5 : 7, rack.h < 90 ? 4 : 6]
  let best: { cols: number; w: number; h: number; as: number } | null = null
  for (let cols = 1; cols <= many; cols++) {
    const rows = Math.ceil(many / cols)
    const w = Math.min(150, (rack.w - 2 * pad - (cols - 1) * gap) / cols)
    const h = Math.min(58, (rack.h - 2 * pad - (rows - 1) * gap) / rows)
    // A length is about twice as wide as it is high.
    const as = Math.min(w, h * 2.1)
    if (h > 0 && (!best || as > best.as + 1)) best = { cols, w, h, as }
  }
  if (!best) throw new Error(`no room for ${r.id}`)
  const { cols, w, h } = best
  const rows = Math.ceil(many / cols)
  const [across, down] = [
    Math.min(18, (rack.w - 2 * pad - cols * w) / Math.max(1, cols - 1)),
    Math.min(18, (rack.h - 2 * pad - rows * h) / Math.max(1, rows - 1)),
  ]
  const top = rack.y + (rack.h - rows * h - (rows - 1) * down) / 2
  const all = Array.from({ length: many }, (_, i) => {
    const row = Math.floor(i / cols)
    const mine = Math.min(cols, many - row * cols)
    const x = rack.x + (rack.w - mine * w - (mine - 1) * across) / 2
    return rect(x + (i % cols) * (w + across), top + row * (h + down), w, h)
  })
  return {
    kind: 'reads',
    rack,
    squares: all.slice(0, squares),
    pieces: all.slice(squares),
    size: clamp(h * 0.48, 13, 22),
  }
}
