// The rule a patch has to follow, as the goal of the round (specs/stalls/w09-seed-bank.md SB-01, SB-05, specs/towns-and-stalls.md
// TS-58): in one frame, which is in dashes until the patch follows it, and the same on the banner and on the paper.
import { frame, goalChip, roomOf, rowsOf, type Bit, type Chip, type Drawn } from '../shop/board.ts'
import { WORDS } from '../shop/goal.ts'
import { chipOf } from '../shop/hollow.ts'
import { box, text, wide } from '../shop/pen.ts'
import { script, scriptSize, type Mark } from '../shop/script.ts'
import { GOAL, GOLD, INK } from '../shop/world-09.ts'
import { partsOf, ruleText } from './grow.ts'
import type { Rule, Seed } from './rounds.ts'
import type { Which } from './work.ts'
import { OPENING, OPENINGS, secondOf, SIGN } from './words.ts'

/**
 * `3 × 2^seasons` or `2 × seasons + 3`, and which mark each of its two numbers is. `known`: they have the colors they have once the
 * round is over. Until then nothing says which of them is the start (SB-01).
 */
export function ruleScript(
  rule: Rule,
  turned: boolean,
  known = true,
): { readonly line: Mark[]; readonly at: Readonly<Record<Which, number>> } {
  const { form, start, sign, by } = partsOf(rule)
  const seasons = chipOf(SIGN.seasons, 'times')
  const each: Mark[] = [
    known ? chipOf(by, 'every') : by,
    ...(form === 'power' ? [{ gap: 0.07 }, { up: [seasons] }] : [' × ', seasons]),
  ]
  const first = known ? chipOf(start, 'much') : start
  return turned
    ? { line: [...each, ` ${sign} `, first], at: { by: 0, start: each.length + 1 } }
    : { line: [first, ` ${sign} `, ...each], at: { start: 0, by: 2 } }
}

/** `open`: the goal, not reached yet. `got`: reached. `mine`: what a patch that missed really follows. */
export type Stand = 'open' | 'got' | 'mine'
export interface Framed {
  readonly rule: Rule
  readonly turned: boolean
  readonly stand: Stand
  readonly known?: boolean
  /** What to look at next in it, lit from behind. */
  readonly look?: readonly Which[]
  /** "plants =" before it: what it gives. The narrowest papers have no room for that. */
  readonly gives?: boolean
  /** A word beside it, where that isn't "goal" on what isn't reached yet. */
  readonly beside?: string
}
/** The letters of the word beside a rule, for those of the rule. */
const BESIDE = 0.86
/** What there is between a rule and its frame. */
const [SIDE, EDGE] = [0.42, 0.1]
export function framed(it: Framed): Drawn {
  const { rule, turned, stand, known = true, look = [], gives = true, beside } = it
  const { line: own, at } = ruleScript(rule, turned, known)
  const front = gives ? [`${SIGN.gives} `] : []
  const line = [...front, ...own]
  const word = beside ?? (stand === 'open' ? WORDS.goal : '')
  const small = (s: number): number => Math.max(Math.min(s, 13), s * BESIDE)
  const inside = (s: number) => {
    const it = scriptSize(line, s)
    // Its letters are never nearer to one edge than a number is on a chip.
    const [up, down] = [Math.max(it.up, s * 0.5), Math.max(it.down, s * 0.5)]
    return { w: it.w + 2 * SIDE * s, up: up + EDGE * s, down: down + EDGE * s }
  }
  return {
    size(s) {
      const it = inside(s)
      return word ? { ...it, w: it.w + s * 0.4 + wide(word, small(s)) } : it
    },
    draw(x, y, s) {
      const { w, up, down } = inside(s)
      const on =
        stand === 'mine'
          ? { fill: '#fff' }
          : goalChip('', stand === 'got', { fill: GOLD, ink: INK })
      const from = x + SIDE * s
      const left = (n: number): number => from + scriptSize(line.slice(0, n), s).w
      const lit = look.map((which) => {
        const n = front.length + at[which]
        const [a, b] = [left(n), left(n + 1)]
        return box(a - s * 0.18, y - s * 0.8, b - a + s * 0.36, s * 1.6, s * 0.5, {
          fill: '#ffe9b0',
          ink: GOLD,
          w: 2.4,
          more: 'stroke-dasharray="6 4"',
        })
      })
      return (
        frame(x, y - up, w, up + down, s, on, stand === 'mine' ? GOAL.miss : INK) +
        lit.join('') +
        script(line, from, y, s) +
        (word
          ? text(x + w + s * 0.4, y, small(s), word, {
              fill: stand === 'mine' ? GOAL.miss : GOAL.words,
              at: 'start',
            })
          : '')
      )
    },
  }
}

/** The room for the banner's words, and their smallest letters. */
export interface Say {
  readonly w: number
  readonly h: number
  readonly least: number
}
/**
 * The banner's first line. The rule is in one piece, both its numbers in plain ink. At level 5 it is on the label. What the rule gives
 * is with it where that leaves room for the banner's second line, or where the paper doesn't say it (`onPaper`).
 */
export function goalOf(round: Seed, say?: Say, onPaper = true): Bit[] {
  if (round.kind === 'fix') return [OPENINGS.fix]
  const { rule, turned } = round
  const bits = (gives: boolean): [string, Chip] => [
    `${OPENING} `,
    {
      chip: `${gives ? `${SIGN.gives} ` : ''}${ruleText(rule, turned)}`,
      fill: '',
      ink: '',
      drawn: framed({ rule, turned, stand: 'open', known: false, gives }),
    },
  ]
  const full = bits(true)
  if (!say) return full
  const { w, h, least } = say
  if ((full[1].drawn?.size(least).w ?? 0) > w) return bits(false)
  const under = rowsOf([secondOf(round)], w, least).length * least * 1.24
  const high = rowsOf(full, w, least)
    .map((row) => roomOf(row, least))
    .reduce((sum, r) => sum + r.up + r.down, under)
  return high <= h + 3 || !onPaper ? full : bits(false)
}
