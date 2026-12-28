// What a bill comes to, and what crossing parts off does to it (specs/stalls/w09-fine-print.md §2 to §4). Every amount is kept as a
// whole number over a power of ten until it is known to be whole dollars, so nothing is ever rounded (HS-16).
import { comma } from '../shop/tens.ts'
import type { Bill, Group, PartId, Term } from './rounds.ts'

/** FP-22: how many windows the three houses have. */
export const HOUSES = [2, 5, 9] as const

type Amount = readonly [over: number, under: number]
const pow = (base: number, times: number): number => {
  let v = 1
  for (let i = 0; i < times; i++) v *= base
  return v
}
const plus = ([a, b]: Amount, [c, d]: Amount): Amount =>
  b === d ? [a + c, b] : [a * d + c * b, b * d]
const same = ([a, b]: Amount, [c, d]: Amount): boolean => a * d === c * b

/** The parts that can be crossed off, as they stand on the paper from left to right. */
export function partsOf(bill: Bill): PartId[] {
  return [
    ...(bill.whole ? [bill.whole.id] : []),
    ...bill.sum.flatMap((t): PartId[] =>
      t.kind === 'once'
        ? [t.part.id]
        : t.kind === 'each'
          ? t.parts.map((p) => p.id)
          : [t.part.id, 'late fee'],
    ),
  ]
}

const times = (t: Group, n: number): number => (t.times === 'n' ? n : t.times)
function termOf(t: Term, off: readonly PartId[], n: number): Amount {
  if (t.kind === 'each')
    return [times(t, n) * t.parts.reduce((s, p) => s + (off.includes(p.id) ? 0 : p.price), 0), 1]
  if (off.includes(t.part.id)) return [0, 1]
  // FP-24: the repair takes its late fee with it, and the late fee alone leaves the repair.
  if (t.kind === 'once' || off.includes('late fee')) return [t.part.price, 1]
  return [t.part.price * pow(t.tenths, t.months), pow(10, t.months)]
}
/** What the bill comes to with those parts off. `n` is the number of windows where that is a letter. */
export function exact(bill: Bill, off: readonly PartId[], n = 0): Amount {
  const [a, b] = bill.sum.map((t) => termOf(t, off, n)).reduce(plus, [0, 1])
  return bill.whole && !off.includes(bill.whole.id) ? [a * bill.whole.tenths, b * 10] : [a, b]
}
export const isWhole = ([a, b]: Amount): boolean => a % b === 0
/** The same in dollars. FP-23, FP-24: every round's come out whole, whatever is crossed off. */
export function total(bill: Bill, off: readonly PartId[], n = 0): number {
  const [a, b] = exact(bill, off, n)
  if (a % b !== 0) throw new Error(`not in whole dollars: ${bill.id}`)
  return a / b
}
/** Dollars the bill drops by. Less than nothing where a discount was crossed off. */
export const gone = (bill: Bill, off: readonly PartId[], n = 0): number =>
  total(bill, [], n) - total(bill, off, n)

/** §3, and FP-22 for the last three: saves more with more windows, saves the same for all, and another price. */
export type Verdict = 'right' | 'tooMuch' | 'tooLittle' | 'grows' | 'same' | 'other'
export function judge(bill: Bill, off: readonly PartId[]): Verdict {
  const { ask } = bill
  if (ask.kind === 'total') {
    const now = exact(bill, off)
    if (same(now, [ask.to, 1])) return 'right'
    return now[0] < ask.to * now[1] ? 'tooMuch' : 'tooLittle'
  }
  const once = HOUSES.every((n) => gone(bill, off, n) === ask.less)
  const each = HOUSES.every((n) => gone(bill, off, n) === ask.less * n)
  if (ask.kind === 'bill') return once ? 'right' : each ? 'grows' : 'other'
  return each ? 'right' : once ? 'same' : 'other'
}

/** Every way to cross off as many parts as the round asks for. */
export function waysOf(bill: Bill): PartId[][] {
  const parts = partsOf(bill)
  return bill.cut === 1
    ? parts.map((p) => [p])
    : parts.flatMap((p, i) => parts.slice(i + 1).map((q) => [p, q]))
}
/** The one way that is right: where the hand of a first round points (SH-01). */
export function answerOf(bill: Bill): readonly PartId[] {
  const found = waysOf(bill).find((off) => judge(bill, off) === 'right')
  if (!found) throw new Error(`no way out of ${bill.id}`)
  return found
}

// ── as it is written ──
export const written = (v: number): string => comma(v)
export const dollars = (v: number): string => `$${comma(v)}`
/** 12 tenths is 1.2. */
export const decimal = (tenths: number): string =>
  `${String(Math.floor(tenths / 10))}.${String(tenths % 10)}`

/** HS-02. `ink` is the paper's own. */
export type Ink = 'ink' | 'teal' | 'coral' | 'blue' | 'plum' | 'gold'
/** A run of text. `up`: raised, as an exponent (HS-04). */
export interface Piece {
  readonly text: string
  readonly up?: true
}
export interface Token {
  /** Only a chip can be crossed off (FP-04). */
  readonly kind: 'chip' | 'number' | 'sign' | 'open' | 'close'
  readonly text: readonly Piece[]
  readonly ink: Ink
  /** What stands under it. */
  readonly label: string | null
  /** What a tap on it crosses off. */
  readonly part: PartId | null
  /** It is crossed off, or for a sign goes pale, with any of these. */
  readonly goesWith: readonly PartId[]
}
export interface Paper {
  readonly tokens: readonly Token[]
  /** FP-40: the tokens a second line may start with, the best place first. Each is a plus. */
  readonly breaks: readonly number[]
}

const sign = (text: string, goesWith: readonly PartId[] = []): Token => ({
  kind: text === '(' ? 'open' : text === ')' ? 'close' : 'sign',
  text: [{ text }],
  ink: 'ink',
  label: null,
  part: null,
  goesWith,
})
const chip = (
  part: PartId,
  label: string,
  ink: Ink,
  text: readonly Piece[],
  goesWith: readonly PartId[] = [part],
): Token => ({ kind: 'chip', text, ink, label, part, goesWith })
const number = (text: string, label: string): Token => ({
  kind: 'number',
  text: [{ text }],
  ink: 'blue',
  label,
  part: null,
  goesWith: [],
})
/** Material is how much there is of it, and work is paid every time (HS-02). A group's second part is never its first's color. */
const inkOf = (t: Group, i: number): Ink => (t.parts.length > 1 && i === 0 ? 'teal' : 'coral')

function termTokens(t: Term): Token[] {
  if (t.kind === 'once')
    return [chip(t.part.id, t.part.label, 'plum', [{ text: written(t.part.price) }])]
  if (t.kind === 'grows')
    return [
      chip(t.part.id, t.part.label, 'teal', [{ text: written(t.part.price) }]),
      sign('×', [t.part.id, 'late fee']),
      chip(
        'late fee',
        'late fee',
        'coral',
        [{ text: decimal(t.tenths) }, { text: String(t.months), up: true }],
        ['late fee', t.part.id],
      ),
    ]
  const parts = t.parts.flatMap((p, i) => [
    ...(i > 0 ? [sign('+')] : []),
    chip(p.id, p.label, inkOf(t, i), [{ text: written(p.price) }]),
  ])
  return [
    number(String(t.times), t.of),
    sign('×'),
    ...(t.parts.length > 1 ? [sign('('), ...parts, sign(')')] : parts),
  ]
}
/** FP-01: the bill as an expression, from left to right. What is crossed off changes no token, so nothing ever moves. */
export function paperOf(bill: Bill): Paper {
  const tokens: Token[] = []
  const breaks: number[] = []
  if (bill.whole)
    tokens.push(
      chip(bill.whole.id, bill.whole.id, 'coral', [{ text: decimal(bill.whole.tenths) }]),
      sign('×', [bill.whole.id]),
      sign('('),
    )
  bill.sum.forEach((t, i) => {
    if (i > 0) {
      breaks.push(tokens.length)
      tokens.push(sign('+'))
    }
    tokens.push(...termTokens(t))
  })
  if (bill.whole) tokens.push(sign(')'))
  // The best place leaves the two lines most alike.
  const off = (at: number): number => Math.abs(tokens.length - 2 * at)
  return { tokens, breaks: breaks.sort((a, b) => off(a) - off(b)) }
}
export const isStruck = (token: Token, off: readonly PartId[]): boolean =>
  token.goesWith.some((p) => off.includes(p))

// ── in the scene ──
export type Place = 'van' | 'window' | 'small window' | 'house' | 'month' | 'whole'
/** FP-02: a price tag in the scene. Crossed off, all those of a part are (FP-03). */
export interface Tag {
  readonly part: PartId
  readonly label: string
  readonly text: readonly Piece[]
  readonly ink: Ink
  readonly place: Place
  /** Which window or month, from 0. */
  readonly at: number
}
const placeOf = (t: Group): Place =>
  t.of === 'months' ? 'month' : t.of === 'small windows' ? 'small window' : 'window'
export function tagsOf(bill: Bill): Tag[] {
  const tags = bill.sum.flatMap((t): Tag[] => {
    if (t.kind === 'once') {
      const { id: part, label, price } = t.part
      return [{ part, label, text: [{ text: dollars(price) }], ink: 'plum', place: 'van', at: 0 }]
    }
    if (t.kind === 'grows')
      return [
        {
          part: t.part.id,
          label: t.part.label,
          text: [{ text: dollars(t.part.price) }],
          ink: 'teal',
          place: 'house',
          at: 0,
        },
        {
          part: 'late fee',
          label: 'late fee',
          text: [{ text: `× ${decimal(t.tenths)}` }, { text: String(t.months), up: true }],
          ink: 'coral',
          place: 'house',
          at: 1,
        },
      ]
    // Where nobody knows how many windows there are, one stands for them all (FP-40).
    return Array.from({ length: t.times === 'n' ? 1 : t.times }, (_, at) =>
      t.parts.map((p, i) => ({
        part: p.id,
        label: p.label,
        text: [{ text: dollars(p.price) }],
        ink: inkOf(t, i),
        place: placeOf(t),
        at,
      })),
    ).flat()
  })
  const { whole } = bill
  if (!whole) return tags
  const text = [{ text: `× ${decimal(whole.tenths)}` }]
  return [...tags, { part: whole.id, label: whole.id, text, ink: 'coral', place: 'whole', at: 0 }]
}

// ── the result ──
/** §3: the bill adds itself up. One amount and what it makes, where in the scene it is, and whose it is. */
export interface Step {
  readonly part: PartId
  readonly place: Place
  readonly at: number
  readonly adds: number
  readonly total: number
}
/** Nothing at level 3, where the three houses say it. The late fee adds a month at a time, each more than the last. */
export function stepsOf(bill: Bill, off: readonly PartId[]): Step[] {
  if (bill.ask.kind !== 'total') return []
  const steps: Step[] = []
  let now = 0
  const add = (part: PartId, place: Place, at: number, adds: number): void => {
    now += adds
    steps.push({ part, place, at, adds, total: now })
  }
  for (const t of bill.sum) {
    if (t.kind === 'each') {
      for (let at = 0; at < times(t, 0); at++)
        for (const p of t.parts) if (!off.includes(p.id)) add(p.id, placeOf(t), at, p.price)
      continue
    }
    if (off.includes(t.part.id)) continue
    add(t.part.id, t.kind === 'once' ? 'van' : 'house', 0, t.part.price)
    if (t.kind === 'once' || off.includes('late fee')) continue
    for (let m = 1, was = t.part.price; m <= t.months; m++) {
      const next = (was * t.tenths) / 10
      add('late fee', 'house', m, next - was)
      was = next
    }
  }
  if (bill.whole && !off.includes(bill.whole.id))
    add(bill.whole.id, 'whole', 0, total(bill, off) - now)
  return steps
}

const plain = (text: string): Piece => ({ text })
/** What a bill's parts are worth, as they would be typed: `3 × (25 + 15)`, `1.2 × 30`. */
function worth(bill: Bill, off: readonly PartId[]): string {
  const bits = bill.sum.flatMap((t) => {
    if (t.kind !== 'each') return off.includes(t.part.id) ? [written(t.part.price)] : []
    const mine = t.parts.filter((p) => off.includes(p.id)).map((p) => written(p.price))
    if (mine.length === 0) return []
    const inside = mine.length > 1 ? `(${mine.join(' + ')})` : mine.join('')
    return [`${String(t.times)} × ${inside}`]
  })
  return (bill.whole ? `${decimal(bill.whole.tenths)} × ` : '') + bits.join(' + ')
}
/** FP-10: what the crossed-off part came to. */
export function whyOf(bill: Bill, off: readonly PartId[]): readonly Piece[] {
  const { whole, ask } = bill
  if (ask.kind !== 'total') {
    const each = bill.sum.some((t) => t.kind === 'each' && t.parts.some((p) => off.includes(p.id)))
    return [plain(`${worth(bill, off)} off${each ? '' : ', any n'}`)]
  }
  const by = gone(bill, off)
  const end = by < 0 ? ` = ${written(-by)} more` : ` = ${written(by)} off`
  if (whole && off.includes(whole.id)) {
    const bare = written(total(bill, off))
    const with_ = `${decimal(whole.tenths)} × ${bare}`
    return [plain((by < 0 ? `${bare} − ${with_}` : `${with_} − ${bare}`) + end)]
  }
  const grown = bill.sum.find((t) => t.kind === 'grows')
  if (grown && (off.includes('late fee') || off.includes(grown.part.id))) {
    const less = off.includes(grown.part.id) ? '' : ` − ${written(grown.part.price)}`
    return [
      plain(`${written(grown.part.price)} × ${decimal(grown.tenths)}`),
      { text: String(grown.months), up: true },
      plain(less + end),
    ]
  }
  const text = worth(bill, off)
  // Something paid once is what it is.
  return [plain(text === written(by) ? `${text} off` : text + end)]
}

/** FP-22: one of the three houses. */
export interface House {
  readonly windows: number
  readonly before: number
  readonly after: number
  readonly less: number
}
const lessText = (less: number, each: boolean): string =>
  `${dollars(less)} less${each ? ' for each window' : ', any n'}`
/** What stands in the dashed frame (HS-03, FP-22). */
export const goalText = ({ ask }: Bill): string =>
  ask.kind === 'total' ? written(ask.to) : lessText(ask.less, ask.kind === 'window')

/** Everything the result shows. */
export interface Outcome {
  readonly verdict: Verdict
  readonly right: boolean
  /** What the line really comes to, for where the goal stood (HS-03), and the goal. */
  readonly came: string
  readonly goal: string
  readonly why: readonly Piece[]
  readonly steps: readonly Step[]
  /** Level 3's three, and none elsewhere. */
  readonly houses: readonly House[]
}
export function outcomeOf(bill: Bill, off: readonly PartId[]): Outcome {
  const verdict = judge(bill, off)
  const open = bill.ask.kind !== 'total'
  const [one = 0, two = 0] = open ? HOUSES.map((n) => gone(bill, off, n)) : []
  const each = one !== two
  return {
    verdict,
    right: verdict === 'right',
    came: open ? lessText(each ? one / HOUSES[0] : one, each) : written(total(bill, off)),
    goal: goalText(bill),
    why: whyOf(bill, off),
    steps: stepsOf(bill, off),
    houses: open
      ? HOUSES.map((windows) => ({
          windows,
          before: total(bill, [], windows),
          after: total(bill, off, windows),
          less: gone(bill, off, windows),
        }))
      : [],
  }
}
