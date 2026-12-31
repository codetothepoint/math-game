// The bill as it is written (specs/stalls/w09-fine-print.md FP-01, FP-03, FP-10): its line of math on one line or two, each number
// with its name under it, what stands over it, and the goal. `sheetOf` says where, and `sheet` draws it.
import { chip, CHIP, chipWide, goalChip } from '../shop/board.ts'
import { outcome, WORDS } from '../shop/goal.ts'
import { chipOf } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, see, text, wide } from '../shop/pen.ts'
import { fitScript, script, scriptSize } from '../shop/script.ts'
import type { Split } from '../shop/split.ts'
import { GOAL, GOLD, INK } from '../shop/world-09.ts'
import {
  goalText,
  outcomeOf,
  paperOf,
  waysOf,
  whyOf,
  type Outcome,
  type Paper,
  type Token,
} from './bill.ts'
import { CHIPS, COLOR, lineOf, piecesWide, struckChip } from './chips.ts'
import type { Bill, ExtraId, PartId } from './rounds.ts'
import { LABEL } from './words.ts'

const SOFT = '#5d4d6b'
/** A token where it stands: its left edge, and the middle of its letters. Its name may go on two lines or three. */
interface Set1 {
  readonly token: Token
  readonly name: readonly string[]
  readonly x: number
  readonly w: number
  readonly y: number
}
export interface Chipped {
  readonly part: ExtraId
  readonly box: Rect
  /** What takes a finger: at least 48 each way, and never over another's. */
  readonly take: Rect
}
export interface Sheet {
  readonly size: number
  readonly label: number
  readonly set: readonly Set1[]
  readonly chips: readonly Chipped[]
  /** FP-04: where the prices are that stay. */
  readonly fixed: readonly { readonly part: PartId; readonly box: Rect }[]
  readonly head: {
    readonly x: number
    readonly y: number
    readonly w: number
    readonly most: number
    /** In the lowest window level 3 has no room for it. */
    readonly shown: boolean
  }
  /** What the bill comes to: the middle of its row, its letters, and the row under it where there is one. */
  readonly end: {
    readonly x: number
    readonly y: number
    readonly right: number
    readonly size: number
    readonly under: number | null
    /** How wide the row gets with the longest miss on it and what is needed beside that. */
    readonly most: number
  }
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const signSize = (size: number): number => size * 0.93
const wideOf = (t: Token, size: number): number => {
  const [one] = t.text
  if (t.kind === 'chip') return piecesWide(t.text, size)
  return wide(one?.text ?? '', t.kind === 'number' ? size : signSize(size))
}
/** Room to the left and the right of a sign, in parts of the size. */
const around = (t: Token): readonly [number, number] =>
  t.kind === 'sign'
    ? [0.24, 0.24]
    : t.kind === 'open'
      ? [0.06, 0.12]
      : t.kind === 'close'
        ? [0.1, 0.06]
        : [0, 0]
/** How many lines a name may go on. */
type Folds = 1 | 2 | 3
const labelOf = (size: number, folds: Folds): number =>
  clamp(size * 0.54, folds > 1 ? 12 : 13, folds > 1 ? 15 : 17)
/** From one line of a name to the next. */
const FOLD = 1.02
interface Fold {
  readonly lines: readonly string[]
  /** The widest of them, in parts of the letters' size. */
  readonly w: number
}
const folded = new Map<string, Fold>()
/** A name on as many lines, so that the widest is as narrow as it can be. Only on three does it part at a hyphen. */
function fold(name: string, folds: Folds): Fold {
  const known = folded.get(`${String(folds)} ${name}`)
  if (known) return known
  const words = name.match(folds > 2 ? /[^ -]+-?/g : /[^ ]+/g) ?? [name]
  const join = (some: readonly string[]): string => some.join(' ').replaceAll('- ', '-')
  const widest = (lines: readonly string[]): number =>
    Math.max(...lines.map((l) => wide(l, 100) / 100))
  const split = (some: readonly string[], into: number): readonly string[] => {
    let best: readonly string[] = [join(some)]
    for (let i = 1; into > 1 && i < some.length; i++) {
      const lines = [join(some.slice(0, i)), ...split(some.slice(i), into - 1)]
      if (widest(lines) < widest(best)) best = lines
    }
    return best
  }
  const lines = split(words, folds)
  const found = { lines, w: widest(lines) }
  folded.set(`${String(folds)} ${name}`, found)
  return found
}
const FINGER = 48
/** Between level 3's words and their chip. */
const GAP = 6
/** One line from 0 on: names never touch, so where one is long the numbers stand a little apart. */
function lay(
  tokens: readonly Token[],
  size: number,
  folds: Folds,
): { xs: number[]; ws: number[]; w: number } {
  const label = labelOf(size, folds)
  const [xs, ws]: [number[], number[]] = [[], []]
  let x = 0
  // Names on three lines stand a little nearer to each other.
  const apart = folds > 2 ? 5 : 7
  let named = -apart
  let last: Token | null = null
  let chip = -Infinity
  /** The signs since the last number, and how far each goes with the next one where its name pushes it on. */
  let signs: (readonly [at: number, by: number])[] = []
  for (const t of tokens) {
    const w = wideOf(t, size)
    const [a, b] = around(t)
    x += a * size
    const free = x
    if (t.label !== null) {
      const half = (fold(t.label, folds).w * label) / 2
      // Two names in the same plain ink would read as one, so they stand further apart (FP-04).
      const more = t.stays && last?.stays ? 9 : 0
      x = Math.max(x, named + apart + more + half - w / 2)
      last = t
      named = x + w / 2 + half
    }
    // Two that can be pressed are a finger apart.
    if (t.kind === 'chip') {
      x = Math.max(x, chip + FINGER - w / 2)
      chip = x + w / 2
    }
    // A parenthesis stays with what is in it, and a plus or a times in the middle.
    if (t.kind === 'chip' || t.kind === 'number') {
      for (const [at, by] of signs) xs[at] = (xs[at] ?? 0) + (x - free) * by
      signs = []
    } else signs.push([xs.length, t.kind === 'open' ? 1 : t.kind === 'close' ? 0 : 0.5])
    xs.push(x)
    ws.push(w)
    x += w + b * size
  }
  return { xs, ws, w: Math.max(x, named) }
}
const raised = (tokens: readonly Token[]): boolean => tokens.some((t) => t.text.some((p) => p.up))
/** How high a line is. `least`: from it to the next one, which is a finger's too. */
function rowHigh(tokens: readonly Token[], size: number, folds: Folds, least: number): number {
  const names = Math.max(
    ...tokens.map((t) => (t.label === null ? 1 : fold(t.label, folds).lines.length)),
  )
  const chips = size * (CHIPS + (raised(tokens) ? 0.22 : 0))
  return Math.max(least, chips + labelOf(size, folds) * (1.12 + FOLD * (names - 1)) + least - 38)
}

/**
 * "rush, on everything" is long. Where the letters would be small for it, and with "rush" alone clearly bigger, that is what
 * the paper has, and the tag over the whole street has all of it.
 */
export function sheetOf(p: Pick<Split, 'paper'>, bill: Bill): Sheet {
  const full = sheetWith(p, bill, paperOf(bill))
  if (!bill.whole || full.size >= 22) return full
  const brief = sheetWith(p, bill, paperOf(bill, true))
  return brief.size > full.size + 3 ? brief : full
}
function sheetWith(
  { paper: p }: Pick<Split, 'paper'>,
  bill: Bill,
  { tokens, breaks }: Paper,
): Sheet {
  const pad = p.w < 260 ? 8 : p.w < 330 ? 10 : 16
  const w = p.w - 2 * pad
  const low = p.h < 170
  const high = low ? 19 : 25
  const top = p.y + (low ? 4 : 8)
  const room = p.h - (low ? 8 : 18)
  const cut = (...at: number[]): (readonly Token[])[] => {
    const all = [0, ...at.toSorted((a, b) => a - b), tokens.length]
    return all.slice(1).map((to, i) => tokens.slice(all[i], to))
  }
  const [b1, b2] = breaks
  const ways = [
    [tokens],
    ...breaks.map((b) => cut(b)),
    ...(b1 !== undefined && b2 !== undefined ? [cut(b1, b2)] : []),
  ]
  const three = bill.ask.kind !== 'total'
  // The last row's letters go with the others', and level 3's many words have to fit as well.
  const comes = waysOf(bill).map((o) => outcomeOf(bill, o).came)
  const longest = three ? comes : []
  // "you need" has room beside the longest of them, whatever the window (TS-58).
  const fits = (size: number): boolean =>
    longest.every((t) => wide(WORDS.need, Math.min(size, 15)) + GAP + chipWide(t, size) <= w)
  let most = 21
  while (three && most > 12 && !fits(most)) most -= 0.25
  const endOf = (size: number, head: number): number =>
    three ? Math.min(most, Math.max(13, size * 0.8)) : clamp(size * 1.12, head ? 19 : 17, 34)
  // Level 3's goal is too long for anything beside it, so a miss has a row for each.
  const endHigh = (size: number, head: number): number =>
    endOf(size, head) * CHIP * (three ? 2 : 1) + (three ? 7 : 0)
  // In the lowest window of all the lines are a little nearer, and a long bill does without what is over it.
  interface Way {
    readonly lines: readonly (readonly Token[])[]
    readonly size: number
    readonly folds: Folds
    readonly head: number
    readonly least: number
  }
  const tries = [
    [high, FINGER],
    [high - 2, 44],
    [0, 44],
  ] as const
  let way: Way | null = null
  for (const [head, least] of tries) {
    let good = -Infinity
    for (const folds of [1, 2, 3] as const)
      for (const lines of ways)
        for (let size = 36; size >= 14; size -= 0.5) {
          const its = size - 5 * (lines.length - 1) - 3 * (folds - 1)
          if (its <= good) break
          // How high it is takes little measuring of words, so that is asked first.
          const all = lines.reduce((sum, l) => sum + rowHigh(l, size, folds, least), 0)
          if (head + all + endHigh(size, head) > room) continue
          if (lines.some((l) => lay(l, size, folds).w > w)) continue
          good = its
          way = { lines, size, folds, head, least }
          break
        }
    if (way) break
  }
  const { lines, size, folds, head, least } = way ?? {
    ...{ lines: ways.at(-1) ?? [tokens], size: 14, folds: 3 as const },
    ...{ head: high, least: FINGER },
  }
  const rows = lines.map((l) => rowHigh(l, size, folds, least))
  const high1 = rows.reduce((a, b) => a + b, 0)
  const end = endOf(size, head)
  const spare = Math.max(0, room - head - high1 - endHigh(size, head))
  // With room for it, what is needed has a row of its own under what a miss came to.
  const more = three ? 0 : Math.max(15, end * 0.6) * CHIP + 6
  const under = !three && spare > more + 4
  // Or else it is beside that, where both have to fit, whichever is crossed off.
  const goal = goalText(bill)
  const across = (size: number): number =>
    Math.max(...comes.map((came) => rowWide(size, came, goal)))
  let last = end
  while (!three && !under && last > 14 && across(last) > w) last = Math.max(14, last - 0.5)
  const gap = Math.min(
    Math.max(24, p.h * 0.09),
    (spare - (under ? more : 0)) / (lines.length + 1.6),
  )
  const all = lines.map((l) => lay(l, size, folds))
  const wideAll = Math.max(...all.map((l) => l.w))
  // In the middle, with the second line a little in where there is room for that.
  const left = p.x + pad + Math.max(0, (w - wideAll) / 2)
  const set: Set1[] = []
  const spans = new Map<number, readonly [top: number, foot: number]>()
  let y = top + head + gap
  lines.forEach((l, i) => {
    const mid = y + size * (CHIPS / 2 + (raised(l) ? 0.22 : 0))
    const high = rows[i] ?? 0
    const at = all[i]
    const x0 = i > 0 && at && at.w + 16 <= p.x + pad + w - left ? left + 16 : left
    l.forEach((token, j) => {
      const name = token.label === null ? [] : fold(token.label, folds).lines
      set.push({ token, name, x: x0 + (at?.xs[j] ?? 0), w: at?.ws[j] ?? 0, y: mid })
    })
    // What is the line's own, up to half way to the next.
    spans.set(mid, [y - gap / 2, y + high + gap / 2])
    y += high + gap
  })
  const label = labelOf(size, folds)
  const half = size * (CHIPS / 2)
  const bare = set.flatMap((s) =>
    s.token.part ? [{ ...s, part: s.token.part, up: raised([s.token]) }] : [],
  )
  const chips = bare.map(({ x, y: cy, w: cw, part, name, up }): Chipped => {
    const own = { x, y: cy - half, w: cw, h: 2 * half }
    // As wide as a finger, up to half way to the next one on its line.
    const mid = x + cw / 2
    const row1 = bare.filter((o) => o.y === cy && o.part !== part).map((o) => o.x + o.w / 2)
    const reach = Math.max(24, cw / 2 + 10)
    const l = Math.max(mid - reach, ...row1.filter((v) => v < mid).map((v) => (v + mid) / 2))
    const r = Math.min(mid + reach, ...row1.filter((v) => v > mid).map((v) => (v + mid) / 2))
    // And as high, up and down to half way to the next line.
    const [over, under] = spans.get(cy) ?? [cy - half, cy + half]
    const t = Math.max(over, cy - half - 13 - (up ? size * 0.22 : 0))
    const names = label * (1.12 + FOLD * (name.length - 1))
    const b = Math.min(under, Math.max(t + FINGER, cy + half + 13 + names))
    return { part, box: own, take: { x: l, y: t, w: r - l, h: b - t } }
  })
  return {
    ...{ size, label, set, chips },
    fixed: set.flatMap(({ token: t, x, y: cy, w: cw }) =>
      t.stays ? [{ part: t.stays, box: { x, y: cy - half, w: cw, h: 2 * half } }] : [],
    ),
    head: { x: p.x + pad, y: top + head / 2 - 1, w, shown: head > 0, most: p.w > 300 ? 18 : 16 },
    end: {
      x: p.x + pad,
      y: y - gap * 0.2 + (end * CHIP) / 2 + (three ? 3 : 0),
      right: p.x + p.w - pad + 4,
      size: last,
      most: under || three ? 0 : across(last),
      under: three
        ? y - gap * 0.2 + end * CHIP * 1.5 + 9
        : under
          ? y - gap * 0.2 + endHigh(size, head) + more / 2
          : null,
    },
  }
}

export interface Shown {
  /** How far each extra is crossed off. */
  readonly struck: (part: ExtraId) => number
  /** How much bigger, where a finger is on it. */
  readonly held: ExtraId | null
  /** Nothing has been crossed off yet. */
  readonly empty: boolean
  /** How much is seen of what it came to, and of why. */
  readonly end: { readonly it: Outcome; readonly met: number; readonly why: number } | null
}
/** The line of math. What is crossed off goes pale, and a sign that means nothing without it. */
function math(s: Sheet, { struck, held }: Shown): string {
  const { size, label } = s
  let under = ''
  let over = ''
  for (const { token: t, name, x, w, y } of s.set) {
    const gone = Math.max(0, ...t.goesWith.map((p) => struck(p)))
    const [one] = t.text
    const color = COLOR[t.ink]
    if (t.kind === 'chip') {
      const mine = held !== null && t.part === held
      if (mine)
        under += box(x - 5, y - (size * CHIPS) / 2 - 5, w + 10, size * CHIPS + 10, size * 0.5, {
          fill: GOLD,
        })
      // One that is crossed off lies over what is beside it.
      const c = struckChip(x, y, size, t.text, t.ink, gone)
      if (gone > 0) over += c
      else under += c
    } else {
      const s1 = t.kind === 'number' ? size : signSize(size)
      under += see(1 - 0.65 * gone, text(x + w / 2, y, s1, one?.text ?? '', { fill: color }))
    }
    name.forEach((line, i) => {
      const at = y + (size * CHIPS) / 2 + 3 + label * (0.56 + FOLD * i)
      under += see(1 - 0.25 * gone, text(x + w / 2, at, label, line, { fill: color }))
    })
  }
  return under + over
}
const WHY = '#a53c28'
/** As big as the widest thing that can come to stand there lets it be. */
const whySize = (s: Sheet, bill: Bill): number =>
  fitScript(
    waysOf(bill).map((w) => lineOf(whyOf(bill, w))),
    { w: s.head.w },
    s.head.most,
  )
function heading(s: Sheet, bill: Bill, { empty, end }: Shown): string {
  const { x, y, w } = s.head
  if (!s.head.shown) return ''
  const why = end?.why ?? 0
  const [size, small] = [s.head.most - 1, 14.5]
  const both = wide(LABEL.paper, size) + 14 + wide(LABEL.tap, small) <= w
  const title = (k: number): string =>
    see(k, text(x, y, size, LABEL.paper, { fill: SOFT, at: 'start' }))
  if (!end || why <= 0) {
    if (!empty || end) return title(1)
    const tap = text(both ? x + w : x, y, small, LABEL.tap, {
      fill: SOFT,
      at: both ? 'end' : 'start',
    })
    return (both ? title(1) : '') + tap
  }
  const line = lineOf(end.it.why)
  const big = whySize(s, bill)
  const wy = scriptSize(line, big).w
  const fits = wide(LABEL.paper, size) + 14 + wy <= w
  return (
    (fits ? title(1) : title(1 - why * 2)) +
    see(why, script(line, fits ? x + w - wy : x + (w - wy) / 2, y, big, { ink: WHY }))
  )
}
/** A row of words and chips from x. */
const run = (x: number, y: number, size: number, words: string, need: string): string =>
  text(x, y, size, words, { at: 'start' }) +
  chip(x + wide(words, size) + 6, y, size, chipOf(need, 'goal'), INK)
const runWide = (size: number, words: string, need: string): number =>
  wide(words, size) + 6 + chipWide(need, size)

/** Room for the equals sign, and the letters of the words beside the number after it. */
const signRoom = (size: number): number => size * 1.15
const besideSize = (size: number): number => clamp(size * 0.52, 14, 17)
/** A miss, and what is needed beside it. */
const rowWide = (size: number, came: string, goal: string): number =>
  signRoom(size) + chipWide(came, size) + 14 + runWide(besideSize(size), WORDS.need, goal)

/** The goal after the equals sign, and what came of it (HS-03). */
function total({ end: e }: Sheet, goal: string, { end }: Shown): string {
  const small = besideSize(e.size)
  const room = signRoom(e.size)
  const { it, met } = end ?? { it: null, met: 0 }
  const need = `${WORDS.need}`
  const missed = it !== null && !it.right
  const w = room + chipWide(goal, e.size) + 8 + wide(LABEL.now, small)
  const beside = e.under === null
  // Not over to the left when what is needed has to stand beside it.
  const all = Math.max(w, e.most)
  const x = e.x + Math.max(0, (e.right - e.x - all) / 2)
  const out = outcome({
    ...{ x, y: e.y, right: e.right, size: e.size, small },
    sign: { room, size: e.size * 1.35 },
    need: goal,
    got: it?.right ? met : 0,
    comes: missed && met > 0 ? { text: it.came, about: false, seen: met } : null,
    not: false,
    says: missed && beside ? [] : [LABEL.now],
    look: GOAL,
  })
  if (!missed || met <= 0) return out
  const after = x + room + chipWide(it.came, e.size) + 14
  return (
    out +
    see(
      met,
      beside
        ? run(after, e.y, small, need, goal)
        : run(x + room, e.under ?? 0, Math.max(15, e.size * 0.56), need, goal),
    )
  )
}
/** Level 3 has no total: the goal is how much less, for any house. */
function less({ end: e }: Sheet, goal: string, { end }: Shown): string {
  const { size, y } = e
  const small = Math.min(size, 15)
  const free = e.right - e.x
  const { it, met } = end ?? { it: null, met: 0 }
  const row = (
    at: number,
    words: readonly string[],
    c: (x: number) => string,
    of: string,
  ): string => {
    const cw = chipWide(of, size)
    const said = words.find((t) => wide(t, small) + GAP + cw <= free)
    const all = cw + (said ? wide(said, small) + GAP : 0)
    const x = e.x + Math.max(0, (free - all) / 2)
    return (
      (said ? text(x, at, small, said, { fill: GOAL.words, at: 'start' }) : '') +
      c(x + (said ? wide(said, small) + GAP : 0))
    )
  }
  const open = row(y, [WORDS.goal], (x) => chip(x, y, size, goalChip(goal, false, GOAL), INK), goal)
  if (!it || met <= 0) return open
  if (it.right)
    return (
      see(1 - met, open) +
      see(
        met,
        row(y, [WORDS.goal], (x) => chip(x, y, size, goalChip(goal, true, GOAL), INK), goal),
      )
    )
  const at = e.under ?? y
  const came = { chip: it.came, fill: '#fff', ink: GOAL.miss }
  return (
    see(1 - met, open) +
    see(
      met,
      row(y, [LABEL.saves], (x) => chip(x, y, size, came, INK), it.came),
    ) +
    (e.under === null
      ? ''
      : see(
          met,
          row(at, [WORDS.need], (x) => chip(x, at, size, goalChip(goal, true, GOAL), INK), goal),
        ))
  )
}
export function sheet(s: Sheet, bill: Bill, shown: Shown): string {
  const goal = goalText(bill)
  return (
    math(s, shown) +
    heading(s, bill, shown) +
    (bill.ask.kind === 'total' ? total(s, goal, shown) : less(s, goal, shown))
  )
}
