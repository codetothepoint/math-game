// How much something is, and how that is written (specs/stalls/w04-festival-planner.md FV-02, FV-15 to FV-19): always a whole number
// of the smaller unit, on a ticket in the smaller unit, in the bigger one, or in both.
import { comma } from '../shop/tens.ts'

/** The smaller unit of each measure. */
export type Unit = 'min' | 'm' | 'mL' | 'g' | 'cent'
/** `small`: in the smaller unit. `big`: in the bigger one and what is over. `part`: with a fraction. `tenth`: with a point. */
export type Way = 'small' | 'big' | 'part' | 'tenth'
export interface Amount {
  readonly n: number
  readonly way: Way
}
/** How many of the smaller unit the bigger one is. */
export const PER: Readonly<Record<Unit, number>> = {
  min: 60,
  m: 1000,
  mL: 1000,
  g: 1000,
  cent: 100,
}
const BIG: Readonly<Record<Unit, string>> = {
  min: 'hour',
  m: 'kilometer',
  mL: 'liter',
  g: 'kilogram',
  cent: 'dollar',
}
const SMALL: Readonly<Record<Unit, string>> = {
  min: 'minute',
  m: 'meter',
  mL: 'mL',
  g: 'gram',
  cent: 'cent',
}
export const smallUnit = (unit: Unit, n = 2): string =>
  SMALL[unit] + (n === 1 || unit === 'mL' ? '' : 's')
export const bigUnit = (unit: Unit, n = 2): string => BIG[unit] + (n > 1 ? 's' : '')

/** Where a second row starts, if one is needed. */
export const BREAK = '|'
/** A word, or a fraction that is written stacked. */
export type Word = string | readonly [top: number, bottom: number]

const lowest = (top: number, bottom: number): readonly [number, number] => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  const k = gcd(top, bottom)
  return [top / k, bottom / k]
}
/** "$7.50", "$4". */
export const dollars = (n: number): string => `$${n % 100 ? (n / 100).toFixed(2) : comma(n / 100)}`

const BRIEF: Readonly<Record<string, string>> = {
  minutes: 'min',
  minute: 'min',
  kilometers: 'km',
  kilometer: 'km',
  meters: 'm',
  kilograms: 'kg',
  kilogram: 'kg',
}
/** Where there is hardly any room. */
export const briefly = (words: readonly Word[]): readonly Word[] =>
  words.map((w) => (typeof w === 'string' ? (BRIEF[w] ?? w) : w))

const BRIEFEST: Readonly<Record<string, string>> = {
  hours: 'hr',
  hour: 'hr',
  liters: 'L',
  liter: 'L',
}
/** And where there is less than that (FV-06), beside a fraction in the same row. */
export const briefest = (words: readonly Word[]): readonly Word[] =>
  words[0] === 'half'
    ? words
    : briefly(words).map((w) => (typeof w === 'string' ? (BRIEFEST[w] ?? w) : w))

export function wordsOf(unit: Unit, { n, way }: Amount): readonly Word[] {
  const per = PER[unit]
  const small = (v: number): Word[] => [comma(v), smallUnit(unit, v)]
  if (unit === 'cent') return way === 'small' ? small(n) : [dollars(n)]
  if (way === 'small') return small(n)
  const [whole, rest] = [Math.floor(n / per), n % per]
  if (way === 'tenth') return [String(n / per), bigUnit(unit)]
  if (way === 'part' && rest) {
    const part = lowest(rest, per)
    if (whole) return [String(whole), part, bigUnit(unit)]
    if (unit !== 'min') return [part, bigUnit(unit, 1)]
    return part[1] === 2 ? ['half', 'an', 'hour'] : [part, 'hour']
  }
  return [
    ...(whole ? [String(whole), bigUnit(unit, whole)] : []),
    ...(whole && rest ? [BREAK] : []),
    ...(rest || !whole ? small(rest) : []),
  ]
}
const PARTS: Readonly<Record<string, string>> = {
  '1/2': 'a half',
  '1/4': 'a quarter',
  '3/4': 'three quarters',
}
/** The same for a screen reader. */
export function saidOf(unit: Unit, a: Amount): string {
  const words = wordsOf(unit, a).filter((w) => w !== BREAK)
  return words
    .map((w, i) => {
      if (typeof w === 'string') return w === 'mL' ? 'milliliters' : w
      const part = PARTS[w.join('/')] ?? w.join(' over ')
      return i ? `and ${part}` : `${part} of a${unit === 'min' ? 'n' : ''}`
    })
    .join(' ')
}
const flat = (words: readonly Word[]): string => words.filter((w) => w !== BREAK).join(' ')
/** What is short or over (FV-10): "15 minutes", "1 hour 15 minutes", "1,250 meters", "$2.50". */
export const plainly = (unit: Unit, n: number): string =>
  flat(wordsOf(unit, { n, way: unit === 'min' || unit === 'cent' ? 'big' : 'small' }))
/** All of it in the bigger unit, where it comes out even: "2 kilometers", "2 hours 25 minutes". */
export const inBig = (unit: Unit, n: number): string => flat(wordsOf(unit, { n, way: 'big' }))
/** And in the smaller one: "120 minutes". Money stays as it is on the tags. */
export const inSmall = (unit: Unit, n: number): string =>
  unit === 'cent' ? dollars(n) : `${comma(n)} ${smallUnit(unit, n)}`
/** A number of the smaller unit in a sum. */
export const bare = (unit: Unit, n: number): string => (unit === 'cent' ? dollars(n) : comma(n))
