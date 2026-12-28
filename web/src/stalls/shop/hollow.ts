// What the shops of Halflife Hollow have in common on the screen (specs/stalls/w09-hollow-shops.md §2): what each color means, a
// paper, a pill, and the parts of a shop that are the town's.
import { People9 } from '../../places/world-09/people.js'
import type { Lessons } from '../bakery/view/lesson.js'
import type { Chip } from './board.ts'
import type { Kind, Layout, Rect } from './kind.ts'
import { box, dot, f, path, text, wide } from './pen.ts'
import { fit } from './split.ts'
import { GOLD, INK, LESSON_LOOK, PAPER, SKIN } from './world-09.ts'

/** HS-02. The first four have white letters on them, and are dark enough to be letters on paper themselves. */
export const MEANS = {
  much: '#26766f',
  every: '#b9472f',
  times: '#3b66a0',
  once: '#74569c',
  goal: GOLD,
} as const
export type Means = keyof typeof MEANS
export const chipOf = (words: string, means: Means, up = false): Chip => ({
  chip: words,
  fill: MEANS[means],
  ink: means === 'goal' ? INK : '#fff',
  ...(up ? { up } : {}),
})
const SHADE = 'rgba(40,25,50,.24)'
/** A sheet or a plate with its shadow. */
export const card = (
  { x, y, w, h }: Rect,
  { fill = PAPER, ink = INK, r = 12, line = 2.8 } = {},
): string =>
  box(x + 3, y + 5, w, h, r, { fill: SHADE }) + box(x, y, w, h, r, { fill, ink, w: line })
export const pillWide = (words: string, size: number): number => wide(words, size) + size * 0.95
/** A few words in a pill, in the middle of x and y. */
export const pill = (
  x: number,
  y: number,
  words: string,
  size: number,
  { fill = PAPER, ink = INK, edge = INK } = {},
): string => {
  const w = pillWide(words, size)
  return (
    box(x - w / 2, y - size * 0.72, w, size * 1.44, size * 0.5, { fill, ink: edge, w: 2 }) +
    text(x, y, size, words, { fill: ink })
  )
}
export const tick = (x: number, y: number, r = 11): string =>
  dot(x, y, r, { fill: '#3f8a72', ink: '#163f38', w: 2 }) +
  path(
    `M${f(x - r * 0.45)} ${f(y)}L${f(x - r * 0.1)} ${f(y + r * 0.38)}L${f(x + r * 0.5)} ${f(y - r * 0.38)}`,
    { ink: '#fff', w: r * 0.28 },
  )
export const cross = (x: number, y: number, r = 11): string =>
  dot(x, y, r, { fill: '#fff', ink: '#c0392b', w: 2 }) +
  path(
    `M${f(x - r * 0.38)} ${f(y - r * 0.38)}l${f(r * 0.76)} ${f(r * 0.76)}m0 ${f(-r * 0.76)}l${f(-r * 0.76)} ${f(r * 0.76)}`,
    { ink: '#c0392b', w: r * 0.28 },
  )
/** The wall, right across the window, from its top color to its bottom one. */
export function wall({ view }: Layout, top: string, bottom: string): string {
  const { left, right } = view
  return (
    `<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>` +
    box(left - 10, view.top - 10, right - left + 20, view.bottom - view.top + 20, 0, {
      fill: 'url(#wall)',
    })
  )
}
/** What every shop of the town has the same, for its `Kind`. */
export const TOWN = {
  puppet: People9,
  cast: People9.CAST,
  skin: SKIN,
  fit,
  firstTry: true,
} as const satisfies Partial<Kind<never>>
export const lessonsOf = (lessons: Lessons['lessons'], art: Lessons['art']): Lessons => ({
  lessons,
  art,
  look: LESSON_LOOK,
})
