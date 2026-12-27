// What makes a shop, and what the frame around it gives it (specs/stalls/w04-octus-shops.md,
// specs/stalls/w04-port-shops.md). The frame
// (shop.ts) has the keeper, the words, the buttons, the lessons, the levels and the saving. A shop has its rounds, its room and
// the one thing a player does there.
import type { Effect } from '../../sound/clips.ts'
import type { Finger, Point, Stage, Step, View } from '../../town-games/stage.ts'
import type { Look, Pose } from '../../places/hearthbake/people.js'
import type { RandomSource } from '../shared/random.ts'
import type { Lessons } from '../bakery/view/lesson.js'
import type { Round, Rounds } from './state.ts'

export interface Rect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
/** SH-30. */
export type Shape = 'wide' | 'square' | 'tall'
/** The window in the drawing's own units, as the shop may use it. */
export interface Layout {
  readonly shape: Shape
  readonly view: View
  /** Where the shop's things go: under the top bar, clear of the keeper. */
  readonly play: Rect
  /** The buttons' corner. In a wide window it takes a bite out of `play`; the others keep it under `play`. */
  readonly corner: Rect
}
/** Somebody in the shop: a keeper or a customer from the town's cast (AD-08), with their feet at x, y. */
export interface Person extends Pose {
  readonly who: string
  readonly x: number
  readonly y: number
  /** Units of the drawing to one of theirs: a grown-up is about 106 tall. */
  readonly k: number
}
export interface Judged {
  readonly right: boolean
  /** What the keeper says (SH-05). */
  readonly line: string
  /** What happens, and then why (SH-05, SH-06). Hurried, every step still shows its end. */
  readonly steps: readonly Step[]
  /** Heard by a screen reader before the keeper's line: what happened, in words. */
  readonly told?: string
}
export interface ShopGame<R extends Round> {
  /** A round starts, or comes back with what the player had made. `work` may be anything at all. */
  begin(round: R, work: unknown): void
  /** What the player has made, as plain data. */
  work(): unknown
  /** SH-04: whether Submit is live. */
  ready(): boolean
  /** Settles the round: nothing after this changes what it was. */
  submit(): Judged
  readonly finger: Finger
  /** The window changed: put everything where it goes. */
  layout(): void
  /** Runs while it answers true. */
  frame?(dt: number, t: number): boolean
  /** SH-01: where the first move goes from and to. */
  hint?(): readonly [Point, Point] | null
  /** The round's own opening line, where it isn't the shop's. */
  opening?(): string
  /** What the job is, for a screen reader, after the opening line: what the others see for themselves. */
  told?(): string
  /** Anything in hand goes back first (EQ-08). */
  rest?(): void
}
/** What a shop is given. */
export interface Shop {
  readonly stage: Stage
  readonly calm: boolean
  readonly at: () => Layout
  /** The round's own looks: the same numbers whenever it comes back (state.ts `Play.seed`). */
  readonly looks: () => RandomSource
  /** True while the player can still change what they made. */
  readonly live: () => boolean
  /** The player did something: it is saved, and the opening line has done its work. */
  changed(): void
  /** They have picked something up: the line has done its work, though nothing is made yet. */
  begun(): void
  play(effect: Effect, step?: number): void
  /** Who else is in the shop, besides the keeper. */
  people(folk: readonly Person[]): void
  say(text: string): void
}
export interface Kind<R extends Round> {
  readonly name: string
  /** The keeper's key in the town's cast, and their name. */
  readonly keeper: readonly [who: string, name: string]
  /** The town's cast, where the town isn't Octus Valley. */
  readonly cast?: Readonly<Record<string, Look>>
  readonly opening: string
  readonly rounds: Rounds<R>
  readonly learn: Lessons
  /** SH-32: the room behind everything, as SVG text. */
  room(at: Layout): string
  make(shop: Shop): ShopGame<R>
}
