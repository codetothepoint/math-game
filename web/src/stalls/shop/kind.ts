// What makes a shop, and what the frame around it gives it (specs/stalls/w04-octus-shops.md,
// specs/stalls/w04-port-shops.md). The frame
// (shop.ts) has the keeper, the words, the buttons, the lessons, the levels and the saving. A shop has its rounds, its room and
// the one thing a player does there.
import type { Effect } from '../../sound/clips.ts'
import type { Edges, Finger, Fit, Point, Stage, Step, View } from '../../town-games/stage.ts'
import type { Look, Pose } from '../../places/hearthbake/people.js'
import type { RandomSource } from '../shared/random.ts'
import type { Lessons } from '../bakery/view/lesson.js'
import type { Bit } from './board.ts'
import type { Round, Rounds } from './state.ts'
import type { Story, StoryLook } from './story.ts'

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
  /** What Again is called after this one, where it starts the round from what the player had made (`ShopGame.again`). */
  readonly again?: string
}
/** Draws a world's people: Tessera's puppet, or one of its own (../../places/world-09/people.js). */
export interface Puppet {
  draw(c: CanvasRenderingContext2D, look: Look, pose?: Pose): void
  readonly CAST: Readonly<Record<string, Look>>
}
/** The four big buttons of the frame. */
export type Name = 'submit' | 'next' | 'again' | 'learnHow'
/** And the one for what a shop is for in the real world, in a shop that has it (TS-57). */
export type Label = Name | 'forReal'
/** Where a shop with a layout of its own puts the frame's things, in the drawing's units. */
export interface Place {
  readonly play: Rect
  readonly corner: Rect
  /** The keeper's feet, their size and the way they face. `cut`: what they stand behind hides them from here down. */
  readonly keeper: Pick<Person, 'x' | 'y' | 'k' | 'phi'> & { readonly cut?: number }
  /** Room for what the keeper says: `size` at most, and `least` in a small window. The tail points at `to`, on that side. */
  readonly say: Rect & {
    readonly rows: number
    readonly size: number
    readonly least: number
    readonly tail: 'left' | 'right' | 'down'
    readonly to: Point
  }
  readonly buttons: Readonly<Record<Name, Rect>>
  /** The result takes Submit's place: it goes as soon as it is pressed, where else it stays until Again and Next come. */
  readonly clears?: boolean
  /** Where the way to the real world is (TS-57), which a shop with a `Kind.story` has to say. Without a `Kind.place` it is beside Learn how. */
  readonly forReal?: Rect
  /** Where a tool's panel opens, at its right end (HS-20), for a shop whose tools need nothing to make way for them. */
  readonly room?: Rect
  /**
   * A card for the goal of the round, which stays all through it, with the keeper's face in a ring at its left. What the
   * keeper says is on it too, in `say`: under the goal until the result, which takes the goal's place.
   */
  readonly board?: Rect & { readonly face: Point & { readonly r: number } }
}
/** The frame's own colors, where the shop's world isn't Tessera. */
export interface Skin {
  readonly ink: string
  readonly paper: string
  /** The ring round what the keyboard is on, and its edge. */
  readonly focus: readonly [ring: string, edge: string]
  /** A big button in the window's own pixels. */
  button(b: Rect, name: Label, label: string, on: boolean): string
  readonly story?: StoryLook
}
/** A number or two that the round asks the player to use, and that only the scene says. */
export interface Fact {
  /** What it says, the biggest first, and the color of each. */
  readonly lines: readonly string[]
  readonly inks: readonly string[]
  /** Where the scene says it, in the drawing's units. */
  readonly at: Rect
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
  /** A tap once the round is over: something in the scene may say what it means. */
  asks?(p: Point): void
  /** The window changed: put everything where it goes. */
  layout(): void
  /** HS-20a: a tool has been opened or put away, and what makes way for it does. */
  makeWay?(): void
  /** Where its panel opens then, where that isn't the shop's `Place.room`. */
  room?(): Rect | null
  /** What the scene says without a word or a number, and the round needs: an open tool keeps off it as it does off those. */
  reads?(): readonly Rect[]
  /** What an open tool may hide: what of it does is said beside the tool as well (./beside.ts), under this heading. */
  facts?(): { readonly title: string; readonly all: readonly Fact[] } | null
  /** Runs while it answers true. */
  frame?(dt: number, t: number): boolean
  /** SH-01: where the first move goes from and to. The same place twice: the hand rests there, and has no arrow of its own. */
  hint?(): readonly [Point, Point] | null
  /** The round's own opening line, where it isn't the shop's. One that `stays` may change with what the player has made. */
  opening?(): string
  /** What the round is for, in a line, where the shop has a board for it (`Place.board`). */
  goal?(): readonly Bit[]
  /** TS-57: what the page about the real world has to do with this round's numbers. */
  foot?(): readonly Bit[]
  /** What the job is, for a screen reader, after the opening line: what the others see for themselves. */
  told?(): string
  /** Anything in hand goes back first (EQ-08). */
  rest?(): void
  /** What Again starts the same round with, where that isn't from nothing. */
  again?(): unknown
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
  /** Whether one of the game's tools is open (TS-59), and the way to put it away. */
  readonly tool: { readonly open: () => boolean; readonly close: () => void }
  /** The same as a press on Submit, for something in the scene that does what Submit does. */
  submit(): void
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
  /** Who draws the keeper and the customers, where that isn't Tessera's puppet. */
  readonly puppet?: Puppet
  readonly skin?: Skin
  /** The drawing's size for a window, and where the frame's things go in it, for a shop with a layout of its own. */
  readonly fit?: (w: number, h: number, safe: Edges) => Fit
  readonly place?: (view: View, shape: Shape) => Place
  /** The keeper's feet and size, where a shop without a layout of its own wants them somewhere else in a window. */
  readonly stand?: (at: Layout) => Pick<Person, 'x' | 'y' | 'k'>
  /** Whether what was kept of a round can be read back: if not, the round hasn't begun, and it opens like a new one. */
  readonly reads?: (round: R, work: unknown) => boolean
  /** Only a first try at a round counts: Again after a miss counts for nothing. */
  readonly firstTry?: boolean
  readonly opening: string
  readonly rounds: Rounds<R>
  readonly learn: Lessons
  /** TS-57: what it is for in the real world. The shop's place and skin then have what it needs. */
  readonly story?: Story
  /** SH-32: the room behind everything, as SVG text. */
  room(at: Layout): string
  make(shop: Shop): ShopGame<R>
}
