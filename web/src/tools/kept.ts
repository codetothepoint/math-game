// What is in the tools, as the saved game has it (specs/stalls/w09-hollow-shops.md HS-22b): text that only this file reads and writes.
// Whatever can't be read is dropped.
import {
  BLANK,
  EMPTY,
  FAR,
  FINE,
  isEmpty,
  LETTERS,
  PAGES,
  POINTS,
  type Book,
  type Page,
  type Stroke,
} from './pad.ts'
import { CLEAR, fraction, PARTS, roughly, workOut, type Calc, type Num } from './sums.ts'

export interface Kept {
  readonly calc: Calc
  readonly book: Book
}
export const NOTHING: Kept = Object.freeze({ calc: CLEAR, book: EMPTY })

/** A fraction with more digits than this is kept as the machine rounds it. */
const LONG = 120
type Told = readonly [over: string, under: string] | number
function tell(v: Num): Told {
  if ('about' in v) return v.about
  const both = [String(v.over), String(v.under)] as const
  return both[0].length + both[1].length > LONG ? roughly(v) : both
}
/** Null where both tools are empty. */
export function writeKept({ calc, book }: Kept): string | null {
  const empty = calc.typed.length === 0 && calc.out === null
  if (empty && isEmpty(book)) return null
  return JSON.stringify({
    ...(empty
      ? {}
      : {
          typed: calc.typed,
          done: calc.out !== null,
          ...(calc.from ? { from: tell(calc.from) } : {}),
        }),
    ...(isEmpty(book)
      ? {}
      : {
          open: book.at,
          pages: book.pages.map(({ text, strokes }) => ({
            ...(text ? { text } : {}),
            ...(strokes.length ? { lines: strokes } : {}),
          })),
        }),
  })
}

type Obj = Readonly<Record<string, unknown>>
const list = (x: unknown): readonly unknown[] => {
  if (!Array.isArray(x)) throw new Error('not a list')
  return x
}
/** An answer that was gone on from may be in words, "(215 million)", or below zero. */
const PART = /^(?:[+−×÷^()]|\d{1,8}|\d+\.\d*|\(−?[\d.]+(?: (?:m|b|tr)illion)?\))$/
function numOf(x: unknown): Num {
  if (typeof x === 'number' && Number.isFinite(x)) return { about: x }
  const [over, under] = list(x)
  if (typeof over !== 'string' || typeof under !== 'string') throw new Error('not a number')
  if (!/^-?\d+$/.test(over) || !/^[1-9]\d*$/.test(under)) throw new Error('not a number')
  return fraction(BigInt(over), BigInt(under))
}
function calcOf(o: Obj): Calc {
  if (o['typed'] === undefined) return CLEAR
  const typed = list(o['typed']).map((t) => {
    if (typeof t !== 'string' || t.length > 30 || !PART.test(t)) throw new Error('not typed here')
    return t
  })
  // = closes what is open, so there may be a few more.
  if (typed.length > PARTS * 2) throw new Error('too much typed')
  const from = o['from'] === undefined ? null : numOf(o['from'])
  return { typed, out: o['done'] === true ? workOut(typed, from) : null, from }
}
function pageOf(o: Obj): Page {
  const text = o['text'] ?? ''
  if (typeof text !== 'string') throw new Error('not a text')
  const strokes = list(o['lines'] ?? []).map((line): Stroke => {
    const its = list(line)
    if (its.length < 2 || its.length % 2) throw new Error('not a line')
    return its.map((v) => {
      if (typeof v !== 'number' || !(v >= 0 && v <= FAR * FINE)) throw new Error('off the page')
      return v
    })
  })
  return { text: text.slice(0, LETTERS), strokes }
}
/** A page that can't be read is blank, and the others keep their places. Before there were more than one it had no list. */
function bookOf(o: Obj): Book {
  let left = POINTS * 2
  const pages = list(o['pages'] ?? [o])
    .slice(0, PAGES)
    .map((p) => {
      const page = tried(() => pageOf(p as Obj), BLANK)
      const points = page.strokes.reduce((n, s) => n + s.length, 0)
      if (points > left) return BLANK
      left -= points
      return page
    })
  if (pages.length === 0) return EMPTY
  const at = Number(o['open'] ?? 0)
  return { pages, at: Number.isInteger(at) ? Math.max(0, Math.min(pages.length - 1, at)) : 0 }
}
/** One tool's trouble is not the other's. */
function tried<T>(f: () => T, or: T): T {
  try {
    return f()
  } catch {
    return or
  }
}
export function readKept(text: string | null): Kept {
  if (text === null) return NOTHING
  const o = tried<Obj | null>(() => JSON.parse(text) as Obj | null, null)
  if (typeof o !== 'object' || o === null) return NOTHING
  return { calc: tried(() => calcOf(o), CLEAR), book: tried(() => bookOf(o), EMPTY) }
}
