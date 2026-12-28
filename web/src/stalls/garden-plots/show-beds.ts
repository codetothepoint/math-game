// What comes of the beds a player dug (specs/stalls/w04-garden-plots.md §3, GP-10, GP-16, GP-17, GP-19): the seedlings jump into
// them, whoever finds a hole empty comes up in it, whoever finds none sits down, and then the bed is counted row by row.
import { box, word } from '../../town-games/draw.ts'
import { ease, lerp } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import { bee } from './critters.ts'
import { bedBox, holeAt, holesIn, plot, strings, strip, tag, type Grid } from './garden.ts'
import { gridIn, type Plan } from './plan.ts'
import { at, crowd, planted, seedling, standIn, stands, waiting } from './plants.ts'
import { bedsFor, holes, isPrime, missing, ONE, over, type Bed } from './rounds.ts'
import {
  board,
  card,
  cardsOn,
  clamp01,
  drawn,
  fit,
  growing,
  math,
  molesIn,
  rowGrid,
  shelfBoard,
  smallBed,
  tick,
  trayAt,
  type Sprite,
} from './scene.ts'
import { layers, score, troupe, type Given, type Showing } from './show.ts'
import { spare, times } from './words.ts'

const GOOD = '#17703a'
const BAD = '#c23b14'
const f = (v: number): string => String(Math.round(v * 10) / 10)

/** The i-th of n leaves the tray at this part of the time, the next ones sooner and sooner after it. */
const FLY = 0.2
const leaves = (i: number, n: number): number => (i / Math.max(1, n)) ** 0.62 * (1 - FLY)
/** The place a tray by the fence has: its number at the start of the strip, and its row after that. */
export function byFence(q: Plan, n: number): { readonly sign: Rect; readonly row: Grid } {
  const r = q.strip ?? { x: 0, y: 0, w: 1, h: 1 }
  const w = Math.max(r.h * 1.7, 74 * q.dp)
  const sign = { x: r.x + 7, y: r.y + 7, w, h: r.h - 14 }
  return { sign, row: rowGrid(r, n, sign.x + w + 16, r.x + r.w - 12) }
}
/** Squares of one size for one bed or two, with room at the end of each row for how many so far. */
function counted(area: Rect, beds: readonly Bed[], off: number): Grid[] {
  const gap = off * 2
  const n = beds.length
  const fits = (down: boolean): Grid[] => {
    const part = (i: number): Rect =>
      down
        ? { x: area.x, y: area.y + (i * area.h) / n, w: area.w - gap, h: area.h / n }
        : { x: area.x + (i * area.w) / n, y: area.y, w: area.w / n - gap, h: area.h }
    const c = Math.min(...beds.map((b, i) => gridIn(part(i), b, off, 104).c))
    return beds.map((b, i) => gridIn(part(i), b, off, c))
  }
  // Two of them stand whichever way leaves them bigger.
  const [down, across] = [fits(true), fits(false)]
  return (down[0]?.c ?? 0) > (across[0]?.c ?? 0) ? down : across
}

/** What stands still in a scene, in parts: each is only drawn again when its own key is another. */
type Part = readonly [key: string, svg: () => string]
interface Scene {
  readonly still: readonly Part[]
  readonly move: readonly Sprite[]
}
const NOTHING: Scene = { still: [], move: [] }

/** How far everything is, from 0 to 1. */
interface T {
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

export function showBeds(given: Given): Showing {
  const { garden: g, work, end, seed, plan } = given
  const t: T = {
    fill: [],
    after: [],
    tick: [],
    deal: [],
    open: 0,
    bees: 0,
    turn: 0,
    close: 0,
    rows: 0,
    lines: [],
    fence: 0,
    row: 0,
  }
  const shelf = g.job === 'shelf'
  const first = g.trays[0] ?? 0
  const bedOf = (i: number): Bed => work.beds[i] ?? ONE
  // Every plot in four layers, the strip in four, and then what comes over all of them.
  const [SOIL, STRIP, SHELF, MOVE, HERO, COUNTS, WHY, TOP] = [
    0, 12, 16, 17, 18, 20, 21, 22,
  ] as const
  const { put, all } = layers(given, 23)
  const movers = troupe(given, all[MOVE])

  /** Level 5: the beds that are played, one after another. */
  const deals = shelf ? work.shelf.slice(0, end.hero < 0 ? undefined : end.hero + 1) : []
  const lost = missing(g, work)
  /** Whose bed the reason is about: one, or the two that went well. */
  const heroes: readonly number[] = shelf
    ? [0]
    : end.kind === 'fits'
      ? g.trays.map((_, i) => i).filter((i) => i !== work.fence)
      : [end.kind === 'turned' || end.kind === 'twice' ? 0 : end.hero]
  const heroBed = (i: number): Bed =>
    end.kind === 'another' && lost ? lost : shelf ? (deals.at(-1) ?? ONE) : bedOf(i)
  const numberOf = (i: number): number => g.trays[shelf ? 0 : i] ?? 0
  const toFence = g.fence && !end.right && isPrime(numberOf(end.hero)) ? numberOf(end.hero) : null

  // ── the math (GP-10) ──
  const sum = (b: Bed): string => `${times(b)} = ${String(holes(b))}`
  const long = (n: number): string => `${String(n)} = 1 × ${String(n)}`
  const written: readonly (readonly [text: string, ink: string])[] = (() => {
    if (end.kind === 'all' || end.kind === 'another') {
      const found = [
        { rows: 1, cols: first },
        ...bedsFor(first).filter((b) => b !== lost && has(b)),
      ]
      const list = found.map(times)
      if (end.kind === 'another') list.push('? × ?')
      return list.map((s, i): [string, string] => [
        i < list.length - 1 ? `${s},` : s,
        s.startsWith('?') ? BAD : end.right ? GOOD : MADE,
      ])
    }
    if (end.kind === 'turned' || end.kind === 'twice') {
      const [a, b] = [bedOf(0), bedOf(1)]
      return [
        [sum(a), MADE],
        end.kind === 'turned' ? [`${times(a)} = ${times(b)}`, BAD] : [sum(b), BAD],
      ]
    }
    if (end.kind === 'fits') {
      if (g.trays.length === 1) return [[sum(bedOf(0)), GOOD]]
      return g.trays.map((n, i): [string, string] => [
        work.fence === i ? long(n) : g.fence ? `${String(n)} = ${times(bedOf(i))}` : sum(bedOf(i)),
        GOOD,
      ])
    }
    const n = numberOf(end.hero)
    const b = heroBed(end.hero)
    return [
      [sum(b), MADE],
      [spare(n, b), BAD],
      ...(toFence === null ? [] : [[long(toFence), GOOD] as const]),
    ]
  })()
  function has(b: Bed): boolean {
    return work.shelf.some((s) => holes(s) === first && Math.min(s.rows, s.cols) === b.rows)
  }

  // ── in time ──
  const { steps, step, sound } = score(given)
  let now = 0.05
  const hops = (from: number, lasts: number, n: number): void => {
    const many = Math.min(9, n)
    for (let k = 0; k < many; k++)
      sound(from + lasts * (leaves((k * n) / many, n) + FLY * 0.8), [k % 3 === 2 ? 'peg' : 'hop'])
  }
  /** Those that come up, or those that sit down. */
  const miss = (d: number, set: (k: number) => void): void => {
    const lasts = g.trays.length > 1 ? 0.75 : 0.95
    step(now, lasts, set, [d > 0 ? 'pop' : 'patter'])
    if (d > 1) sound(now + 0.22, ['pop'])
    sound(now + 0.5, [d > 0 ? 'hiccup' : 'thump'])
    now += lasts + 0.1
  }
  if (shelf)
    deals.forEach((b, j) => {
      const lasts = j === 0 ? 1.5 : 1.05
      step(now, lasts, (k) => (t.deal[j] = k), ['dig'])
      if (j === 0) hops(now, lasts, first)
      else sound(now + 0.25, ['hop'], ['patter'])
      now += lasts
      const d = over(first, b)
      if (d === 0) {
        step(now, 0.3, (k) => (t.tick[j] = k), ['peg'])
        now += 0.25
      } else miss(d, (k) => (t.after[0] = k))
    })
  else
    g.trays.forEach((n, i) => {
      const lasts = (0.85 + n * 0.042) * ([1, 0.78, 0.6][g.trays.length - 1] ?? 1)
      step(now, lasts, (k) => (t.fill[i] = k))
      hops(now, lasts, n)
      now += lasts
      const d = work.fence === i ? 0 : over(n, bedOf(i))
      if (d !== 0) miss(d, (k) => (t.after[i] = k))
      else if (
        g.trays.length > 1 &&
        !(i === 1 && (end.kind === 'turned' || end.kind === 'twice'))
      ) {
        step(now, 0.3, (k) => (t.tick[i] = k), ['peg'])
        now += 0.15
      }
    })
  if (end.kind === 'turned' || end.kind === 'twice') {
    step(now + 0.1, 1.1, (k) => (t.turn = k), ['creak'])
    sound(now + 1.15, ['thump'], ['wobble'])
    now += 1.4
  }
  if (end.right) {
    now += 0.1
    step(now, 0.7, (k) => (t.open = k), ['bloom', 4], ['bell'])
    step(now + 0.2, 2.6, (k) => (t.bees = k), ['dance'])
    now += 1.05
  } else now += 0.1
  step(now, 0.6, (k) => (t.close = k), ['slide'])
  now += 0.6
  if (end.kind !== 'all' && end.kind !== 'another') {
    const most = Math.max(...heroes.map((i) => heroBed(i).rows))
    step(now, most * 0.17, (k) => (t.rows = k * most))
    for (let r = 0; r < most; r++) sound(now + r * 0.17, ['stone', Math.min(9, r)])
    now += most * 0.17 + 0.1
  }
  written.forEach((_, i) => {
    const last = toFence !== null && i === written.length - 1
    if (last) {
      step(now, 0.6, (k) => (t.fence = k), ['slide'])
      step(now + 0.6, 0.7, (k) => (t.row = k), ['hop'], ['patter'])
      now += 1.35
    }
    step(now, 0.3, (k) => (t.lines[i] = k), ['write'])
    now += end.kind === 'all' ? 0.22 : 0.34
  })

  // ── drawing ──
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
  const whyGrids = (q: Plan): Grid[] => counted(q.why.area, heroes.map(heroBed), q.off)
  /** The board shrinks to its lines, and leaves the rest of its place to those with nowhere to go. */
  function boardIn(q: Plan): { r: Rect; size: number; rest: Rect } {
    const { board: b } = q.why
    const most = Math.min(
      q.shape === 'wide' ? 52 : 46,
      (b.h - (end.kind === 'left' ? 104 : 0)) / (written.length * 1.5 + 0.6),
    )
    const size = Math.min(most, ...written.map(([s]) => fit(s, b.w - 34, 999)))
    const h = size * (written.length * 1.42 + 0.7)
    const under = b.y + h + 16
    const y =
      end.kind === 'left' || end.kind === 'another' || q.shape === 'tall'
        ? b.y
        : b.y + Math.min(60, (b.h - h) * 0.3)
    return {
      r: { ...b, y, h },
      size,
      rest: { x: b.x, y: under, w: b.w, h: Math.max(20, b.y + b.h - under) },
    }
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
            lerp(stand.k, p.c / 50, k),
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
          s.block.tray,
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
                board(r, n) +
                math(s.block.math, times(b)) +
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
    const b = deals[j] ?? ONE
    const before = deals[j - 1]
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

  function drawShelf(q: Plan, seen: number): void {
    put(
      SHELF,
      [shelf, t.deal.length, ...t.tick, ...Object.values(q.shelf)],
      () => {
        if (!shelf) return ''
        const cards = cardsOn(q.shelf)
        const j = t.deal.length - 1
        return (
          shelfBoard(q.shelf) +
          work.shelf
            .map((b, i) => {
              const r = cards[i]
              return r
                ? card(r, b, 0, i === j, val(t.tick, i) >= 1) +
                    tick(r.x + r.w - 6, r.y + 6, 14 * Math.max(1, q.dp * 0.8), val(t.tick, i))
                : ''
            })
            .join('')
        )
      },
      seen,
    )
  }
  function drawStrip(q: Plan): void {
    const r = q.strip
    if (!r) {
      put(STRIP, [], () => '')
      return
    }
    if (shelf) {
      const { sign, row } = byFence(q, first)
      put(
        STRIP,
        [...Object.values(r), t.open],
        () =>
          strip(r) +
          smallBed(row) +
          growing(row, first, t.open) +
          math(sign, times({ rows: 1, cols: first })),
      )
      return
    }
    // The tray that belongs here takes the place of whichever was here.
    const mine = toFence !== null && t.fence > 0
    if (mine) {
      for (const k of [1, 2, 3]) put(STRIP + k, [], () => '', 0)
      const { sign, row } = byFence(q, toFence)
      const from = boardIn(q).r
      const e = ease(t.fence)
      const s = {
        x: lerp(from.x, sign.x, e),
        y: lerp(from.y + from.h, sign.y, e),
        w: lerp(sign.w * 1.6, sign.w, e),
        h: lerp(sign.h * 1.6, sign.h, e),
      }
      put(
        STRIP,
        [e, t.row, ...Object.values(r)],
        () =>
          strip(r) +
          (t.fence >= 1
            ? smallBed(row) +
              holesIn(row, 1, toFence, (i) => i < Math.floor(t.row * toFence)) +
              growing(row, Math.floor(t.row * toFence))
            : '') +
          board(s, toFence, true),
      )
      return
    }
    put(STRIP, ['', ...Object.values(r)], () => strip(r))
    if (work.fence !== null)
      going(q, work.fence).still.forEach(([key, svg], k) => {
        if (k !== 2) put(STRIP + 1 + (k > 2 ? 2 : k), [key, ...Object.values(r)], svg)
      })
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

  /** The bed the reason is about, on its way from its plot to where it is counted. */
  function drawHero(q: Plan): void {
    const z = ease(t.close)
    const grids = z > 0 ? whyGrids(q) : []
    const area = Object.values(q.why.area)
    for (const k of [0, 1]) {
      const [i, p] = [heroes[k], grids[k]]
      const from = i === undefined ? undefined : q.spots[i]?.plot
      if (i === undefined || !p || !from) {
        put(HERO + k, [], () => '', 0)
        continue
      }
      const b = heroBed(i)
      put(
        HERO + k,
        [t.open, ...area],
        () => {
          if (end.kind === 'another') return outline(p)
          const n = numberOf(i)
          return (
            bedBox(p, b.rows, b.cols) +
            holesIn(p, b.rows, b.cols, () => true) +
            growing(p, Math.min(n, holes(b)), t.open) +
            drawn(molesIn(p, n, b, 1, seed)) +
            strings(p, b, q.size, q.off)
          )
        },
        end.kind === 'another' ? z : 1,
      )
      // It is drawn where it ends, and moved there from its plot.
      const c = lerp(from.c, p.c, z) / p.c
      all[HERO + k]?.setAttribute(
        'transform',
        `translate(${f(lerp(from.x, p.x, z) - p.x * c)} ${f(lerp(from.y, p.y, z) - p.y * c)}) scale(${c.toFixed(4)})`,
      )
    }
    // How many so far, at the end of each row.
    put(COUNTS, [t.rows, ...area], () =>
      grids
        .map((p, k) => {
          let s = ''
          for (let r = 0; r < Math.min(p.rows, Math.ceil(t.rows)); r++) {
            const [, y] = holeAt(p, r, 0)
            const size = Math.min(q.size * 1.12, p.c * 0.72)
            const last = r === p.rows - 1
            s += at(
              p.x + p.cols * p.c + size * 1.15 + 6,
              y,
              clamp01(t.rows - r),
              tag(0, 0, String((r + 1) * p.cols), size, last ? (end.right ? GOOD : BAD) : GIVEN),
            )
          }
          return k < heroes.length ? s : ''
        })
        .join(''),
    )
  }
  /** GP-19: the shape of the bed that isn't on the shelf. */
  const outline = (p: Grid): string => {
    const [w, h] = [p.cols * p.c, p.rows * p.c]
    const size = Math.min(h * 0.6, 62, w * 0.3)
    return (
      box(p.x, p.y, w, h, 8, {
        fill: 'rgba(164,106,62,.55)',
        ink: '#fff3da',
        w: 6,
        more: 'stroke-dasharray="16 13"',
      }) + word(p.x + w / 2, p.y + h / 2 + size * 0.36, size, '? × ?', '#fffdf4')
    )
  }
  function drawWhy(q: Plan): void {
    if (t.close <= 0) {
      put(WHY, [], () => '')
      return
    }
    const { r, size, rest } = boardIn(q)
    put(
      WHY,
      [...t.lines, t.close, ...Object.values(r)],
      () => {
        let s =
          box(r.x + 4, r.y + 6, r.w, r.h, 16, { fill: 'rgba(40,30,20,.24)', w: 0 }) +
          box(r.x, r.y, r.w, r.h, 16, { fill: '#fffaf0', ink: '#8a5426', w: 4.5 })
        written.forEach(([text, ink], i) => {
          const k = val(t.lines, i)
          if (k > 0)
            s += `<g opacity="${f(k)}">${sign(r.x + r.w / 2, r.y + size * (1.06 + i * 1.42), text, size, ink)}</g>`
        })
        if (end.kind === 'left') {
          const b = heroBed(end.hero)
          const many = numberOf(end.hero) - holes(b)
          const st = seats(rest, many)
          s += st.seats
            .map((o) => at(rest.x + o.x, rest.y + o.y, st.k, waiting(holes(b) + o.i)))
            .join('')
        }
        if (end.kind === 'another') {
          const st = standIn(first, rest.w, rest.h, seed + 77)
          s += `<g transform="translate(${f(rest.x)} ${f(rest.y)})">${crowd(st, 0, 'wow')}</g>`
        }
        return s
      },
      ease(t.close),
    )
  }
  function drawTop(q: Plan): void {
    const b = t.bees
    if (b <= 0) {
      put(TOP, [], () => '')
      return
    }
    const p = whyGrids(q)[0]
    put(TOP, [b], () =>
      !p
        ? ''
        : [0, 1, 2, 3]
            .map((k) => {
              // In from the side, round about, and down on a flower.
              const at0 = clamp01(b * 1.25 - k * 0.08)
              const e = ease(at0)
              const [fx, fy] = holeAt(p, k % p.rows, (k * 2 + 1) % p.cols)
              const wild = (1 - e) * 1.2
              const x =
                lerp(q.play.x + q.play.w + 60, fx + p.c * 0.1, e) +
                Math.sin(at0 * 17 + k) * 70 * wild
              const y =
                lerp(q.play.y + 40 + k * 60, fy - p.c * 0.55, e) +
                Math.cos(at0 * 21 + k * 2) * 46 * wild
              return at0 <= 0
                ? ''
                : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(-p.c / 56)} ${f(p.c / 56)})">${bee(at0 < 1 ? b * 160 : 0)}</g>`
            })
            .join(''),
    )
  }

  return {
    steps,
    draw() {
      const q = plan()
      const seen = 1 - ease(clamp01(t.close * 1.5))
      const its = shelf ? [dealing(q)] : g.trays.map((_, i) => going(q, i))
      const where = q.spots.flatMap((s) => Object.values(s.plot))
      q.spots.forEach((s, i) => {
        if (!shelf && work.fence === i) return
        const parts = its[i]?.still ?? []
        // The bed that has got up leaves its plot behind.
        const left = !shelf && i === 1 && t.turn > 0
        parts.forEach(([key, svg], k) => {
          put(
            SOIL + i * 4 + k,
            [...where, key, left],
            () =>
              left
                ? k > 0
                  ? ''
                  : plot(s.plot, i) +
                    board(s.block.sign, numberOf(1)) +
                    math(s.block.math, times(bedOf(1)))
                : (k > 0 ? '' : plot(s.plot, i)) + svg(),
            seen,
          )
        })
      })
      drawStrip(q)
      drawShelf(q, seen)
      movers(
        seen > 0
          ? [
              ...its.flatMap(({ move }, i) =>
                move.map((o) => ({ ...o, id: `${String(i)} ${o.id}` })),
              ),
              ...turning(q),
            ]
          : [],
      )
      all[MOVE]?.setAttribute('opacity', seen.toFixed(2))
      drawHero(q)
      drawWhy(q)
      drawTop(q)
    },
  }
}
