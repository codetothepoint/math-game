// What the game and a stall say to each other, and nothing more (specs/game-flow.md GF-28). A stall opens the same way
// from its town, from Explore and from the harness (H-24).
import type { Effect } from '../sound/clips.ts'

/** Where the top bar's pieces go on the stall's own layout, in dp (GF-20, BK-102). */
export interface TopBar {
  /** From the window's right safe edge to the menu button. */
  readonly menuRight: number
  /** The open menu ends above here: it never covers the board. */
  readonly menuBottom: number
  /** A lesson covers the screen, and its own close button stands in for the bar (GF-22). */
  readonly hidden: boolean
}

/** What the tools take of a town's look. Their shape, size and pictures are the same everywhere. */
export interface ToolSkin {
  readonly ink: string
  /** A button in the corner, its lower edge, and how it looks while its tool is open. */
  readonly face: string
  readonly edge: string
  readonly open: string
  /** What the calculator and the notepad are on. */
  readonly panel: string
}

/**
 * TS-59: the notepad and the calculator are the game's, and hover over the stall, which never moves anything for one that is open. A
 * stall that calls nothing here has them in the window's corner in every round and beside every result.
 */
export interface StallTools {
  /**
   * `high`: how high Submit is, which the buttons beside it are as well. `skin`: the colors of the stall's town; without them they are
   * the lab's of Halflife Hollow.
   */
  at(high: number, skin?: ToolSkin): void
  /** Whether they are there: not while a result shows. What is open is put away with them, and nothing in it is lost. */
  show(on: boolean): void
}

export interface StallHost {
  /** The platform's reduce-motion setting. */
  readonly calm: boolean
  /** The stall's stored state, its unfinished round included, or null for a new player. */
  read(): string | null
  /** Called whenever the state or the round has changed (GF-11). */
  write(state: string): void
  /** Text that `read` gave and this build can't read is kept aside, never lost (BK-91). */
  setAside(state: string): void
  play(effect: Effect, step?: number): void
  topBar(bar: TopBar): void
  /** TS-14: the player has met the stall's threshold, now or on an earlier visit. It may be said any number of times. */
  doneWell?(): void
  /**
   * TS-68: whether the player keeps missing at the stall's first challenge level, as it stands now. Said before every save; the game
   * may offer another stall once the result is over.
   */
  struggles?(yes: boolean): void
  /** TS-64: a submitted round's result has played out, and the player can read it and go on. Once for every one of them. */
  shown?(): void
  /** Only where the stall's world has them. */
  readonly tools?: StallTools
}

export interface StallGame {
  /** GF-22: closes what the stall has open. True where it did, so the step back ends there. */
  back(): boolean
  /** The game is about to leave the stall or go out of front: anything in hand goes back first (EQ-08). */
  rest(): void
  /** The game came back to the front. */
  front(): void
  /** The menu opened or closed. It pauses nothing (GF-24). */
  menu?(open: boolean): void
  /**
   * True while the stall has something open that back closes first, a lesson for one; or how many such things there are, one over
   * the other. Each is a step back of its own (specs/platform/web/README.md "Addresses").
   */
  covered(): boolean | number
  stop(): void
}

/** A stall's part of the app, loaded when it is first needed (GF-26). */
export interface StallModule {
  open(box: HTMLElement, host: StallHost): StallGame
}

/** A stall's stored state in the saved game, for its builder controls (H-25). */
export interface StallState {
  read(): string | null
  write(state: string): void
  /** Text this build can't read is kept aside, never lost (BK-91). */
  setAside(state: string): void
}
