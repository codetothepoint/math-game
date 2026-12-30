// What the game and a stall say to each other, and nothing more (specs/game-flow.md GF-28). A stall opens the same way
// from its town, from Explore and from the harness (H-24).
import type { Effect } from '../sound/clips.ts'
import type { Tool } from '../tools/set.ts'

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
  /** The panel. */
  readonly panel: string
}

/**
 * TS-59: the notepad and the calculator are the game's, and lie over the stall. All in the window's own dp. A stall that calls
 * nothing here has them in the window's corner in every round and beside every result.
 */
export interface StallTools {
  /** How many buttons are in the corner: 48 each and 6 between them (web/src/tools/place.ts). */
  readonly count: number
  /** `room`: what the panel opens in, at its right end. `high`: how high Submit is. */
  at(place: {
    readonly high: number
    readonly room: {
      readonly x: number
      readonly y: number
      readonly w: number
      readonly h: number
    }
    /** The colors of the stall's town; without them they are the lab's of Halflife Hollow. */
    readonly skin?: ToolSkin
  }): void
  /** Whether they are there: not while a result shows. What is open is put away with them, and nothing in it is lost. */
  show(on: boolean): void
  readonly open: Tool | null
  close(): void
  /** Told whenever one has been opened or put away, before the panel is drawn: what makes way for it says so with `at`. */
  on(f: () => void): void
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
