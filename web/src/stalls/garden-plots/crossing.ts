// The seedlings on their way (specs/stalls/w04-garden-plots.md §3): out of a tray and into its bed, row by row, from one bed to the
// next at level 5, and a bed that gets up and lies down on another. All of it from how far the result has come.
import { ease, lerp } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { bedBox, holeAt, holesIn, strings, type Grid } from './garden.ts'
import type { Plan } from './plan.ts'
import { planted, seedling, standIn, stands, waiting } from './plants.ts'
import type { Reason } from './reason.ts'
import { holes, lay, ONE, type Bed } from './rounds.ts'
import {
  board,
  clamp01,
  growing,
  math,
  molesIn,
  rowGrid,
  smallBed,
  tagged,
  tick,
  trayAt,
  type Sprite,
} from './scene.ts'
import type { Given } from './show.ts'
import { times } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)

/** The i-th of n leaves the tray at this part of the time, the next ones sooner and sooner after it. */
export const FLY = 0.2
export const leaves = (i: number, n: number): number => (i / Math.max(1, n)) ** 0.62 * (1 - FLY)
/** The place a tray by the fence has: its number at the start of the strip, and its row after that. */
export function byFence(q: Plan, n: number): { readonly sign: Rect; readonly row: Grid } {
  const r = q.strip ?? { x: 0, y: 0, w: 1, h: 1 }
  const w = Math.max(r.h * 1.7, 74 * q.dp)
  const sign = { x: r.x + 7, y: r.y + 7, w, h: r.h - 14 }
  return { sign, row: rowGrid(r, n, sign.x + w + 16, r.x + r.w - 12) }
}
/** What stands still in a scene, in parts: each is only drawn again when its own key is another. */
type Part = readonly [key: string, svg: () => string]
interface Scene {
  readonly still: readonly Part[]
  readonly move: readonly Sprite[]
}
const NOTHING: Scene = { still: [], move: [] }

/** How far everything is, from 0 to 1. */
export interface T {
  /** Each tray's seedlings, on their way to their holes. */
  fill: number[]
  /** Moles come up, or those with no hole sit down. */
  after: number[]
  tick: number[]
  /** Level 5: the seedlings go from one bed on the shelf to the next. */
  deal: number[]
  open: number
  bees: number
  turn: number
  close: number
  rows: number
  lines: number[]
  fence: number
  row: number
}

export function crossings(
  { garden: g, work, end, seed }: Given,
  { first, bedOf, deals }: Reason,
  t: T,
) {
  const [val, fillOf] = [
    (a: readonly number[], i: number): number => a[i] ?? 0,
    (i: number) => t.fill[i] ?? 0,
  ]
  /** Where those with no hole sit: on the grass where their tray was, and later under the board. */
  const seats = (r: Rect, many: number) => {
    // The one at the end has a suitcase at its right.
    const s = standIn(many, r.w - 26, r.h, seed + 77)
    return { ...s, k: Math.min(1.65, Math.sqrt((r.w * r.h) / many) / 66, r.h / 62) }
  }
  const sitting = (
    r: Rect,
    from: readonly (readonly [number, number])[],
    n0: number,
    a: number,
  ): Sprite[] => {
    const many = from.length
    const st = seats(r, many)
    return st.seats.map((s, j) => {
      const [x0, y0] = from[s.i] ?? [0, 0]
      const k = clamp01((a - (j / many) * 0.4) / 0.6)
      const e = ease(k)
      const down = k > 0.75
      return {
        id: String(n0 + s.i),
        look: down ? 'down' : 'wow',
        svg: () => (down ? waiting(n0 + s.i) : seedling(n0 + s.i, 'wow')),
        at: stands(
          lerp(x0, r.x + s.x, e),
          lerp(y0, r.y + s.y, e) - Math.sin(e * Math.PI) * 26,
          st.k,
        ),
      }
    })
  }
  /** One tray and its bed as its seedlings go over. */
  function going(q: Plan, i: number): Scene {
    const n = g.trays[i] ?? 0
    const v = fillOf(i)
    const fenced = work.fence === i
    const s = q.spots[i]
    if (!s) return NOTHING
    const b = fenced ? { rows: 1, cols: n } : bedOf(i)
    const p: Grid = fenced ? byFence(q, n).row : { ...s.plot, ...b }
    const room = holes(b)
    const stand = standIn(n, s.block.tray.w, s.block.tray.h, seed + i)
    const seat = (j: number): readonly [number, number] => {
      if (fenced) {
        const r = byFence(q, n).sign
        return [r.x + r.w / 2, r.y + r.h / 2]
      }
      const { tray, tag } = s.block
      if (tag) return [tray.x + tray.w * (0.2 + 0.6 * ((j * 0.618) % 1)), tray.y + tray.h * 0.3]
      const at = stand.seats.find((o) => o.i === j) ?? { x: 0, y: 0 }
      return [s.block.tray.x + at.x, s.block.tray.y + at.y]
    }
    let [gone, landed] = [0, 0]
    const move: Sprite[] = []
    for (let j = 0; j < Math.min(n, room); j++) {
      const k = clamp01((v - leaves(j, n)) / FLY)
      if (k > 0) gone++
      if (k >= 1) landed++
      else if (k > 0) {
        const [x0, y0] = seat(j)
        const [x1, y1] = holeAt(p, Math.floor(j / b.cols), j % b.cols)
        const lift = 60 + Math.abs(x1 - x0) * 0.12
        move.push({
          id: String(j),
          look: 'glad',
          svg: () => seedling(j, 'glad'),
          at: stands(
            lerp(x0, x1, k),
            lerp(y0, y1, k) - Math.sin(k * Math.PI) * lift,
            lerp(s.block.tag ? 0.5 : stand.k, p.c / 50, k),
            (x1 < x0 ? -1 : 1) * k * 360 * (j % 4 === 3 ? 1 : 0),
          ),
        })
      }
    }
    const a = val(t.after, i)
    const d = room - n
    // The holes go on being there until somebody is in them.
    const held = landed + (d > 0 && a > 0 ? d : 0)
    if (d > 0 && a > 0) move.push(...molesIn(p, n, b, a, seed))
    if (d < 0 && a > 0)
      move.push(
        ...sitting(
          // Where there is only a number, they have all that is under the plot.
          s.block.tag
            ? { ...s.block.tray, w: s.block.math.x + s.block.math.w - s.block.tray.x }
            : s.block.tray,
          Array.from({ length: -d }, (_, j) => seat(room + j)),
          room,
          a,
        ),
      )
    const r = fenced ? byFence(q, n).sign : s.block.sign
    const fade = d < 0 ? clamp01(a * 2.4) : 0
    const pop = val(t.tick, i)
    return {
      still: [
        [
          '',
          () =>
            fenced
              ? smallBed(p) + board(r, n, true)
              : bedBox(p, b.rows, b.cols) +
                (s.block.tag ? '' : board(r, n) + math(s.block.math, times(b))) +
                strings(p, b, q.size, q.off),
        ],
        [
          [landed, held, t.open].join(),
          () => holesIn(p, b.rows, b.cols, (j) => j < held) + growing(p, landed, t.open),
        ],
        [
          [gone, fade].join(),
          () =>
            fenced || fade >= 1
              ? ''
              : s.block.tag
                ? `<g opacity="${f(1 - fade)}">${tagged(s.block.tray, n)}${math(s.block.math, times(b))}</g>`
                : fade > 0
                  ? `<g opacity="${f(1 - fade)}">${trayAt(s.block.tray, n, seed + i, { gone: n })}</g>`
                  : trayAt(s.block.tray, n, seed + i, { gone }),
        ],
        [String(pop), () => tick(r.x + r.w - 2, r.y + 4, 15 * Math.max(1, q.dp * 0.8), pop)],
      ],
      move,
    }
  }

  /** Level 5: the same seedlings, from bed to bed. */
  function dealing(q: Plan): Scene {
    const s = q.spots[0]
    if (!s) return NOTHING
    let j = 0
    while (j < deals.length - 1 && val(t.deal, j + 1) > 0) j++
    const v = val(t.deal, j)
    // The window may have been another shape when they were dug.
    const b = lay(deals[j] ?? ONE, s.plot)
    const last = deals[j - 1]
    const before = last && lay(last, s.plot)
    const p: Grid = { ...s.plot, ...b }
    const stand = standIn(first, s.block.tray.w, s.block.tray.h, seed)
    const seat = (i: number): readonly [number, number] => {
      if (before) return holeAt(s.plot, Math.floor(i / before.cols), i % before.cols)
      const o = stand.seats.find((o) => o.i === i) ?? { x: 0, y: 0 }
      return [s.block.tray.x + o.x, s.block.tray.y + o.y]
    }
    const grow = ease(clamp01(v / 0.3))
    const size = {
      rows: lerp(before?.rows ?? 1, b.rows, grow),
      cols: lerp(before?.cols ?? 1, b.cols, grow),
    }
    const room = holes(b)
    let [gone, landed] = [0, 0]
    const move: Sprite[] = []
    const many = Math.min(first, room)
    for (let i = 0; i < first; i++) {
      const k = before
        ? clamp01((v - 0.12 - (i / first) * 0.4) / 0.44)
        : clamp01((v - leaves(i, first)) / FLY)
      if (i >= many) {
        // Those with no hole stay where they were, until they sit down.
        if (before && val(t.after, 0) === 0)
          move.push({
            id: String(i),
            look: 'wow',
            svg: () => seedling(i, 'wow'),
            at: stands(...seat(i), s.plot.c / 50),
          })
        continue
      }
      if (k > 0) gone++
      if (k >= 1) landed++
      if (k <= 0 && !before) continue
      const [x0, y0] = seat(i)
      const [x1, y1] = holeAt(p, Math.floor(i / b.cols), i % b.cols)
      const up = k > 0 && k < 1
      move.push({
        id: String(i),
        look: up ? 'glad' : '-',
        svg: () => (up ? seedling(i, 'glad') : planted(i)),
        at: stands(
          lerp(x0, x1, ease(k)),
          lerp(y0, y1, ease(k)) - Math.sin(k * Math.PI) * 44,
          before ? s.plot.c / 50 : lerp(stand.k, p.c / 50, k),
        ),
      })
    }
    const whole = landed === many
    // Once all of them are there they are part of the bed.
    if (whole) move.length = 0
    const a = val(t.after, 0)
    const d = room - first
    if (d > 0 && a > 0) move.push(...molesIn(p, first, b, a, seed))
    if (d < 0 && a > 0)
      move.push(
        ...sitting(
          s.block.tray,
          Array.from({ length: -d }, (_, i) => seat(room + i)),
          room,
          a,
        ),
      )
    const held = d > 0 && a > 0 ? room : landed
    const away = d < 0 && a > 0
    return {
      still: [
        [
          [j, size.rows, size.cols].join(),
          () =>
            bedBox(p, size.rows, size.cols) +
            strings(p, b, q.size, q.off, size) +
            board(s.block.sign, first) +
            math(s.block.math, times(b)),
        ],
        [
          [j, size.rows, size.cols, whole, held, t.open].join(),
          () =>
            holesIn(p, size.rows, size.cols, (i) => whole && i < held) +
            (whole ? growing(p, landed, t.open) : ''),
        ],
        [
          [j, gone, away].join(),
          () => (away ? '' : trayAt(s.block.tray, first, seed, { gone: before ? first : gone })),
        ],
      ],
      move,
    }
  }

  /** Level 2: the second bed gets up, turns round and lies down on the first. */
  function turning(q: Plan): Sprite[] {
    const [a, b] = [q.spots[0], q.spots[1]]
    if (!a || !b || t.turn <= 0) return []
    const [ba, bb] = [bedOf(0), bedOf(1)]
    const e = ease(clamp01(t.turn / 0.86))
    const mid = (p: Grid, d: Bed): readonly [number, number] => [
      p.x + (d.cols * p.c) / 2,
      p.y + (d.rows * p.c) / 2,
    ]
    const [[x0, y0], [x1, y1]] = [mid(b.plot, bb), mid(a.plot, ba)]
    const p: Grid = {
      ...bb,
      c: b.plot.c,
      x: (-bb.cols * b.plot.c) / 2,
      y: (-bb.rows * b.plot.c) / 2,
    }
    const up = Math.sin(e * Math.PI)
    // It settles with a bounce.
    const land = clamp01((t.turn - 0.86) / 0.14)
    return [
      {
        id: 'turned',
        look: '-',
        svg: () => bedBox(p, bb.rows, bb.cols) + growing(p, holes(bb)),
        at: stands(
          lerp(x0, x1, e),
          lerp(y0, y1, e) - up * 50 - Math.sin(land * Math.PI) * 7,
          1 + up * 0.08,
          end.kind === 'turned' ? e * 90 : Math.sin(e * Math.PI * 2) * 9,
        ),
      },
    ]
  }

  return { seats, going, dealing, turning }
}
