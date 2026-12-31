// How Science Fair's tests play it, by keys and by a finger (specs/stalls/w04-science-fair.md).
import { SCIENCE } from '../src/stalls/science-fair/view.ts'
import {
  LETTERS,
  ROUNDS,
  winners,
  type Eighths,
  type Fair,
} from '../src/stalls/science-fair/rounds.ts'
import { NAME } from '../src/stalls/science-fair/words.ts'
import type { Work } from '../src/stalls/science-fair/work.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import type { Stand } from './shop-stand.ts'

export const SEVEN = {
  wide: [927, 400],
  square: [830, 830],
  tall: [400, 860],
  small: [360, 780],
  tablet: [1180, 820],
  unfolded: [1000, 900],
  upright: [900, 1000],
} as const
export const fairOf = (id: string): Fair => {
  const f = ROUNDS.pool(Number(id[0]) as Level).find((r) => r.id === id)
  if (!f) throw new Error(`no round ${id}`)
  return f
}
export const first = (level: Level): Fair => fairOf(ROUNDS.fixed[level])
export const now = (g: Stand): Fair =>
  fairOf((g.state()['unfinished'] as { id: string } | null)?.id ?? '')

/** The two halves of a height, by their keys. */
export function write(g: Stand, h: Eighths): void {
  const [w, p] = [Math.floor(h / 8), h % 8]
  if (w) g.press(NAME.whole(w))
  if (p) g.press(NAME.part(p))
}
/** `off` is added to the height of a plant, to a letter's place or to a sum. */
export interface Off {
  readonly line?: readonly [i: number, by: number]
  readonly plot?: readonly [i: number, by: number]
  readonly sum?: readonly [i: number, by: number]
  readonly pins?: readonly number[]
}
/** All of a round by keys alone. */
export function solve(g: Stand, off: Off = {}): void {
  const f = now(g)
  const by = (o: readonly [number, number] | undefined, i: number): number =>
    o?.[0] === i ? o[1] : 0
  if (f.level !== 5)
    for (let i = f.given; i < f.heights.length; i++) {
      g.press(NAME.plant(i))
      write(g, (f.heights[i] ?? 0) + by(off.line, i))
    }
  else
    f.sums.forEach((s, i) => {
      if (i) g.press(/^Blue team/)
      write(g, s + by(off.sum, i))
    })
  if (f.plot === 'empty' || f.plot === 'given')
    f.heights.forEach((h, i) => {
      if (f.plot === 'given' && i < f.given) return
      g.press(NAME.letter(i))
      g.press(NAME.mark(i, h + by(off.plot, i)))
    })
  ;(off.pins ?? winners(f)).forEach((who, r) => {
    g.press(NAME.ribbon(f, r))
    g.press(NAME.give(f, r, who))
  })
  if (f.level === 4) write(g, (f.sums[0] ?? 0) + by(off.sum, 0))
}
export const play = (g: Stand): void => {
  // Once more from the start after a miss or a right one: what is there is taken out first.
  const was = g.work<Work>()
  if (was?.pins.every((p) => p !== null)) return
  solve(g)
}
export const letter = (i: number): string => LETTERS[i] ?? ''
export { SCIENCE }
