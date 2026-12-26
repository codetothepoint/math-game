// Hearthbake, a town to walk around in, with a door to each of its stalls (specs/towns-and-stalls.md TS-25, TS-43 to
// TS-47; specs/game-flow.md GF-07, GF-28).
import type { Effect } from '../../sound/clips.ts'
import type { StallGame } from '../../stalls/types.ts'

/** The stall behind each door. */
export const STALL_OF: Readonly<Record<string, string>>

export interface Hearthbake {
  /** Where AST-3R stands and faces, and the stall it is in or the town game it has leaned into. */
  where(): { x: number; z: number; dir: number; stall: string | null; game: string | null }
  /** Going through a door just now. */
  busy(): boolean
  /** The stall or town game that is open, once it has opened. */
  stall(): StallGame | null
  leaveStall(): void
  /** Off the boat and to the square. */
  arrive(): void
  stop(): void
  /** For tests and measuring only. */
  readonly probe: {
    readonly gl: { readonly info: { readonly render: { triangles: number; calls: number } } }
    visit(door: string): void
  }
}
export function makeHearthbake(
  host: HTMLElement,
  env: {
    readonly calm: boolean
    /** What the town is called now (specs/worlds/world-04.yaml). */
    readonly name: string
    readonly at: readonly [x: number, z: number, dir: number] | null
    /** Never been here before, so the town says once that its view turns. */
    readonly newcomer: boolean
    /** Start inside this stall. */
    readonly stall: string | null
    isBuilt(stall: string): boolean
    nameOf(stall: string): string
    openStall(stall: string, box: HTMLElement, leave: () => void): Promise<StallGame>
    /** The town's own games that are built (specs/town-games.md). */
    readonly games: {
      readonly list: readonly { id: string; name: string; kind: string; opening: string }[]
      /** What a game keeps, for showing it in the town as it was left. */
      state(game: string): string | null
      keep(game: string, text: string): void
      setAside(game: string, text: string): void
      play(effect: Effect, step?: number): void
    }
    /** A toy or a puzzle, once the view has leaned in. */
    openGame(game: string, box: HTMLElement): Promise<StallGame>
    onRoom(stall: string | null): void
    onReady(): void
    onLost(): void
    /** The stall's part didn't load. `again` tries once more. */
    onStallFailed(error: unknown, again: () => void): void
    /** The game round the town is moving, or has something open. */
    isBusy(): boolean
  },
): Hearthbake
