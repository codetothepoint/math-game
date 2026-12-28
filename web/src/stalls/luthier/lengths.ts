// The Luthier's numbers (specs/stalls/w09-luthier.md LU-10, LU-21, LU-25; specs/stalls/w09-hollow-shops.md HS-16): every length
// is so many sixtieths of a centimeter and so many sixtieths of a root of them, both whole, because halves, thirds, quarters and
// fifths all are. The root is √2, but for a diamond whose own width is another one (LU-24), which only plain pieces lie beside. What fits is settled in those whole numbers. Jumps of frets are whole twelfths of an exponent of 2.

/** (a + r√of) / 60 centimeters: √2 where `of` isn't there. */
export interface Length {
  readonly a: number
  readonly r: number
  readonly of?: number
}
export const CM = 60
export const NONE: Length = Object.freeze({ a: 0, r: 0 })
export const plain = (a: number): Length => Object.freeze({ a, r: 0 })
export const rooted = (a: number, r: number, of = 2): Length =>
  Object.freeze(of === 2 ? { a, r } : { a, r, of })
export const rootOf = ({ of = 2 }: Length): number => of
export const plus = (x: Length, y: Length): Length => {
  if (x.r && y.r && rootOf(x) !== rootOf(y)) throw new Error('two kinds of root in one length')
  return rooted(x.a + y.a, x.r + y.r, rootOf(x.r ? x : y))
}
export const minus = (x: Length, y: Length): Length => plus(x, rooted(-y.a, -y.r, rootOf(y)))
export const total = (all: readonly Length[]): Length => all.reduce(plus, NONE)

export type Sign = -1 | 0 | 1
const signOf = (v: number): Sign => (v > 0 ? 1 : v < 0 ? -1 : 0)
/** Whether it is more than nothing or less, without ever working the root out: a² against 2r². */
export function sign({ a, r, of = 2 }: Length): Sign {
  const [p, q] = [signOf(a), signOf(r)]
  if (p === q || q === 0) return p
  if (p === 0) return q
  return a * a > of * r * r ? p : q
}
export const compare = (x: Length, y: Length): Sign => sign(minus(x, y))
export const size = (x: Length): Length => (sign(x) < 0 ? minus(NONE, x) : x)

/** In centimeters, for drawing it. Never for judging. */
export const worth = ({ a, r, of = 2 }: Length): number => (a + r * Math.sqrt(of)) / CM

/** A number as it is written, and whether that is all of it. */
export interface Reading {
  readonly text: string
  readonly exact: boolean
}
const point = (m: number, places: number): string => {
  const digits = String(m).padStart(places + 1, '0')
  return `${digits.slice(0, -places)}.${digits.slice(-places)}`
}
/** LU-10: as many decimals as asked for, rounded by the exact number; what ends has no zeros after it. Not for less than 0. */
export function reading(x: Length, places = 3): Reading {
  const ten = 10 ** places
  if (x.r === 0 && (x.a * ten) % CM === 0)
    return { text: String(Number(point((x.a * ten) / CM, places))), exact: true }
  // m stands when the length is at least m less a half of the last decimal, and less than m and a half of it.
  const over = (m: number): boolean =>
    sign(rooted(2 * ten * x.a - (2 * m - 1) * CM, 2 * ten * x.r, rootOf(x))) >= 0
  let m = Math.round(worth(x) * ten)
  while (!over(m)) m--
  while (over(m + 1)) m++
  return { text: point(m, places), exact: false }
}
export const said = ({ text, exact }: Reading): string => (exact ? text : `about ${text}`)

/** 2 to so many twelfths, rounded the same way: m/10^places against it, both to the twelfth power. */
export function power(twelfths: number, places: number): Reading {
  const ten = 10 ** places
  if (twelfths % 12 === 0) return { text: String(2 ** (twelfths / 12)), exact: true }
  const goal = 2n ** BigInt(twelfths) * BigInt(2 * ten) ** 12n
  const over = (m: number): boolean => BigInt(2 * m - 1) ** 12n <= goal
  let m = Math.round(2 ** (twelfths / 12) * ten)
  while (!over(m)) m--
  while (over(m + 1)) m++
  return { text: point(m, places), exact: false }
}

// ── as it is written ──
export interface Fraction {
  readonly top: number
  readonly bottom: number
}
export function reduced(top: number, bottom: number): Fraction {
  const common = (x: number, y: number): number => (y === 0 ? x : common(y, x % y))
  const by = common(top, bottom)
  return { top: top / by, bottom: bottom / by }
}
/** One thing on the paper or on a piece, from left to right. */
export type Mark =
  /** 3, 1/2 or 3 3/5: no `whole` where there is only the fraction, no `part` where there is none. */
  | { readonly kind: 'number'; readonly whole: number | null; readonly part: Fraction | null }
  /** √2, or a share of it, ¾√2, or so many, 2√2. `gone`: crossed out, since they cancel each other. */
  | {
      readonly kind: 'root'
      readonly share: Fraction | null
      readonly of: number
      readonly gone: boolean
    }
  | { readonly kind: 'sign'; readonly sign: '+' | '−' | '×' }
  | { readonly kind: 'open' }
  | { readonly kind: 'close' }
  /** 2^(5/12), the exponent raised and in its parentheses (HS-04). */
  | { readonly kind: 'power'; readonly base: 2; readonly exponent: Fraction }
  /** The place of a diamond that isn't picked yet (LU-24), or of a jump (LU-25). */
  | { readonly kind: 'space'; readonly of: 'diamond' | 'jump' }

/** Not for less than 0. */
export function numberMark(a: number): Mark {
  const whole = Math.floor(a / CM)
  const part = a % CM ? reduced(a % CM, CM) : null
  return { kind: 'number', whole: whole > 0 || !part ? whole : null, part }
}
export const rootMark = (share: number, gone = false, of = 2): Mark => ({
  kind: 'root',
  share: share === CM ? null : reduced(share, CM),
  of,
  gone,
})
export const signMark = (sign: '+' | '−' | '×'): Mark => ({ kind: 'sign', sign })
/** A length with nothing round it: what stands first is what is more than nothing, 2 − √2 or √2 − 1. */
export function marksOf(x: Length, gone = false): readonly Mark[] {
  const root = x.r ? rootMark(Math.abs(x.r), gone, rootOf(x)) : null
  if (!root) return [numberMark(x.a)]
  if (x.a === 0) return [root]
  if (x.r < 0) return [numberMark(x.a), signMark('−'), root]
  const number = numberMark(Math.abs(x.a))
  return x.a < 0 ? [root, signMark('−'), number] : [number, signMark('+'), root]
}
/** In parentheses where it is a sum itself. */
export const inSum = (x: Length, gone = false): readonly Mark[] => {
  const marks = marksOf(x, gone)
  return marks.length > 1 ? [{ kind: 'open' }, ...marks, { kind: 'close' }] : marks
}
/** 2^(5/12): the exponent stays in twelfths, which is what a jump counts in. */
export const powerMark = (twelfths: number): Mark => ({
  kind: 'power',
  base: 2,
  exponent: { top: twelfths, bottom: 12 },
})

const SHARE: Readonly<Record<string, string>> = { '1/2': '½', '1/4': '¼', '3/4': '¾' }
const over = ({ top, bottom }: Fraction): string =>
  bottom === 1 ? String(top) : `${String(top)}/${String(bottom)}`
function textOf(m: Mark): string {
  switch (m.kind) {
    case 'number':
      return [
        ...(m.whole === null ? [] : [String(m.whole)]),
        ...(m.part ? [over(m.part)] : []),
      ].join(' ')
    case 'root':
      return `${m.share ? (SHARE[over(m.share)] ?? over(m.share)) : ''}√${String(m.of)}`
    case 'sign':
      return ` ${m.sign} `
    case 'open':
      return '('
    case 'close':
      return ')'
    case 'power':
      return `${String(m.base)}^(${over(m.exponent)})`
    case 'space':
      return '□'
  }
}
/** The same in one line of plain text: `√2 + (2 − √2) + 3`. */
export const written = (marks: readonly Mark[]): string => marks.map(textOf).join('')

const PART: Readonly<Record<number, string>> = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth' }
const partOf = ({ top, bottom }: Fraction): string => {
  const part = PART[bottom] ?? `${String(bottom)}th`
  return top === 1 ? `a ${part}` : `${String(top)} ${bottom === 2 ? 'halves' : `${part}s`}`
}
/** "2 times", but "3 quarters of". */
const timesOf = (share: Fraction): string =>
  share.bottom === 1 ? `${String(share.top)} times ` : `${partOf(share)} of `
const SIGN = { '+': 'plus', '−': 'minus', '×': 'times' } as const
function spokenOf(m: Mark): string {
  switch (m.kind) {
    case 'number':
      return [
        ...(m.whole === null ? [] : [String(m.whole)]),
        ...(m.part ? [partOf(m.part)] : []),
      ].join(' and ')
    case 'root':
      return `${m.share ? timesOf(m.share) : ''}root ${String(m.of)}`
    case 'sign':
      return SIGN[m.sign]
    case 'open':
      return 'open parenthesis'
    case 'close':
      return 'close parenthesis'
    case 'power':
      return `2 to the ${String(m.exponent.top)} twelfths`
    case 'space':
      return m.of === 'diamond' ? 'a diamond' : 'a jump'
  }
}
/** LU-41: the same out loud: "2 minus root 2". */
export const spoken = (marks: readonly Mark[]): string => marks.map(spokenOf).join(' ')
