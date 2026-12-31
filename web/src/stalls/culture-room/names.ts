// Where the numbers go on the glass (specs/stalls/w09-culture-room.md CR-36, CR-37, CR-40, CR-47): beside what they belong to,
// clear of each other and of the curves, in windows where the notches are closer together than the numbers are wide. One that
// has no clear place is left out, but for what a night came to.
import type { Point } from '../../town-games/stage.ts'
import { armOf, richWords, sideOf, wide } from './draw.ts'
import { cells, cultureOf, doubled, halvings, judge, reading, type Setting } from './growth.ts'
import type { Glass } from './plan.ts'
import type { Night } from './rounds.ts'
import { SIGN } from './words.ts'

export type Spot = readonly [x: number, y: number, w: number, h: number]
export const clash = (a: Spot, b: Spot, gap = 0): boolean =>
  a[0] < b[0] + b[2] + gap && b[0] < a[0] + a[2] + gap && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]
/** A number in its place. `stem`: it stands so high over its dot that a thin line joins the two. */
export interface Named {
  readonly words: string
  readonly size: number
  readonly spot: Spot
  readonly stem: Spot | null
}
/** Numbers this near each other read as one. */
const GAP = 4

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const round = ({ x, y }: Point, r: number): Spot => [x - r, y - r, 2 * r, 2 * r]
/** How far a spot's edge is from a dot, and how far its middle is. */
const far = ([x, y, w, h]: Spot, p: Point): number =>
  Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - p.y, 0, p.y - y - h))
const off = ([x, y, w, h]: Spot, p: Point): number => Math.hypot(x + w / 2 - p.x, y + h / 2 - p.y)
/** CR-47: a number is nearer its own dot than any other, by this much, from its edge and from its middle. */
const NEARER = 1
export const belongs = (spot: Spot, own: Point, dots: readonly Point[], by = 0): boolean =>
  dots.every((d) => far(spot, d) > far(spot, own) + by && off(spot, d) > off(spot, own) + by)

/** As high as a number is drawn, of its size. */
const INKED = 0.76

/** Where to try, from the dot to the upper left corner of so much room. */
type Try = (w: number, h: number) => readonly [dx: number, dy: number]
const TRY = {
  over: (w, h) => [-w / 2, -9 - h],
  overLeft: (w, h) => [2 - w, -9 - h],
  high: (w, h) => [-w / 2, -22 - h],
  highLeft: (w, h) => [4 - w, -22 - h],
  highRight: (_, h) => [-4, -22 - h],
  higher: (w, h) => [-w / 2, -35 - h],
  highest: (w, h) => [-w / 2, -48 - h],
  higherRight: (_, h) => [-4, -35 - h],
  highestRight: (_, h) => [-4, -48 - h],
  most: (_, h) => [-4, -61 - h],
  under: (w) => [-w / 2, 8],
  upLeft: (w, h) => [-12 - w, -8 - h * 0.8],
  left: (w, h) => [-14 - w, -h / 2],
  upRight: (_, h) => [11, -8 - h * 0.8],
  right: (_, h) => [14, -h / 2],
  downRight: (_, h) => [9, 9 - h / 2],
  low: () => [11, 2],
  lower: () => [8, 4],
  lowLeft: (w) => [-11 - w, 1],
  beside: (_, h) => [9, -h / 2 - 3],
} as const satisfies Readonly<Record<string, Try>>
const STEMS: readonly Try[] = [
  TRY.high,
  TRY.highLeft,
  TRY.highRight,
  TRY.higher,
  TRY.highest,
  TRY.higherRight,
  TRY.highestRight,
  TRY.most,
]

interface Rules {
  /** What is in the way, and what is only in the way of the letters and not of a gap beside them. */
  readonly taken: readonly Spot[]
  readonly lines?: readonly Spot[]
  /** Every other dot, which a number may not seem to belong to. */
  readonly dots?: readonly Point[]
  /** Nor does it, where a thin line joins it to its own. */
  readonly loose?: boolean
}
export function name(
  g: Glass,
  at: Point,
  words: string,
  size: number,
  tries: readonly Try[],
  { taken, lines = [], dots = [], loose = false }: Rules,
): Named | null {
  const [w, h] = [wide(words, size), size * INKED]
  // One by the upright line keeps clear of it, or, where that puts it too near the next dot, stands on it.
  const across = (way: Try, w1: number, h1: number): [Try, number][] => {
    const x = at.x + way(w1, h1)[0]
    if (x >= g.left + 4) return [[way, x]]
    return at.x < g.left + 1
      ? [
          [way, g.left + 4],
          [way, at.x - w1 / 2],
        ]
      : [[way, g.left + 4]]
  }
  const side = sideOf(g)
  for (const [way, x] of tries.flatMap((t) => across(t, w, h))) {
    const [, dy] = way(w, h)
    const spot: Spot = [x, at.y + dy, w, h]
    if (
      clash(spot, round(at, 5)) ||
      (!(loose && STEMS.includes(way)) && !belongs(spot, at, dots, NEARER))
    )
      continue
    if (x + w > g.box.x + g.box.w - 4 || spot[1] < g.box.y + 4 || spot[1] + h > g.axis - 1) continue
    if (x < g.left && side.some((t) => clash(t.spot, spot, GAP))) continue
    if (taken.some((t) => clash(t, spot, GAP)) || lines.some((t) => clash(t, spot))) continue
    let stem: Spot | null = null
    if (STEMS.includes(way)) {
      const foot = spot[1] + h + 1
      stem = [at.x - 0.5, foot, 1, at.y - 5 - foot]
      const it = stem
      if (taken.some((t) => clash(t, it, 1))) continue
    }
    return { words, size, spot, stem }
  }
  return null
}
const spotsOf = (n: Named | null): Spot[] => (n ? [n.spot, ...(n.stem ? [n.stem] : [])] : [])

/** The bracket, with the thickness of its line. */
export const bracketSpot = (g: Glass, n: Night): Spot => {
  const half = armOf(g) * 1.05 + 2.1
  return [g.x(n.dueAt) - half, g.y((n.need * 9) / 8) - 2, 2 * half, (n.need / 4) * g.u + 4]
}
/** The words on the hatching (CR-01), which make way for what a night came to. */
export const richSpot = (g: Glass): Spot => [g.left + 6, g.y(g.max) + 7, wide(richWords(g), 14), 12]
/** What is on the glass before anybody has done anything. */
const stillOf = (g: Glass, n: Night): Spot[] => [bracketSpot(g, n), richSpot(g)]
/** A line as spots, near enough together that no number slips between them. */
export function along(points: readonly Point[]): Spot[] {
  const out: Spot[] = []
  points.forEach((b, i) => {
    const a = points[i - 1] ?? b
    const many = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5))
    for (let k = 1; k <= many; k++)
      out.push(round({ x: a.x + ((b.x - a.x) * k) / many, y: a.y + ((b.y - a.y) * k) / many }, 1.5))
  })
  return out
}

// ── yesterday (CR-36) ──
export interface Yesterday {
  readonly dots: readonly Point[]
  readonly numbers: readonly (Named | null)[]
  readonly title: Named | null
  /** All of it that a mark's number keeps clear of. */
  readonly spots: readonly Spot[]
}
/** A glass is one round's in one window, and where these go is asked for with every step of a finger. */
const known = new WeakMap<Glass, Yesterday | null>()
export function yesterdayOf(g: Glass, n: Night): Yesterday | null {
  const was = known.get(g)
  if (was !== undefined) return was
  const all = bestOf(g, n)
  known.set(g, all)
  return all
}
function bestOf(g: Glass, n: Night): Yesterday | null {
  // Clear of where the marks go that halve back from what is needed, and of the words on the hatching, or, on the lowest
  // glass, in their place. From the last back, as with marks and readings: an earlier one is lower, and has the open side to
  // its left. On the narrowest, from the first.
  const [bracket, words] = [bracketSpot(g, n), richSpot(g)]
  const marks = halvedBack(g, n).map((m) => round(m, 7))
  // In the narrowest windows they may not all find one of their own; then a thin line is enough to say which dot a number is.
  for (const loose of [false, true]) {
    let best: { all: Yesterday; cost: number } | null = null
    const kinds: readonly (readonly [still: readonly Spot[], cost: number])[] = [
      [[bracket, words, ...marks], 0],
      [[bracket, ...marks], 2],
      [[bracket, words], 50],
      [[bracket], 52],
    ]
    for (const [still, more] of kinds)
      for (const order of ORDERS) {
        const all = placeYesterday(g, n, still, order, loose)
        if (!all) return null
        // A stem on the upright line can't be seen.
        const cost = [...all.numbers, all.title].reduce(
          (sum, it, i) => sum + (it ? (it.stem ? (i ? 1 : 4) : 0) : 100),
          more,
        )
        if (!best || cost < best.cost) best = { all, cost }
      }
    if (loose || (best && best.cost < 100)) return best?.all ?? null
  }
  return null
}
/** The marks of someone who halves back from the bracket (CR-03). */
function halvedBack(g: Glass, n: Night): Point[] {
  const { double } = cultureOf(n, 0)
  return Array.from({ length: Math.floor(n.dueAt / double) }, (_, k) => ({
    x: g.x(n.dueAt - (k + 1) * double),
    y: g.y(n.need / 2 ** (k + 1)),
  }))
}
/** The gold dot at what is needed. */
const goldOf = (g: Glass, n: Night): Point => ({ x: g.x(n.dueAt), y: g.y(n.need) })
/** From the last back; from the first; and every other one before the ones between, which then stand higher. */
const ORDERS: readonly ((many: number) => number[])[] = [
  (many) => Array.from({ length: many }, (_, i) => many - 1 - i),
  (many) => Array.from({ length: many }, (_, i) => i),
  (many) => [0, 1].flatMap((odd) => ORDERS[0]?.(many).filter((i) => i % 2 === odd) ?? []),
  (many) => [1, 0].flatMap((odd) => ORDERS[0]?.(many).filter((i) => i % 2 === odd) ?? []),
]
function placeYesterday(
  g: Glass,
  n: Night,
  still: readonly Spot[],
  order: (many: number) => number[],
  loose: boolean,
): Yesterday | null {
  const { yesterday: y } = n
  if (!y) return null
  const dots = y.readings.map((v, i): Point => ({ x: g.x(y.from + i), y: g.y(v) }))
  const taken: Spot[] = [...still]
  const lines = along(dots)
  const numbers = y.readings.map((): Named | null => null)
  order(dots.length).forEach((i) => {
    const at = dots[i]
    if (!at) return
    const rest = dots.filter((d) => d !== at)
    const others = [...rest, goldOf(g, n)]
    const found = name(
      g,
      at,
      String(y.readings[i]),
      g.size,
      [TRY.over, TRY.overLeft, TRY.under, TRY.low, TRY.upLeft, TRY.upRight, ...STEMS],
      { taken: [...taken, ...rest.map((d) => round(d, 3))], lines, dots: others, loose },
    )
    taken.push(...spotsOf(found))
    numbers[i] = found
  })
  const last = dots.at(-1) ?? { x: 0, y: 0 }
  const beside: readonly Try[] = [
    (_, h) => [11, -1 - h / 2],
    (_, h) => [13, 4 - h / 2],
    TRY.low,
    TRY.upRight,
    (w) => [-w / 2, 9],
    (w, h) => [-w - 6, -24 - h],
    (w) => [8 - w, 10],
    (w, h) => [12 - w, -25 - h],
    (w, h) => [12 - w, -38 - h],
    (w, h) => [-w / 2, -38 - h],
    (w, h) => [-w - 6, -38 - h],
    (w, h) => [12 - w, -51 - h],
  ]
  // Clear of the upright gold line, or, where there is no such place, over it.
  const due: Spot = [g.right - 2, g.top, 4, g.axis - g.top]
  const titled = (more: readonly Spot[]): Named | null =>
    name(g, last, SIGN.yesterday, g.size, beside, { taken: [...taken, ...more], lines })
  const title = titled([due]) ?? titled([])
  return {
    dots,
    numbers,
    title,
    spots: [...taken, ...spotsOf(title), ...dots.map((d) => round(d, 5))],
  }
}

// ── the player's marks (CR-40) ──
export interface Marked extends Point {
  readonly i: number
  readonly words: string
  /** One that is held has its number over the finger. */
  readonly held: boolean
}
/** `lines`: each flask's dotted line. `others`: what the last try came to. */
export function marksOf(
  g: Glass,
  n: Night,
  marks: readonly Marked[],
  lines: readonly (readonly Point[])[],
  others: readonly Spot[] = [],
): (Named | null)[] {
  const taken: Spot[] = [
    ...others,
    ...stillOf(g, n),
    ...(yesterdayOf(g, n)?.spots ?? []),
    ...marks.map((m) => round(m, 7)),
  ]
  const two = n.cultures.length > 1
  const before = yesterdayOf(g, n)?.dots ?? []
  // One of yesterday's dots that a mark touches is in the same place.
  const dotsBut = (m: Marked): Point[] => [
    ...marks.filter((o) => o !== m),
    ...before.filter((d) => Math.hypot(d.x - m.x, d.y - m.y) > 12),
    goldOf(g, n),
  ]
  // From the latest back: an earlier one is lower, and has the open side to its left.
  const found = new Map<Marked, Named | null>()
  for (const m of marks.toSorted((a, b) => b.x - a.x)) if (!m.held) found.set(m, placeOf(m))
  return marks.map((m) => found.get(m) ?? null)
  function placeOf(m: Marked): Named | null {
    const it = name(
      g,
      m,
      m.words,
      g.size + 1,
      [
        TRY.upLeft,
        (w, h) => [-w / 2, -13 - h],
        TRY.left,
        TRY.upRight,
        TRY.right,
        TRY.low,
        TRY.lower,
        TRY.lowLeft,
        (w) => [-w / 2, 10],
        TRY.beside,
        ...STEMS,
      ],
      {
        taken: taken.filter((t) => !(t[0] === m.x - 7 && t[1] === m.y - 7)),
        dots: dotsBut(m),
        ...(two ? { lines: lines.flatMap(along) } : {}),
      },
    )
    taken.push(...spotsOf(it))
    return it
  }
}

// ── the readings (CR-47) ──
export interface End extends Named {
  /** Whose it is, or null where both came to the same. */
  readonly i: number | null
  /** A thin line to its dot, where another dot is nearer. */
  readonly tie: readonly [Point, Point] | null
}
export interface Readings {
  readonly ends: readonly End[]
  /** To each flask, the number at each notch that has one. */
  readonly numbers: readonly ReadonlyMap<number, Named>[]
}
/** A curve on the glass, as points, up to when they are due. */
function curveOf(g: Glass, n: Night, i: number, set: Setting, how: typeof cells): Point[] {
  const from = set.at[i] ?? 0
  const many = Math.max(1, (n.dueAt - from) * 6)
  return Array.from({ length: many + 1 }, (_, k) => {
    const t = from + ((n.dueAt - from) * k) / many
    return { x: g.x(t), y: g.y(how(n, i, set, t)) }
  }).filter((p) => p.y >= g.top - 6)
}
interface Last extends Point {
  readonly i: number | null
  readonly words: string
}
const BIG = 21
interface EndRules {
  /** The curves, every dot that is not faint, and what else a number has to be clear of. */
  readonly lines: readonly Spot[]
  readonly dots: readonly Point[]
  readonly taken?: readonly Spot[]
  /** From the size it would have to the least. */
  readonly sizes?: readonly number[]
}
function endsOf(
  g: Glass,
  n: Night,
  all: readonly Last[],
  { lines, dots, taken = [], sizes = [BIG, 18, 16] }: EndRules,
): End[] {
  const edge = g.box.x + g.box.w - 5
  const [top, foot] = [g.y((n.need * 9) / 8), g.y((n.need * 7) / 8)]
  const made = (e: Last, x: number, y: number, size: number): End => ({
    i: e.i,
    words: e.words,
    size,
    spot: [x, y, wide(e.words, size), size],
    stem: null,
    tie: null,
  })
  /** It is always there, so where no place is nearest its own dot a line says whose it is. */
  const tied = (e: Last, end: End): End => {
    const others = dots.filter((d) => d.x !== e.x || d.y !== e.y)
    if (belongs(end.spot, e, others)) return end
    const [x, y, w, h] = end.spot
    const from = { x: clamp(e.x, x + 2, x + w - 2), y: clamp(e.y, y + 1, y + h - 1) }
    return { ...end, tie: [from, { x: e.x, y: e.y }] }
  }
  const [a, b] = all
  if (!a) return []
  const bracket = bracketSpot(g, n)
  const hard = [bracket, ...taken]
  const [big = BIG] = sizes
  // As far to the right of it as the bracket's own edge, and clear of that.
  const beside = Math.ceil(bracket[2] / 2 + GAP + 0.1)
  const over = (e: Last, size: number): number =>
    (e.y > top - 6 && e.y < foot + 6 ? top - 4 : e.y - 8) - size - 3
  // Every way to put one, and what it costs: smaller, further off, over a curve, or nearer another dot.
  const ways = (e: Last): { end: End; cost: number }[] => {
    const out: { end: End; cost: number }[] = []
    const others = dots.filter((d) => d.x !== e.x || d.y !== e.y)
    for (const size of sizes) {
      const w = wide(e.words, size)
      const small = (big - size) * 2
      const add = (x: number, y: number, cost: number, low = g.axis): void => {
        if (x < g.left + 3 || x + w > edge || y < g.box.y + 3 || y + size > low) return
        const end = made(e, x, y, size)
        const cross =
          (lines.some((t) => clash(t, end.spot)) ? 26 : 0) +
          (hard.some((t) => clash(t, end.spot, GAP)) ? 200 : 0) +
          (belongs(end.spot, e, others) ? 0 : 90)
        out.push({ end, cost: cost + small + cross })
      }
      for (const off of [24, beside])
        for (const dy of [0, 4, 8, 12, 17, 22])
          for (const s of dy ? [-1, 1] : [1])
            add(e.x + off, e.y - size / 2 + s * dy, dy + (24 - off) / 2, g.axis + size / 2 + 2)
      const x = Math.min(edge - w, e.x - w / 2)
      add(x, over(e, size), 12)
      // Over it or under it, and as far to the right as there is room.
      for (const [x1, more] of [
        [x, 0],
        [Math.min(edge - w, e.x - 4), 3],
      ] as const) {
        for (const dy of [11, 18, 25]) add(x1, e.y - dy - size, dy + 1 + more)
        for (const dy of [11, 18, 25]) add(x1, e.y + dy, dy + 3 + more)
      }
      for (let dy = -34; dy <= 34; dy += 4)
        add(e.x - 20 - w, e.y + dy - size / 2, 20 + Math.abs(dy + 14) / 2)
    }
    return out
  }
  if (!b) {
    // To the right of it where there is room, and else wherever it costs least.
    for (const size of sizes) {
      const x = a.x + (size === BIG ? 24 : beside)
      const it = made(a, x, a.y - size / 2, size)
      if (x + it.spot[2] <= edge && !taken.some((t) => clash(t, it.spot, GAP))) return [tied(a, it)]
    }
    return ways(a)
      .toSorted((p, q) => p.cost - q.cost)
      .slice(0, 1)
      .map((p) => tied(a, p.end))
  }
  // Two: the higher number is always the upper one, and of all the ways to do that the one that costs least.
  const both = [round(a, 8), round(b, 8)]
  let best: { ends: End[]; cost: number } | null = null
  const lower = ways(b)
  for (const p of ways(a))
    for (const q of lower) {
      const cost = p.cost + q.cost
      if (best && cost >= best.cost) continue
      const [s, t] = [p.end.spot, q.end.spot]
      if (s[1] + s[3] / 2 + 8 > t[1] + t[3] / 2 || clash(s, t, GAP)) continue
      if (both.some((d) => clash(d, s) || clash(d, t))) continue
      best = { ends: [p.end, q.end], cost }
    }
  const [p, q] = best?.ends ?? []
  return p && q ? [tied(a, p), tied(b, q)] : []
}
/** What each flask came to, from the most, and once where both came to the same. */
function lastsOf(g: Glass, n: Night, set: Setting): Last[] {
  const lasts = n.cultures
    .map((_, i): Last & { v: number } => {
      const v = cells(n, i, set, n.dueAt)
      return { i, v, x: g.x(n.dueAt), y: g.y(v), words: reading(v).text }
    })
    .sort((a, b) => b.v - a.v)
  const [a, b] = lasts
  return a && b?.words === a.words ? [{ ...a, i: null }] : lasts
}
/**
 * CR-11: what the last try came to, by the ends of its curves. They find their places before the player's marks do, so that
 * what missed is always there to see.
 */
export function lastOf(g: Glass, n: Night, last: Setting): readonly End[] {
  const lasts = lastsOf(g, n, last)
  // Again leaves each flask where it was, with what it holds as a dot over it.
  const starts = n.cultures.map((_, i) => {
    const at = last.at[i] ?? 0
    return { x: g.x(at), y: g.y(cells(n, i, last, at)) }
  })
  return endsOf(g, n, lasts, {
    lines: n.cultures.flatMap((_, i) => along(curveOf(g, n, i, last, cells))),
    dots: [...lasts, goldOf(g, n), ...starts],
    taken: yesterdayOf(g, n)?.spots ?? [],
    sizes: [g.size + 1, 14],
  })
}
export function readingsOf(g: Glass, n: Night, set: Setting): Readings {
  const two = n.cultures.length > 1
  const curves = n.cultures.map((_, i) => curveOf(g, n, i, set, cells))
  const drawn = [
    ...curves,
    ...n.cultures.flatMap((_, i) =>
      judge(n, i, set) === 'more' ? [curveOf(g, n, i, set, doubled)] : [],
    ),
  ].flatMap(along)
  const lines = two ? drawn : []
  const dots = n.cultures.map((_, i) => {
    const from = set.at[i] ?? 0
    return Array.from({ length: n.dueAt - from + 1 }, (_1, k): Point & { k: number } => ({
      k: from + k,
      x: g.x(from + k),
      y: g.y(cells(n, i, set, from + k)),
    }))
  })
  const ends = endsOf(g, n, lastsOf(g, n, set), { lines: drawn, dots: dots.flat() })
  const taken: Spot[] = [...stillOf(g, n), ...ends.map((e) => e.spot)]
  const slowest = Math.max(...n.cultures.map((c) => c.double))
  const numbers = n.cultures.map((c, i) => {
    const mine = new Map<number, Named>()
    // Of two curves the faster has its numbers on its open side, under it.
    const tries = !two
      ? [
          (w: number, h: number) => [-4 - w / 2, -17 - h / 2] as const,
          (w: number, h: number) => [-w, -17 - h / 2] as const,
          TRY.high,
          TRY.highLeft,
        ]
      : c.double < slowest
        ? [TRY.downRight, TRY.right, TRY.upLeft, TRY.over, TRY.overLeft, TRY.left]
        : [TRY.over, TRY.overLeft, TRY.upLeft, TRY.downRight, TRY.under, TRY.right]
    const some = (dots[i] ?? []).filter(({ k }) => {
      const steps = k - (set.at[i] ?? 0) - c.wait
      return k < n.dueAt && steps >= 0 && steps % c.double === 0 && cells(n, i, set, k) <= n.need
    })
    // What it started with has the first choice, and then from the last one back.
    for (const d of [...some.slice(0, 1), ...some.slice(1).toReversed()]) {
      const v = cells(n, i, set, d.k)
      const others = dots.flat().filter((q) => q !== d)
      const found = name(g, d, reading(v).text, g.size, tries, {
        taken: [...taken, ...(two ? others.map((q) => round(q, 6)) : [])],
        lines,
        dots: others,
      })
      taken.push(...spotsOf(found))
      if (found) mine.set(d.k, found)
    }
    return mine
  })
  return { ends, numbers }
}

/** CR-47: ×2 beside the curve, to each doubling that has room for it, where they are too close together for arcs. */
export function twicesOf(g: Glass, n: Night, set: Setting, called: Readings): (Spot | null)[] {
  const { double, wait } = cultureOf(n, 0)
  const from = (set.at[0] ?? 0) + wait
  const many = halvings(n, 0, set)
  const [w, h] = [wide('×2', g.size), g.size * INKED]
  const taken: Spot[] = [
    bracketSpot(g, n),
    ...called.ends.map((e) => e.spot),
    ...called.numbers.flatMap((m) => [...m.values()].flatMap(spotsOf)),
    ...along(curveOf(g, n, 0, set, cells)),
  ]
  const out = Array.from({ length: many }, (): Spot | null => null)
  // From the last one, which has the most room and is always there.
  for (let j = many - 1; j >= 0; j--) {
    const [t0, t1] = [from + j * double, from + (j + 1) * double]
    const [y0, y1] = [cells(n, 0, set, t0), cells(n, 0, set, t1)].map(g.y) as [number, number]
    const [x, y] = [(g.x(t0) + g.x(t1)) / 2, (y0 + y1) / 2]
    // Not among the low ones, where the curve lies along the bottom line.
    if (j < many - 1 && g.axis - y0 < 24) break
    for (const [dx, dy] of [
      [15, 9],
      [17, 13],
      [20, 17],
      [24, 21],
      [30, 17],
      [36, 21],
    ] as const) {
      const spot: Spot = [x + dx - w / 2, y + dy - h / 2, w, h]
      if (spot[1] + h > g.axis - 2 || taken.some((t) => clash(t, spot, 1))) continue
      out[j] = spot
      taken.push(spot)
      break
    }
  }
  return out
}
/** CR-57: "Too many" makes way for all that needs its place: numbers, and the curves of the night and of the last try. */
export function makesWay(
  g: Glass,
  n: Night,
  night: Setting | null,
  last: Setting | null,
  spots: readonly Spot[],
): boolean {
  const words = richSpot(g)
  if (spots.some((t) => clash(t, words, 3))) return true
  const over = (set: Setting | null, how: typeof cells): boolean =>
    set !== null &&
    n.cultures.some((_, i) => along(curveOf(g, n, i, set, how)).some((t) => clash(t, words, 3)))
  return over(night, cells) || over(night, doubled) || over(last, cells)
}
