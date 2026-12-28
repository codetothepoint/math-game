// What the reason after a round of beds is about (specs/stalls/w04-garden-plots.md GP-10, GP-16, GP-17, GP-19): whose bed is
// counted, and the math beside it.
import type { Rect } from '../shop/kind.ts'
import { MADE } from '../shop/look.ts'
import type { Grid } from './garden.ts'
import { gridIn } from './plan.ts'
import {
  bedsFor,
  holes,
  isPrime,
  missing,
  ONE,
  type Bed,
  type End,
  type Garden,
  type Work,
} from './rounds.ts'
import { spare, times } from './words.ts'

export const GOOD = '#17703a'
export const BAD = '#c23b14'

/** Squares of one size for one bed or two, with room at the end of each row for how many so far. */
export function counted(area: Rect, beds: readonly Bed[], off: number): Grid[] {
  const gap = off * 2
  const n = beds.length
  const fits = (down: boolean): Grid[] => {
    const part = (i: number): Rect =>
      down
        ? { x: area.x, y: area.y + (i * area.h) / n, w: area.w - gap, h: area.h / n }
        : { x: area.x + (i * area.w) / n, y: area.y, w: area.w / n - gap, h: area.h }
    const c = Math.min(...beds.map((b, i) => gridIn(part(i), b, off, 104).c))
    return beds.map((b, i) => gridIn(part(i), b, off, c))
  }
  // Two of them stand whichever way leaves them bigger.
  const [down, across] = [fits(true), fits(false)]
  return (down[0]?.c ?? 0) > (across[0]?.c ?? 0) ? down : across
}

export function reasonOf(g: Garden, work: Work, end: End) {
  const shelf = g.job === 'shelf'
  const first = g.trays[0] ?? 0
  const bedOf = (i: number): Bed => work.beds[i] ?? ONE
  /** Level 5: the beds that are played, one after another. */
  const deals = shelf ? work.shelf.slice(0, end.hero < 0 ? undefined : end.hero + 1) : []
  const lost = missing(g, work)
  /** Whose bed the reason is about: one, or the two that went well. */
  const heroes: readonly number[] = shelf
    ? [0]
    : end.kind === 'fits'
      ? g.trays.map((_, i) => i).filter((i) => i !== work.fence)
      : [end.kind === 'turned' || end.kind === 'twice' ? 0 : end.hero]
  const heroBed = (i: number): Bed =>
    end.kind === 'another' && lost ? lost : shelf ? (deals.at(-1) ?? ONE) : bedOf(i)
  const numberOf = (i: number): number => g.trays[shelf ? 0 : i] ?? 0
  const toFence = g.fence && !end.right && isPrime(numberOf(end.hero)) ? numberOf(end.hero) : null

  // ── the math (GP-10) ──
  const sum = (b: Bed): string => `${times(b)} = ${String(holes(b))}`
  const long = (n: number): string => `${String(n)} = 1 × ${String(n)}`
  const written: readonly (readonly [text: string, ink: string])[] = (() => {
    if (end.kind === 'all' || end.kind === 'another') {
      const found = [
        { rows: 1, cols: first },
        ...bedsFor(first).filter((b) => b !== lost && has(b)),
      ]
      const list = found.map(times)
      if (end.kind === 'another') list.push('? × ?')
      return list.map((s, i): [string, string] => [
        i < list.length - 1 ? `${s},` : s,
        s.startsWith('?') ? BAD : end.right ? GOOD : MADE,
      ])
    }
    if (end.kind === 'turned' || end.kind === 'twice') {
      const [a, b] = [bedOf(0), bedOf(1)]
      // Neither is off by anything, so nothing here is red; and one bed twice is one sum.
      return [
        [sum(a), MADE],
        ...(end.kind === 'turned' ? [[`${times(a)} = ${times(b)}`, MADE] as const] : []),
      ]
    }
    if (end.kind === 'fits') {
      if (g.trays.length === 1) return [[sum(bedOf(0)), GOOD]]
      return g.trays.map((n, i): [string, string] => [
        work.fence === i ? long(n) : g.fence ? `${String(n)} = ${times(bedOf(i))}` : sum(bedOf(i)),
        GOOD,
      ])
    }
    const n = numberOf(end.hero)
    const b = heroBed(end.hero)
    return [
      [sum(b), MADE],
      [spare(n, b), BAD],
      ...(toFence === null ? [] : [[long(toFence), GOOD] as const]),
    ]
  })()
  function has(b: Bed): boolean {
    return work.shelf.some((s) => holes(s) === first && Math.min(s.rows, s.cols) === b.rows)
  }

  return { shelf, first, bedOf, deals, heroes, heroBed, numberOf, toFence, written }
}
export type Reason = ReturnType<typeof reasonOf>
