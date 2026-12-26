// When a town game's opening line has done its work (specs/town-games.md TG-27): once the player does what moves the game on.
// Every touch gets some small answer (TG-04), so a sound doesn't tell: something new to keep does, and a game says so itself
// where play starts before that.
import type { GameHost } from './types.ts'

interface Until {
  /** What the game is given. */
  readonly host: GameHost
  /** The game is open: from now on, what it does answers the player. True where the line has something to say. */
  opened(): boolean
}

export function untilBegun(host: Omit<GameHost, 'begun'>, over: () => void): Until {
  let [open, begun] = [false, false]
  const begin = (): void => {
    if (begun) return
    begun = true
    if (open) over()
  }
  return {
    host: {
      ...host,
      begun: begin,
      write(text) {
        if (open) begin()
        host.write(text)
      },
    },
    opened() {
      open = true
      return !begun
    },
  }
}
