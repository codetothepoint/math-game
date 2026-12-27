// Where the numbers go on the glass (specs/stalls/w09-culture-room.md CR-36, CR-37, CR-40, CR-47): beside what they belong to,
// clear of each other and of the curves, in windows where the notches are closer together than the numbers are wide. One that
// has no clear place is left out, but for what a night came to.
import type { Point } from '../../town-games/stage.ts'
import { wide } from './draw.ts'
import { cells, doubled, judge, reading, type Setting } from './growth.ts'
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

const round = ({ x, y }: Point, r: number): Spot => [x - r, y - r, 2 * r, 2 * r]
/** How far a spot is from a dot. */
const far = ([x, y, w, h]: Spot, p: Point): number =>
  Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - p.y, 0, p.y - y - h))

/** As high as a number is drawn, of its size. */
const INKED = 0.76

/** Where to try, from the dot to the upper left corner of so much room. */
type Try = (w: number, h: number) => readonly [dx: number, dy: number]
const TRY = {
  over: (w, h) => [-w / 2, -9 - h],
  overLeft: (w, h) => [2 - w, -9 - h],
  high: (w, h) => [-w / 2, -22 - h],
  highLeft: (w, h) => [4 - w, -22 - h],
  higher: (w, h) => [-w / 2, -35 - h],
  highest: (w, h) => [-w / 2, -48 - h],
  under: (w) => [-w / 2, 8],
  upLeft: (w, h) => [-12 - w, -8 - h * 0.8],
  left: (w, h) => [-14 - w, -h / 2],
  upRight: (_, h) => [11, -8 - h * 0.8],
  right: (_, h) => [14, -h / 2],
  downRight: (_, h) => [9, 9 - h / 2],
  low: () => [11, 2],
} as const satisfies Readonly<Record<string, Try>>
const STEMS: readonly Try[] = [TRY.high, TRY.highLeft, TRY.higher, TRY.highest]

interface Rules {
  /** What is in the way, and what is only in the way of the letters and not of a gap beside them. */
  readonly taken: readonly Spot[]
  readonly lines?: readonly Spot[]
  /** Dots that a number may not seem to belong to: another line's, and the rest of its own. */
  readonly others?: readonly Point[]
  readonly rest?: readonly Point[]
}
export function name(
  g: Glass,
  at: Point,
  words: string,
  size: number,
  tries: readonly Try[],
  { taken, lines = [], others = [], rest = [] }: Rules,
): Named | null {
  const [w, h] = [wide(words, size), size * INKED]
  for (const way of tries) {
    const [dx, dy] = way(w, h)
    // One by the upright line keeps clear of it.
    const x = Math.max(at.x + dx, g.left + 4)
    const spot: Spot = [x, at.y + dy, w, h]
    if (clash(spot, round(at, 5))) continue
    if (x + w > g.box.x + g.box.w - 4 || spot[1] < g.box.y + 4 || spot[1] + h > g.axis - 1) continue
    if (taken.some((t) => clash(t, spot, GAP)) || lines.some((t) => clash(t, spot))) continue
    let stem: Spot | null = null
    if (STEMS.includes(way)) {
      const foot = spot[1] + h + 1
      stem = [at.x - 0.5, foot, 1, at.y - 5 - foot]
      const it = stem
      if (taken.some((t) => clash(t, it, 1))) continue
    } else {
      const mine = far(spot, at)
      if (others.some((p) => far(spot, p) < mine + 6)) continue
      const from = (p: Point): number => Math.hypot(x + w / 2 - p.x, spot[1] + h / 2 - p.y)
      // One that the upright line has pushed over is still the first of its own.
      const pushed = x > at.x + dx
      if (!pushed && rest.some((p) => from(p) < from(at) + 5)) continue
    }
    return { words, size, spot, stem }
  }
  return null
}
const spotsOf = (n: Named | null): Spot[] => (n ? [n.spot, ...(n.stem ? [n.stem] : [])] : [])

export const bracketSpot = (g: Glass, n: Night): Spot => [
  g.x(n.crewAt) - 17,
  g.y((n.need * 9) / 8),
  34,
  (n.need / 4) * g.u,
]
/** The words on the hatching (CR-01), which make way for what a night came to. */
export const richSpot = (g: Glass): Spot => [g.left + 6, g.y(g.max) + 7, wide(SIGN.rich, 14), 12]
/** What is on the glass before anybody has done anything. */
const stillOf = (g: Glass, n: Night): Spot[] => [bracketSpot(g, n), richSpot(g)]
/** A line as spots, near enough together that no number slips between them. */
function along(points: readonly Point[]): Spot[] {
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
export function yesterdayOf(g: Glass, n: Night): Yesterday | null {
  // Clear of the words on the hatching, or, on the lowest glass, in their place. From the last back, as with marks and
  // readings: an earlier one is lower, and has the open side to its left. On the narrowest, from the first.
  let best: { all: Yesterday; cost: number } | null = null
  for (const still of [stillOf(g, n), [bracketSpot(g, n)]])
    for (const back of [true, false]) {
      const all = placeYesterday(g, n, still, back)
      if (!all) return null
      // A stem on the upright line can't be seen.
      const cost = [...all.numbers, all.title].reduce(
        (sum, it, i) => sum + (it ? (it.stem ? (i ? 1 : 4) : 0) : 100),
        still.length > 1 ? 0 : 2,
      )
      if (!best || cost < best.cost) best = { all, cost }
    }
  return best?.all ?? null
}
function placeYesterday(
  g: Glass,
  n: Night,
  still: readonly Spot[],
  back: boolean,
): Yesterday | null {
  const { yesterday: y } = n
  if (!y) return null
  const dots = y.readings.map((v, i): Point => ({ x: g.x(y.from + i), y: g.y(v) }))
  const taken: Spot[] = [...still]
  const lines = along(dots)
  const numbers = y.readings.map((): Named | null => null)
  ;(back ? dots.toReversed() : dots).forEach((at) => {
    const i = dots.indexOf(at)
    const rest = dots.filter((d) => d !== at)
    const found = name(
      g,
      at,
      String(y.readings[i]),
      g.size,
      [TRY.over, TRY.overLeft, TRY.under, TRY.low, ...STEMS],
      { taken: [...taken, ...rest.map((d) => round(d, 3))], lines, rest },
    )
    taken.push(...spotsOf(found))
    numbers[i] = found
  })
  const last = dots.at(-1) ?? { x: 0, y: 0 }
  const title = name(
    g,
    last,
    SIGN.yesterday,
    g.size,
    [
      (_, h) => [11, -1 - h / 2],
      (_, h) => [13, 4 - h / 2],
      TRY.low,
      TRY.upRight,
      (w) => [-w / 2, 9],
      (w, h) => [-w - 6, -24 - h],
      (w) => [8 - w, 10],
      (w, h) => [12 - w, -25 - h],
      (w, h) => [12 - w, -38 - h],
    ],
    { taken, lines },
  )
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
/** `lines`: each flask's dotted line. */
export function marksOf(
  g: Glass,
  n: Night,
  marks: readonly Marked[],
  lines: readonly (readonly Point[])[],
): (Named | null)[] {
  const taken: Spot[] = [
    ...stillOf(g, n),
    ...(yesterdayOf(g, n)?.spots ?? []),
    ...marks.map((m) => round(m, 7)),
  ]
  const two = n.cultures.length > 1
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
        ...STEMS,
      ],
      {
        taken: taken.filter((t) => !(t[0] === m.x - 7 && t[1] === m.y - 7)),
        ...(two ? { lines: lines.flatMap(along), others: marks.filter((o) => o.i !== m.i) } : {}),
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
}
export interface Readings {
  readonly ends: readonly End[]
  /** To each flask, the number at each notch that has one. */
  readonly numbers: readonly ReadonlyMap<number, Named>[]
}
/** A curve on the glass, as points, up to the crew. */
function curveOf(g: Glass, n: Night, i: number, set: Setting, how: typeof cells): Point[] {
  const from = set.at[i] ?? 0
  const many = Math.max(1, (n.crewAt - from) * 6)
  return Array.from({ length: many + 1 }, (_, k) => {
    const t = from + ((n.crewAt - from) * k) / many
    return { x: g.x(t), y: g.y(how(n, i, set, t)) }
  }).filter((p) => p.y >= g.top - 6)
}
interface Last extends Point {
  readonly i: number | null
  readonly words: string
}
const BIG = 21
function endsOf(g: Glass, n: Night, all: readonly Last[], lines: readonly Spot[]): End[] {
  const edge = g.box.x + g.box.w - 5
  const [top, foot] = [g.y((n.need * 9) / 8), g.y((n.need * 7) / 8)]
  const made = (e: Last, x: number, y: number, size: number): End => ({
    i: e.i,
    words: e.words,
    size,
    spot: [x, y, wide(e.words, size), size],
    stem: null,
  })
  const [a, b] = all
  if (!a) return []
  const over = (e: Last, size: number): number =>
    (e.y > top - 6 && e.y < foot + 6 ? top - 4 : e.y - 8) - size - 3
  // Every way to put one, and what it costs: smaller, further off, or over a curve.
  const ways = (e: Last): { end: End; cost: number }[] => {
    const out: { end: End; cost: number }[] = []
    for (const size of [BIG, 18, 16]) {
      const w = wide(e.words, size)
      const small = (BIG - size) * 2
      const add = (x: number, y: number, cost: number, low = g.axis): void => {
        if (x < g.left + 3 || x + w > edge || y < g.box.y + 3 || y + size > low) return
        const end = made(e, x, y, size)
        const cross =
          (lines.some((t) => clash(t, end.spot)) ? 26 : 0) +
          (clash(bracketSpot(g, n), end.spot) ? 30 : 0)
        out.push({ end, cost: cost + small + cross })
      }
      for (const off of [24, 17])
        for (const dy of [0, 4, 8, 12, 17, 22])
          for (const s of dy ? [-1, 1] : [1])
            add(e.x + off, e.y - size / 2 + s * dy, dy + (24 - off) / 2, g.axis + size / 2 + 2)
      const x = Math.min(edge - w, e.x - w / 2)
      add(x, over(e, size), 12)
      add(x, e.y - 11 - size, 12)
      for (const dy of [11, 18, 25]) add(x, e.y + dy, dy + 3)
      for (let dy = -34; dy <= 34; dy += 4)
        add(e.x - 20 - w, e.y + dy - size / 2, 20 + Math.abs(dy + 14) / 2)
    }
    return out
  }
  if (!b) {
    // To the right of it where there is room, and else over it, or over the bracket that it is in.
    const w = wide(a.words, BIG)
    for (const [size, off] of [
      [BIG, 24],
      [18, 18],
      [17, 16],
    ] as const)
      if (a.x + off + wide(a.words, size) <= edge) return [made(a, a.x + off, a.y - size / 2, size)]
    if (over(a, BIG) >= g.box.y + 3)
      return [made(a, Math.min(edge - w, a.x - w / 2), over(a, BIG), BIG)]
    return ways(a)
      .toSorted((p, q) => p.cost - q.cost)
      .slice(0, 1)
      .map((p) => p.end)
  }
  // Two: the higher number is always the upper one, and of all the ways to do that the one that costs least.
  const dots = [round(a, 8), round(b, 8)]
  let best: { ends: End[]; cost: number } | null = null
  const lower = ways(b)
  for (const p of ways(a))
    for (const q of lower) {
      const cost = p.cost + q.cost
      if (best && cost >= best.cost) continue
      const [s, t] = [p.end.spot, q.end.spot]
      if (s[1] + s[3] / 2 + 8 > t[1] + t[3] / 2 || clash(s, t, GAP)) continue
      if (dots.some((d) => clash(d, s) || clash(d, t))) continue
      best = { ends: [p.end, q.end], cost }
    }
  return best?.ends ?? []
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
  const lasts = n.cultures
    .map((_, i): Last & { v: number } => {
      const v = cells(n, i, set, n.crewAt)
      return { i, v, x: g.x(n.crewAt), y: g.y(v), words: reading(v).text }
    })
    .sort((a, b) => b.v - a.v)
  const [a, b] = lasts
  const ends = endsOf(g, n, a && b?.words === a.words ? [{ ...a, i: null }] : lasts, drawn)

  const dots = n.cultures.map((_, i) => {
    const from = set.at[i] ?? 0
    return Array.from({ length: n.crewAt - from + 1 }, (_1, k): Point & { k: number } => ({
      k: from + k,
      x: g.x(from + k),
      y: g.y(cells(n, i, set, from + k)),
    }))
  })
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
    const others = dots.flatMap((d, j) => (j === i ? [] : d))
    const some = (dots[i] ?? []).filter(({ k }) => {
      const steps = k - (set.at[i] ?? 0) - c.wait
      return k < n.crewAt && steps >= 0 && steps % c.double === 0 && cells(n, i, set, k) <= n.need
    })
    // What it started with has the first choice, and then from the last one back.
    for (const d of [...some.slice(0, 1), ...some.slice(1).toReversed()]) {
      const v = cells(n, i, set, d.k)
      const rest = (dots[i] ?? []).filter((q) => q !== d)
      const found = name(g, d, reading(v).text, g.size, tries, {
        taken: [...taken, ...(two ? [...others, ...rest].map((q) => round(q, 6)) : [])],
        lines,
        others,
        rest,
      })
      taken.push(...spotsOf(found))
      if (found) mine.set(d.k, found)
    }
    return mine
  })
  return { ends, numbers }
}
