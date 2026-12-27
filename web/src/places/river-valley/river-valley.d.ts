// World 4 seen from above (specs/towns-and-stalls.md TS-23, TS-24; specs/design/world-04/places.md).
import type { TownId } from '../town.ts'
import type { MapEnv, MapTown, WorldMap } from '../world-map/world-map.js'

/** Where AST-3R can be on the map: beside its ship, or at a town's landing stage. */
export type Spot = 'spaceport' | TownId

export type { MapTown }
export const TOWNS: readonly MapTown[]

/** Its ride is the steamer, from one landing stage to another. */
export type RiverValley = WorldMap<Spot>
export function makeRiverValley(host: HTMLElement, env: MapEnv<Spot>): RiverValley
