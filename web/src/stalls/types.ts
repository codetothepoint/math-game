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
  /** True while the stall has something open that back closes first, a lesson for one. */
  covered(): boolean
  stop(): void
}

/** A stall's part of the app, loaded when it is first needed (GF-26). */
export interface StallModule {
  open(box: HTMLElement, host: StallHost): StallGame
}
