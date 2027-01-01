// The child whose kite blew away (specs/stalls/w04-kite-shop.md KS-06, §3): a small animal with the end of a string, as SVG text.
import type { Effect } from '../../sound/clips.ts'
import { INK, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { critter, handAt, type Beast, type Mood } from '../festival-planner/critter.ts'
import { n } from './pen.ts'

export interface Who {
  readonly beast: Beast
  readonly shirt: string
  /** The sound of its own. */
  readonly voice: Effect
}
export const CHILDREN: readonly Who[] = [
  { beast: 'frog', shirt: '#f2683c', voice: 'ribbit' },
  { beast: 'pig', shirt: '#4a94e6', voice: 'hiccup' },
  { beast: 'cat', shirt: '#2f9c93', voice: 'meow' },
  { beast: 'dog', shirt: '#e4573d', voice: 'sneeze' },
  { beast: 'mouse', shirt: '#ffc93c', voice: 'squeak' },
  { beast: 'sheep', shirt: '#8d63c9', voice: 'baa' },
  { beast: 'goat', shirt: '#e8628f', voice: 'bleat' },
  { beast: 'bear', shirt: '#67bb54', voice: 'yawn' },
  { beast: 'hen', shirt: '#4fa9d0', voice: 'cluck' },
]
export interface Doing {
  readonly mood?: Mood
  /** From 0 to 1: it nods, or shakes its head. */
  readonly nod?: number
  readonly shake?: number
  /** From 0 to 1: a hop. */
  readonly hop?: number
  /** Both arms up. */
  readonly cheer?: boolean
  readonly open?: number
  /** Its feet dangle. */
  readonly fly?: number
  /** From its hand, in its own units: the kite that it holds. Else the string hangs loose. */
  readonly to?: Point | null
}
const CALM = 112
const UP = 158
/** Where the string is in its hand, in its own units. */
export const grip = (up: boolean): Point => handAt(1, up ? UP : CALM)

/** One of them, its feet on 0, 0, about 115 high. */
export function child(who: Who, d: Doing): string {
  const up = d.cheer === true || d.to != null
  const hand = grip(up)
  const nod = Math.sin((d.nod ?? 0) * Math.PI * 4) * 6
  const shake = Math.sin((d.shake ?? 0) * Math.PI * 6) * 12 * (1 - (d.shake ?? 0) * 0.5)
  const hop = Math.sin((d.hop ?? 0) * Math.PI) * 20
  const fly = d.fly ?? 0
  const swing = Math.sin(fly * 9) * 7
  // A string with a frayed end, or one that is taut.
  const line = d.to
    ? `M${n(hand.x)} ${n(hand.y)}Q${n((hand.x + d.to.x) / 2 + 4)} ${n((hand.y + d.to.y) / 2 + 8)} ${n(d.to.x)} ${n(d.to.y)}`
    : `M${n(hand.x)} ${n(hand.y)}q9 10 3 20t3 19q3 7 -2 11`
  const end = d.to ? '' : `M${n(hand.x + 4)} ${n(hand.y + 50)}l-5 6m5 -6l1 8m-1 -8l6 5`
  return (
    `<g transform="translate(0 ${n(-hop)})">` +
    critter(who.beast, {
      mood: d.mood ?? 'calm',
      arms: d.cheer && !d.to ? [150, UP] : [up ? 150 : 22, up ? UP : CALM],
      feet: fly > 0 ? [6 + swing, 6 - swing] : hop > 1 ? [5, 5] : [0, 0],
      open: d.open ?? 0,
      nod,
      tilt: shake,
      shirt: who.shirt,
    }) +
    path(line, { ink: INK, w: 5 }) +
    path(line, { ink: '#fff6df', w: 2.2 }) +
    (end ? path(end, { ink: INK, w: 2 }) : '') +
    '</g>'
  )
}
