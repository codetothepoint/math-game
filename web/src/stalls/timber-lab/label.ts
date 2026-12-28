// A board's rule on its paper label (specs/stalls/w09-timber-lab.md TL-01, TL-22 to TL-25, TL-41): the ways to set it, from the one
// that says it all in as few rows as there are to the narrowest, and the biggest letters at which every board of a round has one.
import { widthOf, wrap } from '../bakery/view/writing.js'
import { rowAt, rowsOf, type Bit } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import { text } from '../shop/pen.ts'
import { script, scriptSize, type Mark, type Script } from '../shop/script.ts'
import { INK } from '../shop/world-09.ts'
import { ruleOf } from './mold.ts'
import type { Board, Round } from './rounds.ts'

type Part =
  | { readonly script: Script }
  | { readonly words: string }
  /** The number and its words in one go, in rows as they come. */
  | { readonly flow: readonly Bit[] }
interface Way {
  readonly parts: readonly Part[]
  /**
   * 0: all of the rule, in words and with its power in one row. 1: the old beam's in words alone.
   * 2: any power in two rows. 3: any rule in words, or with its power, alone. 4: in words, beside the calculator.
   */
  readonly less: 0 | 1 | 2 | 3 | 4
}
/** Words in as few rows as they go in, each as long as the others. */
export function evenly(words: string, w: number, size: number): readonly string[] {
  let rows = wrap(words, w, size)
  for (let less = w - 4; less > w / 3 && rows.length > 1; less -= 4) {
    const tighter = wrap(words, less, size)
    if (tighter.length > rows.length) break
    rows = tighter
  }
  return rows
}
/** The letters of a rule never get smaller than this, but on the narrowest boards and beside the calculator, and its words neither. */
export const LEAST = 14
const NARROW = 150
const TINY = 92
const wordsAt = (size: number, w: number): number =>
  Math.max(w < TINY ? 12.5 : LEAST, Math.min(18, size * 0.88))

/** `typed`: to be typed into the calculator beside it, so where only one of the two has room it is the power and not the words. */
function waysOf(b: Board, day: number, typed: boolean): readonly Way[] {
  const { start, by, power, words } = ruleOf(b, day)
  const much = chipOf(start, 'much')
  if (by === null || !power) {
    const said = words ?? ''
    return [
      { parts: [{ script: [much] }, { words: said }], less: 0 },
      { parts: [{ flow: [much, ` ${said.replace(' a day', ' a\u00a0day')}`] }], less: 0 },
    ]
  }
  const every = chipOf(by, 'every')
  const near: Mark = { gap: 0.18 }
  const chips = power.pieces.flatMap((it): Mark[] =>
    it.is === 'time'
      ? [chipOf(it.text, 'times')]
      : it.is === 'unit'
        ? [` ${it.text}`]
        : b.beam
          ? [` ${it.text} `]
          : [near, it.text, near],
  )
  const inline: Mark = { up: chips, round: power.parens }
  // Long as it is, the old beam's is a fraction where it has no room in a line.
  const at = chips.indexOf(' / ')
  const stacked: Mark = {
    up: [{ over: chips.slice(0, at), under: chips.slice(at + 1) }],
    round: true,
  }
  const ups = b.beam ? [inline, stacked] : [inline]
  const lines = ups.flatMap((up): Part[][] => [
    [{ script: [much, near, '×', near, every, up] }],
    [{ script: [much, near, '×'] }, { script: [every, up] }],
  ])
  const broken = (i: number): 0 | 2 => (i % 2 ? 2 : 0)
  if (words === null) return lines.map((parts, i) => ({ parts, less: broken(i) }))
  const said: Part = { words }
  const alone = b.beam ? 1 : typed ? 4 : 3
  // TL-24: a clock's own words come first. TL-25: how often it happens stands under the rule.
  if (b.clock)
    return [
      ...lines.map((parts, i) => ({ parts: [said, ...parts], less: broken(i) })),
      ...(typed && !b.beam ? lines.map((parts) => ({ parts, less: 3 as const })) : []),
      { parts: [{ script: [much] }, said], less: alone },
      { parts: [{ flow: [much, ` ${words}`] }], less: alone },
    ]
  return [
    ...lines.map((parts, i) => ({ parts: [...parts, said], less: broken(i) })),
    ...lines.map((parts) => ({ parts, less: 3 as const })),
    { parts: [{ script: [much, near, '×', near, every] }, said], less: 3 },
  ]
}

interface Row {
  readonly w: number
  readonly h: number
  /** Drawn with its middle at x, its top at y. */
  at(x: number, y: number): string
}
interface Set1 {
  readonly rows: readonly Row[]
  readonly h: number
}
const GAP = 4.5
function set(way: Way, w: number, size: number): Set1 | null {
  const rows: Row[] = []
  for (const part of way.parts) {
    if ('script' in part) {
      const it = scriptSize(part.script, size)
      rows.push({
        w: it.w,
        h: it.up + it.down,
        at: (x, y) => script(part.script, x - it.w / 2, y + it.up, size),
      })
      continue
    }
    if ('flow' in part) {
      const lines = rowsOf(part.flow, w, size)
      if (lines.length > 2) return null
      for (const line of lines) {
        const h = size * (line.tokens.some(({ it }) => typeof it !== 'string') ? 1.34 : 1.06)
        rows.push({
          w: line.w,
          h,
          at: (x, y) => rowAt(line, x - line.w / 2, y + h / 2, size, { ink: INK, edge: INK }),
        })
      }
      continue
    }
    const small = wordsAt(size, w)
    const lines = evenly(part.words, w, small)
    if (lines.length > 2) return null
    for (const line of lines)
      rows.push({
        w: widthOf(line, small, 700),
        h: small * 1.06,
        at: (x, y) => text(x, y + small * 0.53, small, line),
      })
  }
  if (rows.some((r) => r.w > w)) return null
  return { rows, h: rows.reduce((sum, r) => sum + r.h, 0) + GAP * (rows.length - 1) }
}

export interface Labels {
  /** The height all of a round's labels have. */
  readonly h: number
  readonly size: number
  /** One of them has only its words, though it has a power. */
  readonly wordy: boolean
  /** A board's rule, in the middle of a label `w` by `h` with its corner at x, y. */
  draw(board: number, x: number, y: number): string
}
/** The labels of a round's four boards on boards `w` wide, at most `most` high. Null where there is no way. */
export function labelsFor(
  round: Round,
  w: number,
  most: number,
  letters: number,
  typed = false,
): Labels | null {
  const ways = round.boards.map((b) => waysOf(b, round.day, typed))
  // Over and under what is written, and at its sides.
  const [padY, inner] = typed
    ? [3, w - 4]
    : w < TINY
      ? [3, w - 4]
      : w < NARROW
        ? [4, w - 7]
        : [5, w - 12]
  const least = LEAST - (w < NARROW ? 1 : 0) - (typed ? 1 : 0)
  for (const less of [0, 1, 2, 3, 4])
    for (let size = letters; size >= least; size -= 0.5) {
      const sets = ways.map((mine) => {
        for (const way of mine) {
          if (way.less > less) continue
          const it = set(way, inner, size)
          if (it && it.h + 2 * padY <= most) return it
        }
        return null
      })
      const good = sets.filter((s) => s !== null)
      if (good.length < sets.length) continue
      const h = Math.max(...good.map((s) => s.h)) + 2 * padY
      return {
        h,
        size,
        wordy: less === 4,
        draw(board, x, y) {
          const it = good[board]
          if (!it) return ''
          let at = y + (h - it.h) / 2
          let out = ''
          for (const row of it.rows) {
            out += row.at(x + w / 2, at)
            at += row.h + GAP
          }
          return out
        },
      }
    }
  return null
}
