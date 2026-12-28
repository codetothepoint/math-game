// The goal of a round, for a shop that keeps it in view: its card along the top, with the keeper's face, and what stands after
// an equals sign that the player has to make true (specs/towns-and-stalls.md TS-58).
import { widthOf } from '../bakery/view/writing.js'
import { chip, CHIP, chipWide, goalChip, type Bit } from './board.ts'
import type { Place, Rect } from './kind.ts'

/** Where the goal's card is (`Place.board`), and the keeper's face in a ring at its left. `spare`: kept free at its right end. */
export function goalCard(
  card: Rect,
  size: number,
  spare: number,
): Pick<Place, 'keeper' | 'say'> & { readonly board: NonNullable<Place['board']> } {
  const r = Math.min(32, card.h / 2 + 1, card.w * 0.075)
  const face = { x: card.x + r - 2, y: card.y + Math.min(card.h / 2, r + 4), r }
  // From a keeper's feet to the middle of the face it is 96 of their own units, and a head is about 42 high.
  const k = r / 21.5
  const x = face.x + r + 10
  return {
    board: { ...card, face },
    keeper: { x: face.x, y: face.y + 97 * k, k, phi: Math.PI / 4 },
    say: {
      ...{ x, y: card.y + 3, w: card.x + card.w - spare - 10 - x, h: card.h - 6 },
      rows: 4,
      size,
      least: 14,
      tail: 'left',
      to: face,
    },
  }
}

export interface GoalLook {
  /** The goal's own color, once it is reached, and the ink on it. */
  readonly fill: string
  readonly ink: string
  /** Words about it, on paper. */
  readonly words: string
  readonly miss: string
}
export const WORDS = { goal: 'goal', need: 'you need' } as const
/** "you need 800": beside or under what a miss came to. */
export const needs = (need: string, { fill, ink }: GoalLook): readonly Bit[] => [
  `${WORDS.need} `,
  { chip: need, fill, ink },
]
export interface Outcome {
  /** The left edge of the room for the sign, the middle of the row, and how far right it may go. */
  readonly x: number
  readonly y: number
  readonly right: number
  /** The letters of the chip, and those of the words beside it. */
  readonly size: number
  readonly small: number
  readonly sign: { readonly room: number; readonly size: number }
  readonly need: string
  /** How far it has turned from dashes to the goal's own color: it is right. */
  readonly got: number
  /** What a miss came to, and how much of that is seen yet. `about`: it doesn't come out, so ≈. */
  readonly comes: { readonly text: string; readonly about: boolean; readonly seen: number } | null
  /** The rule doesn't hold: ≠, and the goal stays. */
  readonly not: boolean
  /** What stands beside the number once it is known, the longest first. */
  readonly says: readonly string[]
  readonly look: GoalLook
}
const f = (v: number): string => String(Math.round(v * 10) / 10)
const see = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${String(Math.round(k * 100) / 100)}">${inner}</g>`
const line = (d: string, ink: string, w: number): string =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"/>`
/** The sign and the number after it: the goal in dashes, then in its own color, or what a miss came to. */
export function outcome(it: Outcome): string {
  const { y, size, small, need, comes, not, look } = it
  const s = it.sign.size
  const words = (x: number, at: number, t: string, fill: string, from: string, of = small) =>
    `<text x="${f(x)}" y="${f(at + of * 0.355)}" font-size="${f(of)}" text-anchor="${from}" fill="${fill}">${t}</text>`
  const mid = it.x + it.sign.room / 2
  const equals = words(mid, y, '=', look.ink, 'middle', s * 0.74)
  const wave = (dy: number): string =>
    `M${f(mid - s * 0.19)} ${f(y + dy)}q${f(s * 0.095)} ${f(-s * 0.12)} ${f(s * 0.19)} 0t${f(s * 0.19)} 0`
  const seen = comes && !not ? comes.seen : 0
  let out = comes?.about
    ? see(1 - seen, equals) +
      see(seen, line(wave(-s * 0.08) + wave(s * 0.12), look.ink, Math.max(2.8, s * 0.085)))
    : equals
  if (not)
    out += line(
      `M${f(mid - s * 0.17)} ${f(y + s * 0.26)}l${f(s * 0.34)} ${f(-s * 0.52)}`,
      look.miss,
      Math.max(3, s * 0.085),
    )
  const x = it.x + it.sign.room
  const w = chipWide(need, size)
  const beside = (wide: number, fill: string): string => {
    const t = it.says.find((t) => x + wide + 8 + widthOf(t, small, 700) <= it.right)
    return t ? words(x + wide + 8, y, t, fill, 'start') : ''
  }
  const goal = (got: boolean): string => chip(x, y, size, goalChip(need, got, look), look.ink)
  // "goal" is beside it, or where the equation takes all of its row, over it.
  const open =
    goal(false) +
    (x + w + 8 + widthOf(WORDS.goal, small, 700) <= it.right
      ? words(x + w + 8, y, WORDS.goal, look.words, 'start')
      : words(x + w / 2, y - (size * CHIP) / 2 - 10, WORDS.goal, look.words, 'middle'))
  if (comes && !not) {
    let of = size
    while (chipWide(comes.text, of) > it.right - x && of > 14) of = Math.max(14, of - 0.5)
    const miss = { chip: comes.text, fill: '#fff', ink: look.miss }
    return (
      out +
      see(1 - seen, open) +
      see(seen, chip(x, y, of, miss, look.ink) + beside(chipWide(comes.text, of), look.ink))
    )
  }
  return out + see(1 - it.got, open) + see(it.got, goal(true) + beside(w, look.words))
}
