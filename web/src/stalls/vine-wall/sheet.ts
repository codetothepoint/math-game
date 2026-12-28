// The paper beside the photos (specs/stalls/w09-vine-wall.md VW-03, VW-10, VW-24, VW-29): how much over how long, as it stands,
// and what comes after the sign: a question or a goal, and after the result what the player's came to.
import { chip, CHIP, chipWide, goalChip, rowAt, rowsOf, type Bit } from '../shop/board.ts'
import { needs, outcome, WORDS } from '../shop/goal.ts'
import { MEANS } from '../shop/hollow.ts'
import type { Split } from '../shop/split.ts'
import { about } from './draw.ts'
import { box, f, f2, path, see, text, wide } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Mark, type Script } from '../shop/script.ts'
import { GOAL, GOLD, GOLDEN, INK, MISS } from '../shop/world-09.ts'
import { MORE, TO, type Came, type Ink, type Paper, type Piece } from './paper.ts'

export interface Sheet {
  readonly paper: Paper
  readonly came: Came | null
  /** How much of what it came to is seen. */
  readonly seen: number
  readonly right: boolean
  /** How far a number that has just come has got: 0 to 1. */
  readonly pop: number
}
const FILL: Readonly<Record<Exclude<Ink, 'plain'>, string>> = {
  much: MEANS.much,
  every: MEANS.every,
  long: MEANS.times,
  goal: GOLD,
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** An empty place for a number. */
const slot = (x: number, y: number, size: number, w: number, ink: string): string =>
  box(x, y - (size * CHIP) / 2, w, size * CHIP, size * 0.42, {
    fill: '#fff',
    ink,
    w: 2,
    more: `stroke-dasharray="${f(size * 0.28)} ${f(size * 0.2)}" stroke-opacity=".75"`,
  })
interface Pair {
  readonly label: string
  readonly a: string | null
  readonly b: string | null
  readonly sign: string
  readonly unit: string
  readonly ink: string
  /** The widest that a number here can be. */
  readonly room: string
  /** One number in place of the two. */
  readonly one: string | null
}
/** The room each of its parts takes, and all of it. */
function widthOf(p: Pair, size: number, small: number) {
  const of = (v: string | null): number => (v === null ? chipWide(p.room, size) : chipWide(v, size))
  const sign = wide(p.sign, size * (p.sign === TO ? 0.72 : 1.05)) + size * 0.62
  const unit = p.unit ? size * 0.36 + wide(p.unit, small) : 0
  const [a, b] = [of(p.a), of(p.b)]
  return { a, b, sign, unit, all: a + b + sign + unit }
}
/** From the most a round can need. */
const widest = (p: Pair, size: number, small: number): number =>
  widthOf({ ...p, a: p.room, b: p.room }, size, small).all
function pairAt(p: Pair, mid: number, y: number, size: number, small: number, pop: number): string {
  const paint = { fill: p.ink, ink: '#fff' }
  if (p.one !== null)
    return chip(mid - chipWide(p.one, size) / 2, y, size, { chip: p.one, ...paint }, INK)
  const it = widthOf(p, size, small)
  let x = mid - it.all / 2
  let s = ''
  const number = (v: string | null, w: number): void => {
    // The last to come lands with a little bounce.
    const of = v === null || pop >= 1 ? 1 : 1 + 0.22 * Math.sin(pop * Math.PI)
    const inner =
      v === null ? slot(x, y, size, w, p.ink) : chip(x, y, size, { chip: v, ...paint }, INK)
    s +=
      of === 1
        ? inner
        : `<g transform="translate(${f(x + w / 2)} ${f(y)}) scale(${f2(of)}) translate(${f(-x - w / 2)} ${f(-y)})">${inner}</g>`
    x += w
  }
  number(p.a, it.a)
  s += text(x + it.sign / 2, y, p.sign === TO ? size * 0.72 : size * 1.05, p.sign)
  x += it.sign
  number(p.b, it.b)
  if (p.unit)
    s += text(x + size * 0.36, y + size * 0.06, small, p.unit, { fill: p.ink, at: 'start' })
  return s
}

/** The two rows of levels 1 to 4, over and under their line. */
function pairs({ paper, came }: Sheet): readonly [Pair, Pair] | null {
  if (paper.kind === 'photos') {
    const row = (l: typeof paper.top, ink: string, sign = '−'): Pair => ({
      ...{ label: l.label, a: l.later, b: l.earlier, unit: l.unit, sign, ink },
      room: '40',
      one: null,
    })
    return [row(paper.top, MEANS.much), row(paper.under, MEANS.times)]
  }
  if (paper.kind !== 'squares') return null
  const { from: a, to: b } = paper
  const row = (label: string, ink: string, one: string | null): Pair => ({
    ...{ label, a, b, unit: '', sign: TO, ink, room: 'D' },
    one,
  })
  const now = came?.kind === 'squares' ? came : null
  return [
    row(paper.top, MEANS.much, now?.up ?? null),
    row(paper.under, MEANS.times, now?.along ?? null),
  ]
}
const SIGN = 1.15

/** What stands after the sign at levels 1 to 4. `x` to `right`, its middle at `y`. */
function endOf(
  { paper, came, seen, right }: Sheet,
  x: number,
  y: number,
  to: number,
  size: number,
  small: number,
): string {
  const { end } = paper
  const room = size * SIGN
  if ('goal' in end && came?.kind !== 'squares') {
    const each = came?.kind === 'photos' ? came.each : null
    return outcome({
      ...{ x, y, right: to, size, small, need: end.goal, not: false, look: GOAL },
      sign: { room, size: size * 1.5 },
      got: right ? seen : 0,
      comes: each && !right ? { text: each.text, about: !each.exact, seen } : null,
      says: [end.unit, 'a day'],
    })
  }
  const sign = (t: string): string => text(x + room / 2, y, size * 1.12, t)
  const asks = 'asks' in end ? end.asks : ''
  const ask = Math.min(small + 1, ((to - x - room) * (small + 1)) / wide(asks, small + 1))
  const before = sign('=') + text(x + room + 2, y, ask, asks, { fill: GOLDEN, at: 'start' })
  if (!came || came.kind === 'rule' || seen <= 0) return before
  const { each, unit } = came
  const w = chipWide(each.text, size)
  const look = right ? { fill: GOLD, ink: INK } : { fill: '#fff', ink: MISS }
  return (
    see(1 - seen, before) +
    see(
      seen,
      (each.exact ? sign('=') : about(x + room / 2, y, size * 1.5)) +
        chip(x + room, y, size, { chip: each.text, ...look }, INK) +
        text(
          x + room + w + 8,
          y,
          Math.min(small, ((to - x - room - w - 8) * small) / wide(unit, small)),
          unit,
          { fill: right ? GOLDEN : INK, at: 'start' },
        ),
    )
  )
}
const bits = (row: readonly Bit[], x: number, y: number, size: number): string =>
  rowsOf(row, 1e4, size)
    .map((r) => rowAt(r, x, y, size, { ink: INK, edge: INK }))
    .join('')

/** All of it, in a paper that is higher than it is wide, or beside itself in one that isn't. */
export function sheet(p: Split['paper'], it: Sheet): string {
  if (it.paper.kind === 'rule') return ruled(p, it, it.paper)
  const both = pairs(it)
  const as = pairs({ ...it, came: null })
  if (!both || !as) return ''
  const pad = clamp(p.w * 0.055, 9, 20)
  const label = (size: number): number => clamp(size * 0.58, 13.5, 17)
  // The number that was needed is under a miss, so there is always room for it.
  const extra = 'goal' in it.paper.end ? 1 : 0
  const high = (s: number): number =>
    2 * label(s) * 1.25 + 2 * s * CHIP + s * 0.75 + (p.tall ? s * (CHIP + 0.45) : 0)
  let size = 28
  // After the sign, in what the fraction leaves: the longest that a round can come to, and its unit.
  const [came, unit] =
    it.paper.kind === 'photos' ? ['−11.5', 'cm a day'] : ['0.7', 'up for 1 along']
  const asks = 'asks' in it.paper.end ? it.paper.end.asks : ''
  const after = (s: number): number =>
    s * SIGN + 6 + Math.max(chipWide(came, s) + 6 + wide(unit, 13), wide(asks, 13))
  const row = (s: number): number => widest(as[0], s, label(s)) + s * 0.4
  const fits = (s: number): boolean =>
    (p.tall ? after(s) : row(s) + s * 0.3 + after(s)) <= p.w - pad * 1.7 &&
    high(s) + (p.tall ? extra * label(s) * 1.8 : 0) <= p.h - 2 * Math.min(pad, 13) &&
    row(s) <= p.w - 2 * pad
  while (size > 15 && !fits(size)) size -= 0.5
  const small = label(size)
  const bar = Math.max(...as.map((r) => widest(r, size, small))) + size * 0.4
  const need = extra && p.tall ? small * 1.8 : 0
  const spare = p.h - high(size) - need
  const air = Math.max(0, Math.min(spare / (p.tall ? 6 : 3), 9))
  let y = p.y + (p.h - high(size) - need - air * (p.tall ? 4 : 2)) / 2
  const x0 = p.x + pad
  const mid = p.tall
    ? x0 + Math.max(bar / 2, Math.min((p.w - 2 * pad) / 2, bar / 2 + 14))
    : x0 + bar / 2
  const [over, under] = both
  const swap = it.came?.kind === 'squares' ? it.seen : 1
  const pairOf = (now: Pair, was: Pair, at: number): string =>
    swap >= 1
      ? pairAt(now, mid, at, size, small, it.pop)
      : see(1 - swap, pairAt(was, mid, at, size, small, it.pop)) +
        see(swap, pairAt(now, mid, at, size, small, 1))
  const left = p.tall ? x0 : mid - bar / 2
  let s = text(left, y + small * 0.6, small, over.label, { fill: over.ink, at: 'start' })
  y += small * 1.25 + air + (size * CHIP) / 2
  s += pairOf(over, as[0], y)
  y += (size * CHIP) / 2 + size * 0.375
  const line = y
  s += path(`M${f(mid - bar / 2)} ${f(y)}h${f(bar)}`, { ink: INK, w: 3.2 })
  y += size * 0.375 + (size * CHIP) / 2
  s += pairOf(under, as[1], y)
  y += (size * CHIP) / 2 + air
  s += text(left, y + small * 0.72, small, under.label, { fill: under.ink, at: 'start' })
  y += small * 1.25
  const to = p.x + p.w - pad * 0.7
  const [ex, ey] = p.tall
    ? [x0, y + size * 0.45 + air * 2 + (size * CHIP) / 2]
    : [mid + bar / 2 + size * 0.3, line]
  s += endOf(it, ex, ey, to, size, small)
  // TS-58: what is needed, small, under what a miss came to.
  if (extra && it.came && !it.right && 'goal' in it.paper.end)
    s += see(
      it.seen,
      bits(
        needs(it.paper.end.goal, GOAL),
        ex + size * SIGN,
        ey + (size * CHIP) / 2 + small * 1.05,
        small,
      ),
    )
  return s
}

const markOf = (p: Piece): Mark => {
  if (p.up)
    return { up: [p.ink === 'plain' ? p.text : { chip: p.text, fill: FILL[p.ink], ink: '#fff' }] }
  if (p.ink !== 'plain') return { chip: p.text, fill: FILL[p.ink], ink: '#fff' }
  return ` ${p.text} `
}
const lineOf = (all: readonly Piece[]): Script =>
  all.flatMap((p): Mark[] =>
    p.text === '(' ? ['(', { gap: 0.1 }] : p.text === ')' ? [{ gap: 0.1 }, ')'] : [markOf(p)],
  )
/** Level 5: the rule, the day put into it twice, and what it has to beat. */
function ruled(p: Split['paper'], it: Sheet, paper: Extract<Paper, { kind: 'rule' }>): string {
  const pad = clamp(p.w * 0.05, 9, 18)
  const [x, w] = [p.x + pad, p.w - 2 * pad]
  const came = it.came?.kind === 'rule' ? it.came : null
  const rule = lineOf(paper.rule)
  // A sum less another takes two rows where the paper is narrow, and the second begins with its minus. It does so for every
  // day or for none, so nothing moves as another is pinned.
  const cutOf = (all: readonly Piece[], twice: boolean): readonly Script[] => {
    const at = all.findIndex((q) => q.text === '−')
    return twice ? [lineOf(all.slice(0, at)), lineOf(all.slice(at))] : [lineOf(all)]
  }
  const twice = p.tall && fitScript([lineOf(paper.most)], { w }, 25, 10) < 17
  const small = clamp(p.h * 0.075, 13.5, 16)
  const deep = (s: number): number => {
    const { up, down } = scriptSize(rule, s)
    return up + down
  }
  const rows = twice ? 2 : 1
  const end = (s: number): number => s * CHIP + (p.tall ? small * 1.7 : 0)
  /** Four parts, with a little air between them: the rule, its name, the sum, and what it comes to. */
  const high = (s: number): number => deep(s) * (1 + rows) + (rows - 1) * 5 + small * 1.3 + end(s)
  let size = fitScript([rule], { w }, 26, 13)
  while (size > 13 && high(size) > p.h - 30) size -= 0.5
  const of = Math.min(size, fitScript(cutOf(paper.most, twice), { w }, size, 12))
  const air = clamp((p.h - 14 - high(size)) / 4, 2, 13)
  let y = p.y + (p.h - high(size) - air * 3) / 2
  const row = (line: Script, at: number, s: number): string => {
    const { up, down } = scriptSize(line, s)
    return script(line, x, at + (deep(size) - up - down) / 2 + up, s)
  }
  let s = row(rule, y, size)
  y += deep(size) + air
  s += path(`M${f(x)} ${f(y)}h${f(w)}`, { ink: 'rgba(51,41,74,.22)', w: 2 })
  y += air * 0.8
  s += text(x, y + small * 0.65, small, paper.label, { fill: MEANS.much, at: 'start' })
  y += small * 1.3 + air * 0.2
  const all = deep(size) * rows + (rows - 1) * 5
  if (!paper.less) {
    const q: Pair = {
      ...{ label: '', a: null, b: null, sign: '−', unit: '', ink: MEANS.much },
      ...{ room: '40', one: null },
    }
    s += pairAt(q, x + widest(q, size, small) / 2, y + all / 2, size, small, 1)
  } else {
    const lines = cutOf(paper.less, twice).map((l, i) => row(l, y + i * (deep(size) + 5), of))
    s += see(came ? 1 - it.seen : 1, lines.join(''))
    if (came) {
      const chips = { fill: MEANS.much, ink: '#fff' }
      const heights: Script = [
        { chip: came.later, ...chips },
        ' − ',
        { chip: came.earlier, ...chips },
        ' cm',
      ]
      s += see(it.seen, row(heights, y + (all - deep(size)) / 2, size))
    }
  }
  y += all + air + (size * CHIP) / 2
  const { end: aim } = paper
  if (!('goal' in aim)) return s
  const room = size * 1.1
  const sign = (t: string, at: number): string => text(at + size * 0.45, y, size * 1.12, t)
  const dashed = `${aim.goal} ${aim.unit}`
  const open =
    sign('>', x) +
    chip(x + room, y, size, goalChip(dashed, false, GOAL), INK) +
    text(x + room + chipWide(dashed, size) + 8, y, small, WORDS.goal, {
      fill: GOLDEN,
      at: 'start',
    })
  if (!came || it.seen <= 0) return s + open
  const low = Number(came.grew) < Number(aim.goal)
  const look = it.right ? { fill: GOLD, ink: INK } : { fill: '#fff', ink: low ? MISS : INK }
  const at = x + room + chipWide(came.grew, size) + 6
  const gw = chipWide(aim.goal, size)
  const done =
    sign('=', x) +
    chip(x + room, y, size, { chip: came.grew, ...look }, INK) +
    (low
      ? text(at + 2, y, small, aim.unit, { at: 'start' }) +
        bits(
          [MORE, { chip: aim.goal, fill: GOLD, ink: INK }],
          p.tall ? x : at + wide(aim.unit, small) + small,
          p.tall ? y + (size * CHIP) / 2 + small : y,
          small,
        )
      : sign('>', at) +
        chip(at + room, y, size, goalChip(aim.goal, true, GOAL), INK) +
        text(at + room + gw + 7, y, small, aim.unit, { fill: GOLDEN, at: 'start' }))
  return s + see(1 - it.seen, open) + see(it.seen, done)
}
