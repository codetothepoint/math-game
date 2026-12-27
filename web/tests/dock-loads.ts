// The loads Loading Dock can draw, for its tests (specs/stalls/w04-loading-dock.md LD-14).
import { loadsFor, RANGE, type Level, type Load } from '../src/stalls/loading-dock/logic/index.ts'

/** Every load a level can draw. */
export function allOf(level: Level): Load[] {
  const [from, to] = RANGE[level].trucks
  return Array.from({ length: to - from + 1 }, (_, i) => [...loadsFor(level, from + i)]).flat()
}
/** The same, but only some of the 70,000 of level 5, spread over all of them. */
export const someOf = (level: Level): Load[] =>
  allOf(level).filter((_, i) => level < 5 || i % 97 === 0)
