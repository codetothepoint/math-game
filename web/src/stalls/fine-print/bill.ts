// What a bill comes to, and what crossing extras off does to it (specs/stalls/w09-fine-print.md §2 to §4). Every amount is kept as a
// whole number over a power of ten until it is known to be whole dollars, so nothing is ever rounded (HS-16).
import { comma } from '../shop/tens.ts'
import type { Bill, ExtraId, Group, PartId, StaysId, Term } from './rounds.ts'

/** FP-22: how many windows the three houses have. */
export const HOUSES = [2, 5, 9] as const

/** FP-04: whether it is one of those that can't be crossed off. */
export const stays = (id: PartId): id is StaysId => id === 'glass and labor' || id === 'discount'

type Amount = readonly [over: number, under: number]
const pow = (base: number, times: number): number => {
  let v = 1
  for (let i = 0; i < times; i++) v *= base
  return v
}
const plus = ([a, b]: Amount, [c, d]: Amount): Amount =>
  b === d ? [a + c, b] : [a * d + c * b, b * d]
const same = ([a, b]: Amount, [c, d]: Amount): boolean => a * d === c * b

/** Every price on the bill, and what multiplies one or all of it, as they stand on the paper from left to right. */
function allOf(bill: Bill): PartId[] {
  return [
    ...(bill.whole ? [bill.whole.id] : []),
    ...bill.sum.flatMap((t): PartId[] =>
      t.kind === 'once'
        ? [t.part.id]
        : t.kind === 'each'
          ? t.parts.map((p) => p.id)
          : [t.part.id, 'pay later'],
    ),
  ]
}
/** FP-06: those that can be crossed off. */
export const partsOf = (bill: Bill): ExtraId[] => allOf(bill).flatMap((p) => (stays(p) ? [] : [p]))
/** FP-04: those that can't. */
export const staysOf = (bill: Bill): StaysId[] => allOf(bill).filter(stays)

const times = (t: Group, n: number): number => (t.times === 'n' ? n : t.times)
const isOff = (id: PartId, off: readonly ExtraId[]): boolean => !stays(id) && off.includes(id)
function termOf(t: Term, off: readonly ExtraId[], n: number): Amount {
  if (t.kind === 'each')
    return [times(t, n) * t.parts.reduce((s, p) => s + (isOff(p.id, off) ? 0 : p.price), 0), 1]
  if (t.kind === 'once') return [isOff(t.part.id, off) ? 0 : t.part.price, 1]
  // FP-24: paying now leaves the glass and labor as they are.
  if (off.includes('pay later')) return [t.part.price, 1]
  return [t.part.price * pow(t.tenths, t.years), pow(10, t.years)]
}
/** What the bill comes to with those parts off. `n` is the number of windows where that is a letter. */
export function exact(bill: Bill, off: readonly ExtraId[], n = 0): Amount {
  const [a, b] = bill.sum.map((t) => termOf(t, off, n)).reduce(plus, [0, 1])
  return bill.whole && !isOff(bill.whole.id, off) ? [a * bill.whole.tenths, b * 10] : [a, b]
}
export const isWhole = ([a, b]: Amount): boolean => a % b === 0
/** The same in dollars. FP-23, FP-24: every round's come out whole, whatever is crossed off. */
export function total(bill: Bill, off: readonly ExtraId[], n = 0): number {
  const [a, b] = exact(bill, off, n)
  if (a % b !== 0) throw new Error(`not in whole dollars: ${bill.id}`)
  return a / b
}
/** Dollars the bill drops by. */
export const gone = (bill: Bill, off: readonly ExtraId[], n = 0): number =>
  total(bill, [], n) - total(bill, off, n)

/** §3, and FP-22 for the last three: saves more with more windows, saves the same for all, and another price. */
export type Verdict = 'right' | 'tooMuch' | 'tooLittle' | 'grows' | 'same' | 'other'
export function judge(bill: Bill, off: readonly ExtraId[]): Verdict {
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

/** Every way to cross off as many extras as the round asks for. */
export function waysOf(bill: Bill): ExtraId[][] {
  const parts = partsOf(bill)
  return bill.cut === 1
    ? parts.map((p) => [p])
    : parts.flatMap((p, i) => parts.slice(i + 1).map((q) => [p, q]))
}
/** The one way that is right: where the hand of a first round points (SH-01). */
export function answerOf(bill: Bill): readonly ExtraId[] {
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
  /** Only a chip can be crossed off, and only an extra has one (FP-04). */
  readonly kind: 'chip' | 'number' | 'sign' | 'open' | 'close'
  readonly text: readonly Piece[]
  readonly ink: Ink
  /** What stands under it. */
  readonly label: string | null
  /** What a tap on it crosses off. */
  readonly part: ExtraId | null
  /** What it is where it stays (FP-04). */
  readonly stays: StaysId | null
  /** It is crossed off, or for a sign goes pale, with any of these. */
  readonly goesWith: readonly ExtraId[]
}
export interface Paper {
  readonly tokens: readonly Token[]
  /** FP-40: the tokens a second line may start with, the best place first. Each is a plus. */
  readonly breaks: readonly number[]
}

const sign = (text: string, goesWith: readonly ExtraId[] = []): Token => ({
  kind: text === '(' ? 'open' : text === ')' ? 'close' : 'sign',
  text: [{ text }],
  ink: 'ink',
  ...{ label: null, part: null, stays: null },
  goesWith,
})
/** A price: a chip where it is an extra, and a plain number where it stays. */
const price = (id: PartId, label: string, ink: Ink, text: readonly Piece[]): Token =>
  stays(id)
    ? { kind: 'number', text, ink, label, part: null, stays: id, goesWith: [] }
    : { kind: 'chip', text, ink, label, part: id, stays: null, goesWith: [id] }
const count = (text: string, label: string): Token => ({
  ...{ kind: 'number', text: [{ text }], ink: 'blue', label },
  ...{ part: null, stays: null, goesWith: [] },
})
/** HS-02. The first extra in a group is how much there is of something and the next is one more each time; what stays has plain ink. */
function inkOf(t: Group, id: PartId): Ink {
  if (stays(id)) return 'ink'
  const extras = t.parts.filter((p) => !stays(p.id))
  return extras.length > 1 && extras[0]?.id === id ? 'teal' : 'coral'
}
const wholeInk = (id: PartId): Ink => (stays(id) ? 'ink' : 'coral')
const onceInk = (id: PartId): Ink => (stays(id) ? 'ink' : 'plum')

/** FP-23: what a multiplier of the whole bill is called, and FP-24 what paying only after so many years is. */
export const wholeLabel = (id: 'rush' | 'discount'): string => `${id}, on everything`
export const laterLabel = (years: number): string => `pay in ${String(years)} years`

function termTokens(t: Term): Token[] {
  const own = (id: PartId, label: string, v: number, ink: Ink): Token =>
    price(id, label, ink, [{ text: written(v) }])
  if (t.kind === 'once') return [own(t.part.id, t.part.label, t.part.price, onceInk(t.part.id))]
  if (t.kind === 'grows')
    return [
      own(t.part.id, t.part.label, t.part.price, 'ink'),
      sign('×', ['pay later']),
      price('pay later', laterLabel(t.years), 'coral', [
        { text: decimal(t.tenths) },
        { text: String(t.years), up: true },
      ]),
    ]
  const parts = t.parts.flatMap((p, i) => [
    ...(i > 0 ? [sign('+')] : []),
    own(p.id, p.label, p.price, inkOf(t, p.id)),
  ])
  return [
    count(String(t.times), t.of),
    sign('×'),
    ...(t.parts.length > 1 ? [sign('('), ...parts, sign(')')] : parts),
  ]
}
/** FP-01: the bill as an expression, from left to right. What is crossed off changes no token, so nothing ever moves. `brief`: with the shorter name of what is on everything. */
export function paperOf(bill: Bill, brief = false): Paper {
  const tokens: Token[] = []
  const breaks: number[] = []
  if (bill.whole)
    tokens.push(
      price(
        bill.whole.id,
        brief ? bill.whole.id : wholeLabel(bill.whole.id),
        wholeInk(bill.whole.id),
        [{ text: decimal(bill.whole.tenths) }],
      ),
      sign('×', stays(bill.whole.id) ? [] : [bill.whole.id]),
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
export const isStruck = (token: Token, off: readonly ExtraId[]): boolean =>
  token.goesWith.some((p) => off.includes(p))

// ── in the scene ──
export type Place = 'van' | 'window' | 'small window' | 'house' | 'year' | 'whole'
/** FP-02: a price tag in the scene. All those of an extra are crossed off together (FP-03), and one of what stays never is (FP-04). */
export interface Tag {
  readonly part: PartId
  readonly label: string
  readonly text: readonly Piece[]
  readonly ink: Ink
  readonly place: Place
  /** Which window or year, from 0. */
  readonly at: number
}
const placeOf = (t: Group): Place =>
  t.of === 'years' ? 'year' : t.of === 'small windows' ? 'small window' : 'window'
export function tagsOf(bill: Bill): Tag[] {
  const tags = bill.sum.flatMap((t): Tag[] => {
    if (t.kind === 'once') {
      const { id: part, label, price } = t.part
      return [
        { part, label, text: [{ text: dollars(price) }], ink: onceInk(part), place: 'van', at: 0 },
      ]
    }
    if (t.kind === 'grows')
      return [
        {
          part: t.part.id,
          label: t.part.label,
          text: [{ text: dollars(t.part.price) }],
          ink: 'ink',
          place: 'house',
          at: 0,
        },
        {
          part: 'pay later',
          label: laterLabel(t.years),
          text: [{ text: `× ${decimal(t.tenths)}` }, { text: String(t.years), up: true }],
          ink: 'coral',
          place: 'house',
          at: 1,
        },
      ]
    // Where nobody knows how many windows there are, one stands for them all (FP-40).
    return Array.from({ length: t.times === 'n' ? 1 : t.times }, (_, at) =>
      t.parts.map((p) => ({
        part: p.id,
        label: p.label,
        text: [{ text: dollars(p.price) }],
        ink: inkOf(t, p.id),
        place: placeOf(t),
        at,
      })),
    ).flat()
  })
  const { whole } = bill
  if (!whole) return tags
  const text = [{ text: `× ${decimal(whole.tenths)}` }]
  const ink = wholeInk(whole.id)
  return [
    ...tags,
    { part: whole.id, label: wholeLabel(whole.id), text, ink, place: 'whole', at: 0 },
  ]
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
/**
 * Nothing at level 3, where the three houses say it. The glass and labor come first wherever they stand, because the bar is cut
 * short in them (§3). Paying later adds a year at a time, each more than the last.
 */
export function stepsOf(bill: Bill, off: readonly ExtraId[]): Step[] {
  if (bill.ask.kind !== 'total') return []
  const steps: Step[] = []
  let now = 0
  const add = (part: PartId, place: Place, at: number, adds: number): void => {
    now += adds
    steps.push({ part, place, at, adds, total: now })
  }
  const starts = (t: Term): boolean => t.kind !== 'each' && stays(t.part.id)
  for (const t of [...bill.sum.filter(starts), ...bill.sum.filter((u) => !starts(u))]) {
    if (t.kind === 'each') {
      for (let at = 0; at < times(t, 0); at++)
        for (const p of t.parts) if (!isOff(p.id, off)) add(p.id, placeOf(t), at, p.price)
      continue
    }
    if (isOff(t.part.id, off)) continue
    add(t.part.id, t.kind === 'once' ? 'van' : 'house', 0, t.part.price)
    if (t.kind === 'once' || off.includes('pay later')) continue
    for (let y = 1, was = t.part.price; y <= t.years; y++) {
      const next = (was * t.tenths) / 10
      add('pay later', 'house', y, next - was)
      was = next
    }
  }
  if (bill.whole && !isOff(bill.whole.id, off))
    add(bill.whole.id, 'whole', 0, total(bill, off) - now)
  return steps
}

const plain = (text: string): Piece => ({ text })
/** What a bill's extras are worth, as they would be typed: `3 × (25 + 15)`, `1.2 × 30`. */
function worth(bill: Bill, off: readonly ExtraId[]): string {
  const bits = bill.sum.flatMap((t) => {
    if (t.kind !== 'each') return isOff(t.part.id, off) ? [written(t.part.price)] : []
    const mine = t.parts.filter((p) => isOff(p.id, off)).map((p) => written(p.price))
    if (mine.length === 0) return []
    const inside = mine.length > 1 ? `(${mine.join(' + ')})` : mine.join('')
    return [`${String(t.times)} × ${inside}`]
  })
  return (bill.whole ? `${decimal(bill.whole.tenths)} × ` : '') + bits.join(' + ')
}
/** FP-10: what the crossed-off part came to. */
export function whyOf(bill: Bill, off: readonly ExtraId[]): readonly Piece[] {
  const { whole, ask } = bill
  if (ask.kind !== 'total') {
    const each = bill.sum.some((t) => t.kind === 'each' && t.parts.some((p) => isOff(p.id, off)))
    return [plain(`${worth(bill, off)} off${each ? '' : ', any n'}`)]
  }
  const by = written(gone(bill, off))
  const end = ` = ${by} off`
  if (whole && off.includes('rush')) {
    const bare = written(total(bill, off))
    return [plain(`${decimal(whole.tenths)} × ${bare} − ${bare}${end}`)]
  }
  const grown = bill.sum.find((t) => t.kind === 'grows')
  if (grown && off.includes('pay later')) {
    const owed = written(grown.part.price)
    return [
      plain(`${owed} × ${decimal(grown.tenths)}`),
      { text: String(grown.years), up: true },
      plain(` − ${owed}${end}`),
    ]
  }
  const text = worth(bill, off)
  // Something paid once is what it is.
  return [plain(text === by ? `${text} off` : text + end)]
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
export function outcomeOf(bill: Bill, off: readonly ExtraId[]): Outcome {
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
