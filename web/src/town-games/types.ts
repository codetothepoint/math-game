// What a town game and the game around it say to each other (specs/town-games.md TG-62): what a stall may say, without the lesson
// and without a layout of its own for the top bar.
import type { StallGame, StallHost } from '../stalls/types.ts'

export interface GameHost extends Omit<StallHost, 'topBar'> {
  /** The opening line has done its work (TG-27). A write says so by itself. A game calls this where play starts before anything is
   *  written, and while it opens if the line wouldn't be true of how it was left. */
  begun(): void
}
export interface TownGameModule {
  open(box: HTMLElement, host: GameHost): StallGame
}
