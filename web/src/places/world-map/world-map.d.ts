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
  skip(): void
  dispose(): void
}

export interface MapEnv<Spot extends MapSpot = MapSpot> {
  readonly calm: boolean
  readonly spot?: Spot
  /** Whether whoever is playing can go to a built town (TS-62). */
  isOpen?(town: string): boolean
  onPick(town: MapTown | null, again?: boolean): void
  onReady(): void
  onLost(): void
}

/** What opens a world's map: `makeRiverValley`, `makeWorld9Map`. */
export type MakeWorldMap<Spot extends MapSpot = MapSpot> = (
  host: HTMLElement,
  env: MapEnv<Spot>,
) => WorldMap<Spot>
