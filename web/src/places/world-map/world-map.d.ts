// A world seen from above: what every world's map does (specs/towns-and-stalls.md §3.2, TS-23, TS-24, TS-55), so that the game can
// open any of them the same way.

/** Where AST-3R can be on a map: beside its ship, or at a town's stop. Towns go by their ids (specs/worlds/). */
export type MapSpot = string

export interface MapTown {
  readonly id: string
  readonly name: string
  readonly line: string
  readonly built?: boolean
  /** The middle of it on the map: x runs east, z runs south. */
  readonly x: number
  readonly z: number
}

export interface WorldMap<Spot extends MapSpot = MapSpot> {
  /** Where AST-3R is. */
  readonly where: Spot
  land(): Promise<void>
  /** Takes the world's ride from where AST-3R is to another stop. */
  ride(to: Spot): Promise<void>
  /** Takes off again, from wherever AST-3R is. */
  leave(): Promise<void>
  /** Closes the picked town. True where one was open. */
  unpick(): boolean | undefined
  /** Picks a town, as a tap on it does. */
  pick(town: string): void
  /** What was earned since the map was drawn happens before the player's eyes: lanterns are lit, and the fog goes (TS-64). */
  refresh(): Promise<void>
  skip(): void
  dispose(): void
}

/** A road from a town the player can go to, to one they can't yet (TS-63). */
export interface ClosedRoad {
  readonly from: string
  readonly to: string
  /** How many lanterns it has: the stalls of `from` that open it. */
  readonly takes: number
  /** How many of them are lit. */
  readonly lit: number
}

export interface MapEnv<Spot extends MapSpot = MapSpot> {
  readonly calm: boolean
  readonly spot?: Spot
  /** Whether whoever is playing can go to a built town (TS-62). */
  isOpen?(town: string): boolean
  /** The roads that are closed just now. */
  roads?(): readonly ClosedRoad[]
  /** How many lanterns are lit on a road, whether it is closed or not. */
  lit?(from: string, to: string): number
  onPick(town: MapTown | null, again?: boolean): void
  onReady(): void
  onLost(): void
  /** A lantern is lit, the how manieth of its road, or a road opens. */
  onStep?(what: 'lantern' | 'open', lit?: number): void
}

/** What opens a world's map: `makeRiverValley`, `makeWorld9Map`. */
export type MakeWorldMap<Spot extends MapSpot = MapSpot> = (
  host: HTMLElement,
  env: MapEnv<Spot>,
) => WorldMap<Spot>
