// What every town to walk around in is to the game round it (specs/towns-and-stalls.md TS-25, TS-43 to TS-47;
// specs/game-flow.md GF-07, GF-28), and which towns there are to go into.
import type { Effect } from '../sound/clips.ts'
import type { StallGame } from '../stalls/types.ts'
import type { ClosedRoad } from './world-map/world-map.js'

/** The towns that are built, by id (specs/worlds/): Octus Valley, Port Myriad, Evenwheel, Fourfair, Eulerwick and Halflife Hollow. */
export const BUILT_TOWNS = [
  'hearthbake',
  'port-ledger',
  'cogsworth',
  'fairgrounds',
  'compass-point',
  'growth',
] as const
export type TownId = (typeof BUILT_TOWNS)[number]
/** The first town there was: a saved game from before there were others is in it. */
export const FIRST_TOWN: TownId = 'hearthbake'
/** The world each of them is in. */
export const WORLD_OF: Readonly<Record<TownId, number>> = {
  hearthbake: 4,
  'port-ledger': 4,
  cogsworth: 4,
  fairgrounds: 4,
  'compass-point': 4,
  growth: 9,
}
/** The first world there was: a saved game that names none is in it, and the ship waits beside it as a new one starts (GF-04). */
export const FIRST_WORLD = WORLD_OF[FIRST_TOWN]
export const isBuiltTown = (id: unknown): id is TownId =>
  (BUILT_TOWNS as readonly unknown[]).includes(id)

/** What a sign in the town is about: the road to a town that is closed, or a closed stall. */
export type Sign = { readonly road: string } | { readonly shop: string }

export interface TownEnv {
  readonly calm: boolean
  /** What the town is called now (specs/worlds/). */
  readonly name: string
  readonly at: readonly [x: number, z: number, dir: number] | null
  /** Never been here before, so the town says once that its view turns and moves (TS-52, TS-54). */
  readonly newcomer: boolean
  /** Start inside this stall. */
  readonly stall: string | null
  isBuilt(stall: string): boolean
  nameOf(stall: string): string
  openStall(stall: string, box: HTMLElement, leave: () => void): Promise<StallGame>
  /** The town's own games that are built (specs/town-games.md). */
  readonly games: {
    readonly list: readonly { id: string; name: string; kind: string; dare?: string | null }[]
    /** What a game keeps, for showing it in the town as it was left. */
    state(game: string): string | null
    keep(game: string, text: string): void
    setAside(game: string, text: string): void
    /** In Explore they sleep, and so does all else that answers a tap for fun (TG-09). */
    readonly asleep?: boolean
    play(effect: Effect, step?: number): void
  }
  /** A toy, a puzzle or a touch that leans in (TG-20), once the view has. */
  openGame(game: string, box: HTMLElement): Promise<StallGame>
  onRoom(stall: string | null): void
  /** The roads out of this town that are closed just now (TS-63). */
  roads?(): readonly ClosedRoad[]
  /** What the town at the end of such a road is called. */
  townName?(town: string): string
  /** The stall that a closed one waits on, or null where it is open (TS-53). */
  waitsOn?(stall: string): string | null
  /** The sign at a closed road or a closed stall was tapped. at: where it is on the screen, from 0 at the left and the top to 1. */
  onSign?(sign: Sign, at: { readonly x: number; readonly y: number }): void
  /** AST-3R has gone aboard the town's ride: to the world map (TS-55). */
  onBoard(): void
  onReady(): void
  onLost(): void
  /** The stall's part didn't load. `again` tries once more. */
  onStallFailed(error: unknown, again: () => void): void
  /** The game round the town is moving, or has something open. */
  isBusy(): boolean
}

export interface TownPlace {
  /** Where AST-3R stands and faces, and the stall it is in or the town game it has leaned into. */
  where(): { x: number; z: number; dir: number; stall: string | null; game: string | null }
  /** Going through a door just now. */
  busy(): boolean
  /** Going aboard its ride, which is itself a step back out: another one meanwhile asks for nothing more (TS-55). */
  boarding(): boolean
  /** The stall or town game that is open, once it has opened. */
  stall(): StallGame | null
  leaveStall(): void
  /** Off the boat and onto its landing stage, where the player takes over (TS-55). */
  arrive(): void
  stop(): void
  /** For tests and measuring only. */
  readonly probe: {
    readonly gl: { readonly info: { readonly render: { triangles: number; calls: number } } }
    visit(door: string): void
  }
}

export type MakeTown = (host: HTMLElement, env: TownEnv) => TownPlace
