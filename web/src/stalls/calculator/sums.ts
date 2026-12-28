// What a calculator types, writes and works out (specs/stalls/w09-hollow-shops.md HS-21). Nothing here draws.

/** The keys, as a row of the calculator has them. */
export const KEYS = [
  ['7', '8', '9', '÷', '⌫'],
  ['4', '5', '6', '×', 'C'],
  ['1', '2', '3', '−', '^'],
  ['0', '.', '=', '+'],
] as const
export type CalcKey = (typeof KEYS)[number][number]
export const SPOKEN: Readonly<Record<string, string>> = {
  '÷': 'divided by',
  '×': 'times',
  '−': 'minus',
  '+': 'plus',
  '^': 'to the power of',
  '.': 'point',
  '=': 'equals',
  '⌫': 'back one',
  C: 'clear',
}
const OPS = ['+', '−', '×', '÷', '^'] as const
type Op = (typeof OPS)[number]
const isOp = (t: string): t is Op => (OPS as readonly string[]).includes(t)

export interface Calc {
  /** Numbers and signs, in the order they were typed. The last number may still be growing: "1." for one. */
  readonly typed: readonly string[]
  /** What the last = came to, or null where nothing has been worked out since the last key. */
  readonly out: Answer | null
}
export type Answer = { readonly value: number; readonly exact: boolean } | 'none'
export const CLEAR: Calc = Object.freeze({ typed: Object.freeze([]), out: null })

/** A number has at most this many digits, and what is typed at most so many parts. */
const DIGITS = 7
const PARTS = 15
const isNumber = (t: string | undefined): t is string => t !== undefined && !isOp(t)

export function press(c: Calc, key: CalcKey): Calc {
  const last = c.typed.at(-1)
  const to = (typed: readonly string[]): Calc => ({ typed, out: null })
  if (key === 'C') return CLEAR
  if (key === '⌫') {
    // After = it only takes the answer away, so a slip can be mended.
    if (c.out !== null) return to(c.typed)
    if (last === undefined) return c
    return to(last.length > 1 ? [...c.typed.slice(0, -1), last.slice(0, -1)] : c.typed.slice(0, -1))
  }
  if (key === '=') {
    const typed = isNumber(last) ? c.typed : c.typed.slice(0, -1)
    return typed.length === 0 ? c : { typed, out: workOut(typed) }
  }
  if (isOp(key)) {
    // A sign after an answer goes on from the answer.
    if (c.out !== null && c.out !== 'none') return to([plainly(c.out.value), key])
    if (!isNumber(last)) return last === undefined ? c : to([...c.typed.slice(0, -1), key])
    return c.typed.length >= PARTS ? c : to([...c.typed, key])
  }
  // A digit or a point. After an answer it starts afresh.
  if (c.out !== null) return to([key === '.' ? '0.' : key])
  if (!isNumber(last))
    return c.typed.length >= PARTS ? c : to([...c.typed, key === '.' ? '0.' : key])
  if (key === '.' && last.includes('.')) return c
  if (last.replace(/\D/g, '').length >= DIGITS) return c
  return to([...c.typed.slice(0, -1), last === '0' && key !== '.' ? key : last + key])
}

/** An answer as it can be typed back in. */
const plainly = (v: number): string => String(Number(v.toPrecision(8)))

/** Powers first, from the right; then × and ÷; then + and −. */
export function workOut(typed: readonly string[]): Answer {
  const numbers = typed.filter(isNumber).map(Number)
  const signs = typed.filter(isOp)
  if (numbers.some((v) => !Number.isFinite(v)) || signs.length !== numbers.length - 1) return 'none'
  const fold = (which: readonly Op[], right = false): void => {
    for (;;) {
      const i = right
        ? signs.findLastIndex((s) => which.includes(s))
        : signs.findIndex((s) => which.includes(s))
      if (i < 0) return
      const [a = 0, b = 0] = [numbers[i], numbers[i + 1]]
      const s = signs[i]
      const v =
        s === '^' ? a ** b : s === '×' ? a * b : s === '÷' ? a / b : s === '+' ? a + b : a - b
      numbers.splice(i, 2, v)
      signs.splice(i, 1)
    }
  }
  fold(['^'], true)
  fold(['×', '÷'])
  fold(['+', '−'])
  const [value = NaN] = numbers
  if (!Number.isFinite(value) || Math.abs(value) >= 1e12) return 'none'
  const short = Number(value.toPrecision(8))
  // What is left past the eighth digit is the machine's own rounding where it is very small, and a real tail where it isn't.
  return { value: short, exact: Math.abs(value - short) <= Math.abs(value) * 1e-13 }
}
/** "207.36", "10,240", "≈ 1.126825". */
export const answerText = (a: Answer): string =>
  a === 'none'
    ? 'can’t do that'
    : (a.exact ? '' : '≈ ') + a.value.toLocaleString('en-US', { maximumFractionDigits: 8 })

/** What is typed, as people write it: each piece, and whether it stands raised. */
export function pieces(typed: readonly string[]): readonly { text: string; up: boolean }[] {
  return typed.flatMap((t, i) =>
    t === '^'
      ? i === typed.length - 1
        ? [{ text: '□', up: true }]
        : []
      : [{ text: t, up: typed[i - 1] === '^' }],
  )
}
export const spoken = (typed: readonly string[]): string =>
  typed.map((t) => SPOKEN[t] ?? t).join(' ')
