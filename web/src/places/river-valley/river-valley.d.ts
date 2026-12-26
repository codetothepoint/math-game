// World 4 seen from above (specs/towns-and-stalls.md TS-23, TS-24; specs/design/world-04/places.md).
import type { TownId } from '../town.ts'

/** Where AST-3R can be on the map: beside its ship, or at a town's landing stage. */
export type Spot = 'spaceport' | TownId

export interface MapTown {
  readonly id: string
  readonly name: string
  readonly line: string
  readonly built?: boolean
  /** The middle of it on the map: x runs east, z runs south. */
  readonly x: number
  readonly z: number
}
export const TOWNS: readonly MapTown[]

export interface RiverValley {
  /** Where AST-3R is. */
  readonly where: Spot
  land(): Promise<void>
  /** Takes the steamer from where AST-3R is to another landing stage. */
  ride(to: Spot): Promise<void>
  /** Takes off again, from wherever AST-3R is. */
  leave(): Promise<void>
  /** Closes the picked town. True where one was open. */
  unpick(): boolean | undefined
  skip(): void
  dispose(): void
}
export function makeRiverValley(
  host: HTMLElement,
  env: {
    readonly calm: boolean
    readonly spot?: Spot
    onPick(town: MapTown | null, again?: boolean): void
    onReady(): void
    onLost(): void
  },
): RiverValley
