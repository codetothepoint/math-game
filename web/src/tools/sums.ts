// What a calculator types, writes and works out (specs/stalls/w09-hollow-shops.md HS-16, HS-21). Nothing here draws.
// Everything is worked out in fractions of whole numbers. The machine's own rounded numbers come in only where no fraction says it:
// at a root that doesn't come out even.

/** The keys, as a row of the calculator has them, and those that are twice as wide. Every row is six wide. */
export const KEYS = [
  ['7', '8', '9', '÷', '⌫', 'C'],
  ['4', '5', '6', '×', '(', ')'],
  ['1', '2', '3', '−', '^'],
  ['0', '.', '+', '='],
] as const
export type CalcKey = (typeof KEYS)[number][number]
export const WIDE: readonly CalcKey[] = ['^', '0', '=']
export const SPOKEN: Readonly<Record<string, string>> = {
  '÷': 'divided by',
  '×': 'times',
  '−': 'minus',
  '+': 'plus',
  '^': 'to the power of',
  '(': 'open parenthesis',
  ')': 'close parenthesis',
  '.': 'point',
  '=': 'equals',
  '⌫': 'back one',
  C: 'clear',
}
const OPS = ['+', '−', '×', '÷', '^'] as const
type Op = (typeof OPS)[number]
const isOp = (t: string | undefined): t is Op =>
  (OPS as readonly (string | undefined)[]).includes(t)

// ── numbers ──
export interface Fraction {
  readonly over: bigint
  /** Above 0. */
  readonly under: bigint
}
/** `about`: no fraction says it. */
export type Num = Fraction | { readonly about: number }
/** There is no such number, or it is far too big to be shown. */
type Fail = 'none' | 'big'
type Got = Num | Fail

export interface Answer {
  readonly value: Num
  /** At most eight digits, without a sign that it is rounded: "207.36", "163,840", "215 million". */
  readonly text: string
  /** The text says it all: nothing was rounded off. */
  readonly exact: boolean
}
export interface Calc {
  /** Numbers, signs and parentheses in the order they were typed. The last number may still be growing: "1." for one. */
  readonly typed: readonly string[]
  /** What the last = came to, or null where nothing has been worked out since the last key. */
  readonly out: Answer | Fail | null
  /** The first of what is typed is an answer that was gone on from, with all that its text leaves out. */
  readonly from: Num | null
  /** The last key was refused, and so is a digit, a point or a ( until another key is taken: it would join an exponent that is done. */
  readonly barred?: true
}
export const CLEAR: Calc = Object.freeze({ typed: Object.freeze([]), out: null, from: null })

const abs = (v: bigint): bigint => (v < 0n ? -v : v)
function gcd(a: bigint, b: bigint): bigint {
  let [x, y] = [abs(a), abs(b)]
  while (y) [x, y] = [y, x % y]
  return x
}
export function fraction(over: bigint, under: bigint): Fraction {
  const sign = under < 0n ? -1n : 1n
  const k = gcd(over, under) * sign
  return { over: over / k, under: under / k }
}
/** "12.5" as it stands. */
function read(typed: string): Fraction {
  const [whole = '', part = ''] = typed.split('.')
  return fraction(BigInt(whole + part), 10n ** BigInt(part.length))
}
const FINE = 10n ** 40n
export const roughly = (v: Num): number =>
  'about' in v ? v.about : Number((v.over * FINE) / v.under) / Number(FINE)
const rough = (v: number): Got =>
  Number.isNaN(v) ? 'none' : Number.isFinite(v) ? { about: v } : 'big'

const bits = (v: bigint): number => abs(v).toString(16).length * 4
/** More than this isn't multiplied out: it would take the machine too long. */
const MOST_BITS = 100_000
function whole(base: Fraction, times: bigint): Got {
  if (times < 0n) {
    if (base.over === 0n) return 'none'
    return whole(fraction(base.under, base.over), -times)
  }
  const size = Math.max(bits(base.over), bits(base.under))
  if (abs(base.over) <= 1n && base.under === 1n)
    return { over: base.over ** (times % 2n || (times ? 2n : 0n)), under: 1n }
  if (times <= BigInt(MOST_BITS) && size * Number(times) <= MOST_BITS)
    return { over: base.over ** times, under: base.under ** times }
  return rough(roughly(base) ** Number(times))
}
/** The whole number whose power that is, if there is one. */
function rootOf(v: bigint, by: number): bigint | null {
  const near = Math.round(Number(v) ** (1 / by))
  return Number.isSafeInteger(near) && BigInt(near) ** BigInt(by) === v ? BigInt(near) : null
}
function power(a: Num, b: Num): Got {
  if (!('about' in b) && b.under === 1n && !('about' in a)) return whole(a, b.over)
  if (!('about' in a) && !('about' in b) && a.over >= 0n && b.under <= 64n) {
    const by = Number(b.under)
    const [over, under] = [rootOf(a.over, by), rootOf(a.under, by)]
    if (over !== null && under !== null) return whole({ over, under }, b.over)
  }
  return rough(roughly(a) ** roughly(b))
}
function apply(a: Got, sign: Op, b: Got): Got {
  if (typeof a === 'string') return a
  if (typeof b === 'string') return b
  if (sign === '^') return power(a, b)
  if (sign === '÷' && ('about' in b ? b.about === 0 : b.over === 0n)) return 'none'
  if ('about' in a || 'about' in b) {
    const [x, y] = [roughly(a), roughly(b)]
    return rough(sign === '×' ? x * y : sign === '÷' ? x / y : sign === '+' ? x + y : x - y)
  }
  switch (sign) {
    case '×':
      return fraction(a.over * b.over, a.under * b.under)
    case '÷':
      return fraction(a.over * b.under, a.under * b.over)
    case '+':
      return fraction(a.over * b.under + b.over * a.under, a.under * b.under)
    case '−':
      return fraction(a.over * b.under - b.over * a.under, a.under * b.under)
  }
}

/** Parentheses first, then powers, then × and ÷, then + and −. What is typed is whole: every ( has its ). */
export function workOut(typed: readonly string[], from: Num | null = null): Answer | Fail {
  let i = 0
  const atom = (): Got => {
    const t = typed[i++]
    if (t === '(') {
      const v = sum()
      i++
      return v
    }
    if (i === 1 && from) return from
    return t !== undefined && /^\d/.test(t) ? read(t) : 'none'
  }
  const row = (signs: readonly Op[], next: () => Got) => (): Got => {
    let v = next()
    for (let s = typed[i]; isOp(s) && signs.includes(s); s = typed[i]) {
      i++
      v = apply(v, s, next())
    }
    return v
  }
  const sum: () => Got = row(['+', '−'], row(['×', '÷'], row(['^'], atom)))
  const v = sum()
  return typeof v === 'string' ? v : answerOf(v)
}

// ── what is shown ──
/** An answer has at most this many digits, and one that needs more is said in millions, to three. */
export const DIGITS = 8
const UNITS = [
  ['million', 10n ** 6n],
  ['billion', 10n ** 9n],
  ['trillion', 10n ** 12n],
] as const
/** Rounded to so many places after the point: "0.33", and whether that is all of it. */
function placed(v: Fraction, places: number): { scaled: bigint; text: string; exact: boolean } {
  const ten = 10n ** BigInt(places)
  const scaled = (2n * v.over * ten + v.under) / (2n * v.under)
  const [w, p] = [scaled / ten, String(scaled % ten).padStart(places, '0')]
  const part = places ? p.replace(/0+$/, '') : ''
  return {
    scaled,
    text: w.toLocaleString('en-US') + (part ? `.${part}` : ''),
    exact: scaled * v.under === v.over * ten,
  }
}
function answerOf(value: Num): Answer | Fail {
  const minus = 'about' in value ? value.about < 0 : value.over < 0n
  let v: Fraction
  if ('about' in value) {
    // More than eight digits of it, so that nothing is lost here.
    const size = Math.abs(value.about)
    if (size >= 1e15) return 'big'
    v = fraction(BigInt(Math.round(size * 2 ** 40)), 2n ** 40n)
    if (size < 1) v = fraction(BigInt(Math.round(size * 1e15)), 10n ** 15n)
  } else v = { over: abs(value.over), under: value.under }
  const say = (text: string, exact: boolean): Answer => ({
    value,
    text: minus && /[1-9]/.test(text) ? `−${text}` : text,
    exact: exact && !('about' in value),
  })
  const front = v.over / v.under
  const digits = front === 0n ? 0 : String(front).length
  if (digits <= DIGITS) {
    const it = placed(v, DIGITS - digits)
    if (it.scaled < 10n ** BigInt(DIGITS) || digits < DIGITS) return say(it.text, it.exact)
  }
  for (const [name, unit] of UNITS) {
    const part = fraction(v.over, v.under * unit)
    const n = String(part.over / part.under).length
    if (n > 3) continue
    const it = placed(part, 3 - n)
    if (it.scaled < 1000n || n < 3) return say(`${it.text} ${name}`, it.exact)
  }
  return 'big'
}
/** "207.36", "10,240", "≈ 1.126825". */
export const answerText = (a: Answer | Fail): string =>
  a === 'none'
    ? 'can’t do that'
    : a === 'big'
      ? 'too big to show'
      : `${a.exact ? '' : '≈ '}${a.text}`

// ── typing ──
/** A number that is typed has at most eight digits too, and what is typed at most so many parts. */
export const PARTS = 17
const isNumber = (t: string | undefined): t is string =>
  t !== undefined && !isOp(t) && t !== '(' && t !== ')'
/** Something that a sign can come after. */
const isWhole = (t: string | undefined): t is string => t === ')' || isNumber(t)

/** For each of what is typed whether it stands raised; and whether the next would, within parentheses that are still open. */
function raised(typed: readonly string[]): {
  readonly up: readonly boolean[]
  readonly next: boolean
} {
  const open: boolean[] = []
  const up = typed.map((t, i) => {
    const here = open.at(-1) ?? false
    const its = here || typed[i - 1] === '^'
    if (t === '(') open.push(its)
    if (t === ')') open.pop()
    return its
  })
  return { up, next: open.at(-1) ?? false }
}
const open = (typed: readonly string[]): number =>
  typed.reduce((n, t) => n + (t === '(' ? 1 : t === ')' ? -1 : 0), 0)

/** The key can't go there: nothing of what is typed has changed. */
export const refused = (before: Calc, after: Calc, key: CalcKey): boolean =>
  key !== 'C' && key !== '⌫' && (after === before || !!after.barred)

/** Answers `c` itself where the key has nothing to do there, or `c` with its bar up. */
export function press(c: Calc, key: CalcKey): Calc {
  const { typed, from } = c
  const last = typed.at(-1)
  const to = (next: readonly string[]): Calc => ({ typed: next, out: null, from })
  const afresh = (first: string): Calc => ({ typed: [first], out: null, from: null })
  if (key === 'C') return CLEAR
  if (key === '⌫') {
    // After = it only takes the answer away, so a slip can be mended.
    if (c.out !== null) return to(typed)
    if (last === undefined) return c
    // An answer that was gone on from goes in one go.
    if (typed.length === 1 && from) return CLEAR
    return to(last.length > 1 ? [...typed.slice(0, -1), last.slice(0, -1)] : typed.slice(0, -1))
  }
  if (key === '=') {
    // What is still open is closed, once what leads nowhere is gone.
    const all = [...typed]
    while (all.length && !isWhole(all.at(-1))) all.pop()
    if (all.length === 0) return c
    for (let n = open(all); n > 0; n--) all.push(')')
    return { typed: all, out: workOut(all, from), from }
  }
  const done = c.out !== null && typeof c.out !== 'string' ? c.out : null
  if (isOp(key)) {
    // A sign after an answer goes on from the answer, with all of its digits.
    if (done) return { typed: [carried(done.text), key], out: null, from: done.value }
    // A second sign takes the first one's place.
    const all = isOp(last) ? typed.slice(0, -1) : typed
    if (!isWhole(all.at(-1))) return c
    // An exponent has none of its own, which nobody could read here: (2^3)^2 needs its parentheses.
    if (key === '^') {
      const { up, next } = raised(all)
      // Nor does the number that was meant for it join the first one: 2^3, and then a 2, would be 2^32.
      if (next || up.at(-1)) return { ...c, barred: true }
    }
    return all.length >= PARTS ? c : to([...all, key])
  }
  if (key === ')')
    return c.out === null && open(typed) > 0 && isWhole(last) ? to([...typed, key]) : c
  if (c.barred) return c
  // A digit, a point or an opening parenthesis. After an answer it starts afresh.
  const first = key === '.' ? '0.' : key
  if (c.out !== null || (typed.length === 1 && from)) return afresh(first)
  if (key !== '(' && isNumber(last)) {
    if (key === '.' && last.includes('.')) return c
    if (last.replace(/\D/g, '').length >= DIGITS) return c
    return to([...typed.slice(0, -1), last === '0' && key !== '.' ? key : last + key])
  }
  if (typed.length >= PARTS) return c
  // Right after a number, or a ), it can only be times.
  return to([...typed, ...(isWhole(last) ? ['×'] : []), first])
}
/** An answer as a part of what is typed: without commas, as what is typed has none, and never a minus right after another sign. */
const carried = (text: string): string => {
  const plain = text.replaceAll(',', '')
  return /^\d[\d.]*$/.test(plain) ? plain : `(${plain})`
}

/** What is typed, as people write it: each piece, and whether it stands raised. An empty place is an exponent still to come. */
export function pieces(typed: readonly string[]): readonly { text: string; up: boolean }[] {
  const { up } = raised(typed)
  const all = typed.flatMap((t, i) => (t === '^' ? [] : [{ text: t, up: up[i] ?? false }]))
  const last = typed.at(-1)
  return last === '^' || (last === '(' && typed.at(-2) === '^')
    ? [...all, { text: '□', up: true }]
    : all
}
export const spoken = (typed: readonly string[]): string =>
  typed.map((t) => SPOKEN[t] ?? t.replace(/[()]/g, '').replace('−', 'minus ')).join(' ')
/** An answer as it is said. */
export const answerSaid = (a: Answer | Fail): string =>
  answerText(a).replace('≈', 'about').replace('−', 'minus ')
