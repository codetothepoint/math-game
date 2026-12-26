// What a town game and the game around it say to each other (specs/town-games.md TG-62): what a stall may say, without the lesson
// and without a layout of its own for the top bar.
import type { StallGame, StallHost } from '../stalls/types.ts'

export type GameHost = Omit<StallHost, 'topBar'>
export interface TownGameModule {
  open(box: HTMLElement, host: GameHost): StallGame
}
